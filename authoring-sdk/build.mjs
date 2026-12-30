import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { CONFIGURED_REVIEW_PACKET_PIN, loadPreparationPacket, readPreparationPacket } from './preparation-packet.mjs';

const sdk = new URL('./', import.meta.url);
const options = { settings: true, shared: true, collection: 'v11' };
const packet = await readPreparationPacket(fileURLToPath(new URL('../', sdk)), options);
if ((await loadPreparationPacket(packet ?? {}, options))?.manifestDigest !== CONFIGURED_REVIEW_PACKET_PIN)
  throw new Error('Invalid pinned Core preparation packet');
for (const [key, bytes] of Object.entries(packet)) {
  if (bytes instanceof Uint8Array) await writeFile(new URL(`dist/${key}`, sdk), bytes);
}
execFileSync(process.execPath, [fileURLToPath(new URL('node_modules/typescript/bin/tsc', sdk)),
  '--ignoreConfig', '--declaration', '--strict', '--skipLibCheck', '--target', 'es2022', '--module', 'commonjs',
  '--jsx', 'react-jsx', '--outDir', 'dist/studio', 'studio/index.tsx'], { cwd: sdk, stdio: 'inherit' });
await writeFile(new URL('dist/studio/package.json', sdk), '{"type":"commonjs"}\n');
