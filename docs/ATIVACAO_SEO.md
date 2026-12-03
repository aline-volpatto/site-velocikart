# Ativação do SEO (VK-015)

O SEO do site está pronto, com a **indexação desligada**. Ela só é ligada na publicação (VK-018), depois que a proprietária confirmar os dados e o domínio definitivo existir. Este documento diz o que já está feito, o que depende do domínio e como ligar.

## Estado atual (interruptor desligado)

| Item | Onde | Estado |
|---|---|---|
| `<meta name="robots" content="noindex, nofollow">` | região `head:seo` das 3 páginas | ativo (desliga a indexação) |
| `title` e `description` únicos | região `head:seo` das 3 páginas | prontos |
| Open Graph sem domínio (`og:type`, `og:site_name`, `og:locale`, `og:title`, `og:description`) | `index.html`, `privacidade.html` | prontos (a 404 não tem) |
| Favicon 32 px, `apple-touch-icon` 180 px | região `head:seo` das 3 páginas | prontos (ativos da VK-003) |
| `site.webmanifest` (ícones 192 e 512) | raiz | pronto |
| `robots.txt` (`Allow: /`) | raiz | pronto, **sem** a linha `Sitemap:` |
| JSON-LD `SportsActivityLocation` | `index.html` | pronto, só com dados de `assets/js/business.js` |
| `canonical`, `og:url`, `og:image`, `twitter:card` e `twitter:image`, `sitemap.xml` | — | **pendentes: exigem o domínio** |

### Por que o `robots.txt` libera tudo
O buscador só lê o `noindex` de uma página que ele pode rastrear. Se o `robots.txt` bloqueasse o site (`Disallow: /`), a URL ainda poderia aparecer no Google (sem descrição), porque o `noindex` nunca seria lido. Por isso, enquanto o interruptor estiver desligado, o rastreamento fica liberado e o `noindex` faz o bloqueio.

### Por que não há URL absoluta
`canonical`, `og:url`, `og:image`, `twitter:image` e o `sitemap.xml` precisam de URL absoluta (`https://dominio/...`). O `twitter:card` (`summary_large_image`) não exige URL, mas depende da `twitter:image`, por isso entra junto. O domínio ainda não foi definido, e nenhum domínio é inventado (o teste `tests/unit/seo.test.mjs` reprova qualquer URL absoluta fora de `schema.org` e do Instagram oficial).

### Decisões
- **JSON-LD e CSP:** o bloco `<script type="application/ld+json">` é dado, não script: o navegador não o executa, e a CSP planejada (`script-src 'self'`, sem `'unsafe-inline'` nem hash, TECHNICAL_SPEC §13.1) não o bloqueia. O teste `tests/e2e/seo.test.mjs` serve o `index.html` real com essa CSP em cabeçalho e confirma zero violações; um script inline de controle é bloqueado no mesmo teste. O bloco não tem `<` nem `>`, então não fecha o `<script>` antes da hora.
- **Dados do JSON-LD:** nome, telefone (`WHATSAPP.international`), endereço (`ADDRESS`, bairro no `streetAddress`), horário (`OPENING_HOURS_SCHEMA`) e `sameAs` com o Instagram (`INSTAGRAM.handle`). Sem `aggregateRating`, avaliações, preço, `url`, `image`, `logo`, `geo` e CEP (não confirmados ou dependentes do domínio).
- **Manifest sem `theme_color` e `background_color`:** as duas exigem cor literal, e cor literal só existe em `assets/css/variables.css`. Sem elas o manifest continua válido (o Chrome o lê sem erros). `display: browser`: é um site institucional, não um app.
- **404:** sem Open Graph e sem JSON-LD, e o `noindex` fica **para sempre**, mesmo depois da ativação.
- **og:type** `website` nas duas páginas compartilháveis.

## Como ligar (VK-018, com o domínio definido)

Substitua `https://DOMINIO` pelo domínio real, com `https` e sem barra no fim. Faça tudo no mesmo PR.

1. **`index.html` e `privacidade.html`**, região `head:seo`:
   - remover `<meta name="robots" content="noindex, nofollow">`;
   - acrescentar:
     ```html
     <link rel="canonical" href="https://DOMINIO/">            <!-- privacidade: https://DOMINIO/privacidade.html -->
     <meta property="og:url" content="https://DOMINIO/">       <!-- idem -->
     <meta property="og:image" content="https://DOMINIO/assets/img/og-image.png">
     <meta property="og:image:width" content="1200">
     <meta property="og:image:height" content="630">
     <meta property="og:image:alt" content="Logo da Velocikart sobre fundo preto">
     <meta name="twitter:card" content="summary_large_image">
     ```
2. **`404.html`:** manter o `noindex`. Nada a acrescentar.
3. **JSON-LD (`index.html`):** acrescentar `"url": "https://DOMINIO/"` e `"image": "https://DOMINIO/assets/img/og-image.png"`.
4. **`sitemap.xml`** na raiz:
   ```xml
   <?xml version="1.0" encoding="UTF-8"?>
   <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
     <url><loc>https://DOMINIO/</loc></url>
     <url><loc>https://DOMINIO/privacidade.html</loc></url>
   </urlset>
   ```
5. **`robots.txt`:** acrescentar `Sitemap: https://DOMINIO/sitemap.xml` no fim.
6. **Testes:** atualizar `tests/unit/seo.test.mjs` (o domínio passa a ser permitido; o `noindex` passa a ser exigido só na 404; o `sitemap.xml` passa a existir) e `tests/e2e/seo.test.mjs`.
7. **Medição:** a auditoria de SEO do Lighthouse reprova “a página pode ser indexada” enquanto o `noindex` estiver ativo, de propósito. Para medir os 100% antes de ligar, rode o Lighthouse no DevTools do Chrome numa cópia local com o passo 1 aplicado (sem versionar).

## Checklist da proprietária (antes de ligar)

- [ ] Domínio definido e site publicado com HTTPS.
- [ ] Dados confirmados no site: endereço, telefone, horário, Instagram, textos.
- [ ] Dados da pista, baterias e valores que forem entrar no site.
- [ ] Aviso de privacidade revisado (VK-014).
- [ ] Autorização para ligar a indexação.

## Depois de ligar

- **Google Search Console:** adicionar a propriedade do domínio (verificação por registro DNS TXT, no painel do registrador; ou pela tag HTML que o Search Console fornece, colocada na região `head:seo`), enviar `https://DOMINIO/sitemap.xml` e pedir a indexação da página inicial.
- **Perfil da Empresa no Google:** no perfil da Velocikart, informar o site `https://DOMINIO/` e conferir que nome, endereço, telefone e horário são **idênticos** aos do JSON-LD (`assets/js/business.js`).
- **Teste de pesquisa aprimorada do Google** com a URL publicada, para validar o JSON-LD.
