// Carga do RH no Convergas Control Center — CORRIGIDA.
// As pessoas, setores e cargos JÁ EXISTEM na nuvem (ids te_*). Este script:
//   A) LIMPA os registros errados que uma 1ª tentativa criou (team u_*, rhDocs doc_u_*, 7 setores extras, arquivos em u_*/)
//   B) Anexa SÓ os dados pessoais (CPF/CNPJ) + contrato/ASO (com validade e arquivo) nos colaboradores que já existem (te_*),
//      via rhDocs + bucket rhdocs. NÃO toca em team, cargos nem setores. Merge: nunca sobrescreve contrato/aso já existente.
// Fonte: scripts/rh-ativos.local.json · Chave: scripts/.secrets.local.env (service_role). Ambos gitignored.
//   node scripts/carga-rh-ativos.mjs --dry   (não grava)
//   node scripts/carga-rh-ativos.mjs         (grava)
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';

const DRY = process.argv.includes('--dry');
const env = Object.fromEntries(readFileSync(new URL('./.secrets.local.env', import.meta.url), 'utf8')
  .split(/\r?\n/).filter(Boolean).map((l) => { const i = l.indexOf('='); return [l.slice(0, i), l.slice(i + 1)]; }));
const URL_SB = env.SUPABASE_URL, SR = env.SUPABASE_SERVICE_ROLE;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, 'Content-Type': 'application/json' };
const SH = { apikey: SR, Authorization: `Bearer ${SR}` };
const now = new Date().toISOString();
const db = JSON.parse(readFileSync(new URL('./rh-ativos.local.json', import.meta.url), 'utf8'));
const BASE = db._baseArquivos;

// pasta (única) -> id REAL do colaborador já existente na nuvem
const MAP = {
  'ALEX RAMOS': 'te_qw9awp4', 'ALEXANDRE': 'te_s879r73', 'ANDERSON NATAL GOLLO': 'te_qg9213h',
  'BRAULIO ENEAS GONCALVES': 'te_sb8z4ct', 'BRUNO CESAR': 'te_00w6cs0', 'CARLOS EDUARDO - terceiro': 'te_wc2vzqt',
  'CLAUDINEI RODRIGUES DE SOUZA- PINGULA': 'te_nzd2wz8', 'EUSTAQUIO': 'te_qveaykd', 'JANIFER PONDIAN': 'te_6rusfej',
  'JONAS LIMA': 'te_fqeakfe', 'JOSIAS': 'te_0zxsd72', 'JOÃO': 'te_9f8hvrx', 'LINCOLN RIBEIRO ZAMAI': 'te_t4wmxa9',
  'LUIS': 'te_y5dyxkx', 'MARCOS': 'te_1b3z23m', 'MATHEUS': 'te_lywbrgd', 'MAURO': 'te_gezz6np',
  'NILSON': 'te_wtqv10y', 'PEDRO': 'te_bgssw50', 'RAFAEL REZENDE': 'te_lt2lngq', 'RICARDO ELIAS DA SILVA': 'te_1xn1bdv',
  'ULISSES JOSE TABOADA': 'te_ms69vi3', 'VOTORANTINI': 'te_lcw6lyr',
};
const MEUS_IDS = ['u_alexramos','u_alexandre','u_anderson','u_braulio','u_brunocesar','u_carloseduardo','u_claudinei','u_eustaquio','u_janifer','u_jonas','u_josias','u_joao','u_lincoln','u_luis','u_marcos','u_matheus','u_mauro','u_nilson','u_pedro','u_rafael','u_ricardo','u_ulisses','u_votorantini'];
const SETORES_EXTRAS = ['rs_logistica','rs_compras','rs_manutencao','rs_compras_pcp','rs_pos_venda','rs_ti','rs_almoxarifado'];

const safeName = (n) => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w!\-.*'() &$@=;:+,?]/g, '_');
const cloudNameOf = (fid, n) => fid + '__' + String(n).replace(/[^\w.\-]+/g, '_');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const addMonths = (iso, n) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return ''; const [y, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, d)).toISOString().slice(0, 10); };
function findFile(dir0, wanted) { const t = norm(basename(wanted)); const st = [dir0]; while (st.length) { const dir = st.pop(); let es; try { es = readdirSync(dir, { withFileTypes: true }); } catch { continue; } for (const e of es) { const f = join(dir, e.name); if (e.isDirectory()) st.push(f); else if (norm(e.name) === t) return f; } } return null; }

