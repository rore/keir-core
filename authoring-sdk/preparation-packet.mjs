import { digest, json } from './identity-bytes.mjs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';

export const PACKET_PIN = 'sha256:31eb1773c3aeda291d7c7fa06eccb13336886fafc8edda3f3425b5c1ed831d7d';
export const EVALUATION_PACKET_PIN = 'sha256:97e0d470b9d1367a490c17b983efb9be7f94eb3d4f2e069c6c78da38ae5ab964';
export const SETTINGS_PACKET_PIN = 'sha256:5b3af1dc7fe277716392e8fa9aa32ac63670d68c55cf39b5381e8edd4c2381e7';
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
const evaluationPackets = new WeakSet();
const settingsPackets = new WeakSet();
export const declaresEvaluation = model => Object.values(model?.entrypoints ?? {}).some(hook => hook.consumer?.kind === 'EVALUATION');
export const supportsEvaluation = packet => evaluationPackets.has(packet);
export const declaresSettings = model => model?.format === 'keir-dcm/5';
export const supportsSettings = packet => settingsPackets.has(packet);

async function readPacket(pathFor, { evaluation = false, settings = false }) {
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
    const files = evaluation || settings
      ? { ...entries, ...evaluationEntries, evaluationManifest: 'docs/agents/keir-authoring-skill-v4.json', ...(settings && settingsEntries) } : entries;
    const bytes = await Promise.all(Object.entries(files).map(async ([key, entry]) => [key, await read(key, entry)]));
    return { ...Object.fromEntries(bytes), manifestDigest: PACKET_PIN };
  } catch { return null; }
}

export const readPreparationPacket = (directory, options = {}) =>
  directory ? readPacket((_, entry) => join(directory, entry), options) : null;
export const readPackagedPreparationPacket = (options = {}) =>
  readPacket(key => new URL(`./dist/${key}`, import.meta.url), options);

// The trusted manifest digest is selected by the host, outside the packet.
export async function loadPreparationPacket({
  manifestBytes, manifestDigest, skillBytes, referenceBytes, toolBytes, semanticsBytes, reviewBytes,
  evaluationManifest, evaluationInstructions, evaluationTools, evaluationReview,
  settingsManifest, settingsInstructions, settingsTools, settingsReview,
}) {
  try {
    if (!(manifestBytes instanceof Uint8Array) || manifestBytes.length > 4096 || digest(manifestBytes) !== manifestDigest) return null;
    const manifest = JSON.parse(utf8.decode(manifestBytes));
    if (manifest.edition !== 3 || manifest.protocol !== 'keir-authoring-preparation/1' || json(manifest.profile) !== json(profile)
        || !matches(skillBytes, manifest) || !matches(referenceBytes, manifest.reference) || !matches(toolBytes, manifest.tools)
        || !matches(semanticsBytes, manifest.semantics) || !matches(reviewBytes, manifest.review)) return null;
    const instructions = `${utf8.decode(skillBytes)}\n\n${utf8.decode(referenceBytes)}`;
    const load = bytes => import(`data:text/javascript;base64,${Buffer.from(bytes).toString('base64')}`);
    const { correctsOnly, replacesOnly, prepareCandidateTool, readCandidate } = await load(toolBytes);
    const { compareSemantics, readHostSemantics, undescribedUse } = await load(semanticsBytes);
    const { alteredPrograms, changedExamples, reviewPrograms, verifyExamples } = await load(reviewBytes);
    if (typeof readCandidate !== 'function' || typeof correctsOnly !== 'function' || prepareCandidateTool?.(null)?.name !== 'prepare_candidate'
         || typeof compareSemantics !== 'function' || typeof readHostSemantics !== 'function' || typeof undescribedUse !== 'function'
        || typeof alteredPrograms !== 'function' || typeof changedExamples !== 'function' || typeof replacesOnly !== 'function' || typeof reviewPrograms !== 'function' || typeof verifyExamples !== 'function') return null;
    const packet = { instructions, correctsOnly, replacesOnly, changedExamples, prepareCandidateTool, readCandidate, compareSemantics,
      readHostSemantics, undescribedUse, reviewPrograms, alteredPrograms, verifyExamples, manifestDigest };
    if (evaluationManifest === undefined) return settingsManifest === undefined ? packet : null;
    if (manifestDigest !== PACKET_PIN || !(evaluationManifest instanceof Uint8Array) || evaluationManifest.length > 4096
      || digest(evaluationManifest) !== EVALUATION_PACKET_PIN) return null;
    const evaluation = JSON.parse(utf8.decode(evaluationManifest));
    if (evaluation.edition !== 4 || evaluation.protocol !== manifest.protocol || evaluation.retained !== PACKET_PIN
      || json(evaluation.profile) !== json(evaluationProfile)
      || !matches(evaluationInstructions, evaluation.instructions) || !matches(evaluationTools, evaluation.tools)
      || !matches(evaluationReview, evaluation.review)) return null;
    const { evaluationTool, evaluationCandidate, evaluationSemantics, validView } = await load(evaluationTools);
    const review = await load(Buffer.concat([reviewBytes, Buffer.from('\n'), evaluationReview]));
    const upgraded = Object.freeze({ ...packet, manifestDigest: EVALUATION_PACKET_PIN,
      instructions: `${utf8.decode(evaluationInstructions)}\n\n${instructions}`,
      prepareCandidateTool: evaluationTool(prepareCandidateTool), readCandidate: evaluationCandidate(readCandidate),
      readHostSemantics: evaluationSemantics(readHostSemantics), validView, alteredPrograms: review.alteredEvaluationPrograms,
      reviewPrograms: review.reviewEvaluationPrograms, verifyExamples: review.verifyEvaluationExamples });
    evaluationPackets.add(upgraded);
    if (settingsManifest === undefined) return upgraded;
    if (!(settingsManifest instanceof Uint8Array) || settingsManifest.length > 4096
        || digest(settingsManifest) !== SETTINGS_PACKET_PIN) return null;
    const configured = JSON.parse(utf8.decode(settingsManifest));
    if (configured.edition !== 5 || configured.protocol !== manifest.protocol || configured.retained !== EVALUATION_PACKET_PIN
        || json(configured.profile) !== json(settingsProfile) || !matches(settingsInstructions, configured.instructions)
        || !matches(settingsTools, configured.tools) || !matches(settingsReview, configured.review)) return null;
    const { configuredTool, configuredCandidate, configuredSemantics } = await load(settingsTools);
    const configuredReview = await load(Buffer.concat([reviewBytes, Buffer.from('\n'), evaluationReview, Buffer.from('\n'), settingsReview]));
    const current = Object.freeze({ ...upgraded, manifestDigest: SETTINGS_PACKET_PIN,
      instructions: `${utf8.decode(settingsInstructions)}\n\n${upgraded.instructions}`,
      prepareCandidateTool: configuredTool(upgraded.prepareCandidateTool), readCandidate: configuredCandidate(upgraded.readCandidate),
      readHostSemantics: configuredSemantics(upgraded.readHostSemantics), reviewPrograms: configuredReview.reviewEvaluationPrograms,
      alteredPrograms: configuredReview.alteredEvaluationPrograms, verifyExamples: configuredReview.verifyEvaluationExamples });
    evaluationPackets.add(current);
    settingsPackets.add(current);
    return current;
  } catch { return null; }
}
