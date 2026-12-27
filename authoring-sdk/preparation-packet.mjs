import { digest, json } from './identity-bytes.mjs';
import { open } from 'node:fs/promises';
import { join } from 'node:path';

export const PACKET_PIN = 'sha256:31eb1773c3aeda291d7c7fa06eccb13336886fafc8edda3f3425b5c1ed831d7d';
export const EVALUATION_PACKET_PIN = 'sha256:fc680ec0c1dcb135011c014f66ea39a6fe22f500423965d8d96cdc981ed050ed';
const profile = { language: 'keir/3', model: 'keir-dcm/4', producer: 'keir-compiler-java/0.5.0', bundle: 'keir-mini-app/1' };
const evaluationProfile = { ...profile, producer: 'keir-compiler-java/0.6.0' };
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
const evaluationPackets = new WeakSet();
export const declaresEvaluation = model => Object.values(model?.entrypoints ?? {}).some(hook => hook.consumer?.kind === 'EVALUATION');
export const supportsEvaluation = packet => evaluationPackets.has(packet);

async function readPacket(pathFor, evaluation) {
  const read = async (key, entry) => {
    const limit = key === 'manifestBytes' ? 4096 : 65536;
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
    const files = evaluation ? { ...entries, ...evaluationEntries, evaluationManifest: 'docs/agents/keir-authoring-skill-v4.json' } : entries;
    const bytes = await Promise.all(Object.entries(files).map(async ([key, entry]) => [key, await read(key, entry)]));
    return { ...Object.fromEntries(bytes), manifestDigest: PACKET_PIN };
  } catch { return null; }
}

export const readPreparationPacket = (directory, { evaluation = false } = {}) =>
  directory ? readPacket((_, entry) => join(directory, entry), evaluation) : null;
export const readPackagedPreparationPacket = ({ evaluation = false } = {}) =>
  readPacket(key => new URL(`./dist/${key}`, import.meta.url), evaluation);

// The trusted manifest digest is selected by the host, outside the packet.
export async function loadPreparationPacket({
  manifestBytes, manifestDigest, skillBytes, referenceBytes, toolBytes, semanticsBytes, reviewBytes,
  evaluationManifest, evaluationInstructions, evaluationTools, evaluationReview,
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
    if (evaluationManifest === undefined) return packet;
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
    return upgraded;
  } catch { return null; }
}
