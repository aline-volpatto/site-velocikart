# Especificação Técnica — Site Velocikart

**Status:** baseline para descoberta; não é autorização de implementação.  
**Prazo-alvo informado:** 24 horas.  
**Regra:** decisões de stack e integrações dependem do diagnóstico do repositório.

## 1. Objetivo do produto

Criar um site institucional responsivo para a marca Velocikart, do segmento de kart indoor, com identidade visual reconhecível, foco em experiência do visitante e caminhos claros para contato/conversão.

O site deve comunicar energia, velocidade, competitividade, diversão, tecnologia e segurança sem parecer um template genérico.

## 2. Fatos confirmados e itens em aberto

### Confirmados
- Marca: Velocikart.
- Segmento: kart indoor.
- Logo oficial fornecido como referência visual.
- Paleta institucional base: amarelo do logo, preto e branco.
- O site deve ter Dark Mode e Light Mode.
- Deve manter o padrão tipográfico institucional; a família exata ainda precisa ser identificada/confirmada.
- Processo de desenvolvimento: issues pequenas, um PR por issue, máximo de cinco commits por PR.
- Ordem sequencial e dependências explícitas.
- Plano apresentado e aprovado antes de cada issue.
- Preview local e aprovação humana antes do PR.
- QA independente após preparação do PR.
- Sem merge, deploy, compra/registro de domínio, DNS ou instalação de dependências sem autorização.

### Não confirmados — não inventar
- Endereço e localização.
- Horários de funcionamento atuais.
- Preços, promoções e pacotes.
- Faixa etária, altura mínima, regras de segurança.
- Formas de pagamento.
- Contatos oficiais e redes sociais.
- Reservas online e integração com agenda.
- Política de privacidade e cookies.
- Domínio final.
- Fonte institucional exata.
- Stack tecnológica final.

## 3. Descoberta obrigatória do repositório

Antes de definir arquitetura:
- Identificar linguagem, framework, runtime e package manager.
- Inspecionar scripts existentes e lockfiles.
- Identificar rotas, páginas, componentes e serviços.
- Identificar padrões de CSS/design tokens.
- Verificar testes, lint, typecheck e build.
- Verificar deploy atual sem acessar produção.
- Mapear dependências existentes e versões.
- Identificar recursos de marca já presentes.

Não executar instalação ou atualização para "corrigir" o projeto durante a descoberta.

## 4. Escopo funcional candidato

O Product Analyst deve confirmar o escopo com a responsável. Candidatos, não requisitos automaticamente aprovados:

- Página inicial com proposta de valor e CTA principal.
- Apresentação da experiência de kart indoor.
- Informações operacionais confirmadas (horários, localização, preços somente após fornecimento/validação).
- Galeria de fotos/vídeos licenciados e aprovados.
- Seção de dúvidas frequentes.
- Contato e links oficiais.
- CTA para contato ou reserva, conforme processo real do negócio.
- Informações de segurança e regras, somente após validação da empresa.
- SEO local, somente com endereço e dados comerciais confirmados.

## 5. Requisitos não funcionais

- Responsividade mobile-first.
- Acessibilidade: meta WCAG 2.2 AA.
- Performance: imagens otimizadas, carregamento eficiente, evitar JS desnecessário.
- SEO técnico: títulos, descrições, canonical quando aplicável, Open Graph, sitemap e robots conforme stack.
- Segurança: validação em fronteiras, segredos fora do cliente, headers adequados e dependências auditadas.
- Manutenibilidade: arquitetura simples, componentes coesos, tipagem e documentação.
- Compatibilidade com navegadores modernos.
- Conteúdo institucional correto e aprovado.

## 6. Arquitetura — critérios

A arquitetura final depende do diagnóstico. Avaliar:
- Renderização estática/SSR/CSR conforme stack e conteúdo.
- Separação de conteúdo e apresentação.
- Componentes de UI e layout.
- Estratégia de formulários.
- Necessidade real de backend.
- Integrações externas apenas se aprovadas.
- Estratégia de imagens e mídia.
- Metadados e SEO.
- Tratamento de erros e logging proporcional.

