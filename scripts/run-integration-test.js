#!/usr/bin/env node
/**
 * Runs the integration test with the server. Starts server on port 3002, runs test, then exits.
 */
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const server = spawn('node', ['server/index.js'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PORT: '3002' },
});

server.on('error', (err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

// Wait for server to be ready
async function waitForServer() {
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://localhost:3002/api/health');
      if (res.ok) return;
    } catch (_) {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Server did not start');
}

await waitForServer();
console.log('Server ready. Running integration test...');

const test = spawn('npm', ['run', 'test:integration'], {
  cwd: root,
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, SKIP_SERVER_START: '1', TEST_PORT: '3002' },
});

test.on('close', (code) => {
  server.kill();
  process.exit(code ?? 0);
});

