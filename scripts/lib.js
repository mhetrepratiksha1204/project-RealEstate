const { spawn } = require('child_process');
const net = require('net');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const bin = (folder, file) => path.join(ROOT, folder, 'node_modules', file);

/** Runs a Node program with its output prefixed by a name. */
function run(name, folder, args, { onLine = () => {}, quiet = false } = {}) {
  const child = spawn(process.execPath, args, { cwd: path.join(ROOT, folder), env: { ...process.env, FORCE_COLOR: '0' } });
  const lines = [];
  const read = (chunk) => String(chunk).split(/[\r\n]+/).filter((line) => line.trim()).forEach((line) => {
    lines.push(line);
    if (!quiet) console.log(`[${name}] ${line}`);
    onLine(line);
  });
  child.stdout.on('data', read);
  child.stderr.on('data', read);
  return { child, lines, done: new Promise((resolve) => { child.on('close', resolve); }) };
}

const isListening = (port) =>
  new Promise((resolve) => {
    const socket = net.connect({ port, host: 'localhost' });
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('error', () => resolve(false));
  });

async function waitFor(port, seconds = 120) {
  for (let i = 0; i < seconds * 2; i += 1) {
    if (await isListening(port)) return;
    await new Promise((r) => { setTimeout(r, 500); });
  }
  throw new Error(`Nothing answered on port ${port}`);
}

module.exports = { ROOT, bin, run, isListening, waitFor };