Não criar backend, banco de dados, autenticação ou CMS sem requisito confirmado.

## 7. Formulários

Qualquer formulário deve:
- Ter labels persistentes e instruções claras.
- Validar required, tipo, formato, tamanho e limites.
- Mostrar erros junto ao campo e em resumo acessível quando necessário.
- Preservar dados válidos após erro.
- Ter estados idle/loading/success/error.
- Prevenir double submit.
- Validar novamente no servidor se houver endpoint.
- Aplicar proteção contra spam proporcional e aprovada.
- Coletar somente dados necessários.
- Ter consentimento e política adequados quando aplicável.
- Nunca expor segredos no navegador.

## 8. Dark Mode / Light Mode

- Tema inicial segue `prefers-color-scheme` quando não houver preferência salva.
- Escolha explícita persiste entre visitas.
- Tokens semânticos centralizados.
- Transição suave, sem flash de tema incorreto.
- Todos os componentes, formulários, menus, cards, modais, estados de erro/sucesso/loading e rodapé devem ser verificados nos dois temas.
- Contraste conforme WCAG 2.2 AA.
- Testar teclado e leitor de tela no controle de tema.
- Não depender apenas de inversão automática de cores.

## 9. SEO e conteúdo

- Conteúdo único e verdadeiro.
- Uma hierarquia H1/H2 coerente.
- Metadata por página.
- Imagens com alt útil.
- Links descritivos.
- Sitemap/robots conforme arquitetura.
- Dados estruturados somente quando os dados reais estiverem confirmados.
- Não inserir avaliações, preços ou horários inventados.

## 10. Testes

Conforme stack existente:
- Unitários para lógica e componentes relevantes.
- Integração para fluxos de formulário/API, se existirem.
- Testes de acessibilidade automatizados se já houver ferramenta/dependência aprovada.
- Testes de navegação e responsividade.
- Testes de tema e persistência.
- Build, lint e typecheck.
- Testes de segurança defensivos e locais.

Não instalar framework de testes sem autorização. Se não houver infraestrutura, apresentar recomendação e aguardar aprovação.

## 11. Definition of Done

Uma issue só é concluída quando:
- Critérios de aceite atendidos.
- Código implementado no escopo.
- Testes executados e resultados reais registrados.
- Segurança revisada.
- Documentação atualizada.
- Uma imagem Excalidraw consolidada por PR, gerada após todos os commits e revisões (`docs/DELIVERY_WORKFLOW.md` › Excalidraw); screenshots reais de antes/depois quando houver mudança visual.
- Preview local fornecido e validado pela responsável.
- PR aberto após validação humana.
- PR tem no máximo cinco commits.
- PR permanece aberto e sem merge.

## 12. Riscos e decisões pendentes

Manter lista atualizada:
- Stack e estrutura existentes.
- Conteúdo oficial.
- Fonte institucional.
- Fotografias e direitos de uso.
- CTA e processo de reserva/contato.
- Domínio e pesquisa de marca.
- Necessidade de backend/CMS.
- Hospedagem e estratégia de deploy.

## 13. Estrutura de arquivos (a partir da VK-004)

Site estático, sem build e sem dependências. HTML, CSS e JS (ES modules) nativos.

```
index.html · privacidade.html · 404.html
assets/
├── css/
│   ├── variables.css      # 1ª linha: @layer reset, tokens, base, layout, components;  único arquivo com HEX/rgb()
│   ├── base.css        # reset, @font-face locais, tipografia, foco, reduced-motion, .visually-hidden
│   ├── layout.css      # contêiner, .section, grade do header, áreas de main e footer (768/1024/1440)
│   └── components/     # primitives.css (VK-004) + um arquivo por componente, com o dono no comentário
├── fonts/              # goldman-700, rajdhani-500/600/700 (woff2, OFL)
└── js/
    ├── business.js     # dados de negócio confirmados (só constantes)
    └── whatsapp.js     # buildWhatsAppLink(text)
```

