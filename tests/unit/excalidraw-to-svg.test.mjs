import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { excalidrawToSvg } from '../../scripts/excalidraw-to-png.mjs';

const base = {
  angle: 0, strokeColor: '#1e1e1e', backgroundColor: 'transparent', strokeWidth: 2,
  strokeStyle: 'solid', opacity: 100, roundness: null, isDeleted: false,
};
const rect = { ...base, type: 'rectangle', id: 'r', x: 100, y: 50, width: 200, height: 80, backgroundColor: '#FDAB01', roundness: { type: 3 } };
const text = { ...base, type: 'text', id: 't', x: 0, y: 0, width: 100, height: 20, text: 'A & <B>\nlinha 2', fontSize: 16, fontFamily: 2, textAlign: 'left', lineHeight: 1.25 };
const arrow = { ...base, type: 'arrow', id: 'a', x: 300, y: 90, width: 60, height: 0, points: [[0, 0], [60, 0]], endArrowhead: 'arrow', startArrowhead: null };

test('enquadra todos os elementos com margem de 10 px', () => {
  const { svg, width, height } = excalidrawToSvg({ elements: [rect, text, arrow] });
  assert.equal(width, 380); // de x=0 a x=360, +10 de cada lado
  assert.equal(height, 150); // de y=0 a y=130
  assert.match(svg, /viewBox="-10 -10 380 150"/);
});

test('desenha retângulo arredondado, texto em várias linhas e seta', () => {
  const { svg } = excalidrawToSvg({ elements: [rect, text, arrow] });
  assert.match(svg, /<rect x="100" y="50" width="200" height="80" rx="20" ry="20" fill="#FDAB01"/);
  assert.equal((svg.match(/<tspan /g) ?? []).length, 2);
  assert.match(svg, /<path d="M300 90 L360 90 M/); // linha + ponta
});

test('escapa o texto e ignora elementos apagados', () => {
  const { svg } = excalidrawToSvg({ elements: [text, { ...rect, isDeleted: true }] });
  assert.match(svg, /A &amp; &lt;B&gt;/);
  assert.doesNotMatch(svg, /<B>/);
  assert.doesNotMatch(svg, /#FDAB01/);
});

test('aplica tracejado, opacidade e cor de fundo da cena', () => {
  const { svg } = excalidrawToSvg({
    elements: [{ ...rect, strokeStyle: 'dashed', opacity: 50 }],
    appState: { viewBackgroundColor: '#f0f0f0' },
  });
  assert.match(svg, /stroke-dasharray="8 10"/);
  assert.match(svg, /opacity="0.5"/);
  assert.match(svg, /fill="#f0f0f0"/);
});

test('recusa diagrama vazio e tipo não suportado', () => {
  assert.throws(() => excalidrawToSvg({ elements: [] }), /não tem elementos/);
  assert.throws(() => excalidrawToSvg({ elements: [{ ...rect, type: 'freedraw' }] }), /não suportado/);
});

test('converte o diagrama de arquitetura do projeto sem valores inválidos', () => {
  const scene = JSON.parse(readFileSync(new URL('../../docs/excalidraw/arquitetura.excalidraw', import.meta.url), 'utf8'));
  const { svg } = excalidrawToSvg(scene);
  assert.doesNotMatch(svg, /NaN|undefined/);
  assert.equal((svg.match(/<text /g) ?? []).length, 23);
});

test('recusa campos numéricos e cores com markup injetado', () => {
  const payload = '1"/><script>alert(1)</script>';
  for (const bad of [
    { ...rect, strokeWidth: payload },
    { ...rect, x: payload },
    { ...rect, opacity: '50' },
    { ...rect, roundness: { type: payload } },
    { ...rect, strokeColor: `#000" onload="alert(1)` },
    { ...rect, backgroundColor: 'url(javascript:alert(1))' },
    { ...text, fontSize: payload },
    { ...text, fontFamily: payload },
    { ...arrow, points: [[0, 0], [payload, 0]] },
    { ...rect, width: Infinity },
  ]) {
    assert.throws(() => excalidrawToSvg({ elements: [bad] }), /Campo inválido/, JSON.stringify(bad).slice(0, 80));
  }
  assert.throws(
    () => excalidrawToSvg({ elements: [rect], appState: { viewBackgroundColor: payload } }),
    /Campo inválido/,
  );
});

test('nenhum valor do arquivo chega ao SVG sem validação', () => {
  const { svg } = excalidrawToSvg({
    elements: [{ ...rect, textAlign: payloadAttr(), strokeStyle: payloadAttr(), extra: '<script>' }, { ...text, textAlign: payloadAttr() }],
  });
  assert.doesNotMatch(svg, /<script|onload/);
});

function payloadAttr() {
  return '" onload="alert(1)';
}

test('recusa seta sem pontos e usa fundo transparente quando ausente', () => {
  assert.throws(() => excalidrawToSvg({ elements: [{ ...arrow, points: [] }] }), /Campo inválido "points"/);
  assert.throws(() => excalidrawToSvg({ elements: [{ ...arrow, points: undefined }] }), /Campo inválido "points"/);
  const { backgroundColor, ...semFundo } = rect;
  assert.match(excalidrawToSvg({ elements: [semFundo] }).svg, /<rect x="100"[^>]*fill="none"/);
});
