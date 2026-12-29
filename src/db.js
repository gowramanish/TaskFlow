const fs = require('fs/promises');
const path = require('path');

const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'tasks.json');
const SEED_FILE = path.join(__dirname, '..', 'data', 'seed.json');

// ID tracking to prevent collisions after deletions
const usedIds = new Set();

function generateId(tasks) {
  // Try to reuse a deleted ID first
  for (let i = 1; i <= tasks.length + 1000; i++) {
    if (!usedIds.has(i) && !tasks.some(t => t.id === i)) {
      usedIds.add(i);
      return i;
    }
  }
}

function releaseId(id) {
  usedIds.delete(id);
}

async function init() {
  try {
    await fs.access(DATA_FILE);
    const tasks = await readAll();
    tasks.forEach(t => usedIds.add(t.id));
  } catch {
    await fs.copyFile(SEED_FILE, DATA_FILE);
  }
}

async function readAll() {
  const raw = await fs.readFile(DATA_FILE, 'utf8');
  return JSON.parse(raw);
}

async function writeAll(tasks) {
  await fs.writeFile(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// Atomicity fix: sequential queue for mutations
let queue = Promise.resolve();
async function mutate(fn) {
  const next = async () => {
    const tasks = await readAll();
    const result = await fn(tasks);
    await writeAll(tasks);
    return result;
  };
  
  const result = queue.then(next);
  queue = result.catch(() => {}); // continue queue on error
  return result;
}

module.exports = { init, readAll, mutate, generateId, releaseId };