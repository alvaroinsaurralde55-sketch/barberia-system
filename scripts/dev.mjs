// Levanta el server (4000) y el client (5173) en paralelo sin dependencias externas.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(name, cwd, cmdline) {
  const child = spawn(cmdline, {
    cwd,
    shell: true,
    stdio: 'inherit',
    env: process.env,
    windowsHide: true
  });
  child.on('exit', (code) => {
    if (code !== 0) {
      console.log(`[${name}] terminó con código ${code}`);
    }
  });
  return child;
}

console.log('🚀 BarberSystem — desarrollo');
console.log('   API en http://localhost:4000');
console.log('   Web en http://localhost:5173\n');

const server = run('server', path.join(root, 'server'), 'npm run dev');
const client = run('client', path.join(root, 'client'), 'npm run dev');

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
