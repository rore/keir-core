import { digest, json } from './identity-bytes.mjs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';
import { validCollection, validCollectionFields } from './review-collection.mjs';

export const PACKET_PIN = 'sha256:31eb1773c3aeda291d7c7fa06eccb13336886fafc8edda3f3425b5c1ed831d7d';
export const EVALUATION_PACKET_PIN = 'sha256:97e0d470b9d1367a490c17b983efb9be7f94eb3d4f2e069c6c78da38ae5ab964';
const SETTINGS_V6_CHECKER_PIN = 'sha256:d570d49e3f6909574f602a5f771d4989c68d354788ed154a751f8d6fc92565ac';
export const SETTINGS_PACKET_PIN = 'sha256:3badbbf3940ee1820fd2e955f01f1782044a71eb16b74d792fe16356ef49cf44';
const EVALUATION_V6_PACKET_PIN = 'sha256:b8385b0288a8847c16ffd2c65222c510b0f650d76d20377ce273f57526723290';
export const CURRENT_EVALUATION_PACKET_PIN = 'sha256:c89685ff44644860e9dabdbca61c42c1ee1c03ee3d501eaf81d6b36f40173e20';
export const CONVERSATION_GUIDE_PIN = 'sha256:f52b451cf625c6c46fc074e4f090d739daaddd685f224769c4ad52ceab07f2e8';
export const SHARED_V8_PACKET_PIN = 'sha256:e1f6e73f179ddc4f98334a6479b6d7d226150a2dd0444a6f3b724ac9dc28da39';
export const SHARED_PACKET_PIN = 'sha256:ab35f8471058993f48457862100b2bc73130334f89a44cdf61ff96b2cde7f5b6';
export const COLLECTION_PACKET_PIN = 'sha256:7e8e49383a931ece98e587e9b010620b102fd1494178fd5d3c06951049ea0cde';
export const CONFIGURED_REVIEW_PACKET_PIN = 'sha256:2b088f66361ef6eb6b8ee5543b57cc14020e22f5801db916369333b5d14aad9a';
export const REVIEW_TEXT_PACKET_PIN = 'sha256:974e714f3992a1e0141b1d79c42f4fbd87449c2f5a79bf937c6698012b99a464';
export const isSharedPreparationPin = pin => pin === SHARED_V8_PACKET_PIN || pin === SHARED_PACKET_PIN;
export const isCollectionPreparationPin = pin =>
  pin === COLLECTION_PACKET_PIN || pin === CONFIGURED_REVIEW_PACKET_PIN || pin === REVIEW_TEXT_PACKET_PIN;
export const preparationPinForView = (packet, view, configured, reviewText = false) => {
  const selected = packet?.manifestDigest;
  if (selected === REVIEW_TEXT_PACKET_PIN && reviewText) return selected;
  const pin = selected === REVIEW_TEXT_PACKET_PIN ? CONFIGURED_REVIEW_PACKET_PIN : selected;
  if (pin === CONFIGURED_REVIEW_PACKET_PIN && configured) return pin;
  return isCollectionPreparationPin(pin) ? (view?.collection ? COLLECTION_PACKET_PIN : SHARED_PACKET_PIN) : pin;
};
const profile = { language: 'keir/3', model: 'keir-dcm/4', producer: 'keir-compiler-java/0.5.0', bundle: 'keir-mini-app/1' };
const evaluationProfile = { ...profile, producer: 'keir-compiler-java/0.6.0' };
const settingsProfile = { language: 'keir/4', model: 'keir-dcm/5', producer: 'keir-compiler-java/0.7.0', bundle: 'keir-mini-app/1' };
const textProfile = { language: 'keir/5', model: 'keir-dcm/6', producer: 'keir-compiler-java/0.8.0', bundle: 'keir-mini-app/1' };
const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const matches = (bytes, pin) => bytes instanceof Uint8Array && bytes.length > 0 && bytes.length <= 65536
  && bytes.length === pin?.bytes && digest(bytes) === `sha256:${pin.sha256}`;
