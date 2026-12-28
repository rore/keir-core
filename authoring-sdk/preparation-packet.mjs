import { digest, json } from './identity-bytes.mjs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';

export const PACKET_PIN = 'sha256:31eb1773c3aeda291d7c7fa06eccb13336886fafc8edda3f3425b5c1ed831d7d';
export const EVALUATION_PACKET_PIN = 'sha256:97e0d470b9d1367a490c17b983efb9be7f94eb3d4f2e069c6c78da38ae5ab964';
export const SETTINGS_PACKET_PIN = 'sha256:d570d49e3f6909574f602a5f771d4989c68d354788ed154a751f8d6fc92565ac';
export const CURRENT_EVALUATION_PACKET_PIN = 'sha256:b8385b0288a8847c16ffd2c65222c510b0f650d76d20377ce273f57526723290';
export const CONVERSATION_GUIDE_PIN = 'sha256:032a386d3aac1bca45bef7cf10f0450be1c6aceef2fc8f85e231b2a4b3a6bdce';
const profile = { language: 'keir/3', model: 'keir-dcm/4', producer: 'keir-compiler-java/0.5.0', bundle: 'keir-mini-app/1' };
const evaluationProfile = { ...profile, producer: 'keir-compiler-java/0.6.0' };
const settingsProfile = { language: 'keir/4', model: 'keir-dcm/5', producer: 'keir-compiler-java/0.7.0', bundle: 'keir-mini-app/1' };
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const matches = (bytes, pin) => bytes instanceof Uint8Array && bytes.length > 0 && bytes.length <= 65536
  && bytes.length === pin?.bytes && digest(bytes) === `sha256:${pin.sha256}`;
const entries = {
  manifestBytes: 'docs/agents/keir-authoring-skill-v3.json',
  skillBytes: 'docs/agents/keir-authoring-skill-v3.md',
  referenceBytes: 'docs/specs/language.md',
  toolBytes: 'authoring/prepare-candidate-v3.mjs',
  semanticsBytes: 'authoring/host-semantics.mjs',
  reviewBytes: 'authoring/review.mjs',
};
const evaluationEntries = {
  evaluationManifest: 'docs/agents/keir-authoring-skill-v4.json',
  evaluationInstructions: 'docs/agents/keir-evaluation.md',
  evaluationTools: 'authoring/evaluation-packet.mjs',
  evaluationReview: 'authoring/review-evaluation.mjs',
};
const settingsEntries = {
  settingsManifest: 'docs/agents/keir-authoring-skill-v5.json',
  settingsInstructions: 'docs/agents/keir-settings.md',
  settingsTools: 'authoring/configured-packet.mjs',
  settingsReview: 'authoring/review-configured.mjs',
};
const currentEvaluationEntries = {
  currentEvaluationManifest: 'docs/agents/keir-authoring-skill-v6.json',
  currentEvaluationInstructions: 'docs/agents/keir-evaluation-v6.md',
  currentEvaluationReview: 'authoring/review-evaluation-v6.mjs',
};
const evaluationPackets = new WeakSet();
const settingsPackets = new WeakSet();
const currentPackets = new WeakSet();
export const declaresEvaluation = model => Object.values(model?.entrypoints ?? {}).some(hook => hook.consumer?.kind === 'EVALUATION');
export const supportsEvaluation = packet => evaluationPackets.has(packet);
export const declaresSettings = model => model?.format === 'keir-dcm/5';
export const supportsSettings = packet => settingsPackets.has(packet);
export const isCurrentPreparation = packet => currentPackets.has(packet);
export const isEvaluationPreparationPin = pin => pin === EVALUATION_PACKET_PIN || pin === CURRENT_EVALUATION_PACKET_PIN;

async function readPacket(pathFor, { evaluation = false, settings = false, current = false } = {}) {
  const read = async (key, entry) => {
    const limit = key === 'manifestBytes' || key.endsWith('Manifest') ? 4096 : 65536;
    const file = await open(pathFor(key, entry), 'r');
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.size > limit) throw new Error('Invalid packet file');
      const bytes = Buffer.alloc(limit + 1);
      let size = 0;
      while (size < bytes.length) {
        const { bytesRead } = await file.read(bytes, size, bytes.length - size, null);
        if (!bytesRead) break;
        size += bytesRead;
      }
      if (size > limit) throw new Error('Invalid packet file');
      return bytes.subarray(0, size);
    } finally { await file.close(); }
  };
  try {
    const files = { ...entries, ...((evaluation || settings) && evaluationEntries), ...(settings && settingsEntries),
      ...(current && { conversationInstructions: 'docs/agents/keir-authoring-conversation-v1.md' }),
      ...(((current && evaluation) || settings) && currentEvaluationEntries) };
    const bytes = await Promise.all(Object.entries(files).map(async ([key, entry]) => [key, await read(key, entry)]));
    return { ...Object.fromEntries(bytes), manifestDigest: PACKET_PIN };
  } catch { return null; }
}

