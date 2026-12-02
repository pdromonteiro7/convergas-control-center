// Auditoria "somente visualizar": percorre todas as rotas e janelas e lista os botões que continuam visíveis.
// Uso: node tests/permissoes.js — perfil com tudo em "Visualizar" não pode ver nenhuma ação de gravar.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
const ROUTES = ['sup-painel','qa-setores','eng-painel','eng-projetos','rh-plano','rh-engajamento','rh-polivalencia','rh-auditores','bitlocker','cofre','command','computadores','dashboard','epi','equipe','impressoras','infra','inventario','licencas','manutencao-home','mnt-cal','mnt-equip','mnt-os','mnt-pecas','mnt-prev','pv-chamados','pv-cliente','pv-clientes','pv-detalhe','pv-guia','pv-novo','pv-painel','pv-qualidade','pv-satisfacao','qa-cata','qa-dashboard','qa-equipamentos','qa-indicadores','qa-labs','qa-manutencao','rh-cargos','rh-colab','rh-ferias','rh-integracao','rh-mov-novo','rh-movs','rh-painel','rh-pessoa','rh-treino','rh-treinos','runbooks','servidor','settings','sharepoint','sistemas-home','telefonia'];
const WRITE = /^(movimentar|fazer|comentar|cancelar \S|alterar|ocupar|tirar|trazer|levantar|salvar|editar|excluir|apagar|remover|novo|nova|adicionar|cadastrar|registrar|lan[cç]ar|finalizar|iniciar|concluir|anexar|importar|programar|renovar|desligar|desligamento|admiss|gerar|criar|incluir|enviar|cancelar turma|atualizar|substituir|marcar|anular|reabrir|encerrar|aprovar|responder|convocados|rnc|eco|\+|usar sugest|carregar|trocar|alterar|definir|boneco|treinamento$|limpar)/i;
const seed = (day) => {
  Store.add('rhSetores', { id: 'rs_p', nome: 'Produção' });
  Store.add('rhCargos', { id: 'c1', nome: 'Técnico', setor: 'Produção', treinos: ['tr1'] });
  Store.add('rhTreinos', { id: 'tr1', nome: 'NR-35 · Altura', tipo: 'Norma Regulamentadora (NR)', cargaHoras: 8, validadeMeses: 24 });
  Store.add('rhTreinos', { id: 'tr2', nome: 'Montagem de kit', tipo: 'Técnico / operação', setor: 'Produção', etapa: 'Montagem', cargaHoras: 1 });
  const a = Store.add('team', { name: 'Ana Lima', sector: 'Produção', cargoId: 'c1', situacao: 'ativo', admissao: day(-400) });
  Store.add('team', { name: 'Bruno Reis', sector: 'Produção', situacao: 'ativo' });
  Store.add('rhTreinoReg', { treinoId: 'tr1', colaboradorId: a.id, data: day(-30), validade: day(700) });
  Store.add('rhTurmas', { id: 'tu1', treinoId: 'tr1', numero: 'TR-2026-0001', data: day(5), status: 'programada', convocados: [a.id], emissoes: [] });
  Store.add('rhTurmas', { id: 'tu2', treinoId: 'tr1', numero: 'TR-2026-0002', data: day(-5), status: 'realizada', convocados: [a.id], presentes: [a.id], emissoes: [] });
  Store.add('rhAusencias', { colaboradorId: a.id, tipo: 'ferias', inicio: day(10), fim: day(20) });
  Store.add('rhMovs', { tipo: 'admissao', colaboradorId: a.id, nome: 'Ana Lima', data: day(-10), checklist: [{ t: 'x', done: false }], status: 'andamento' });
  Store.add('rhIntegracoes', { tipo: 'colab', data: day(-10), validade: day(355), participantes: [a.id] });
  Store.add('rhAuditores', { colaboradorId: a.id, nivel: 'interno' });
  Store.add('rhSugestoes', { titulo: 'Ideia', status: 'nova', autor: 'Ana' });
  const k = Store.add('pvClientes', { nome: 'Cliente X' });
  Store.add('pvChamados', { numero: 'PV-2026-0001', clienteId: k.id, clienteNome: k.nome, tipo: 'reclamacao', status: 'aberto', criadoEm: new Date().toISOString(), historico: [] });
  Store.add('pvAvaliacoes', { id: 'av_x', token: 'x', clienteId: k.id, clienteNome: 'Cliente X', status: 'respondida', resposta: { nota: 5 }, criadoEm: new Date().toISOString(), expiraEm: new Date().toISOString() });
  Store.add('serviceOrders', { id: 'os1', kind: 'os', number: 'OS-01', status: 'andamento', openDate: day(-2), description: 'x' });
  Store.add('serviceOrders', { id: 'os2', kind: 'os', number: 'OS-02', status: 'finalizada', openDate: day(-9), closeDate: day(-3), description: 'y' });
  Store.add('serviceOrders', { id: 'pr1', kind: 'preventiva', number: 'PR-01', status: 'pendente', dueDate: day(3), description: 'z' });
  Store.add('equipments', { id: 'eq1', name: 'Torno', code: 'AT-1' });
  Store.add('parts', { name: 'Rolamento', qty: 3 });
  Store.add('certificates', { name: 'Paquímetro', type: 'equipamento', number: 'C1', fileName: 'a.pdf', expiryDate: day(100) });
  Store.add('certificates', { name: 'Kit CATA', type: 'cata', number: 'C2', expiryDate: day(100) });
  Store.add('labs', { name: 'Lab X' });
  Store.add('engProjetos', { id: 'ep1', codigo: 'ENG-2026-001', nome: 'Projeto', status: 'andamento', inicio: day(-10), prazo: day(20), progresso: 30 });
  Store.add('epis', { name: 'Luva' });
  Store.add('epiEntregas', { funcionarioId: a.id, epiName: 'Luva', deliveryDate: day(-5) });
  Store.add('printers', { name: 'HP' }); Store.add('inventory', { name: 'Mouse', type: 'Mouse' }); Store.add('licenses', { name: 'Office' });
  Store.add('phones', { number: '1234', name: 'Ramal' }); Store.add('runbooks', { title: 'Runbook' }); Store.add('commands', { title: 'ipconfig', category: 'Rede', command: 'ipconfig' });
  Store.add('sharepoint', { name: 'Site' }); Store.add('computers', { hostname: 'PC-01', type: 'desktop' });
  sessionStorage.setItem('rh_pessoa', a.id); sessionStorage.setItem('rh_treino', 'tr1');
};
(async () => {
  const b = await chromium.launch(); const errs = [];
  const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); await c.route('**/*supabase.co/**', (r) => r.abort());
  await c.route('http://app.local/**', (r) => { let u = new URL(r.request().url()).pathname; if (u === '/') u = '/index.html'; const f = path.join(ROOT, u); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  const p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 140)));
  p.on('dialog', (d) => d.dismiss());
  await p.goto('http://app.local/#home'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(500);
  await p.evaluate(`(${seed.toString()})((d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10))`);
  await p.reload(); await p.waitForTimeout(600);
  const setRO = (routes) => p.evaluate((routes) => { const ab = {}; routes.forEach((r) => (ab[r] = 'ver')); const ar = {}; ['ti', 'qualidade', 'sistemas', 'pos-vendas', 'manutencao', 'rh', 'engenharia', 'suprimentos', 'programacao'].forEach((x) => (ar[x] = 'ver'));
    window.CCAuth = Object.assign(window.CCAuth || {}, { modo: 'login', perfil: { id: 'u1', nome: 'Janifer', admin: false, ativo: true, permissoes: { areas: ar, abas: ab } } }); }, routes);
  await setRO(ROUTES);
  const visiveis = (sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].filter((el) => el.offsetParent !== null && !el.closest('#topbar,.topbar,#nav,.mnav,.sidebar,#sidebar,header.app-top')).map((el) => ((String(el.innerText || '').replace(/\s+/g, ' ').trim()) || (el.getAttribute('title') || el.getAttribute('aria-label') || '[' + el.className.slice(0, 30) + ']'))), sel);
  const BTN = 'button, a.btn, label.btn, label.file-drop, label.rdc-add, .rdc-doc[role="button"]';
  const rel = {};
  const OPEN = 'tr[data-view], tr[data-o], tr[data-id], .cert-clickable, [data-p]:not(button.trp-p), [data-it] .eng-row, .rh-card, .mp-ri, .rdc-doc, .tp-row, [data-tu], [data-mov], [data-ag], .pv-row, tbody tr, [data-cli], [data-ch], [data-open], [data-view]';
  for (const r of ROUTES) {
    const out = new Set();
    await p.evaluate((r) => { try { closeModal(); } catch (e) {} go(r); }, r).catch(() => {}); await p.waitForTimeout(450);
    (await visiveis('#view ' + BTN.split(', ').join(', #view '))).forEach((t) => out.add('pág: ' + t));
    const n = await p.evaluate((OPEN) => document.querySelectorAll('#view ' + OPEN.split(', ').join(', #view ')).length, OPEN);
    for (let i = 0; i < Math.min(n, 5); i++) {
      await p.evaluate((r) => { try { closeModal(); } catch (e) {} go(r); }, r).catch(() => {}); await p.waitForTimeout(300);
      await p.evaluate(([OPEN, i]) => { const el = document.querySelectorAll('#view ' + OPEN.split(', ').join(', #view '))[i]; if (el) el.click(); }, [OPEN, i]).catch(() => {});
      await p.waitForTimeout(450);
      const open = await p.evaluate(() => document.querySelector('#modalRoot') && document.querySelector('#modalRoot').classList.contains('open'));
      if (open) (await visiveis('#modalRoot ' + BTN.split(', ').join(', #modalRoot '))).forEach((t) => out.add('janela: ' + t));
      else (await visiveis('#view ' + BTN.split(', ').join(', #view '))).forEach((t) => out.add('pág2: ' + t));
    }
    await p.evaluate(() => { try { closeModal(); } catch (e) {} });
    const susp = [...out].filter((t) => WRITE.test(t.replace(/^[^:]+: /, '')) || /editar|excluir|remover|renovar|anexar|salvar/i.test(t));
    rel[r] = { susp, todos: [...out] };
  }
  const tot = Object.entries(rel).filter(([, v]) => v.susp.length);
  console.log('ROTAS COM AÇÃO DE GRAVAR VISÍVEL:', tot.length);
  tot.forEach(([r, v]) => console.log(' •', r, '→', v.susp.join(' | ')));
  fs.writeFileSync(require('os').tmpdir() + '/roaudit.json', JSON.stringify(rel, null, 1));
  console.log('ERR', [...new Set(errs)].slice(0, 8)); await b.close();
})();