const entries = {
  manifestBytes: 'authoring/instructions/keir-authoring-skill-v3.json',
  skillBytes: 'authoring/instructions/keir-authoring-skill-v3.md',
  referenceBytes: 'authoring/instructions/keir-language-v3.md',
  toolBytes: 'authoring/prepare-candidate-v3.mjs',
  semanticsBytes: 'authoring/host-semantics.mjs',
  reviewBytes: 'authoring/review.mjs',
};
const evaluationEntries = {
  evaluationManifest: 'authoring/instructions/keir-authoring-skill-v4.json',
  evaluationInstructions: 'authoring/instructions/keir-evaluation.md',
  evaluationTools: 'authoring/evaluation-packet.mjs',
  evaluationReview: 'authoring/review-evaluation.mjs',
};
const settingsEntries = {
  settingsManifest: 'authoring/instructions/keir-authoring-skill-v5-current.json',
  settingsInstructions: 'authoring/instructions/keir-settings.md',
  settingsTools: 'authoring/configured-packet.mjs',
  settingsReview: 'authoring/review-configured.mjs',
};
const currentEvaluationEntries = {
  currentEvaluationManifest: 'authoring/instructions/keir-authoring-skill-v6.json',
  currentEvaluationInstructions: 'authoring/instructions/keir-evaluation-v6.md',
  currentEvaluationReview: 'authoring/review-evaluation-v6.mjs',
  evaluationV7Manifest: 'authoring/instructions/keir-authoring-skill-v7.json',
  evaluationV7Instructions: 'authoring/instructions/keir-evaluation-v7.md',
  evaluationV7Review: 'authoring/review-evaluation-v7.mjs',
};
const evaluationPackets = new WeakSet();
const settingsPackets = new WeakSet();
const currentPackets = new WeakSet();
export const declaresEvaluation = model => Object.values(model?.entrypoints ?? {}).some(hook => hook.consumer?.kind === 'EVALUATION');
export const supportsEvaluation = packet => evaluationPackets.has(packet);
export const declaresReviewText = model => model?.format === 'keir-dcm/6';
export const declaresSettings = model => model?.format === 'keir-dcm/5' || declaresReviewText(model);
export const supportsSettings = packet => settingsPackets.has(packet);
export const supportsReviewText = packet => packet?.manifestDigest === REVIEW_TEXT_PACKET_PIN && supportsSettings(packet);
export const isCurrentPreparation = packet => currentPackets.has(packet);
export const isEvaluationPreparationPin = pin =>
  pin === EVALUATION_PACKET_PIN || pin === EVALUATION_V6_PACKET_PIN || pin === CURRENT_EVALUATION_PACKET_PIN;
export const isSettingsPreparationPin = pin => pin === SETTINGS_V6_CHECKER_PIN || pin === SETTINGS_PACKET_PIN;

