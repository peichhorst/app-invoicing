import { spawnSync } from 'node:child_process';

const VALID_VIDEO_MODES = new Set(['off', 'on', 'retain-on-failure', 'on-first-retry']);
const args = process.argv.slice(2);
const forwardedArgs = [];

let videoMode = process.env.PLAYWRIGHT_VIDEO ?? null;

for (const arg of args) {
  if (arg === '--help' || arg === '-h') {
    console.log('Usage: node scripts/run-playwright.mjs [--video=<mode>] [playwright args]');
    console.log('Valid video modes: off, on, retain-on-failure, on-first-retry');
    process.exit(0);
  }

  if (arg.startsWith('--video=')) {
    videoMode = arg.slice('--video='.length);
    continue;
  }

  forwardedArgs.push(arg);
}

if (videoMode && !VALID_VIDEO_MODES.has(videoMode)) {
  console.error(`Invalid --video mode: ${videoMode}`);
  process.exit(1);
}

const command = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
const result = spawnSync(command, ['exec', 'playwright', 'test', ...forwardedArgs], {
  stdio: 'inherit',
  env: {
    ...process.env,
    ...(videoMode ? { PLAYWRIGHT_VIDEO: videoMode } : {}),
  },
});

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 0);
