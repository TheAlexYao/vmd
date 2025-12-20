#!/usr/bin/env node

import open from 'open';
import { spawn } from 'child_process';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
const targetDir = args.find(arg => !arg.startsWith('--')) || process.cwd();
const shouldOpen = args.includes('--open') || args.includes('-o');

// Start the server
const serverPath = join(__dirname, 'server.js');
const server = spawn('node', [serverPath, targetDir], {
  stdio: 'inherit',
});

// Open browser if requested
if (shouldOpen) {
  setTimeout(() => {
    const port = process.env.VMD_PORT || 3333;
    open(`http://localhost:${port}`);
  }, 500);
}

// Handle exit
process.on('SIGINT', () => {
  server.kill('SIGINT');
  process.exit(0);
});
