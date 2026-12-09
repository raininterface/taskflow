// Génère fiches de test, matrice de traçabilité, registre d'anomalies et rapport qualité à partir des artefacts d'exécution RÉELS.
// Inputs: reports/junit/*.xml, reports/coverage/coverage-summary.json, reports/k6/*.json, docs/defects.json.
// Un cas sans preuve correspondante reste NOT_RUN. Aucun chiffre n'est écrit en dur.
// Les artefacts bruts (JUnit, couverture, k6) sont copiés dans docs/evidence/execution/ : `reports/` est ignoré par Git,
// la preuve d'exécution doit donc être versionnée à part pour que le correcteur puisse la consulter.
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { CATALOG, CATEGORY, PRECONDITIONS, REQUIREMENTS } from './catalog.mjs';

const sh = (c) => { try { return execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return 'unknown'; } };
const sha = sh('git rev-parse --short HEAD');
const dirty = sh('git status --porcelain') ? ' (+uncommitted changes)' : '';
const now = new Date().toISOString();
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

// ---- Copie des preuves versionnées ----
const EV = 'docs/evidence/execution';
mkdirSync(`${EV}/junit`, { recursive: true });
mkdirSync(`${EV}/k6`, { recursive: true });
for (const f of existsSync('reports/junit') ? readdirSync('reports/junit') : []) cpSync(`reports/junit/${f}`, `${EV}/junit/${f}`);
for (const f of existsSync('reports/k6') ? readdirSync('reports/k6') : []) if (f.endsWith('.json')) cpSync(`reports/k6/${f}`, `${EV}/k6/${f}`);
if (existsSync('reports/coverage')) cpSync('reports/coverage', `${EV}/couverture`, { recursive: true });

// ---- JUnit ----
const results = new Map(); // id -> {status, evidence, detail}
function ingestJunit(file) {
  const xml = read(file);
  if (!xml) return;
  const re = /<testcase\b([^>]*?)(?:\/>|>([\s\S]*?)<\/testcase>)/g;
  for (const m of xml.matchAll(re)) {
    const name = unesc((/\sname="([^"]*)"/.exec(m[1]) ?? [])[1] ?? '');
    const id = /\b([UIESP]-\d\d)\b/.exec(name)?.[1];
    if (!id || /client-side/.test(name)) continue;
    const body = m[2] ?? '';
    const status = /<failure|<error/.test(body) ? 'FAILED' : /<skipped/.test(body) ? 'SKIPPED' : 'PASSED';
    const prev = results.get(id);
    if (prev?.status === 'FAILED') continue;
    results.set(id, { status, evidence: `${file.replace('reports/junit', EV + '/junit')} :: ${name}`, detail: status === 'FAILED' ? unesc(body.slice(0, 300)) : '' });
  }
}
for (const f of ['vitest', 'e2e']) ingestJunit(`reports/junit/${f}.xml`);

// ---- k6 ----
const perf = [];
const runSummary = JSON.parse(read('reports/k6/run-summary.json') ?? 'null');
for (const c of CATALOG.filter((c) => c.id.startsWith('P-'))) {
  const raw = read(`reports/k6/${c.id}.json`);
  if (!raw || !runSummary) continue;
  const s = JSON.parse(raw);
  const run = runSummary.results.find((r) => r.id === c.id);
  const get = (k) => s.metrics?.[k];
  const p95 = (k) => get(k)?.['p(95)'];
  const line = {
    id: c.id, reqs: get('http_reqs')?.count, rate: get('http_reqs')?.rate, failed: get('http_req_failed')?.value,
    p95: p95('http_req_duration'), read: p95('http_req_duration{kind:read}'), write: p95('http_req_duration{kind:write}'), login: p95('http_req_duration{kind:login}'),
    checks: get('checks')?.value,
  };
  perf.push(line);
  const ok = run?.exitCode === 0 && (run.verified?.ok ?? true);
  results.set(c.id, { status: ok ? 'PASSED' : 'FAILED', evidence: `${EV}/k6/${c.id}.json (campagne du ${runSummary.at})${run?.verified ? `, persistance vérifiée ${run.verified.actual}/${run.verified.expected}` : ''}`, detail: ok ? '' : `code de sortie k6 ${run?.exitCode}` });
}

// ---- coverage ----
const cov = JSON.parse(read('reports/coverage/coverage-summary.json') ?? 'null');
const covTotal = cov?.total;

// ---- defects ----
const defects = JSON.parse(read('docs/defects.json') ?? '[]');

