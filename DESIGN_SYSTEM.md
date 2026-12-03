# Velocikart — Design System

> **Status:** proposta v3 **aprovada** pela Aline em 02/12/2026 (paleta, Goldman + Rajdhani, visual limpo, bandeira ondulando, faixa do header parada). Implementação ainda não iniciada.
> Referência visual: `propostas/proposta-temas.html` (Dark e Light lado a lado).
> Regras de governança da marca (logo, proibições, checklist): `docs/BRAND_AND_DESIGN_SYSTEM.md`. Este arquivo guarda os **valores aprovados**.

## 1. Fonte da identidade

| Arquivo | O que forneceu |
|---|---|
| `brand/velocikart-logo-oficial.pdf` (cópia de `Downloads/Velocikart_Final (3).pdf`, CorelDRAW 2022) | Logo oficial em vetor e cores de preenchimento |
| `Downloads/Outdoor Velocikart.cdr` → `color/docPalette.xml` | Paleta do documento (confirma o amarelo) e fontes usadas |

## 2. Paleta oficial (extraída, não inventada)

| Token | HEX | RGB | Origem |
|---|---|---|---|
| `--color-brand-yellow` | **#FDAB01** | 253, 171, 1 | Operador `0.9922 0.6706 0.0039 scn` (DeviceRGB) no PDF do logo; `R253 G171 B1` na paleta do .cdr |
| `--color-brand-black` | **#000000** | 0, 0, 0 | `0 0 0 scn` no PDF; `CMYK 0,0,0,100` (“Preto”) no .cdr |
| `--color-brand-white` | **#FFFFFF** | 255, 255, 255 | — |