export const readPreparationPacket = (directory, options) =>
  directory ? readPacket((_, entry) => join(directory, entry), options) : null;
export const readPackagedPreparationPacket = options =>
  readPacket(key => new URL(`./dist/${key}`, import.meta.url), options);

function currentTool(legacy, evaluation) {
  return (...args) => {
    const tool = legacy(...args), candidate = tool.parameters.properties.candidate.properties;
    tool.description = 'Prepare a supported request with its material constraints, declared programs and independent examples. This does not save anything.';
    if (!candidate) return tool;
    candidate.agreement.properties.outcomes.items.description = 'One intended outcome in plain language.';
    candidate.agreement.properties.exclusions.items.description = 'One exclusion or limit the person requested or accepted, in plain language.';
    const action = candidate.cases.items.properties.actions.items;
    for (const row of action.anyOf ?? [action])
      row.properties.facts.description = 'Expected result for this example from the requested behavior.';
    if (evaluation && args[1]?.some(declaresEvaluation)) {
      candidate.programs.items.properties.steps.description =
        'One to eight ordered steps. For a constant evaluation, bind a Boolean literal true and use it for a Boolean result.';
    }
    return tool;
  };
}

// The trusted manifest digest is selected by the host, outside the packet.
export async function loadPreparationPacket({
  manifestBytes, manifestDigest, skillBytes, referenceBytes, toolBytes, semanticsBytes, reviewBytes,
  evaluationManifest, evaluationInstructions, evaluationTools, evaluationReview,
  settingsManifest, settingsInstructions, settingsTools, settingsReview,
  conversationInstructions, currentEvaluationManifest, currentEvaluationInstructions, currentEvaluationReview,
}, { current = false } = {}) {
  try {
    if (!(manifestBytes instanceof Uint8Array) || manifestBytes.length > 4096 || digest(manifestBytes) !== manifestDigest) return null;
    const manifest = JSON.parse(utf8.decode(manifestBytes));
    if (manifest.edition !== 3 || manifest.protocol !== 'keir-authoring-preparation/1' || json(manifest.profile) !== json(profile)
        || !matches(skillBytes, manifest) || !matches(referenceBytes, manifest.reference) || !matches(toolBytes, manifest.tools)
        || !matches(semanticsBytes, manifest.semantics) || !matches(reviewBytes, manifest.review)) return null;
    if (current && (!(conversationInstructions instanceof Uint8Array) || conversationInstructions.length > 65536
        || digest(conversationInstructions) !== CONVERSATION_GUIDE_PIN)) return null;
    const instructions = `${utf8.decode(current ? conversationInstructions : skillBytes)}\n\n${utf8.decode(referenceBytes)}`;
    const load = bytes => import(`data:text/javascript;base64,${Buffer.from(bytes).toString('base64')}`);
    const { correctsOnly, replacesOnly, prepareCandidateTool, readCandidate } = await load(toolBytes);
    const { compareSemantics, readHostSemantics, undescribedUse } = await load(semanticsBytes);
    const { alteredPrograms, changedExamples, reviewPrograms, verifyExamples } = await load(reviewBytes);
    if (typeof readCandidate !== 'function' || typeof correctsOnly !== 'function' || prepareCandidateTool?.(null)?.name !== 'prepare_candidate'
         || typeof compareSemantics !== 'function' || typeof readHostSemantics !== 'function' || typeof undescribedUse !== 'function'
        || typeof alteredPrograms !== 'function' || typeof changedExamples !== 'function' || typeof replacesOnly !== 'function' || typeof reviewPrograms !== 'function' || typeof verifyExamples !== 'function') return null;
    const packet = { instructions, correctsOnly, replacesOnly, changedExamples, prepareCandidateTool, readCandidate, compareSemantics,
      readHostSemantics, undescribedUse, reviewPrograms, alteredPrograms, verifyExamples, manifestDigest };
    if (evaluationManifest === undefined) {
      if (settingsManifest !== undefined || currentEvaluationManifest !== undefined) return null;
      if (!current) return packet;
      const guide = Object.freeze({ ...packet, prepareCandidateTool: currentTool(prepareCandidateTool, false) });
      currentPackets.add(guide);
      return guide;
    }
    if (manifestDigest !== PACKET_PIN || !(evaluationManifest instanceof Uint8Array) || evaluationManifest.length > 4096
      || digest(evaluationManifest) !== EVALUATION_PACKET_PIN) return null;
    const evaluation = JSON.parse(utf8.decode(evaluationManifest));
    if (evaluation.edition !== 4 || evaluation.protocol !== manifest.protocol || evaluation.retained !== PACKET_PIN
      || json(evaluation.profile) !== json(evaluationProfile)
      || !matches(evaluationInstructions, evaluation.instructions) || !matches(evaluationTools, evaluation.tools)
      || !matches(evaluationReview, evaluation.review)) return null;
    const { evaluationTool, evaluationCandidate, evaluationSemantics, validView } = await load(evaluationTools);
    const newChecker = current || settingsManifest !== undefined;
    if (newChecker) {
      if (!(currentEvaluationManifest instanceof Uint8Array) || currentEvaluationManifest.length > 4096
          || digest(currentEvaluationManifest) !== CURRENT_EVALUATION_PACKET_PIN) return null;
      const newest = JSON.parse(utf8.decode(currentEvaluationManifest));
      if (newest.edition !== 6 || newest.protocol !== manifest.protocol || newest.retained !== EVALUATION_PACKET_PIN
          || json(newest.profile) !== json(evaluationProfile) || !matches(currentEvaluationInstructions, newest.instructions)
          || !matches(currentEvaluationReview, newest.review)) return null;
    }
    const reviewModules = [reviewBytes, Buffer.from('\n'), evaluationReview,
      ...(newChecker ? [Buffer.from('\n'), currentEvaluationReview] : [])];
    const review = await load(Buffer.concat(reviewModules));
    const tool = evaluationTool(prepareCandidateTool);
    const upgraded = Object.freeze({ ...packet, manifestDigest: current ? CURRENT_EVALUATION_PACKET_PIN : EVALUATION_PACKET_PIN,
      instructions: `${utf8.decode(current ? currentEvaluationInstructions : evaluationInstructions)}\n\n${instructions}`,
      prepareCandidateTool: current ? currentTool(tool, true) : tool, readCandidate: evaluationCandidate(readCandidate),
      readHostSemantics: evaluationSemantics(readHostSemantics), validView,
      alteredPrograms: current ? review.alteredEvaluationProgramsV6 : review.alteredEvaluationPrograms,
      reviewPrograms: review.reviewEvaluationPrograms, verifyExamples: review.verifyEvaluationExamples });
    evaluationPackets.add(upgraded);
    if (current) currentPackets.add(upgraded);
    if (settingsManifest === undefined) return upgraded;
    if (!(settingsManifest instanceof Uint8Array) || settingsManifest.length > 4096
        || digest(settingsManifest) !== SETTINGS_PACKET_PIN) return null;
    const configured = JSON.parse(utf8.decode(settingsManifest));
    if (configured.edition !== 5 || configured.protocol !== manifest.protocol || configured.retained !== EVALUATION_PACKET_PIN
        || configured.evaluationChecker !== CURRENT_EVALUATION_PACKET_PIN
        || json(configured.profile) !== json(settingsProfile) || !matches(settingsInstructions, configured.instructions)
        || !matches(settingsTools, configured.tools) || !matches(settingsReview, configured.review)) return null;
    const { configuredTool, configuredCandidate, configuredSemantics } = await load(settingsTools);
    const configuredReview = await load(Buffer.concat([...reviewModules, Buffer.from('\n'), settingsReview]));
    const configuredPacket = Object.freeze({ ...upgraded, manifestDigest: SETTINGS_PACKET_PIN,
      instructions: `${utf8.decode(settingsInstructions)}\n\n${upgraded.instructions}`,
      prepareCandidateTool: configuredTool(upgraded.prepareCandidateTool), readCandidate: configuredCandidate(upgraded.readCandidate),
      readHostSemantics: configuredSemantics(upgraded.readHostSemantics), reviewPrograms: configuredReview.reviewEvaluationPrograms,
      alteredPrograms: configuredReview.alteredEvaluationProgramsV6,
      verifyExamples: configuredReview.verifyEvaluationExamples });
    evaluationPackets.add(configuredPacket);
    settingsPackets.add(configuredPacket);
    if (current) currentPackets.add(configuredPacket);
    return configuredPacket;
  } catch { return null; }
}
