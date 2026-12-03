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
- Testes de contrato: `tests/unit/variables.test.mjs` (valores do DESIGN_SYSTEM.md §3, nenhuma cor fora de `variables.css`, seletores dos componentes) e `tests/unit/skeleton.test.mjs` (regiões, h1, IDs, links locais, noindex).
