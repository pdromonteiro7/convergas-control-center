# Convergas Control Center — instruções para o Claude

## Deploy (regra fixa)
- **Sempre publicar na Vercel ao terminar qualquer mudança.** O projeto da Vercel está ligado a este repositório: push no `main` = deploy de produção automático.
- Fluxo: commit → `git push origin main` (ou merge do branch de trabalho no `main` e push) → aguardar o status "Vercel" do commit ficar `success` (`gh api repos/pdromonteiro7/convergas-control-center/commits/<sha>/status`) → informar o link ao usuário (https://convergascontrol.vercel.app).
- Se o deploy falhar, avisar o usuário com o motivo; nunca dizer que publicou sem o status `success`.
- Antes de começar: `git fetch` e avançar para o `origin/main` (outras sessões também mexem no repositório).

## Projeto
- Front-end estático (HTML + CSS + JS puro, sem build). Dados em `localStorage` com sincronização Supabase (`js/cloud.js`, coleções em `ENTITY_COLLECTIONS`).
- `js/app.js`: router, páginas (`PAGES[...]`), menus por área (`NAV`), Home (seletor orbital `HOME_AREAS`). Áreas escondidas em `AREAS_OCULTAS` (Programação, Suprimentos); abas escondidas em `ROTAS_OCULTAS` (Veículos).
- `css/styles.css`: base. `css/theme.css`: camada de design atual ("Obsidian") — mudanças visuais vão aqui (sempre ao final do arquivo).
- Pós-Vendas (IATF 16949 / ISO 9001): bloco `PÓS-VENDAS` em `js/app.js`, rotas `pv-*`, coleções `pvChamados` e `pvClientes`.
- Textos da interface em português do Brasil, curtos e diretos (nada de textos longos explicativos na tela).

## Regras importantes já implementadas
- **Permissões:** `Perm` (em `js/app.js`). Gravação barrada em `Store.add/update/remove` e no banco (RLS). Em aba "Visualizar" (`body.cc-ro`), `roVarrer` esconde toda ação de gravar pelo texto/título do botão (`RO_VERBO`) — botão novo com verbo de gravação já entra na regra. Teste: `node tests/permissoes.js` (deve dar 0).
- **Dados restritos do RH:** coleção `rhDocs` (registro `doc_<colaboradorId>`): CPF, CNPJ, contrato e ASO. Só quem vê o RH lê (RLS `cc_pode_ver('rh')`). Arquivos de contrato, ASO e listas de presença assinadas vão para o bucket **privado** `rhdocs` (`Cloud.privAdd/privGet/privDel`).
- **Arquivos na nuvem:** `Cloud.filePath` normaliza o nome (o Supabase recusa acento/º: "Invalid key"). Envio que falha entra na fila e é reenviado sozinho (`nuvemFila`/`nuvemReenviar` em app.js; `Store.files.reenviar` para certificados). Certificados: o PDF sobe antes e o registro é gravado uma vez já com o vínculo; limite 50 MB.
- **Integração (RH):** tipos `institucional` (não vence) e `sst` (12 meses); `modal: 'ambos'` cobre os dois; registro antigo sem tipo vale para os dois (`rhIntK`, `rhIntDe`).
- **Contratos:** tipos em `RH_CONTRATOS` (inclui PJ com CNPJ e "Diretor", isento de contrato). Indicadores de contrato/ASO não contam "Não registrado".
- **Treinamentos:** atividades da polivalência (`rhEhAtiv`: operação com setor/etapa) não são cursos; catálogo = `rhCursos()`, NRs só na aba própria. Obrigatoriedade por pessoa (`t.pessoas`) e/ou por cargo (`rhExigidos`).

## Testes (antes de publicar)
- `node tests/smoke.js` — abre as rotas em desktop, celular e sem dados (serve os arquivos do disco, sem servidor). Não pode listar erros.
- `node tests/permissoes.js` — perfil "só visualizar" não pode ver ação de gravar.
- Conferir visualmente com Playwright em desktop, celular e tema claro.

## SQL (o usuário roda no Supabase → SQL Editor; o Claude não tem acesso ao banco)
- `supabase/login.sql` — base de permissões, RLS e bucket privado `rhdocs` (já aplicado).
- `supabase/limpeza-testes-satisfacao.sql`, `supabase/remover-asos-vencidos.sql` — limpezas pontuais pedidas pelo usuário.
