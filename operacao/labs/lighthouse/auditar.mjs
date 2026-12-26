#!/usr/bin/env node
// Auditoria de SEO técnico, performance, acessibilidade e boas práticas com o Lighthouse (labs).
// Uso:
//   node auditar.mjs <url | pasta | arquivo.html> [--saida pasta] [--desktop] [--min-seo 90]
// Exemplos:
//   node auditar.mjs ../../../public/site-para-marcenaria
//   node auditar.mjs https://exemplo.com.br --desktop
// Gera: relatorio.html (abrir no navegador), relatorio.json e resumo.md (em português).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const args = process.argv.slice(2);
if (!args.length || args.includes('-h') || args.includes('--help')) {
  console.log('Uso: node auditar.mjs <url | pasta | arquivo.html> [--saida pasta] [--desktop] [--min-seo 90]');
  process.exit(args.length ? 0 : 1);
}
const opt = (nome, padrao) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : padrao;
};
const alvo = args[0];
const saida = path.resolve(opt('--saida', 'relatorio-lighthouse'));
const desktop = args.includes('--desktop');
const minSeo = Number(opt('--min-seo', '0'));

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// Servidor estático mínimo só na máquina (127.0.0.1), para auditar pastas de prévias/sites sem publicar.
function servir(raiz, pagina) {
  return new Promise((ok) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let f = path.join(raiz, p);
      if (!f.startsWith(raiz)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
      if (!fs.existsSync(f)) { res.writeHead(404); return res.end('404'); }
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(f).toLowerCase()] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => ok({ srv, url: `http://127.0.0.1:${srv.address().port}/${pagina}` }));
  });
}

let srv = null;
let url = alvo;
if (!/^https?:\/\//i.test(alvo)) {
  const abs = path.resolve(alvo);
  if (!fs.existsSync(abs)) { console.error(`Não encontrei: ${abs}`); process.exit(1); }
  const ehPasta = fs.statSync(abs).isDirectory();
  const s = await servir(ehPasta ? abs : path.dirname(abs), ehPasta ? '' : path.basename(abs));
  srv = s.srv; url = s.url;
}

const chrome = await chromeLauncher.launch({
  chromePath: process.env.CHROME_PATH || undefined,
  chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu'],
});
const t0 = Date.now();
let lhr, report;
try {
  const r = await lighthouse(url, {
    port: chrome.port, output: ['html', 'json'], logLevel: 'error', locale: 'pt-BR',
    onlyCategories: ['seo', 'performance', 'accessibility', 'best-practices'],
  }, desktop ? (await import('lighthouse/core/config/desktop-config.js')).default : undefined);
  lhr = r.lhr; report = r.report;
} finally {
  await chrome.kill();
  if (srv) srv.close();
}

fs.mkdirSync(saida, { recursive: true });
fs.writeFileSync(path.join(saida, 'relatorio.html'), report[0]);
fs.writeFileSync(path.join(saida, 'relatorio.json'), report[1]);

const nomes = { seo: 'SEO', performance: 'Performance', accessibility: 'Acessibilidade', 'best-practices': 'Boas práticas' };
const notas = Object.entries(lhr.categories).map(([k, c]) => [nomes[k] || k, Math.round((c.score ?? 0) * 100)]);
// Problemas = auditorias com peso na nota e que não passaram, das mais importantes para as menos.
const peso = {};
for (const c of Object.values(lhr.categories)) for (const a of c.auditRefs) peso[a.id] = Math.max(peso[a.id] || 0, a.weight);
const problemas = Object.values(lhr.audits)
  .filter((a) => a.score !== null && a.score < 1 && !['informative', 'manual', 'notApplicable'].includes(a.scoreDisplayMode))
  .sort((a, b) => (peso[b.id] || 0) - (peso[a.id] || 0) || a.score - b.score);

const linhas = [
  `# Auditoria Lighthouse — ${alvo}`, '',
  `Data: ${new Date().toLocaleString('pt-BR')} · Modo: ${desktop ? 'desktop' : 'celular'} · Lighthouse ${lhr.lighthouseVersion}`, '',
  '| Categoria | Nota |', '|---|---|', ...notas.map(([n, v]) => `| ${n} | ${v} |`), '',
  `## O que corrigir (${problemas.length})`, '',
  ...(problemas.length ? problemas.map((a) => `- **${a.title}**${a.displayValue ? ` (${a.displayValue})` : ''} — \`${a.id}\``) : ['Nada a corrigir.']),
  '', 'Detalhes de cada item: abrir `relatorio.html`.',
];
fs.writeFileSync(path.join(saida, 'resumo.md'), linhas.join('\n') + '\n');

console.log(notas.map(([n, v]) => `${n}: ${v}`).join(' · '));
for (const a of problemas.slice(0, 10)) console.log(` - ${a.title}`);
console.log(`Relatórios em ${saida} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

const seo = Math.round((lhr.categories.seo?.score ?? 0) * 100);
if (minSeo && seo < minSeo) { console.error(`SEO ${seo} abaixo do mínimo ${minSeo}`); process.exit(2); }