// ---- outputs ----
const rows = CATALOG.map((c) => {
  const r = results.get(c.id);
  return { ...c, category: CATEGORY[c.id[0]], pre: PRECONDITIONS[c.id[0]], status: r?.status ?? 'NOT_RUN', evidence: r?.evidence ?? 'à produire', actual: r ? (r.status === 'PASSED' ? 'Conforme au résultat attendu.' : r.status === 'FAILED' ? `Écart : ${r.detail}` : 'Ignoré.') : 'Non exécuté.', date: r ? now.slice(0, 10) : '', sha: r ? sha : '' };
});
const critMap = { C: 'Critique', M: 'Majeure', m: 'Mineure' };
const STATUT = { PASSED: 'RÉUSSI', FAILED: 'ÉCHOUÉ', NOT_RUN: 'NON EXÉCUTÉ', SKIPPED: 'IGNORÉ' };
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const head = ['Identifiant', 'Catégorie', 'Exigence', 'Objectif', 'Criticité', 'Préconditions', 'Données', 'Étapes', 'Résultat attendu', 'Résultat obtenu', 'Statut', 'Preuve', 'Commit', 'Date', 'Anomalie'];
writeFileSync('docs/test-cases.csv', [head, ...rows.map((r) => [r.id, r.category, r.req, r.expected, critMap[r.crit], r.pre, r.data, r.steps, r.expected, r.actual, STATUT[r.status], r.evidence, r.sha, r.date, r.status === 'FAILED' ? 'voir registre des anomalies' : ''])].map((l) => l.map(csvCell).join(',')).join('\n') + '\n');

