import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { packetFiles } from '../authoring/bundle.mjs';
import { loadPreparationPacket, packetDigest } from './preparation-packet.mjs';

const sdk = new URL('./', import.meta.url);
const files = packetFiles();
if (!await loadPreparationPacket(files))
  throw new Error(`The files in authoring/ changed. Review the change, then set PREPARATION_PIN to ${packetDigest(files)}`);
await mkdir(new URL('dist/packet/', sdk), { recursive: true });
for (const [name, bytes] of Object.entries(files)) await writeFile(new URL(`dist/packet/${name}`, sdk), bytes);
execFileSync(process.execPath, [fileURLToPath(new URL('node_modules/typescript/bin/tsc', sdk)),
  '--ignoreConfig', '--declaration', '--strict', '--skipLibCheck', '--target', 'es2022', '--module', 'commonjs',
  '--jsx', 'react-jsx', '--outDir', 'dist/studio', 'studio/index.tsx'], { cwd: sdk, stdio: 'inherit' });
await writeFile(new URL('dist/studio/package.json', sdk), '{"type":"commonjs"}\n');
