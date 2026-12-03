// Rasterizador do logo oficial (JavaScript for Automation, nativo do macOS).
// Chamado por scripts/brand-assets.sh; não rode direto.
//
// Uso: osascript -l JavaScript brand-render.js <pdf> <saída> <largura-pt> <altura-pt> <fundo>
//   <largura-pt> <altura-pt>: tamanho exato da página, medido por
//   scripts/pdf-box.mjs (implementação única, também usada nos testes).
//   <fundo>: black | white (fundo dos ícones e da og-image; padrão black).
//
// Regra de segurança: este script só usa AppKit/Foundation em processo.
// NÃO usar Application(), doShellScript nem NSTask: ele roda dentro do
// sandbox, sem Apple Events, sem rede e sem entrada externa além do PDF
// oficial do repositório e dos argumentos acima.
//
// O PDF vetorial é desenhado uma vez em alta resolução (MASTER_HEIGHT px)
// num bitmap sRGB e cada ativo é obtido por reduções sucessivas de no máximo
// 2×, o que evita serrilhado na redução grande. A interpolação é a bilinear
// (NSImageInterpolationLow): num passo de 2× ela é uma média de caixa 2×2 e
// nunca gera cor fora da mistura amarelo/preto/fundo. A "High" (Lanczos)
// produz halo de sobre-oscilação, até G=193 no lugar do 171 oficial.
// O desenho e a cor do logo não são alterados: ele só é escalado e, nos
// ícones, centralizado sobre um fundo.
ObjC.import('Foundation');
ObjC.import('AppKit');

const MASTER_HEIGHT = 4096;
const INTERPOLATION = 2; // NSImageInterpolationLow (bilinear)
const PNG = 4; // NSBitmapImageFileTypePNG

// Fundo dos ícones e da og-image (DESIGN_SYSTEM.md §6): preto, por decisão
// da responsável em 03/12/2026 (a borda externa amarela contorna o logo com
// 11:1). O branco existe só para amostra (BACKGROUND=white no brand-assets.sh).
const DEFAULT_BACKGROUND = 'black';
const BACKGROUNDS = { black: [0, 0, 0], white: [1, 1, 1] };

// Logos: altura nominal; o @2x é exatamente o dobro do 1x (`scale: 2`).
// Ícones e og-image: `fill` é a fração do lado do quadrado (ou da altura da
// og-image) ocupada pela maior dimensão do logo. O restante é respiro.
const OUTPUTS = [
  { file: 'logo-40.png', logoHeight: 40, scale: 1 },
  { file: 'logo-40@2x.png', logoHeight: 40, scale: 2 },
  { file: 'logo-54.png', logoHeight: 54, scale: 1 },
  { file: 'logo-54@2x.png', logoHeight: 54, scale: 2 },
  { file: 'favicon-32.png', square: 32, fill: 0.94 },
  { file: 'apple-touch-icon.png', square: 180, fill: 0.8 },
  { file: 'icon-192.png', square: 192, fill: 0.8 },
  { file: 'icon-512.png', square: 512, fill: 0.8 },
  { file: 'og-image.png', width: 1200, height: 630, fill: 0.7 },
];

function newBitmap(width, height) {
  const rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel(
    null, width, height, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0,
  );
  // Marca o bitmap como sRGB sem converter valores: o DeviceRGB do PDF
  // (#FDAB01) chega intacto ao PNG.
  return rep.bitmapImageRepByRetaggingWithColorSpace($.NSColorSpace.sRGBColorSpace);
}

// Desenha em `rep`; `draw` roda com o contexto do bitmap ativo.
function paint(rep, draw) {
  const ctx = $.NSGraphicsContext.graphicsContextWithBitmapImageRep(rep);
  $.NSGraphicsContext.saveGraphicsState;
  $.NSGraphicsContext.setCurrentContext(ctx);
  ctx.imageInterpolation = INTERPOLATION;
  draw();
  ctx.flushGraphics;
  $.NSGraphicsContext.restoreGraphicsState;
  return rep;
}

