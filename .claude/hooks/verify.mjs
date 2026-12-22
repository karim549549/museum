// Stop hook: run `npm run verify`; exit 2 (block) on failure. Skips when already inside a stop-hook loop.
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

let input = '';
for await (const chunk of process.stdin) input += chunk;
let data = {};
try {
  data = JSON.parse(input || '{}');
} catch {}
if (data.stop_hook_active) process.exit(0);

// Vitest breaks on Windows when the drive letter is lower case (d:\ vs D:\), so use the real path casing.
const raw = process.env.CLAUDE_PROJECT_DIR || process.cwd();
const cwd = realpathSync.native(raw).replace(/^[a-z]:/, (d) => d.toUpperCase());
const r = spawnSync('npm run verify', { shell: true, encoding: 'utf8', cwd });
if (r.status !== 0) {
  process.stderr.write(`verify failed:\n${(r.stdout || '').slice(-3000)}\n${(r.stderr || '').slice(-2000)}\n`);
  process.exit(2);
}
