# Velocikart — Brand & Design System

## 1. Fonte de verdade

O logo oficial enviado pela responsável é a referência primária. O arquivo de referência incluído neste pacote é uma pré-visualização raster, não um manual completo de marca.

Não redesenhar, distorcer, inclinar, recortar ou recolorir o logo. Preservar proporções e área de respiro. Solicitar o arquivo vetorial original (SVG/PDF vetorial/AI/EPS) caso seja necessário produzir versões responsivas ou verificar detalhes.

## 2. Paleta

Confirmada no arquivo vetorial original (`brand/velocikart-logo-oficial.pdf`, operador `0.9922 0.6706 0.0039` em DeviceRGB) e na paleta do arquivo CorelDRAW (`R253 G171 B1`):
- Amarelo: `#FDAB01` — RGB `253, 171, 1`.
- Preto: `#000000`.
- Branco: `#FFFFFF`.

Confirmado em 02/12/2026; substitui a estimativa inicial tirada do preview raster. **Valores aprovados, tokens semânticos e contrastes medidos: `DESIGN_SYSTEM.md` (raiz).** Este documento guarda as regras de governança da marca.

Não introduzir azul, verde, vermelho, roxo, laranja ou dourado como cores de marca. Neutros funcionais podem ser usados para superfícies, bordas e texto secundário.

## 3. Tipografia

A tipografia do lettering do logotipo é estilizada e não deve ser automaticamente reutilizada como fonte de interface.

Descoberta:
1. Procurar manual de marca e fontes entregues pela empresa.
2. Verificar fontes já presentes no repositório.
3. Registrar família, pesos e licenças.
4. Se não houver fonte institucional, apresentar até três opções compatíveis e solicitar aprovação.
5. Não baixar, instalar ou adicionar fontes sem autorização.

Critérios de interface:
- Alta legibilidade em telas pequenas.
- Hierarquia forte para títulos.
- Pesos e espaçamentos consistentes.
- Evitar excesso de itálico/condensado em textos longos.

## 4. Direção visual aprovada

A responsável pelo produto informou que a proposta visual já foi apresentada e aprovada. Portanto:
- Não reiniciar a exploração visual nem pedir nova aprovação da mesma proposta.
- Usar a proposta aprovada como referência principal de implementação.
- Se a proposta não estiver disponível nos arquivos/contexto acessível ao agente, solicitar apenas o link ou arquivo da proposta existente.
- Não substituir a proposta por uma nova direção sem autorização.
- Alterações materiais necessárias por acessibilidade, desempenho ou limitações técnicas devem ser explicadas e aprovadas antes de mudar o conceito.

A direção deve preservar:
- Linguagem esportiva e de automobilismo.
- Composição dinâmica e assimétrica com propósito.
- Uso expressivo do amarelo como cor de destaque.
- Preto/branco como estrutura e contraste.
- Fotografia real da operação, somente se fornecida/aprovada e com direito de uso.
- Microinterações discretas, rápidas e acessíveis.
- Evitar animações que prejudiquem leitura, performance ou usuários com `prefers-reduced-motion`.

## 5. Tokens semânticos sugeridos

Os tokens são nomes semânticos; valores finais devem ser definidos e testados no projeto:

```css
:root {
  --brand-yellow: #FDAB01;
  --brand-black: #000000;
  --brand-white: #FFFFFF;

  /* Light theme */
  --color-bg: var(--brand-white);
  --color-surface: #FFFFFF;
  --color-text: #000000;
  --color-text-muted: #454545;
  --color-border: #D8D8D8;
  --color-action: #000000;
  --color-on-action: #FFFFFF;
}

[data-theme="dark"] {
  --color-bg: #000000;
  --color-surface: #171717;
  --color-text: #FFFFFF;
  --color-text-muted: #C7C7C7;
  --color-border: #454545;
  --color-action: var(--brand-yellow);
  --color-on-action: #000000;
}
```

Nota: estes foram os valores iniciais sugeridos. A proposta v3 aprovada definiu os valores finais em `DESIGN_SYSTEM.md` §3 (por exemplo, no Light a ação primária é amarela com texto e contorno pretos). Estes são valores iniciais de design, não uma garantia de conformidade de contraste. Medir cada combinação real antes de aprovar. Não usar amarelo em texto pequeno sobre branco sem validar contraste.

## 6. Comportamento dos temas

- Primeira visita: seguir `prefers-color-scheme`.
- Preferência manual: persistir com mecanismo nativo já disponível.
- Evitar flash do tema incorreto na hidratação.
- Controle acessível por teclado, com nome/estado compreensível.
- Respeitar `prefers-reduced-motion`.
- Não usar somente filtro CSS para inverter o logo.
- Conferir imagens, ícones, bordas, sombras, foco, hover, disabled, erro, sucesso e loading nos dois temas.

## 7. Checklist de aprovação

- [ ] Logo sem distorção.
- [ ] Amarelo confirmado no arquivo original.
- [ ] Fonte institucional identificada ou aprovada.
- [ ] Dark Mode revisado.
- [ ] Light Mode revisado.
- [ ] Contraste medido.
- [ ] Mobile revisado.
- [ ] Estados interativos revisados.
- [ ] Acessibilidade por teclado revisada.
