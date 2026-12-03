// Seção ativa do menu (VK-006): escolha pura, sem DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickActiveIndex } from '../../assets/js/nav.js';

const rects = [
  { top: -900, bottom: -100 }, // inicio (já passou)
  { top: -100, bottom: 500 }, // pista (contém a linha 200)
  { top: 500, bottom: 1200 }, // baterias
];

test('pickActiveIndex: a seção que contém a linha de leitura', () => {
  assert.equal(pickActiveIndex(rects, 200), 1);
  assert.equal(pickActiveIndex(rects, 600), 2);
});

test('pickActiveIndex: sem seção contendo a linha, vale a última que já passou dela', () => {
  const gaps = [{ top: -500, bottom: -400 }, { top: 0, bottom: 0 }, { top: 900, bottom: 1000 }];
  assert.equal(pickActiveIndex(gaps, 200), 1);
});

test('pickActiveIndex: antes da primeira seção, vale a primeira', () => {
  assert.equal(pickActiveIndex([{ top: 300, bottom: 600 }, { top: 600, bottom: 900 }], 100), 0);
});

test('pickActiveIndex: no fim da página, vale a última', () => {
  assert.equal(pickActiveIndex(rects, 200, true), 2);
});

test('pickActiveIndex: sem seções, -1', () => {
  assert.equal(pickActiveIndex([], 200), -1);
});