Regras:
- Todo CSS entra por `<link>` no `<head>`, sem `@import`; `variables.css` vem primeiro.
- Temas: `[data-theme="dark"|"light"]` no `<html>`; sem o atributo, vale o fallback `@media (prefers-color-scheme)` em `:root:not([data-theme])`.
- `components/*.css`: só seletores que começam por classe, só tokens, dentro de `@layer components`.
- Páginas divididas em regiões `<!-- @region VK-0XX nome:start -->` / `:end`, uma por issue, separadas por linha em branco, para PRs paralelos sem conflito. Ordem no `<head>`: `head:core`, `head:csp`, `head:theme`, `head:styles`, `head:seo`. IDs das seções do `index.html`: `#inicio`, `#pista`, `#baterias`, `#lanchonete`, `#empresas`, `#avaliacoes`.
- Testes de contrato: `tests/unit/variables.test.mjs` (valores do DESIGN_SYSTEM.md §3 e §3b, nenhuma cor fora de `variables.css`, `--color-brand-*` só em `variables.css`, nenhuma cor nomeada nos componentes, tudo dentro de `@layer components`, seletores dos componentes) e `tests/unit/skeleton.test.mjs` (regiões, um único `<h1` na região VK-008, IDs, links locais, noindex, estrutura do header, `#avaliacoes` oculta).

### 13.1 Scripts das issues

- Cada issue põe a sua `<script type="module" src="assets/js/…">` **dentro da própria região** no HTML (por exemplo, a VK-006 na região `header:brand-nav`, a VK-012 na região `quote`). Módulos são adiados por padrão: executam depois do parse, na ordem do documento, então a posição no HTML não muda o comportamento. Não há arquivo de entrada comum nem stubs de JS; nenhuma issue edita a região de outra para carregar o seu script.
- Exceção (VK-005): o anti-flash de tema é o arquivo externo **síncrono** `assets/js/theme-init.js`, sem `defer`, `async` nem `type="module"`, referenciado na região `head:theme` (antes dos CSS). Ele só lê a preferência salva e aplica `data-theme` no `<html>`.
- **Nenhum script executável inline** em nenhuma página: nada de `<script>` sem `src` (clássico ou `type="module"`), atributos de evento (`onclick`, `onload`…) ou URLs `javascript:`. Todo código executável fica em arquivo de `assets/js/`.
- **Permitido (VK-015):** blocos de dados `<script type="application/ld+json">` na região `head:seo`, só com dados confirmados de `assets/js/business.js` (conferidos em `tests/unit/seo.test.mjs`). O navegador não executa esse tipo: ele não é script executável e a CSP `script-src` não se aplica a ele. Qualquer outro `type` inline continua proibido.
- Com isso, a CSP da VK-017 fica `script-src 'self'`, sem `'unsafe-inline'` nem hash (ver 13.6).
- A CSP entregue por `<meta http-equiv>` não aplica `frame-ancestors` (nem `report-uri` e `sandbox`). Por isso a VK-017 entrega a CSP por header HTTP, no `_headers` da Netlify (13.6), e a região `head:csp` das páginas fica vazia.
- Teste: `tests/unit/hardening.test.mjs` percorre as três páginas e falha com `<script>` sem `src` cujo `type` não seja `application/ld+json` (ou sem fechamento), com qualquer atributo `on*=`, com `javascript:` (também com entidades HTML, como `&#106;` e `&colon;`, em `href`, `src`, `action` e `formaction`), com `<style>` ou atributo `style=`, `srcdoc`, `<meta http-equiv="refresh">` e com `<iframe>`, `<object>` ou `<embed>` (comentários HTML ignorados).

### 13.2 Header (VK-005 e VK-006)

