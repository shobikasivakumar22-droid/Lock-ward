/* ==========================================================================
   LOCKED WARD — Zero-Dependency Client Module Test Runner
   Run with: node tests/run-tests.js
   ========================================================================== */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const ROOT = path.resolve(__dirname, '..');

// Minimal browser-like shims for Node execution of frontend IIFE modules
if (typeof globalThis.window === 'undefined') {
  globalThis.window = globalThis;
}
if (typeof globalThis.performance === 'undefined') {
  globalThis.performance = { now: () => Date.now() };
}

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    }
  };
}

globalThis.localStorage = createMemoryStorage();
globalThis.window.localStorage = globalThis.localStorage;

const MODULE_ORDER = [
  'js/constants.js',
  'js/utils.js',
  'js/save-system.js',
  'js/collision-system.js',
  'js/systems.js',
  'js/entities/door.js',
  'js/entities/interactables.js',
  'js/entities/hazard.js',
  'js/player.js',
  'js/puzzle-manager.js',
  'js/level.js',
  'js/levels/level1.js',
  'js/levels/level2.js',
  'js/levels/level3.js',
  'js/levels/level4.js',
  'js/levels/level5.js'
];

for (const relPath of MODULE_ORDER) {
  require(path.join(ROOT, relPath));
}

const LW = globalThis.LockedWard;
const testQueue = [];

function test(name, fn) {
  testQueue.push({ name, fn });
}

const testFiles = fs
  .readdirSync(__dirname)
  .filter((name) => name.endsWith('.test.js'))
  .sort();

for (const fileName of testFiles) {
  const suiteTitle = fileName.replace(/\.test\.js$/, '');
  const register = require(path.join(__dirname, fileName));
  if (typeof register === 'function') {
    register((name, fn) => test(`${suiteTitle} > ${name}`, fn), LW, assert, { createMemoryStorage });
  }
}

let passed = 0;
let failed = 0;

for (const entry of testQueue) {
  try {
    entry.fn();
    passed += 1;
    console.log(`  PASS  ${entry.name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${entry.name}`);
    console.error(`        ${err && err.stack ? err.stack : err}`);
  }
}

console.log(`\nLocked Ward tests: ${passed} passed, ${failed} failed, ${testQueue.length} total.`);
process.exit(failed > 0 ? 1 : 0);
