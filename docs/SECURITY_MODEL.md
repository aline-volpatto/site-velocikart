# Modelo de Segurança e Autorizações

## 1. Princípio

Menor privilégio, sandbox obrigatório, rede fechada por padrão, dados mínimos e aprovação humana para ações externas ou irreversíveis.

## 2. Limite do sandbox Claude Code

O sandbox embutido do Claude Code envolve comandos shell, mas não automaticamente todas as ferramentas internas. Read/Edit/Write, ferramentas web, MCPs, hooks e plugins podem executar fora do sandbox Bash.

Para isolamento real:
- Executar Claude Code dentro de VM ou container dedicado.
- Montar somente o clone do repositório.
- Não montar home directory, pastas pessoais, SSH agent ou diretórios de credenciais.
- Usar credenciais GitHub com escopo mínimo e expiração, fornecidas por mecanismo seguro.
- Bloquear rede no nível do container/VM; liberar somente hosts específicos e temporariamente.
- Não compartilhar `.env` nem dados de clientes.
- Revisar MCPs, plugins e hooks; não habilitar integrações não aprovadas.

## 3. Configuração de projeto

`.claude/settings.json` (editado somente pela responsável):
- **Sandbox:** habilitado, falha se indisponível, sem execução fora do sandbox (`allowUnsandboxedCommands: false`). Comandos sandboxed que não caem em `ask`/`deny` rodam sem prompt (`autoAllowBashIfSandboxed`), o que dá a autonomia operacional de `CLAUDE.md` sem abrir mão do isolamento.
- **Rede:** somente hosts do GitHub (`github.com`, `api.github.com`, `uploads.github.com`, `raw.githubusercontent.com`, `objects.githubusercontent.com`, `codeload.github.com`). Qualquer outro host exige autorização específica.
- **Porta local:** `allowLocalBinding: true`, para o preview e o servidor dos testes e2e, ambos só em 127.0.0.1.
- **Chrome (testes e2e e diagramas):** `excludedCommands` deixa **somente** `npm run e2e` e `npm run diagram` rodarem fora do sandbox. Diagnóstico (02/12/2026): no macOS o Chrome ignora `TMPDIR` e cria o socket de instância única na pasta temporária do sistema (`/var/folders/…/T`), bloqueada; mesmo redirecionando com `MAC_CHROMIUM_TMPDIR` (`scripts/chrome-flags.mjs`) e liberando esse socket em `allowUnixSockets`, o Chrome aborta em `base/mac/mac_util.mm:379` (Operation not permitted), numa chamada ao sistema que o sandbox não deixa liberar pontualmente. Mitigações: os dois comandos só executam código deste repositório; o servidor de teste escuta só em 127.0.0.1 e não serve arquivos ocultos; o Chrome roda sem tráfego de rede próprio; o conversor valida o `.excalidraw` e o Chrome abre o SVG com JavaScript desligado. `allowUnixSockets` foi removido por não ser mais necessário.
- **osascript (ativos da marca):** `osascript -l JavaScript` só é usado por `scripts/brand-assets.sh` (via `scripts/brand-render.js`), roda dentro do sandbox, sem Apple Events, sem rede e sem entrada externa (só o PDF oficial do repositório e argumentos fixos). Regra: o script não usa `Application()`, `doShellScript` nem `NSTask`.
- **Arquivos:** leitura negada para `~/.ssh`, `~/.aws`, `~/.config`, `~/.gnupg`, `~/.netrc`, `~/.git-credentials`, `.env*` e nomes com `secret`/`credential`/`token`; escrita e leitura fora do projeto bloqueadas (`blockWritesOutsideWorkingDirectories`, `blockReadsOutsideWorkingDirectories`).
- **Edição de arquivos do projeto:** `defaultMode: acceptEdits`.
- **Pedem confirmação (`ask`):** instalação de dependências (`npm install`/`npm i`/`npm ci`), `curl`, `wget`, WebFetch e WebSearch.
- **Negados (`deny`):** merge (`git merge`, `gh pr merge`, `gh api`), `git rebase`, `git reset --hard`, force push (`--force`, `-f`, `+refspec`), push para `main`, apagar branch remota, `gh repo edit/delete`, `gh release`, `gh workflow`, `gh secret`, `npx`, `npm update/publish`, outros gerenciadores de pacotes, `sudo`, `rm -rf` e comandos de deploy.
- **GitHub CLI:** `gh *` está em `excludedCommands`. Motivo: o `gh` é escrito em Go e, no macOS, valida certificados TLS pelo serviço `com.apple.trustd.agent`, bloqueado no sandbox (`x509: OSStatus -26276`). A alternativa documentada, `enableWeakerNetworkIsolation`, liberaria esse serviço para **todos** os comandos sandboxed (possível canal de exfiltração), por isso não foi usada. Fora do sandbox o `gh` continua sujeito às regras `deny` (`gh api`, `gh pr merge`, `gh repo edit/delete`, `gh release`, `gh workflow`, `gh secret`) e usa só o token fine-grained deste repositório (`GH_TOKEN` em `.claude/settings.local.json`, fora do Git), com `GH_CONFIG_DIR` numa pasta temporária, sem ler `~/.config/gh` nem o Keychain. Atenção: uma chamada com pipe ou `&&` (ex.: `gh … | sed`) não casa com `gh *` e volta a rodar no sandbox. `excludedCommands` é conveniência, não fronteira de segurança: as barreiras efetivas são as regras `deny`, o escopo do token e a proteção da `main`. Ver “GitHub com permissões mínimas”.