async function readPacket(pathFor, { evaluation = false, settings = false, current = false, shared = false, collection = false } = {}) {
  if (shared !== false && shared !== true && shared !== 'v8') return null;
  const text = collection === 'v12';
  const configured = collection === 'v11' || text;
  if (collection !== false && collection !== true && !(configured && settings)) return null;
  if (collection && (shared !== true || !(settings || evaluation))) return null;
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
      ...((current || shared) && { conversationInstructions: 'authoring/instructions/keir-authoring-conversation-v1.md' }),
      ...((((current || shared) && evaluation) || settings) && currentEvaluationEntries),
      ...(shared && { sharedManifest: 'authoring/instructions/keir-authoring-loop-v8.json',
        sharedInstructions: 'authoring/instructions/keir-authoring-loop-v8.md', sharedTools: 'authoring/shared-loop-v8.mjs' }),
       ...(shared === true && { sharedV9Manifest: 'authoring/instructions/keir-authoring-loop-v9.json',
         sharedV9Review: 'authoring/review-configured-v9.mjs' }),
       ...(collection && { collectionManifest: 'authoring/instructions/keir-authoring-loop-v10.json',
          collectionTools: 'authoring/collection-packet.mjs' }),
       ...(configured && { configuredV11Manifest: 'authoring/instructions/keir-authoring-loop-v11.json',
          configuredV11Review: 'authoring/review-configured-v11.mjs' }),
       ...(text && { textManifest: 'authoring/instructions/keir-authoring-loop-v12.json',
         textInstructions: 'authoring/instructions/keir-authoring-loop-v12.md', textReview: 'authoring/review-text-v12.mjs' }) };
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
  evaluationV7Manifest, evaluationV7Instructions, evaluationV7Review,
  sharedManifest, sharedInstructions, sharedTools, sharedV9Manifest, sharedV9Review, collectionManifest, collectionTools,
  configuredV11Manifest, configuredV11Review, textManifest, textInstructions, textReview,
}, { current = false, shared = false, collection = false } = {}) {
  try {
    if (shared !== false && shared !== true && shared !== 'v8') return null;
    const text = collection === 'v12';
    const v11 = collection === 'v11' || text;
    if (collection !== false && collection !== true && !(v11 && settingsManifest !== undefined)) return null;
    if (collection && (shared !== true || evaluationManifest === undefined)) return null;
    if (shared) current = true;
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
    async function withShared(guide, modules) {
      if (!shared) return guide;
      if (!(sharedManifest instanceof Uint8Array) || sharedManifest.length > 4096 || digest(sharedManifest) !== SHARED_V8_PACKET_PIN) return null;
      const manifest = JSON.parse(utf8.decode(sharedManifest));
      if (!matches(sharedInstructions, manifest.instructions) || !matches(sharedTools, manifest.tools)) return null;
      const v9 = shared === true;
      if (v9) {
        if (!(sharedV9Manifest instanceof Uint8Array) || sharedV9Manifest.length > 4096 || digest(sharedV9Manifest) !== SHARED_PACKET_PIN) return null;
        const successor = JSON.parse(utf8.decode(sharedV9Manifest));
        if (!matches(sharedV9Review, successor.review)) return null;
      }
      if (v11) {
        if (!(configuredV11Manifest instanceof Uint8Array) || configuredV11Manifest.length > 4096
            || digest(configuredV11Manifest) !== CONFIGURED_REVIEW_PACKET_PIN) return null;
        const successor = JSON.parse(utf8.decode(configuredV11Manifest));
        if (successor.edition !== 11 || successor.protocol !== manifest.protocol
            || successor.retained !== COLLECTION_PACKET_PIN || !matches(configuredV11Review, successor.review)) return null;
      }
      if (text) {
        if (!(textManifest instanceof Uint8Array) || textManifest.length > 4096 || digest(textManifest) !== REVIEW_TEXT_PACKET_PIN)
          return null;
        const successor = JSON.parse(utf8.decode(textManifest));
        if (successor.edition !== 12 || successor.protocol !== manifest.protocol || successor.retained !== CONFIGURED_REVIEW_PACKET_PIN
            || json(successor.profile) !== json(textProfile) || !matches(textInstructions, successor.instructions)
            || !matches(textReview, successor.review)) return null;
      }
      const reviewModules = [...modules, Buffer.from('\n'), sharedTools, ...(v9 ? [Buffer.from('\n'), sharedV9Review] : []),
        ...(v11 ? [Buffer.from('\n'), configuredV11Review] : [])];
      const retainedReview = await load(Buffer.concat(reviewModules));
      const { sharedLoopTool, sharedLoopCandidate, reviewDependencies, configuredCopiesV9, configuredCopiesV11 } = retainedReview;
      const textReviewer = text ? await load(Buffer.concat([...reviewModules, Buffer.from('\n'), textReview])) : undefined;
      const forText = (base, extended) => (programs, entries, ...rest) =>
        (programs.some(program => entries.some(entry => declaresReviewText(entry) && entry.model.digest === program.model)) ? extended : base)
          (programs, entries, ...rest);
      const reviewProgramsFor = text
        ? forText(guide.reviewPrograms, textReviewer.reviewEvaluationPrograms)
        : guide.reviewPrograms;
      const configuredEntries = entries => entries.map(entry => declaresReviewText(entry) ? { ...entry, format: settingsProfile.model } : entry);
      const alteredFor = v9 && supportsSettings(guide)
        ? (v11 ? configuredCopiesV11 : configuredCopiesV9)(guide.alteredPrograms) : guide.alteredPrograms;
      const alteredWithText = text ? forText(alteredFor, (programs, entries, semantics, names, params) =>
        configuredCopiesV11(() => textReviewer.alteredTextEvaluationV12(programs, entries, semantics, names))
          (programs, configuredEntries(entries), semantics, names, params)) : alteredFor;
      let sharedGuide = { ...guide, manifestDigest: v9 ? SHARED_PACKET_PIN : SHARED_V8_PACKET_PIN, reviewDependencies,
        instructions: `${utf8.decode(sharedInstructions)}\n\n${guide.instructions}`,
        prepareCandidateTool: sharedLoopTool(guide.prepareCandidateTool), readCandidate: sharedLoopCandidate(guide.readCandidate),
        alteredPrograms: alteredWithText,
        // Edition 8 describes only checked links. Earlier renderers inferred possible connections.
        reviewPrograms: (programs, entries, semantics, ...rest) => reviewProgramsFor(programs, entries, { ...semantics, relationships: [] }, ...rest),
      };
      if (collection) {
        if (!(collectionManifest instanceof Uint8Array) || collectionManifest.length > 4096
            || digest(collectionManifest) !== COLLECTION_PACKET_PIN) return null;
        const descriptor = JSON.parse(utf8.decode(collectionManifest));
        if (descriptor.edition !== 10 || descriptor.protocol !== manifest.protocol
            || descriptor.retained !== SHARED_PACKET_PIN || !matches(collectionTools, descriptor.tools)) return null;
        const { collectionTool, collectionCandidate } = await load(collectionTools);
        sharedGuide = { ...sharedGuide, manifestDigest: v11 ? CONFIGURED_REVIEW_PACKET_PIN : COLLECTION_PACKET_PIN,
          prepareCandidateTool: collectionTool(sharedGuide.prepareCandidateTool, validCollectionFields),
          readCandidate: collectionCandidate(sharedGuide.readCandidate, validCollection) };
      }
      if (text) {
        const { prepareCandidateTool, readCandidate, readHostSemantics } = sharedGuide;
        sharedGuide = { ...sharedGuide, manifestDigest: REVIEW_TEXT_PACKET_PIN,
          instructions: `${utf8.decode(textInstructions)}\n\n${sharedGuide.instructions}`,
          prepareCandidateTool: (isolation, entries = [], ...rest) => prepareCandidateTool(isolation, configuredEntries(entries), ...rest),
          readCandidate: (args, isolation, entries = []) => {
            const result = readCandidate(args, isolation, configuredEntries(entries));
            for (const program of result.candidate?.programs ?? []) {
              if (entries.some(entry => declaresReviewText(entry) && entry.model.digest === program.model))
                program.source = JSON.stringify({ ...JSON.parse(program.source), language: textProfile.language });
            }
            return result;
          },
          readHostSemantics: (document, entries) => {
            const result = readHostSemantics(document, configuredEntries(entries));
            return result.problem ? result : { ...result, entries: result.entries.map(entry =>
              entries.some(original => declaresReviewText(original) && original.model.digest === entry.model.digest)
                ? { ...entry, format: textProfile.model } : entry) };
          },
        };
      }
      Object.freeze(sharedGuide);
      currentPackets.add(sharedGuide);
      if (supportsEvaluation(guide)) evaluationPackets.add(sharedGuide);
      if (supportsSettings(guide)) settingsPackets.add(sharedGuide);
      return sharedGuide;
    }
    if (evaluationManifest === undefined) {
      if (settingsManifest !== undefined || currentEvaluationManifest !== undefined || evaluationV7Manifest !== undefined) return null;
      if (!current) return packet;
      const guide = Object.freeze({ ...packet, prepareCandidateTool: currentTool(prepareCandidateTool, false) });
      currentPackets.add(guide);
      return await withShared(guide, [reviewBytes]);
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
          || digest(currentEvaluationManifest) !== EVALUATION_V6_PACKET_PIN) return null;
      const v6 = JSON.parse(utf8.decode(currentEvaluationManifest));
      if (v6.edition !== 6 || v6.protocol !== manifest.protocol || v6.retained !== EVALUATION_PACKET_PIN
          || json(v6.profile) !== json(evaluationProfile) || !matches(currentEvaluationInstructions, v6.instructions)
          || !matches(currentEvaluationReview, v6.review)) return null;
      if (!(evaluationV7Manifest instanceof Uint8Array) || evaluationV7Manifest.length > 4096
          || digest(evaluationV7Manifest) !== CURRENT_EVALUATION_PACKET_PIN) return null;
      const v7 = JSON.parse(utf8.decode(evaluationV7Manifest));
      if (v7.edition !== 7 || v7.protocol !== manifest.protocol || v7.retained !== EVALUATION_V6_PACKET_PIN
          || json(v7.profile) !== json(evaluationProfile) || !matches(evaluationV7Instructions, v7.instructions)
          || !matches(evaluationV7Review, v7.review)) return null;
    }
    const reviewModules = [reviewBytes, Buffer.from('\n'), evaluationReview,
      ...(newChecker ? [Buffer.from('\n'), currentEvaluationReview, Buffer.from('\n'), evaluationV7Review] : [])];
    const review = await load(Buffer.concat(reviewModules));
    const tool = evaluationTool(prepareCandidateTool);
    const upgraded = Object.freeze({ ...packet, manifestDigest: current ? CURRENT_EVALUATION_PACKET_PIN : EVALUATION_PACKET_PIN,
      instructions: `${utf8.decode(newChecker ? evaluationV7Instructions : evaluationInstructions)}\n\n${instructions}`,
      prepareCandidateTool: current ? currentTool(tool, true) : tool, readCandidate: evaluationCandidate(readCandidate),
      readHostSemantics: evaluationSemantics(readHostSemantics), validView,
      alteredPrograms: newChecker ? review.alteredEvaluationProgramsV7 : review.alteredEvaluationPrograms,
      reviewPrograms: review.reviewEvaluationPrograms, verifyExamples: review.verifyEvaluationExamples });
    evaluationPackets.add(upgraded);
    if (current) currentPackets.add(upgraded);
    if (settingsManifest === undefined) return await withShared(upgraded, reviewModules);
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
      alteredPrograms: configuredReview.alteredEvaluationProgramsV7,
      verifyExamples: configuredReview.verifyEvaluationExamples });
    evaluationPackets.add(configuredPacket);
    settingsPackets.add(configuredPacket);
    if (current) currentPackets.add(configuredPacket);
    return await withShared(configuredPacket, [...reviewModules, Buffer.from('\n'), settingsReview]);
  } catch { return null; }
}