const rect = (x, y, w, h) => $.NSMakeRect(x, y, w, h);

// Reduz em passos de até 2× até chegar a width × height.
function downscale(rep, width, height) {
  let current = rep;
  let w = Number(rep.pixelsWide);
  let h = Number(rep.pixelsHigh);
  while (w > width || h > height) {
    const nextW = Math.max(width, Math.round(w / 2));
    const nextH = Math.max(height, Math.round(h / 2));
    const source = current;
    current = paint(newBitmap(nextW, nextH), () => {
      source.drawInRectFromRectOperationFractionRespectFlippedHints(
        rect(0, 0, nextW, nextH), rect(0, 0, w, h), $.NSCompositingOperationCopy, 1, false, $(),
      );
    });
    w = nextW;
    h = nextH;
  }
  return current;
}

function writePng(rep, path) {
  const data = rep.representationUsingTypeProperties(PNG, $());
  // Gravação não atômica: a atômica usa temporário fora do sandbox. A
  // atomicidade do conjunto fica com o brand-assets.sh (pasta temporária).
  if (!data.writeToFileAtomically(path, false)) throw new Error(`Falha ao gravar ${path}`);
}

function run(argv) {
  const [pdfPath, outDir, widthArg, heightArg, backgroundName = DEFAULT_BACKGROUND] = argv;
  const pageW = Number(widthArg);
  const pageH = Number(heightArg);
  if (!(pageW > 0 && pageH > 0)) throw new Error(`Tamanho de página inválido: ${widthArg} × ${heightArg}`);
  const background = BACKGROUNDS[backgroundName];
  if (!background) throw new Error(`Fundo inválido: ${backgroundName} (use black ou white)`);

  const pdf = $.NSPDFImageRep.imageRepWithData($.NSData.dataWithContentsOfFile(pdfPath));
  if (!pdf || pdf.isNil()) throw new Error(`PDF ilegível: ${pdfPath}`);
  const ratio = pageW / pageH;

  const masterW = Math.round(MASTER_HEIGHT * ratio);
  const master = paint(newBitmap(masterW, MASTER_HEIGHT), () => {
    pdf.drawInRect(rect(0, 0, masterW, MASTER_HEIGHT));
  });

  // Largura arredondada na escala 1x e multiplicada pelo fator, para o @2x
  // ser exatamente o dobro do 1x (ex.: 43 × 40 → 86 × 80, ainda a ±1 px da
  // proporção do PDF).
  const logoAt = (height, scale = 1) => {
    const h = Math.round(height);
    return downscale(master, Math.round(h * ratio) * scale, h * scale);
  };

  for (const out of OUTPUTS) {
    let rep;
    if (out.logoHeight) {
      rep = logoAt(out.logoHeight, out.scale);
    } else {
      const width = out.square || out.width;
      const height = out.square || out.height;
      // No quadrado a maior dimensão do logo é a largura (ratio > 1); na
      // og-image, que é horizontal, o limite é a altura.
      const logoH = out.square ? (width * out.fill) / ratio : height * out.fill;
      const logo = logoAt(logoH);
      const lw = Number(logo.pixelsWide);
      const lh = Number(logo.pixelsHigh);
      rep = paint(newBitmap(width, height), () => {
        $.NSColor.colorWithSRGBRedGreenBlueAlpha(background[0], background[1], background[2], 1).setFill;
        $.NSRectFill(rect(0, 0, width, height));
        logo.drawInRectFromRectOperationFractionRespectFlippedHints(
          rect(Math.floor((width - lw) / 2), Math.floor((height - lh) / 2), lw, lh),
          rect(0, 0, lw, lh), $.NSCompositingOperationSourceOver, 1, false, $(),
        );
      });
    }
    writePng(rep, `${outDir}/${out.file}`);
  }
  return `PDF ${pageW.toFixed(4)} × ${pageH.toFixed(4)} pt; proporção ${ratio.toFixed(4)}:1; fundo ${backgroundName}; ${OUTPUTS.length} arquivos`;
}
