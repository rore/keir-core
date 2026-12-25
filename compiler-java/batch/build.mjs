// Builds the batch launcher against an unchanged compiler CLI JAR: node build.mjs <compiler-cli.jar> <output.jar>
// The JAR has no manifest and fixed times, so the same JDK build always gives the same bytes.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [compiler, output] = process.argv.slice(2);
if (!compiler || !output) throw new Error('Usage: node build.mjs <compiler-cli.jar> <output.jar>');
const tool = name => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', name) : name;
const classes = mkdtempSync(join(tmpdir(), 'keir-batch-build-'));
try {
  execFileSync(tool('javac'), ['--release', '21', '-Xlint:all', '-Werror', '-proc:none', '-cp', resolve(compiler), '-d', classes,
    fileURLToPath(new URL('dev/keir/compiler/batch/BatchCli.java', import.meta.url))], { stdio: 'inherit' });
  execFileSync(tool('jar'), ['--create', '--no-manifest', '--date=1980-01-01T00:00:02Z', '--file', resolve(output),
    '-C', classes, 'dev/keir/compiler/batch/BatchCli.class'], { stdio: 'inherit' });
} finally { rmSync(classes, { recursive: true, force: true }); }