async function del(path) { if (DRY) return; const r = await fetch(`${URL_SB}/rest/v1/${path}`, { method: 'DELETE', headers: H }); if (!r.ok && r.status !== 404) throw new Error(`del ${path} ${r.status} ${await r.text()}`); }
async function upsert(entity, id, data) { if (DRY) return; const r = await fetch(`${URL_SB}/rest/v1/entities?on_conflict=entity,id`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ entity, id, data, updated_at: now }]) }); if (!r.ok) throw new Error(`upsert ${id} ${r.status} ${await r.text()}`); }
async function getDoc(id) { const r = await fetch(`${URL_SB}/rest/v1/entities?entity=eq.rhDocs&id=eq.${encodeURIComponent('doc_' + id)}&select=data`, { headers: SH }); const j = await r.json(); return (j[0] && j[0].data) || null; }
async function listPriv(prefix) { const r = await fetch(`${URL_SB}/storage/v1/object/list/rhdocs`, { method: 'POST', headers: { ...SH, 'Content-Type': 'application/json' }, body: JSON.stringify({ prefix, limit: 100 }) }); return r.ok ? r.json() : []; }
async function delPriv(path) { if (DRY) return; const r = await fetch(`${URL_SB}/storage/v1/object/rhdocs/${encodeURI(path)}`, { method: 'DELETE', headers: SH }); if (!r.ok && r.status !== 404) console.warn('   ! falha del arquivo', path, r.status); }
async function upPriv(path, buf) { if (DRY) return; const sp = path.split('/').map(safeName).join('/'); const r = await fetch(`${URL_SB}/storage/v1/object/rhdocs/${encodeURI(sp)}`, { method: 'POST', headers: { ...SH, 'Content-Type': 'application/pdf', 'x-upsert': 'true' }, body: buf }); if (!r.ok) throw new Error(`up ${sp} ${r.status} ${await r.text()}`); }

console.log(`${DRY ? '[DRY] ' : ''}=== A) LIMPEZA dos registros errados ===`);
for (const id of MEUS_IDS) {
  await del(`entities?entity=eq.team&id=eq.${id}`);
  await del(`entities?entity=eq.rhDocs&id=eq.${encodeURIComponent('doc_' + id)}`);
  for (const tipo of ['contrato', 'aso']) { const fs = await listPriv(`${id}/${tipo}`); for (const o of (fs || [])) if (o && o.name) await delPriv(`${id}/${tipo}/${o.name}`); }
}
for (const id of SETORES_EXTRAS) await del(`entities?entity=eq.rhSetores&id=eq.${id}`);
console.log(`Removidos: ${MEUS_IDS.length} team(u_*), ${MEUS_IDS.length} rhDocs(doc_u_*), ${SETORES_EXTRAS.length} setores extras, arquivos u_*/.\n`);

console.log(`${DRY ? '[DRY] ' : ''}=== B) ANEXAR dados nos colaboradores reais (te_*) ===`);
const pessoas = db.colaboradores.filter((p) => p.incluir);
let nDocs = 0, nFiles = 0; const miss = [], semMap = [];
for (const p of pessoas) {
  const tid = MAP[p.pasta]; if (!tid) { semMap.push(p.pasta); continue; }
  const atual = (await getDoc(tid)) || {};
  const doc = { ...atual, colaboradorId: tid };
  doc.cpf = atual.cpf || p.cpf || '';
  doc.cnpj = atual.cnpj || p.cnpj || '';
  const linhas = [`cpf ${doc.cpf || '—'}`, `cnpj ${doc.cnpj || '—'}`];

  for (const tipo of ['contrato', 'aso']) {
    const info = p.doc && p.doc[tipo]; if (!info) continue;
    if (atual[tipo] && (atual[tipo].arquivos || []).length) { linhas.push(`${tipo}: MANTIDO (já existia)`); continue; } // nunca sobrescreve o que você já subiu
    const rec = tipo === 'contrato' ? { modelo: p.contrato || 'PJ', data: info.data || '', venc: info.venc || '', arquivos: [], em: now, por: 'carga-inicial' }
                                    : { data: info.data || '', venc: info.venc || addMonths(info.data, 12), arquivos: [], em: now, por: 'carga-inicial' };
    if (info.arquivo) {
      const full = findFile(join(BASE, p.pasta), info.arquivo);
      if (full) { const nome = basename(full); const fid = `rd_${tid}_${tipo}`; const cn = cloudNameOf(fid, nome);
        rec.arquivos.push({ id: fid, name: nome, cloudName: cn, type: 'application/pdf', size: statSync(full).size, em: now });
        await upPriv(`${tid}/${tipo}/${cn}`, readFileSync(full)); nFiles++;
      } else miss.push(`${p.nome} · ${tipo} · ${info.arquivo}`);
    }
    doc[tipo] = rec;
    linhas.push(`${tipo} ${rec.data || '—'}→${rec.venc || 'sem venc'} ${rec.arquivos.length ? '📎' : '⚠ sem arq'}`);
  }
  await upsert('rhDocs', 'doc_' + tid, doc); nDocs++;
  console.log(`✓ ${p.nome.padEnd(38)} [${tid}] ${linhas.join(' | ')}`);
}
console.log(`\n${DRY ? '[DRY] ' : ''}rhDocs gravados=${nDocs} · arquivos subidos=${nFiles}`);
if (semMap.length) console.log(`⚠ sem mapeamento: ${semMap.join(', ')}`);
if (miss.length) { console.log(`⚠ arquivos não encontrados (${miss.length}):`); miss.forEach((m) => console.log('   - ' + m)); }
else console.log('Arquivos: todos os referenciados foram encontrados. ✓');