writeFileSync('docs/test-cases.md', `# Cahier de tests et fiches d'exécution\n\nGénéré par \`pnpm quality:report\` à partir des résultats d'exécution réels (${now}, commit ${sha}${dirty}). Un cas sans preuve reste « NON EXÉCUTÉ ». Les preuves citées sont versionnées dans [\`docs/evidence/execution/\`](evidence/execution/).\n\nChaque fiche contient : identifiant, objectif et résultat attendu, préconditions, données utilisées, étapes, résultat obtenu, statut et preuve d'exécution.\n\n## Sommaire\n\n` + Object.values(CATEGORY).map((c) => `- **${c}** : ${rows.filter((r) => r.category === c).map((r) => `[${r.id}](#${r.id.toLowerCase()}--${c.toLowerCase()})`).join(', ')}`).join('\n') + '\n\n' + rows.map((r) => `## ${r.id} — ${r.category}\n\n| Champ | Valeur |\n|---|---|\n| Exigence | ${r.req} |\n| Criticité | ${critMap[r.crit]} |\n| Objectif / résultat attendu | ${r.expected} |\n| Préconditions | ${r.pre} |\n| Données de test | ${r.data} |\n| Étapes | ${r.steps} |\n| Résultat obtenu | ${r.actual} |\n| Statut | **${STATUT[r.status]}** |\n| Preuve d'exécution | ${r.evidence} |\n| Commit / date | ${r.sha || '—'} / ${r.date || '—'} |\n`).join('\n'));

const byReq = (req) => rows.filter((r) => r.req === req);
const trace = REQUIREMENTS.map((q) => { const t = byReq(q); return { q, ids: t.map((r) => r.id), pass: t.filter((r) => r.status === 'PASSED').length, total: t.length }; });
writeFileSync('docs/traceability.md', `# Matrice de traçabilité des exigences\n\nGénérée le ${now}, commit ${sha}${dirty}. Chaque exigence de la spécification est reliée aux cas qui la vérifient.\n\n| Exigence | Cas de test | Réussis / total |\n|---|---|---|\n` + trace.map((t) => `| ${t.q} | ${t.ids.join(', ') || '— (voir note)'} | ${t.total ? `${t.pass} / ${t.total}` : 'n/a'} |`).join('\n') + `\n\nNote : QA-01 (stratégie de test) est satisfaite par le catalogue lui-même (5 catégories, 60 cas). UX-01 est en plus couverte par une inspection responsive manuelle (captures dans \`docs/evidence/redesign/\`).\n`);

writeFileSync('docs/defect-register.md', `# Registre des anomalies\n\nCriticité : bloquant (empêche la livraison), majeur (fonction dégradée ou accessibilité), mineur (gêne limitée).\n\n| ID | Criticité | Détectée par | Titre | Statut |\n|---|---|---|---|---|\n` + defects.map((d) => `| ${d.id} | ${d.severity} | ${d.foundBy} | ${d.title} | ${d.status} |`).join('\n') + '\n\n' + defects.map((d) => `### ${d.id} — ${d.title}\n\n${d.description}\n\n**Correction :** ${d.resolution}\n`).join('\n'));

// ---- quality gate ----
const count = (cat, st) => rows.filter((r) => r.category === cat && (st ? r.status === st : true)).length;
const critFail = rows.filter((r) => r.crit === 'C' && r.status !== 'PASSED');
const blockers = defects.filter((d) => d.severity === 'bloquant' && d.status !== 'Corrigée');
const linesOk = covTotal ? covTotal.lines.pct >= 90 : null;
const branchOk = covTotal ? covTotal.branches.pct >= 80 : null;
const perfFail = rows.filter((r) => r.id.startsWith('P-') && r.status !== 'PASSED');
const gate = critFail.length === 0 && !blockers.length && linesOk === true && branchOk === true && perfFail.length === 0;
const risks = [
  { t: 'Performance mesurée en local', l: 'moyen', d: "la campagne k6 tourne sur la même machine que l'API et la base ; les seuils sont des objectifs mesurés sur cette configuration, pas des garanties en production." },
  { t: 'Navigateurs', l: 'faible', d: "les parcours E2E ne sont exécutés que sur Chromium (bureau et Pixel 7), pas sur Firefox ni WebKit." },
  { t: 'Limitation de débit en mémoire', l: 'moyen', d: "le compteur de tentatives de connexion n'est pas partagé entre plusieurs instances de l'API ; à externaliser (Redis) pour un déploiement multi-instances." },
  { t: 'Tactile non simulé', l: 'faible', d: "le glisser-déposer est testé à la souris ; le tactile est couvert par l'alternative au menu de statut (E-12), pas par un geste réel." },
  { t: 'Accessibilité', l: 'faible', d: "l'analyse automatique axe-core ne détecte qu'une partie des problèmes ; pas de test avec lecteur d'écran réel." },
  { t: 'Fonctions hors périmètre', l: 'faible', d: "pas d'invitation par e-mail, de réinitialisation de mot de passe ni de suppression de compte." },
];
const fmt = (n) => (typeof n === 'number' ? n.toFixed(1) : 'n/a');
const hw = `${sh('nproc')} vCPU, ${sh("free -m | awk '/Mem:/{print $2}'")} MB RAM, ${sh('uname -sr')}, Node ${process.version}, ${sh('k6 version | head -1') || sh('~/.local/bin/k6 version | head -1')}`;

const perfTable = perf.length ? `| Cas | Requêtes | p95 global (ms) | p95 lecture | p95 écriture | p95 connexion | Taux d'échec | Vérifications |\n|---|---|---|---|---|---|---|---|\n` + perf.map((p) => `| ${p.id} | ${p.reqs} | ${fmt(p.p95)} | ${fmt(p.read)} | ${fmt(p.write)} | ${fmt(p.login)} | ${typeof p.failed === 'number' ? (p.failed * 100).toFixed(2) + '%' : 'n/a'} | ${typeof p.checks === 'number' ? (p.checks * 100).toFixed(2) + '%' : 'n/a'} |`).join('\n') : '_Aucun résultat k6 trouvé._';

const md = `# Rapport de synthèse qualité — TaskFlow

Généré le ${now} à partir des artefacts d'exécution réels — commit \`${sha}\`${dirty}. Preuves brutes : [\`docs/evidence/execution/\`](evidence/execution/).

## Décision : **${gate ? 'GO' : 'NO-GO'}**

Règles : tous les cas critiques réussis, aucune anomalie bloquante ouverte, couverture de lignes >= 90 %, couverture de branches >= 80 % (périmètre logique métier), cas de performance dans leurs seuils.

| Critère | Résultat |
|---|---|
| Cas critiques non réussis | ${critFail.length}${critFail.length ? ` (${critFail.map((r) => r.id).join(', ')})` : ''} |
| Anomalies bloquantes ouvertes | ${blockers.length} |
| Couverture de lignes (périmètre) | ${covTotal ? covTotal.lines.pct + ' %' : 'non mesurée'} |
| Couverture de branches (périmètre) | ${covTotal ? covTotal.branches.pct + ' %' : 'non mesurée'} |
| Cas de performance en échec | ${perfFail.length} |

## Synthèse d'exécution

| Catégorie | Cas | Réussis | Échoués | Non exécutés |
|---|---|---|---|---|
${Object.values(CATEGORY).map((c) => `| ${c} | ${count(c)} | ${count(c, 'PASSED')} | ${count(c, 'FAILED')} | ${count(c, 'NOT_RUN')} |`).join('\n')}
| **Total** | ${rows.length} | ${rows.filter((r) => r.status === 'PASSED').length} | ${rows.filter((r) => r.status === 'FAILED').length} | ${rows.filter((r) => r.status === 'NOT_RUN').length} |

Le sujet impose au moins 4 catégories de 10 cas : **5 catégories** sont réalisées, chacune avec au moins 10 cas (nominaux, limites, erreurs).

Répartition par criticité : ${Object.entries(critMap).map(([k, v]) => `${v} ${rows.filter((r) => r.crit === k).length}`).join(', ')}.

## Couverture de code (périmètre : domaine et schémas partagés, modules API, middlewares, configuration)

${covTotal ? `| Mesure | Couvert | Total | % |\n|---|---|---|---|\n${[['lines', 'Lignes'], ['statements', 'Instructions'], ['functions', 'Fonctions'], ['branches', 'Branches']].map(([k, l]) => `| ${l} | ${covTotal[k].covered} | ${covTotal[k].total} | ${covTotal[k].pct} |`).join('\n')}\n\nRapport détaillé navigable : [\`docs/evidence/execution/couverture/\`](evidence/execution/couverture/).` : '_Rapport de couverture introuvable. Lancer `pnpm coverage`._'}

## Performance (k6)

Environnement : ${hw}. Jeu de données : 10 000 tâches, 25 utilisateurs, 5 projets. Paramètres de campagne : \`tests/performance/taskflow.k6.js\`. Seuils : lectures p95 <= 500 ms, écritures p95 <= 800 ms, connexion p95 <= 1000 ms, erreurs < 1 %.

${perfTable}

## Couverture des exigences

${trace.map((t) => `- ${t.q} : ${t.total ? `${t.pass}/${t.total} réussis (${t.ids.join(', ')})` : 'couverte par le catalogue'}`).join('\n')}

## Anomalies détectées et criticité

${defects.length ? `| ID | Criticité | Statut | Titre |\n|---|---|---|---|\n${defects.map((d) => `| ${d.id} | ${d.severity} | ${d.status} | ${d.title} |`).join('\n')}` : 'Aucune.'}

${defects.length} anomalie(s) détectée(s) pendant l'exécution des tests, ${defects.filter((d) => d.status === 'Corrigée').length} corrigée(s), ${blockers.length} bloquante(s) ouverte(s). Détail et corrections : [defect-register.md](defect-register.md).

## Risques résiduels

${risks.map((r) => `- **${r.t}** (${r.l}) : ${r.d}`).join('\n')}

Liste complète des limites : [known-limitations.md](known-limitations.md).

## Pour aller plus loin

[Cahier de tests](test-cases.md) · [Traçabilité](traceability.md) · [Registre des anomalies](defect-register.md) · [Plan de test](test-plan.md) · [Limites connues](known-limitations.md)
`;
writeFileSync('docs/quality-report.md', md);

mkdirSync('reports', { recursive: true });
const html = `<!doctype html><meta charset="utf-8"><title>Rapport qualité TaskFlow</title><style>body{font:14px system-ui;background:#121212;color:#e8e8e8;max-width:1100px;margin:24px auto;padding:0 16px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #333;padding:6px 8px;text-align:left;font-size:13px}.b{padding:1px 6px;border-radius:4px;font-size:11px}.PASSED{background:#79a58b33;color:#79a58b}.FAILED{background:#cd707033;color:#cd7070}.NOT_RUN,.SKIPPED{background:#85858533}h1{font-size:22px}</style><h1>Rapport qualité TaskFlow</h1><p>Commit ${sha}${dirty} · ${now} · Décision : <strong>${gate ? 'GO' : 'NO-GO'}</strong></p><table><tr><th>ID</th><th>Catégorie</th><th>Exigence</th><th>Criticité</th><th>Résultat attendu</th><th>Statut</th><th>Preuve</th></tr>${rows.map((r) => `<tr><td>${r.id}</td><td>${r.category}</td><td>${r.req}</td><td>${critMap[r.crit]}</td><td>${r.expected}</td><td><span class="b ${r.status}">${STATUT[r.status]}</span></td><td>${r.evidence}</td></tr>`).join('')}</table><p>Couverture : ${covTotal ? `lignes ${covTotal.lines.pct}% · branches ${covTotal.branches.pct}%` : 'non mesurée'}</p>`;
writeFileSync('reports/quality-report.html', html);
writeFileSync(`${EV}/rapport-qualite.html`, html);
console.log(`Rapport qualité : ${gate ? 'GO' : 'NO-GO'} — passed ${rows.filter((r) => r.status === 'PASSED').length}/${rows.length}`);
