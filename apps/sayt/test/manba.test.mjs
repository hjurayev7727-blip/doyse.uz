import { test } from 'node:test';
import assert from 'node:assert/strict';
import { manbaAjrat } from '../src/core/manba.js';

test('manba: o‘/g‘ tutuq belgisi saqlanadi, qo‘shtirnoq olinadi', () => {
  const [t, m] = manbaAjrat(
    'Senatning MUTLAQ vakolatlari?\n1) a\n2) b\n(“O‘zbekiston Respublikasi Oliy Majlisining Senati to‘g‘risida”gi Konstitutsiyaviy qonunining 9-moddasi)',
  );
  assert.equal(t, 'Senatning MUTLAQ vakolatlari?\n1) a\n2) b');
  assert.equal(m, 'O‘zbekiston Respublikasi Oliy Majlisining Senati to‘g‘risidagi Konstitutsiyaviy qonunining 9-moddasi');
});