Observação: a paleta do outdoor também contém `R11 G12 B13` (#0B0C0D), um quase-preto usado num fundo de foto. Ele **não** entra como cor institucional; o logo usa preto puro.

### Cinzas funcionais (não são identidade)
Usados só para superfícies, bordas, texto secundário e estado desabilitado.

| Valor | Uso |
|---|---|
| #141414 / #1F1F1F | Superfícies no Dark |
| #F5F5F5 | Superfície no Light |
| #333333 / #D9D9D9 | Divisórias decorativas (Dark / Light) |
| #8A8A8A / #6B6B6B | Bordas de campos e controles (Dark / Light), ≥ 3:1 |
| #B3B3B3 / #4D4D4D | Texto secundário (Dark / Light), ≥ 7:1 |

## 3. Tokens semânticos por tema

| Token | Dark | Light |
|---|---|---|
| `--color-background` | #000000 | #FFFFFF |
| `--color-surface` | #141414 | #F5F5F5 |
| `--color-surface-raised` | #1F1F1F | #FFFFFF |
| `--color-text-primary` | #FFFFFF | #000000 |
| `--color-text-secondary` | #B3B3B3 | #4D4D4D |
| `--color-text-accent` | #FDAB01 | #000000 |
| `--color-border` | #333333 | #D9D9D9 |
| `--color-border-strong` | #8A8A8A | #6B6B6B |
| `--color-primary-action` | #FDAB01 | #FDAB01 |
| `--color-on-primary-action` | #000000 | #000000 |
| `--color-focus-ring` | #FDAB01 | #000000 |

Os componentes só leem tokens semânticos. Nenhum HEX fica dentro de componente.

## 3b. Tokens complementares (derivados da v3)

Tokens semânticos extras de `assets/css/variables.css`, tirados da proposta v3. Os do footer e da faixa quadriculada ficam no `:root` e não mudam com o tema. O teste `tests/unit/variables.test.mjs` confere esta tabela contra o CSS.

| Token | Dark | Light |
|---|---|---|
| `--color-accent-mark` | #FDAB01 | #000000 |
| `--color-highlight-mark` | transparent | #FDAB01 |
| `--color-primary-action-hover-bg` | #FFFFFF | #000000 |
| `--color-primary-action-hover-fg` | #000000 | #FDAB01 |
| `--color-primary-action-border` | transparent | #000000 |
| `--color-scrim` | rgb(0 0 0 / 0.55) | rgb(0 0 0 / 0.25) |
| `--flag-rgb` | 255, 255, 255 | 0, 0, 0 |
| `--flag-alpha` | 0.10 | 0.08 |
| `--color-footer-bg` | #000000 | #000000 |
| `--color-footer-text` | #FFFFFF | #FFFFFF |
| `--color-footer-text-secondary` | #B3B3B3 | #B3B3B3 |
| `--color-footer-link` | #FDAB01 | #FDAB01 |
| `--color-flagstrip-fill` | #FDAB01 | #FDAB01 |
| `--color-flagstrip-check` | #000000 | #000000 |

Uso:
- `--color-accent-mark`: marcadores e sublinhados de destaque (amarelo no Dark; preto no Light, porque amarelo sobre branco não passa de 1,91:1).
- `--color-highlight-mark`: fundo amarelo atrás de texto preto no Light; transparente no Dark.
- `--color-primary-action-hover-*` e `--color-primary-action-border`: estado hover do botão primário e o contorno preto que acompanha o amarelo no Light.
- `--color-scrim`: véu atrás do modal.
- `--flag-rgb` e `--flag-alpha`: quadrados da bandeira ondulando no hero. O canvas da VK-008 (`assets/js/flag.js`) lê os dois com `getComputedStyle` e monta a cor no formato `#rrggbbaa` (`toCanvasColor`), não `rgba(...)` (a v3 usava `rgba(...)`). O canal alfa do `#rrggbbaa` leva o esmaecimento em direção ao texto (paradas do gradiente); a opacidade de `--flag-alpha`, multiplicada pelas dobras de luz, entra por `globalAlpha`.
- `--color-footer-*`: footer fixo preto com texto branco nos dois temas.
- `--color-flagstrip-*`: faixa quadriculada do header, amarelo e preto nos dois temas.

## 4. Regras de contraste (WCAG 2.1)

| Par | Razão | Regra |
|---|---|---|
| Amarelo × preto | 11,0:1 | Livre nos dois sentidos |
| Amarelo × branco | **1,91:1** | **Nunca** usar amarelo como texto, ícone ou borda única sobre branco. No Light, o amarelo aparece só como preenchimento (botão, marcador, faixa, selo) atrás de texto preto ou junto de um contorno preto. |
| #B3B3B3 × preto | 10,0:1 | Texto secundário no Dark |
| #4D4D4D × branco | 8,5:1 | Texto secundário no Light |

## 5. Estados

A paleta tem três cores, então os estados **não dependem de cor**:
- **Erro:** ícone ✕, prefixo “Erro:”, borda tracejada de 2px na cor do texto e `aria-invalid` / `role="alert"`.
- **Sucesso:** ícone ✓, prefixo “Pronto:”, borda sólida (amarela no Dark; preta com faixa amarela no Light) e `role="status"`.
- **Carregando:** spinner (arco amarelo no Dark, preto no Light) com texto; sem animação quando o sistema pede `prefers-reduced-motion`.
- **Desabilitado:** superfície e borda cinzas, texto #8A8A8A / #6B6B6B.
- **Foco:** contorno de 2px com `offset` 2px em `--color-focus-ring`.

**A decidir (Aline):** liberar ou não um vermelho funcional só para erros.

## 6. Logo
- Usar apenas o arquivo oficial, sem redesenhar, recortar, inclinar ou recolorir. Manter a proporção (largura ≈ 1,064 × altura).
- Uma única versão serve aos dois temas: a borda externa amarela isola o triângulo tanto no fundo preto quanto no branco.
- Na implementação vale o PNG 1x/2x gerado do PDF vetorial (abaixo); o PNG de `brand/` é só para a proposta. O SVG extraído do PDF é opcional e fica para depois.

### Ativos gerados (VK-003)
Gerados do vetor oficial `brand/velocikart-logo-oficial.pdf` (CropBox 894,8986 × 840,7345 pt, proporção medida **1,0644:1**) com:

```sh
bash scripts/brand-assets.sh
```

O script usa só ferramentas nativas do macOS (`osascript -l JavaScript` com AppKit) e o Node do projeto: `scripts/pdf-box.mjs` lê o tamanho exato da página, `scripts/brand-render.js` desenha o PDF a 4096 px de altura em sRGB e reduz em passos de 2× com filtro bilinear (sem halo de cor), e `scripts/png-tools.mjs` valida cada PNG e remove todos os metadados (ficam só IHDR, sRGB, IDAT e IEND). Tudo é gerado numa pasta temporária e só vai para `assets/img/` se todas as etapas passarem. A saída é idêntica byte a byte a cada execução. Não editar os PNGs à mão: regerar.

| Arquivo (`assets/img/`) | Tamanho (px) | Fundo | Uso |
|---|---|---|---|
| `logo-40.png` / `logo-40@2x.png` | 43 × 40 / 86 × 80 | transparente | Header (v3: `.bar img`, 40 px de altura) |
| `logo-54.png` / `logo-54@2x.png` | 57 × 54 / 114 × 108 | transparente | Footer (v3: `footer img`, 54 px de altura) |
| `favicon-32.png` | 32 × 32 | preto | Favicon (logo a 94% da largura) |
| `apple-touch-icon.png` | 180 × 180 | preto | Ícone do iOS (logo a 80%) |
| `icon-192.png` / `icon-512.png` | 192 × 192 / 512 × 512 | preto | Manifest (logo a 80%) |
| `og-image.png` | 1200 × 630 | preto | Open Graph; logo centralizado a 70% da altura, sem texto |

- Fundo dos ícones e da og-image: **preto** (`#000000`, cor oficial), por decisão da responsável em 03/12/2026. A borda externa amarela contorna o logo com contraste de 11:1 sobre o preto, e nenhuma parte se perde: a medição no raster mestre mostrou que nenhum pixel preto do desenho encosta na área transparente, porque a borda amarela isola tudo. A versão com fundo branco existe só como amostra, sem tocar `assets/img/`: `BACKGROUND=white OUT_DIR="$TMPDIR/amostra" bash scripts/brand-assets.sh` (não versionar).
- O `<head>` com favicons, manifest e Open Graph entra na VK-015.
- O @2x é exatamente o dobro do 1x; a largura continua a menos de 1 px da proporção do PDF.

## 7. Tipografia (em revisão)
- O lettering “VELOCIKART” do logo é desenhado em vetor e não corresponde a nenhuma fonte. Ele nunca é recriado com texto.
- A Aline achou a Helvetica distante demais da marca (feedback de 02/12/2026). Comparação em `propostas/comparacao-fontes.png`.
- **Títulos (display):** Goldman Bold, caixa alta, sem inclinação. A Aline manteve a fonte na v3.
- **Subtítulos, rótulos, menu e textos de apoio:** Rajdhani 500/600, quadrada como a Goldman e o lettering do logo (`propostas/comparacao-subtitulos.png`).
- **Campos de formulário:** `system-ui`, para melhor leitura.
- Goldman e Rajdhani têm licença OFL e ficam hospedadas no projeto em woff2. Aprovadas em 02/12/2026; instalar na implementação.

## 7b. Movimento e grafismos (v3)
- Visual limpo: sem faixas diagonais, sem inclinação, sem caixas em volta de listas. Seções separadas por linhas finas (`--color-border`) e mais espaço.
- Header: faixa quadriculada amarela **parada**, com 6px de altura.
- Hero: bandeira quadriculada ondulando em canvas, **só na metade direita**, com `--flag-rgb`/`--flag-alpha` (branco 10% no Dark, preto 8% no Light) e esmaecendo em direção ao texto. A animação pausa fora da tela e fica estática com `prefers-reduced-motion: reduce`.

## 8. Seletor de tema (especificação)
- Grupo de dois botões (lua / sol) no cabeçalho, com `aria-pressed` e `aria-label` em cada um, navegável por Tab e acionável com Enter e Espaço.
- Preferência salva em `localStorage` (`velocikart-theme`). Sem escolha salva, segue `prefers-color-scheme` e acompanha mudanças do sistema.
- Um script inline e bloqueante no `<head>` aplica `data-theme` antes da primeira pintura, para evitar flash. Também declara `color-scheme`.
- Transição de cor de 200ms, desativada com `prefers-reduced-motion`.