Compatibilidade: `permissions.blockReadsOutsideWorkingDirectories` e `permissions.blockWritesOutsideWorkingDirectories` dependem de versão compatível do Claude Code; a versão instalada em 02/12/2026 é 2.1.334. Valide a versão antes de alterar essas opções.

Limitação conhecida: as regras `deny` do Bash comparam padrões de comando e não cobrem todas as variações de sintaxe. A barreira efetiva contra merge e push em `main` é a proteção da branch no GitHub. `gh api` fica negado porque permitiria merge pela API; consultas que dependem dele (ex.: verificar a proteção da `main`) são feitas pela responsável.

Confirme:
- `/status`
- `/sandbox`
- `claude doctor`

Faça teste de escrita fora do projeto e teste de rede bloqueada conforme documentação oficial. Não aceite retry sem sandbox.

## 4. Acesso à internet

Por padrão:
- Sem navegação geral.
- Sem consultas externas.
- Sem downloads.
- Sem chamadas a APIs externas.

Exceções somente após autorização específica:
- Objetivo da consulta.
- Host/domínio exato.
- Dados que serão enviados.
- Duração/escopo.
- Responsável pela autorização.

A pesquisa de domínio pode exigir consulta a registradores. Autorizar apenas os hosts necessários, sem registrar ou comprar.

GitHub:
- Os hosts do GitHub já estão liberados (autorização A4). Issues, PRs, comentários e push da branch da issue são rotina depois da aprovação do plano.
- Não ampliar para outros hosts.
- Merge continua proibido mesmo com a rede liberada.

## 5. Dependências

Nenhuma instalação, atualização ou remoção sem autorização explícita da responsável, registrada em `PROJECT_STATUS.md`. Só instalar o estritamente necessário. Depois de autorizada, a instalação ainda passa pelo prompt `ask` do `npm install` e pode exigir liberar temporariamente o host do registro (ex.: `registry.npmjs.org`), que não está na allowlist. A solicitação deve conter:
- Nome e versão.
- Fonte oficial/mantenedor.
- Documentação oficial.
- Necessidade.
- Alternativa sem dependência.
- Impacto e riscos.
- Comando exato que seria executado.

## 6. Ações sempre proibidas

- Merge/auto-merge.
- Deploy/publicação.
- Compra/registro/transferência de domínio.
- Alteração de DNS.
- Alteração de produção.
- Acesso a credenciais, dados pessoais ou arquivos fora do projeto.
- Testes contra sistemas externos não autorizados.
- Force push e comandos destrutivos.
- Instalação sem autorização.
- Contornar o sandbox ou tratar uma autorização conversacional como permissão técnica.

## 7. Threat model inicial

Ativos:
- Repositório e cadeia de dependências.
- Dados enviados por formulários.
- Credenciais e tokens.
- Domínio e reputação da marca.
- Conteúdo e imagens.
- Disponibilidade e integridade do site.

Ameaças a avaliar conforme escopo:
- XSS e injeção.
- CSRF quando houver sessão/autenticação.
- Spam e abuso de formulários.
- Exposição acidental de dados/segredos.
- Dependências comprometidas.
- Configuração incorreta de headers/CORS/cookies.
- Links e scripts de terceiros.
- Conteúdo falso ou dados comerciais incorretos.

## 8. Incidentes e bloqueios

Ao detectar segredo exposto, vulnerabilidade crítica/alta ou acesso inesperado:
1. Interromper a ação afetada.
2. Não copiar o segredo para logs.
3. Informar a responsável.
4. Registrar evidência sanitizada.
5. Propor mitigação.
6. Aguardar autorização quando houver alteração de credenciais/serviços.


## GitHub com permissões mínimas

A allowlist de rede libera apenas os hosts GitHub necessários ao fluxo de Git/GitHub CLI. A lista de hosts não autoriza destinos arbitrários de push.

- **Token:** fine-grained, limitado ao repositório `site-velocikart`, com Contents, Pull requests e Issues em leitura e escrita, Metadata só leitura, sem Actions/Workflows/Administration/Secrets, com expiração (30 a 90 dias). Guardado em `.claude/settings.local.json` (`env.GH_TOKEN`), que está no `.gitignore`. Nunca exibir o token.
- O helper de credencial do Git (`gh auth git-credential`) usa o mesmo `GH_TOKEN`, então o push também fica limitado a este repositório.
- Verificar autenticação com `gh auth status`.
- Confirmar remoto e branch antes de push; push só da branch da issue (`feature/VK-XXX-*`).
- Proteção da `main` no GitHub (responsável): PR obrigatório com aprovação, force push bloqueado, auto-merge desligado, sem bypass para administradores.
- Merge, auto-merge, deploy, release e alterações de produção permanecem proibidos.
- Não contornar bloqueios de sandbox nem repetir comandos fora do sandbox.