- O próprio `<header class="site-header">` é a grade (`layout.css`): áreas `brand`, `theme`, `nav` (no mobile, `"brand theme nav"`; a partir de 1024px, `"brand nav theme"`). Não há wrapper `.site-header__bar`.
- A região `header:brand-nav` é o primeiro conteúdo do `<header>`. O skip link da VK-006 (`href="#conteudo"`) é o primeiro elemento dessa região, antes da marca, e é posicionado com `position: absolute` (escondido até receber foco), por isso não ocupa célula.
- Todo filho direto do header precisa ter área ou sair do fluxo, para não cair numa célula implícita da grade:
  - `.site-header__brand`, `.site-header__nav` e `.site-header__theme` já recebem `grid-area` no `layout.css`;
  - o botão do menu mobile fica dentro de `.site-header__nav` (ou, se for filho direto, recebe `grid-area: nav`); o painel do menu aberto é posicionado (absolute/fixed) a partir do header;
  - um wrapper que só agrupa elementos sem caixa própria usa `display: contents`;
  - elementos fora do fluxo (skip link, faixa quadriculada `.site-header__flagstrip`) usam `position: absolute`.
- A faixa quadriculada é markup fixo da VK-004, fora das regiões, no fim do `<header>`; o padding inferior do header soma a altura dela (6px).
- A VK-006 também esconde o item de menu “Avaliações” enquanto `#avaliacoes` estiver oculta (ver 13.4).

### 13.3 Arquivos compartilhados e páginas secundárias

- `assets/css/variables.css` e `tests/contrast-pairs.json` são compartilhados. Uma issue da onda 1 que precise de token ou par de contraste novo pede ao Tech Lead, que consolida as mudanças no fim da onda. Se a issue não puder esperar, ela acrescenta **somente linhas novas, no fim do bloco certo** (`:root`, cada tema e o fallback correspondente; ou o fim do array `pairs`), sem reordenar nem editar linhas existentes, e registra isso na descrição do PR. Todo token de cor novo entra também na tabela §3 ou §3b do `DESIGN_SYSTEM.md` (o teste exige).
- `privacidade.html` e `404.html` hoje só têm as regiões do `<head>` e a região `body` da VK-014. Depois que a onda 1 for aprovada (VK-005, VK-006 e VK-007), a VK-014 replica nelas o markup final de header (skip link, marca, navegação, seletor de tema, faixa) e footer do `index.html`, e o teste de regiões dessas páginas é atualizado na mesma issue.
- Texto longo (o aviso de privacidade da VK-014) usa `--font-body` (system-ui), como na v3. O `body` com Rajdhani (`--font-sub`) vale para a interface: navegação, rótulos, textos curtos.

### 13.4 Decisões de conteúdo já registradas

- `#avaliacoes` fica com o atributo `hidden` enquanto não houver link oficial de avaliação no Google (decisão da responsável). A VK-013 só remove o `hidden` quando o link for confirmado.

### 13.5 Riscos

- ~~`404.html` com caminhos relativos quebrava em URLs aninhadas~~ → resolvido na VK-017 (ver 13.6). O site é publicado na raiz do domínio (Netlify), então a 404 usa caminhos a partir da raiz, sem `<base>`.

### 13.6 Publicação na Netlify: headers e 404 (VK-017)

**`_headers` (raiz do repositório, formato da Netlify).** Um único bloco `/*`, que vale para todas as respostas, inclusive a 404. Cada header é explicado em comentário no próprio arquivo.

CSP final (uma linha):

```
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; manifest-src 'self'; form-action 'none'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; worker-src 'none'; require-trusted-types-for 'script'; trusted-types 'none'
```

