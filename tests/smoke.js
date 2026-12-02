// Abre as rotas principais em desktop, celular e sem dados, servindo os arquivos direto do disco (sem servidor).
// Uso: node tests/smoke.js  (Playwright e Chromium precisam estar instalados)
// Abre todas as rotas (PAGES) em desktop e celular, com e sem dados, e registra erros de JS/console.
const { chromium, devices } = require('playwright');
const seed = () => {
  const day = (d) => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
  Store.add('rhSetores', { id: 'rs_p', nome: 'Produção' });
  Store.add('rhCargos', { id: 'c1', nome: 'Técnico', setor: 'Produção', treinos: ['tr1'] });
  Store.add('rhTreinos', { id: 'tr1', nome: 'NR-35 · Altura', tipo: 'Norma Regulamentadora (NR)', cargaHoras: 8, validadeMeses: 24 });
  const a = Store.add('team', { name: 'Ana Lima', sector: 'Produção', cargoId: 'c1', situacao: 'ativo', admissao: day(400) });
  Store.add('team', { name: 'Bruno Reis', sector: 'Produção', situacao: 'ativo' });
  Store.add('rhTreinoReg', { treinoId: 'tr1', colaboradorId: a.id, data: day(30), validade: day(-700) });
  Store.add('rhTurmas', { treinoId: 'tr1', numero: 'TR-2026-0001', data: day(-5), status: 'programada', convocados: [a.id], emissoes: [] });
  const k = Store.add('pvClientes', { nome: 'Cliente X' });
  Store.add('pvChamados', { numero: 'PV-2026-0001', clienteId: k.id, clienteNome: k.nome, tipo: 'reclamacao', status: 'aberto', criadoEm: new Date().toISOString(), historico: [] });
  Store.add('rhIntegracoes', { tipo: 'colab', data: day(10), validade: day(-355), participantes: [a.id] });
  Store.add('serviceOrders', { kind: 'os', status: 'aberta', openDate: day(2) });
  Store.add('equipments', { name: 'Torno' });
  Store.add('rhVeiculos', { placa: 'ABC1D23', modelo: 'Strada' });
};
(async () => {
  const b = await chromium.launch(); const found = {};
  for (const [o, tag, withData] of [[{ viewport: { width: 1440, height: 900 } }, 'desk', true], [devices['iPhone 13'], 'cel', true], [{ viewport: { width: 1440, height: 900 } }, 'vazio', false]]) {
    const c = await b.newContext(o); await c.route('**/*supabase.co/**', (r) => r.abort());
    await c.route('http://localhost:8765/**', (r) => { const fs = require('fs'), path = require('path'); let u = new URL(r.request().url()).pathname; if (u === '/') u = '/index.html'; const f = path.join(require('path').resolve(__dirname, '..'), u);
      if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); const M = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }; r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: M[path.extname(f)] || 'application/octet-stream' }); });
    const p = await c.newPage(); let cur = 'boot';
    const add = (k) => { (found[k] = found[k] || new Set()).add(`${tag}:${cur}`); };
    p.on('pageerror', (e) => add('ERRO ' + e.message.slice(0, 160)));
    p.on('console', (m) => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED|net::/i.test(m.text())) add('console ' + m.text().slice(0, 160)); });
    await p.goto('http://localhost:8765/#home'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(400);
    if (withData) { await p.evaluate(`(${seed.toString()})()`); await p.evaluate(() => { const t = Store.get('team')[0]; sessionStorage.setItem('rh_pessoa', t.id); sessionStorage.setItem('rh_treino', 'tr1'); const ch = Store.get('pvChamados')[0]; sessionStorage.setItem('pv_current', ch.id); sessionStorage.setItem('pv_cli', ch.clienteId); }); await p.reload(); await p.waitForTimeout(500); }
    const routes = ['sup-painel','qa-setores','eng-painel','eng-projetos','rh-plano','rh-engajamento','rh-polivalencia','rh-auditores','bitlocker','cofre','command','computadores','dashboard','epi','equipe','impressoras','infra','inventario','licencas','manutencao-home','mnt-cal','mnt-equip','mnt-os','mnt-pecas','mnt-prev','prog-atividades','prog-cadastros','prog-catalogo','prog-form','prog-pedido','prog-pedidos','prog-rnc','pv-chamados','pv-cliente','pv-clientes','pv-detalhe','pv-guia','pv-novo','pv-painel','pv-qualidade','pv-satisfacao','qa-cata','qa-dashboard','qa-equipamentos','qa-indicadores','qa-labs','qa-manutencao','rh-cargos','rh-colab','rh-ferias','rh-integracao','rh-mov-novo','rh-movs','rh-painel','rh-pessoa','rh-treino','rh-treinos','rh-veiculos','runbooks','servidor','settings','sharepoint','sistemas-home','telefonia','usuarios'];
    const list = routes.length ? routes : await p.evaluate(() => [...document.querySelectorAll('[data-route]')].map((x) => x.dataset.route));
    for (const r of [...new Set(list)]) {
      cur = r;
      await p.evaluate((r) => { try { go(r); } catch (e) { throw e; } }, r).catch((e) => add('ERRO go ' + e.message.slice(0, 120)));
      await p.waitForTimeout(450);
      const blank = await p.evaluate(() => { const v = document.querySelector('#view'); return v && !document.querySelector('#homeScreen.show') && v.innerText.trim().length < 5; });
      if (blank) add('tela vazia');
      if (tag === 'cel') { const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); if (ov > 2) add(`rolagem horizontal ${ov}px`); }
    }
    console.log(tag, 'rotas testadas:', list.length);
    await c.close();
  }
  for (const [k, v] of Object.entries(found)) console.log('•', k, '→', [...v].slice(0, 8).join(', '), v.size > 8 ? `(+${v.size - 8})` : '');
  await b.close();
})();
