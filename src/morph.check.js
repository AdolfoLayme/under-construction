// Chequeo rápido: node src/morph.check.js
import assert from 'node:assert/strict';
import { morphText } from './morph.js';

const A = '<FONT COLOR="red">NEW!</FONT>';
const B = '.new { color: #c00; font-weight: bold; }';
assert.equal(morphText(A, B, 0), A);
assert.equal(morphText(A, B, 1), B);
const mid = morphText(A, B, 0.5);
assert.ok(mid.startsWith(B.slice(0, Math.floor(0.5 * B.length))));
assert.equal(morphText('a much longer old text', 'short', 1), 'short');
console.log('morphText ok');
