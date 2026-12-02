// Rasterizador do logo oficial (JavaScript for Automation, nativo do macOS).
// Chamado por scripts/brand-assets.sh; não rode direto.
//
// Uso: osascript -l JavaScript brand-render.js <pdf> <pasta-de-saída>
//
// O PDF vetorial é desenhado uma vez em alta resolução (MASTER_HEIGHT px)
// num bitmap sRGB e cada ativo é obtido por reduções sucessivas de no máximo
// 2×, o que evita serrilhado na redução grande. A interpolação é a bilinear
// (NSImageInterpolationLow): num passo de 2× ela é uma média de caixa 2×2 e
// nunca gera cor fora da mistura amarelo/preto/fundo. A "High" (Lanczos)
// produz halo de sobre-oscilação, até G=193 no lugar do 171 oficial.
// O desenho, a cor e a proporção do logo não são alterados: ele só é
// escalado de forma uniforme e, nos ícones, centralizado sobre um fundo.
ObjC.import('Foundation');
ObjC.import('AppKit');

const MASTER_HEIGHT = 4096;
const INTERPOLATION = 2; // NSImageInterpolationLow (bilinear)
const PNG = 4; // NSBitmapImageFileTypePNG

// Fundo dos ícones e da og-image: branco da marca (ver DESIGN_SYSTEM.md §6).
const BACKGROUND = [1, 1, 1];

// `fill` é a fração do lado do quadrado (ou da altura da og-image) ocupada
// pela maior dimensão do logo. O restante é área de respiro.
const OUTPUTS = [
  { file: 'logo-40.png', logoHeight: 40 },
  { file: 'logo-40@2x.png', logoHeight: 80 },
  { file: 'logo-54.png', logoHeight: 54 },
  { file: 'logo-54@2x.png', logoHeight: 108 },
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

// Desenha em `rep`; `draw` recebe o contexto já ativo.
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

// NSPDFImageRep.bounds arredonda para pontos inteiros (895 × 841), o que
// mudaria a proporção em 0,02%. A medida exata vem do CropBox do PDF
// (ou do MediaBox, se não houver CropBox).
function pageSize(data) {
  const text = $.NSString.alloc.initWithDataEncoding(data, $.NSISOLatin1StringEncoding).js;
  const box = /\/CropBox\s*\[([^\]]+)\]/.exec(text) || /\/MediaBox\s*\[([^\]]+)\]/.exec(text);
  if (!box) throw new Error('PDF sem CropBox/MediaBox legível');
  const [x0, y0, x1, y1] = box[1].trim().split(/\s+/).map(Number);
  if ([x0, y0, x1, y1].some((n) => !Number.isFinite(n))) throw new Error(`Caixa inválida: ${box[1]}`);
  return { width: x1 - x0, height: y1 - y0 };
}

function writePng(rep, path) {
  const data = rep.representationUsingTypeProperties(PNG, $());
  if (!data.writeToFileAtomically(path, false)) throw new Error(`Falha ao gravar ${path}`);
}

function run(argv) {
  const [pdfPath, outDir] = argv;
  const data = $.NSData.dataWithContentsOfFile(pdfPath);
  const pdf = $.NSPDFImageRep.imageRepWithData(data);
  if (!pdf || pdf.isNil()) throw new Error(`PDF ilegível: ${pdfPath}`);
  const { width: pageW, height: pageH } = pageSize(data);
  const ratio = pageW / pageH;

  const masterW = Math.round(MASTER_HEIGHT * ratio);
  const master = paint(newBitmap(masterW, MASTER_HEIGHT), () => {
    pdf.drawInRect(rect(0, 0, masterW, MASTER_HEIGHT));
  });

  const logoAt = (height) => {
    const h = Math.round(height);
    return downscale(master, Math.round(h * ratio), h);
  };

  for (const out of OUTPUTS) {
    let rep;
    if (out.logoHeight) {
      rep = logoAt(out.logoHeight);
    } else {
      const width = out.square || out.width;
      const height = out.square || out.height;
      // A maior dimensão do logo é a largura (ratio > 1) no quadrado; na
      // og-image, que é horizontal, o limite é a altura.
      const logoH = out.square ? (width * out.fill) / ratio : height * out.fill;
      const logo = logoAt(logoH);
      const lw = Number(logo.pixelsWide);
      const lh = Number(logo.pixelsHigh);
      rep = paint(newBitmap(width, height), () => {
        $.NSColor.colorWithSRGBRedGreenBlueAlpha(BACKGROUND[0], BACKGROUND[1], BACKGROUND[2], 1).setFill;
        $.NSRectFill(rect(0, 0, width, height));
        logo.drawInRectFromRectOperationFractionRespectFlippedHints(
          rect(Math.floor((width - lw) / 2), Math.floor((height - lh) / 2), lw, lh),
          rect(0, 0, lw, lh), $.NSCompositingOperationSourceOver, 1, false, $(),
        );
      });
    }
    writePng(rep, `${outDir}/${out.file}`);
  }
  return `PDF ${pageW.toFixed(4)} × ${pageH.toFixed(4)} pt; proporção ${ratio.toFixed(4)}:1; ${OUTPUTS.length} arquivos em ${outDir}`;
}
