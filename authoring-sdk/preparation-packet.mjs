import { digest, json } from './identity-bytes.mjs';
import { readFile } from 'node:fs/promises';

// Covers every byte of the assistant's instructions and of the checker. It is the one trusted value: nothing is
// loaded unless all files match it. `npm run build` reports the new value after a change to authoring/.
export const PREPARATION_PIN = 'sha256:cd21acd3aaaa43577d1c5fb4de6add03ad22948facf2faacee67c5707e0cf11f';
const names = ['checker.mjs', 'instructions.md', 'language.md'];
const limit = 262144;

export const packetDigest = files => digest(json(Object.fromEntries(names.map(name => [name, digest(files[name])]))));
export const declaresEvaluation = model => Object.values(model?.entrypoints ?? {}).some(hook => hook.consumer?.kind === 'EVALUATION');
export const declaresSettings = model => model?.params !== undefined;

export async function readPackagedPreparationPacket() {
  try {
    return Object.fromEntries(await Promise.all(names.map(async name => [name, await readFile(new URL(`./dist/packet/${name}`, import.meta.url))])));
  } catch { return null; }
}

// Returns the guide, or null when a file is missing or changed. No code runs before the check,
// and the checked copy is the one that runs.
export async function loadPreparationPacket(files) {
  try {
    const copy = Object.fromEntries(names.map(name => {
      if (!(files[name] instanceof Uint8Array) || files[name].length > limit) throw new Error('Invalid packet file');
      return [name, Buffer.from(files[name])];
    }));
    if (packetDigest(copy) !== PREPARATION_PIN) return null;
    const checker = await import(`data:text/javascript;base64,${copy['checker.mjs'].toString('base64')}`);
    return Object.freeze({ ...checker, instructions: `${copy['instructions.md']}\n\n${copy['language.md']}`, manifestDigest: PREPARATION_PIN });
  } catch { return null; }
}