- Tudo fechado por padrão; cada diretiva libera só o próprio domínio, e só o que o site usa: módulos e `theme-init.js` (`script-src`), os `<link>` de `assets/css` (`style-src`), logos e ícones PNG (`img-src`, sem `data:`), as fontes locais (`font-src`) e o `site.webmanifest` (`manifest-src`). `connect-src` fica fechado pelo `default-src`: o site não faz `fetch`.
- `style-src 'self'` sem `'unsafe-inline'`: nenhuma página tem `<style>` nem atributo `style=`. Mudar estilo por CSSOM no JS (`element.style.prop = …`, como em `theme-init.js`) não é afetado pela CSP. Não usar `setAttribute('style', …)` nem `<style>` injetado: são bloqueados.
- `form-action 'none'`: o formulário de orçamento nunca é enviado; o JS monta o link do WhatsApp e cancela o envio.
- `base-uri 'none'`, `object-src 'none'` e `worker-src 'none'`: o site não usa `<base>`, plugins nem workers.
- **Trusted Types** (`require-trusted-types-for 'script'; trusted-types 'none'`): as APIs que transformam texto em HTML ou script (`innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, texto em `<script>`) lançam exceção, e nenhuma política pode ser criada. O JS do site só usa `textContent`, `createElement` e atributos; código novo deve seguir assim. Conferido no e2e em todos os fluxos (menu, tema, bandeira, formulário com erros e modal), sem violação.
- Links para WhatsApp, Instagram, Maps, GitHub e portfólio são navegação e não passam pela CSP.
- Outros headers: `X-Content-Type-Options: nosniff`; `Referrer-Policy: no-referrer`; `Cross-Origin-Opener-Policy: same-origin` (CORP fica de fora: o site não serve recursos para terceiros); `Permissions-Policy` desligando `accelerometer`, `camera`, `geolocation`, `gyroscope`, `magnetometer`, `microphone`, `payment`, `usb` e `browsing-topics` (sem `interest-cohort`: o FLoC foi descontinuado e substituído pelo Topics, `browsing-topics`); `Strict-Transport-Security: max-age=31536000`, sem `includeSubDomains` e sem `preload` enquanto o domínio não for definido.
- **Cache:** nenhum `Cache-Control` no `_headers`. HTML, CSS e JS não têm versão no nome; o padrão da Netlify (revalidar a cada visita) evita misturar módulos de versões diferentes. As fontes também ficam no padrão: cache longo só faria sentido com nome versionado, e o ganho é pequeno para quatro arquivos.
- Testes: `tests/unit/headers.test.mjs` (sintaxe e valores) e `tests/e2e/csp.test.mjs` (o servidor de teste aplica o bloco `/*`; as três páginas abrem sem violação de CSP e sem erro no console; inclui um fluxo em 360×740 com menu, tema por clique e teclado, reduced-motion e formulário com erros e modal; controles provam que script inline, `style=` e `innerHTML` injetados são bloqueados). `tests/e2e/not-found.test.mjs` também exige zero violações em `/a/b/c`. Uma regra nova de CSP exige atualizar os dois.

**404 em endereços aninhados.**
- A Netlify devolve o `404.html` da raiz, com status 404, para qualquer caminho inexistente (`/a/b/c`). Por isso, na `404.html`, todo caminho local começa na raiz: `/assets/…`, `/site.webmanifest`, `/index.html#secao`, `/privacidade.html`. A âncora do skip link (`#conteudo`) continua relativa.
- Header, seletor de tema e footer da 404 são os do `index.html` com o prefixo `/`; os testes que os comparam tiram a `/` inicial antes (`tests/unit/root-paths.mjs`), e `tests/unit/hardening.test.mjs` exige que nenhum caminho local da 404 seja relativo.
- `index.html` e `privacidade.html` continuam com caminhos relativos: são servidas sempre do próprio endereço, na raiz.
- O servidor de teste (`tests/e2e/static-server.mjs`) imita a Netlify: caminho inexistente → `404.html` com status 404. `tests/e2e/not-found.test.mjs` abre `/a/b/c`, `/pista/` e `/assets/nao-existe.css` e confere CSS, fontes, scripts, header, footer, tema e os links para `/index.html`.
