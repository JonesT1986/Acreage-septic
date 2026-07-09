#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const siteBase = 'https://acreageseptic.ca';
const version = 'v8';
const excludedDirs = new Set([
  'node_modules', '.git', '.vercel', 'tools', 'data', 'fr',
  'assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor'
]);
const assetDirNames = new Set(['assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor']);

function exists(p) { return fs.existsSync(p); }
function read(p) { return fs.readFileSync(p, 'utf8'); }
function write(p, s) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); }
function norm(s) { return String(s || '').replaceAll('\\', '/'); }
function escAttr(s) { return String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;'); }
function escHtml(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') { cur += '"'; i++; }
      else inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      out.push(cur.trim()); cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function csvEscape(v) {
  const s = String(v ?? '');
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function readCsv(file) {
  if (!exists(file)) return [];
  const text = read(file).replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/).filter(Boolean);
  const headers = parseCsvLine(lines.shift()).map(h => h.trim());
  return lines.map(line => {
    const vals = parseCsvLine(line);
    const row = {};
    headers.forEach((h, i) => row[h] = vals[i] ?? '');
    return row;
  });
}

function walk(dir, out = []) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (item.name.startsWith('.')) continue;
    const full = path.join(dir, item.name);
    if (item.isDirectory()) {
      if (excludedDirs.has(item.name)) continue;
      walk(full, out);
    } else if (item.isFile() && item.name.toLowerCase().endsWith('.html')) {
      const rel = norm(path.relative(root, full));
      if (!rel.startsWith('fr/')) out.push(full);
    }
  }
  return out;
}

function htmlPathToUrl(rel) {
  rel = norm(rel);
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel.replace(/\.html$/i, '/');
}

function frenchUrlFor(englishUrl) {
  if (englishUrl === '/') return '/fr/';
  return '/fr' + englishUrl;
}

function frenchFilePathFor(rel) {
  return path.join(root, 'fr', rel);
}

function ensureLang(html, lang) {
  if (/<html\b[^>]*lang=/i.test(html)) return html.replace(/<html\b([^>]*?)lang=["'][^"']*["']([^>]*)>/i, `<html$1lang="${lang}"$2>`);
  if (/<html\b/i.test(html)) return html.replace(/<html\b([^>]*)>/i, `<html$1 lang="${lang}">`);
  return `<!doctype html><html lang="${lang}"><head></head><body>${html}</body></html>`;
}

function stripManaged(html) {
  return html
    .replace(/\n?\s*<link[^>]+data-as-fr=["'][^"']+["'][^>]*>\s*/gi, '\n')
    .replace(/\n?\s*<link[^>]+data-as8=["'][^"']+["'][^>]*>\s*/gi, '\n')
    .replace(/\n?\s*<style[^>]+id=["']as-fr-v7-css["'][\s\S]*?<\/style>\s*/gi, '\n')
    .replace(/\n?\s*<style[^>]+id=["']as8-language-css["'][\s\S]*?<\/style>\s*/gi, '\n')
    .replace(/\n?\s*<div class=["']as-fr-toggle["'][\s\S]*?<\/div>\s*/gi, '\n')
    .replace(/\n?\s*<section class=["']as-fr-note["'][\s\S]*?<\/section>\s*/gi, '\n')
    .replace(/\n?\s*<div class=["']as8-langbar["'][\s\S]*?<\/div>\s*/gi, '\n')
    .replace(/\n?\s*<section class=["']as8-fr-intro["'][\s\S]*?<\/section>\s*/gi, '\n');
}

function languageCss() {
  return `<style id="as8-language-css">
:root{--as8-green:#16a34a;--as8-green-dark:#15803d;--as8-green-soft:#dcfce7;--as8-blue:#0f172a;--as8-muted:#475569;--as8-line:#dbe4ea;--as8-bg:#f8fafc;--as8-card:#fff}.as8-langbar{max-width:1120px;margin:12px auto 0;padding:0 18px;font-family:inherit;display:flex;justify-content:flex-end}.as8-langbar a{display:inline-flex;align-items:center;gap:8px;border:1px solid #bbf7d0;background:#fff;color:#166534;border-radius:999px;padding:8px 13px;text-decoration:none;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.06)}.as8-langbar a span{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:999px;background:#16a34a;color:#fff;font-size:.78rem}.as8-fr-intro{max-width:1120px;margin:16px auto 0;padding:0 18px;font-family:inherit}.as8-fr-intro>div{display:grid;grid-template-columns:1fr auto;gap:16px;align-items:center;border:1px solid #bbf7d0;border-radius:24px;background:linear-gradient(135deg,#f0fdf4 0%,#fff 62%,#eff6ff 100%);padding:16px 18px;box-shadow:0 10px 22px rgba(15,23,42,.06)}.as8-fr-intro strong{display:block;color:#16a34a;font-size:clamp(1.3rem,2.3vw,2rem);letter-spacing:-.03em;line-height:1}.as8-fr-intro p{margin:5px 0 0;color:#475569;line-height:1.45}.as8-fr-intro a{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;background:#16a34a;color:#fff;padding:10px 14px;text-decoration:none;font-weight:900;white-space:nowrap}.as8-fr .as6-hero h1,.as8-fr .as6-panel h2,.as8-fr .as6-service-card b,.as8-fr .as6-installer h3,.as8-fr h1,.as8-fr h2{color:#16a34a}.as8-fr .as6-hero,.as8-fr .as6-split{border-color:#bbf7d0}.as8-fr img[data-as8-image-text-review="true"]{outline:0}@media(max-width:820px){.as8-langbar{justify-content:flex-start}.as8-fr-intro>div{grid-template-columns:1fr}.as8-fr-intro a{width:max-content}}
</style>`;
}

function insertHead(html, currentUrl, englishUrl, frenchUrl) {
  html = stripManaged(html);
  const currentAbs = siteBase + currentUrl;
  const enAbs = siteBase + englishUrl;
  const frAbs = siteBase + frenchUrl;
  const block = `
<link data-as8="${version}" rel="canonical" href="${currentAbs}">
<link data-as8="${version}" rel="alternate" hreflang="en-CA" href="${enAbs}">
<link data-as8="${version}" rel="alternate" hreflang="fr-CA" href="${frAbs}">
<link data-as8="${version}" rel="alternate" hreflang="x-default" href="${enAbs}">
${languageCss()}`;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${block}\n</head>`);
  return block + '\n' + html;
}

function insertToggle(html, targetUrl, lang) {
  const label = lang === 'fr-CA' ? 'English' : 'Français';
  const badge = lang === 'fr-CA' ? 'EN' : 'FR';
  const block = `\n<div class="as8-langbar" data-as8="${version}"><a href="${targetUrl}" aria-label="${label}"><span>${badge}</span>${label}</a></div>`;
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${block}`);
  return block + '\n' + html;
}

function addBodyClass(html) {
  if (/<body\b/i.test(html)) {
    return html.replace(/<body\b([^>]*)>/i, (m, attrs) => {
      if (/class=["']/.test(attrs)) return `<body${attrs.replace(/class=["']([^"']*)["']/, (_cm, cls) => `class="${cls} as8-fr"`)}>`;
      return `<body${attrs} class="as8-fr">`;
    });
  }
  return `<body class="as8-fr">${html}</body>`;
}

const phrasePairs = [
  ['Acreage Septic | Septic Pumping, Tank Installation, Replacement &amp; Repairs', 'Acreage Septic | Vidange, installation, remplacement et réparation septique'],
  ['Acreage Septic | Septic Pumping, Tank Installation, Replacement & Repairs', 'Acreage Septic | Vidange, installation, remplacement et réparation septique'],
  ['Septic Pumping, Tank Installation, Replacement &amp; Repairs', 'Vidange, installation, remplacement et réparation septique'],
  ['Septic Pumping, Tank Installation, Replacement & Repairs', 'Vidange, installation, remplacement et réparation septique'],
  ['Septic Pumping, Tank Installation &amp; Repair Leads Across Rural Canada', 'Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Septic Pumping, Tank Installation & Repair Leads Across Rural Canada', 'Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Local Septic Pumping, Tank Installation &amp; Repair Leads Across Rural Canada', 'Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Local Septic Pumping, Tank Installation & Repair Leads Across Rural Canada', 'Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Find septic pumping, holding-tank service, tank installation, replacement, inspections, and repairs across 1,762 Canadian communities. Confirm contractor services, travel area, timing, permits, and price directly by phone.', 'Trouvez des services de vidange septique, de réservoir de rétention, d’installation, de remplacement, d’inspection et de réparation dans les communautés rurales du Canada. Confirmez les services, la zone desservie, les délais, les permis et les prix directement par téléphone.'],
  ['Find rural septic pumping, holding-tank service, septic tank installation, replacement, inspections and repairs across Canada. Confirm contractor services and travel areas by phone.', 'Trouvez des services ruraux de vidange, de réservoir de rétention, d’installation de fosse septique, de remplacement, d’inspection et de réparation partout au Canada. Confirmez les services et les zones desservies par téléphone.'],
  ['Pump-out or bigger install job?', 'Vidange ou installation plus importante?'],
  ['Choose the right septic contact', 'Choisir le bon contact septique'],
  ['Use the local contact for pump-outs. Use an approved installer lead for tanks, replacements, fields, mounds, pumps, and larger repairs.', 'Utilisez le contact local pour les vidanges. Utilisez une piste d’installateur approuvé pour les fosses, les remplacements, les champs d’épuration, les tertres, les pompes et les réparations majeures.'],
  ['Use listed pump-out contact', 'Utiliser le contact de vidange'],
  ['Pumping and maintenance', 'Vidange et entretien'],
  ['Full tanks, holding tank pump-outs, backups, odours, slow drains, and routine service.', 'Fosses pleines, vidanges de réservoirs de rétention, refoulements, odeurs, drains lents et entretien régulier.'],
  ['Use the closest listed contact.', 'Utilisez le contact le plus près indiqué.'],
  ['Install and replacement', 'Installation et remplacement'],
  ['Tank installs, replacement tanks, holding tanks, fields, mounds, pumps, alarms, and larger repairs.', 'Installations de fosses, remplacements, réservoirs de rétention, champs d’épuration, tertres, pompes, alarmes et réparations majeures.'],
  ['Installers may service a wider rural area.', 'Les installateurs desservent souvent une zone rurale plus large.'],
  ['Installer may service a wider rural area.', 'L’installateur peut desservir une zone rurale plus large.'],
  ['Installers may cover a wider rural area.', 'Les installateurs peuvent desservir une zone rurale plus large.'],
  ['Installer may cover a wider rural area.', 'L’installateur peut desservir une zone rurale plus large.'],
  ['Approved installer lead', 'Piste d’installateur approuvé'],
  ['Installer lead being confirmed', 'Piste d’installateur en vérification'],
  ['AcreageSeptic.ca will add approved installer leads for rural Canada after the contractor service area, install work, and contact details are confirmed.', 'AcreageSeptic.ca ajoutera des pistes d’installateurs approuvés pour le Canada rural après vérification de la zone desservie, des travaux offerts et des coordonnées.'],
  ['View installer service areas', 'Voir les zones desservies par les installateurs'],
  ['Services to confirm', 'Services à confirmer'],
  ['How it works', 'Fonctionnement'],
  ['Septic Tank Installation', 'Installation de fosse septique'],
  ['Septic Tank Replacement', 'Remplacement de fosse septique'],
  ['Holding Tank Installation', 'Installation de réservoir de rétention'],
  ['Septic Field and Mound Systems', 'Champs d’épuration et tertres filtrants'],
  ['Septic Installers', 'Installateurs septiques'],
  ['Septic installer service areas', 'Zones desservies par les installateurs septiques'],
  ['Tank Installation', 'Installation de fosse'],
  ['Tank Replacement', 'Remplacement de fosse'],
  ['Tank installs', 'Installations de fosses'],
  ['Tank installation', 'Installation de fosse'],
  ['Tank replacement', 'Remplacement de fosse'],
  ['Holding tanks', 'Réservoirs de rétention'],
  ['Holding tank', 'Réservoir de rétention'],
  ['Fields and mounds', 'Champs et tertres'],
  ['Field and mound systems', 'Champs et tertres filtrants'],
  ['approved installer leads', 'pistes d’installateurs approuvés'],
  ['Approved installer leads', 'Pistes d’installateurs approuvés'],
  ['approved installer', 'installateur approuvé'],
  ['Approved installer', 'Installateur approuvé'],
  ['septic pumping', 'vidange septique'],
  ['Septic pumping', 'Vidange septique'],
  ['holding-tank service', 'service de réservoir de rétention'],
  ['holding tank', 'réservoir de rétention'],
  ['septic tank installation', 'installation de fosse septique'],
  ['Septic tank installation', 'Installation de fosse septique'],
  ['septic tank replacement', 'remplacement de fosse septique'],
  ['Septic tank replacement', 'Remplacement de fosse septique'],
  ['septic inspections', 'inspections septiques'],
  ['Septic inspections', 'Inspections septiques'],
  ['septic repairs', 'réparations septiques'],
  ['Septic repairs', 'Réparations septiques'],
  ['emergency septic service', 'service septique d’urgence'],
  ['Emergency septic service', 'Service septique d’urgence'],
  ['service area', 'zone desservie'],
  ['Service area', 'Zone desservie'],
  ['travel area', 'zone de déplacement'],
  ['Travel area', 'Zone de déplacement'],
  ['Confirm contractor services', 'Confirmez les services du fournisseur'],
  ['Confirm services', 'Confirmez les services'],
  ['by phone', 'par téléphone'],
  ['near you', 'près de chez vous'],
  ['Near you', 'Près de chez vous'],
  ['Across Canada', 'Partout au Canada'],
  ['Rural Canada', 'Canada rural'],
  ['rural Canada', 'Canada rural'],
  ['Back to provinces', 'Retour aux provinces'],
  ['Home', 'Accueil'],
  ['New systems', 'Nouveaux systèmes'],
  ['Installs and replacements', 'Installations et remplacements'],
  ['Call now', 'Appeler maintenant'],
  ['Call', 'Appeler'],
  ['Phone', 'Téléphone'],
  ['Website', 'Site Web'],
  ['Permits', 'Permis'],
  ['Permit', 'Permis'],
  ['Prices', 'Prix'],
  ['Price', 'Prix'],
  ['Saskatchewan', 'Saskatchewan'],
  ['Alberta', 'Alberta'],
  ['Manitoba', 'Manitoba'],
  ['Ontario', 'Ontario'],
  ['Quebec', 'Québec'],
  ['British Columbia', 'Colombie-Britannique'],
  ['New Brunswick', 'Nouveau-Brunswick'],
  ['Nova Scotia', 'Nouvelle-Écosse'],
  ['Prince Edward Island', 'Île-du-Prince-Édouard'],
  ['Newfoundland and Labrador', 'Terre-Neuve-et-Labrador']
];

const wordPairs = [
  [/\bcluster\b/gi, m => m[0] === 'C' ? 'Service area' : 'service area'],
  [/\bclusters\b/gi, m => m[0] === 'C' ? 'Service areas' : 'service areas'],
  [/\bSeptic\b/g, 'Septique'], [/\bseptic\b/g, 'septique'],
  [/\bPumping\b/g, 'Vidange'], [/\bpumping\b/g, 'vidange'],
  [/\bInstallers\b/g, 'Installateurs'], [/\binstallers\b/g, 'installateurs'],
  [/\bInstaller\b/g, 'Installateur'], [/\binstaller\b/g, 'installateur'],
  [/\bInstallation\b/g, 'Installation'], [/\binstallation\b/g, 'installation'],
  [/\bReplacement\b/g, 'Remplacement'], [/\breplacement\b/g, 'remplacement'],
  [/\bRepairs\b/g, 'Réparations'], [/\brepairs\b/g, 'réparations'],
  [/\bRepair\b/g, 'Réparation'], [/\brepair\b/g, 'réparation'],
  [/\bInspections\b/g, 'Inspections'], [/\binspections\b/g, 'inspections'],
  [/\bInspection\b/g, 'Inspection'], [/\binspection\b/g, 'inspection'],
  [/\bContractors\b/g, 'Fournisseurs'], [/\bcontractors\b/g, 'fournisseurs'],
  [/\bContractor\b/g, 'Fournisseur'], [/\bcontractor\b/g, 'fournisseur'],
  [/\bServices\b/g, 'Services'], [/\bservices\b/g, 'services'],
  [/\bTank\b/g, 'Fosse'], [/\btank\b/g, 'fosse']
];

function translatePlainText(text) {
  let out = String(text || '');
  out = out.split('AcreageSeptic.ca').join('%%BRAND_DOT%%');
  out = out.split('Acreage Septic').join('%%BRAND_SPACE%%');
  const pairs = [...phrasePairs].sort((a, b) => b[0].length - a[0].length);
  for (const [en, fr] of pairs) out = out.split(en).join(fr);
  for (const [rx, fr] of wordPairs) out = out.replace(rx, fr);
  out = out.split('%%BRAND_SPACE%%').join('Acreage Septic');
  out = out.split('%%BRAND_DOT%%').join('AcreageSeptic.ca');
  return out;
}

function cleanPublicClusterLanguage(html) {
  return html.replace(/2\s*(?:to|-)\s*3\s+nearby\s+clusters/gi, 'a wider rural area')
             .replace(/nearby\s+clusters/gi, 'nearby service areas')
             .replace(/\bclusters\b/gi, 'service areas')
             .replace(/\bcluster\b/gi, 'service area');
}

function translateTagAttributes(tag) {
  tag = tag.replace(/(<meta\b[^>]*name=["']description["'][^>]*content=["'])([^"']*)(["'][^>]*>)/i, (_m, a, b, c) => a + escAttr(translatePlainText(b)) + c);
  tag = tag.replace(/(<meta\b[^>]*content=["'])([^"']*)(["'][^>]*name=["']description["'][^>]*>)/i, (_m, a, b, c) => a + escAttr(translatePlainText(b)) + c);
  tag = tag.replace(/\b(alt|aria-label|title)=(["'])(.*?)\2/gi, (_m, attr, q, val) => `${attr}=${q}${escAttr(translatePlainText(val))}${q}`);
  return tag;
}

function isAssetHref(href) {
  if (!href.startsWith('/')) return true;
  const first = href.split('/').filter(Boolean)[0];
  return assetDirNames.has(first);
}

function localizeFrenchLinks(tag) {
  return tag.replace(/\bhref=(["'])([^"']+)\1/gi, (m, q, href) => {
    if (isAssetHref(href)) return m;
    if (href.startsWith('/fr/')) return m;
    if (href === '/') return `href=${q}/fr/${q}`;
    return `href=${q}/fr${href}${q}`;
  });
}

function normalizeSrc(src) {
  if (!src) return '';
  let s = src.trim();
  try {
    const u = new URL(s);
    s = u.pathname;
  } catch {}
  return s.replace(/^[.][/]/, '/').replace(/\/index\.html$/i, '/');
}

function buildImageMap() {
  const csvPath = path.join(root, 'data', 'french-image-map.csv');
  const rows = readCsv(csvPath);
  const map = new Map();
  for (const row of rows) {
    if ((row.status || '').trim().toLowerCase() !== 'active') continue;
    const key = normalizeSrc(row.english_src);
    if (!key || !row.french_src) continue;
    map.set(key, { french_src: row.french_src.trim(), alt_fr: (row.alt_fr || '').trim() });
  }
  return map;
}

function imageLooksTextHeavy(src, alt, cls) {
  const hay = `${src} ${alt} ${cls}`.toLowerCase();
  if (!hay) return false;
  const tokens = ['banner','hero','cta','call','approved','installer','install','installation','pumping','pump','replacement','repair','inspection','service-card','card','badge','logo'];
  return tokens.some(t => hay.includes(t));
}

function replaceFrenchImageAttrs(tag, imageMap, reviewRows, pageUrl) {
  if (!/^<img\b/i.test(tag)) return tag;
  let src = '';
  let alt = '';
  let cls = '';
  tag.replace(/\bsrc=(["'])([^"']+)\1/i, (_m, _q, v) => src = v);
  tag.replace(/\balt=(["'])([^"']*)\1/i, (_m, _q, v) => alt = v);
  tag.replace(/\bclass=(["'])([^"']*)\1/i, (_m, _q, v) => cls = v);
  const key = normalizeSrc(src);
  const mapped = imageMap.get(key);
  let out = tag;
  if (mapped) {
    out = out.replace(/\bsrc=(["'])([^"']+)\1/i, (_m, q) => `src=${q}${mapped.french_src}${q}`);
    if (mapped.alt_fr) {
      if (/\balt=(["'])[^"']*\1/i.test(out)) out = out.replace(/\balt=(["'])([^"']*)\1/i, (_m, q) => `alt=${q}${escAttr(mapped.alt_fr)}${q}`);
      else out = out.replace(/^<img\b/i, `<img alt="${escAttr(mapped.alt_fr)}"`);
    }
    out = out.replace(/^<img\b/i, '<img data-as8-fr-image="mapped"');
  } else if (imageLooksTextHeavy(src, alt, cls)) {
    out = out.replace(/^<img\b/i, '<img data-as8-image-text-review="true"');
    reviewRows.push({ page: pageUrl, src, alt, className: cls, reason: 'possible English text image, add to data/french-image-map.csv if the graphic has English words' });
  }
  return out;
}

function translateAndLocalizeHtml(html, imageMap, reviewRows, frenchUrl) {
  const protectedBlocks = [];
  html = html.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, (block) => {
    const key = `%%AS8_PROTECTED_${protectedBlocks.length}%%`;
    protectedBlocks.push(block);
    return key;
  });
  const parts = html.split(/(<[^>]+>)/g);
  const translated = parts.map(part => {
    if (part.startsWith('<')) {
      let tag = part;
      tag = localizeFrenchLinks(translateTagAttributes(tag));
      tag = replaceFrenchImageAttrs(tag, imageMap, reviewRows, frenchUrl);
      return tag;
    }
    return translatePlainText(part);
  }).join('');
  return translated.replace(/%%AS8_PROTECTED_(\d+)%%/g, (_m, i) => protectedBlocks[Number(i)]);
}

function addFrenchIntro(html, englishUrl) {
  if (html.includes('data-as8-fr-intro')) return html;
  const block = `
<section class="as8-fr-intro" data-as8="${version}" data-as8-fr-intro="true"><div><div><strong>Service en français</strong><p>Trouvez un contact pour la vidange, l’installation, le remplacement ou la réparation d’un système septique. Confirmez toujours les services, la zone desservie, les permis et les prix directement avec le fournisseur.</p></div><a href="${englishUrl}">English</a></div></section>`;
  if (/<main\b[^>]*>/i.test(html)) return html.replace(/<main\b([^>]*)>/i, `<main$1>${block}`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${block}`);
  return block + '\n' + html;
}

function processEnglishPage(abs, imageMap, reviewRows) {
  const rel = norm(path.relative(root, abs));
  const englishUrl = htmlPathToUrl(rel);
  const frenchUrl = frenchUrlFor(englishUrl);

  let en = read(abs);
  en = cleanPublicClusterLanguage(en);
  en = ensureLang(en, 'en-CA');
  en = insertHead(en, englishUrl, englishUrl, frenchUrl);
  en = insertToggle(en, frenchUrl, 'en-CA');
  write(abs, en);

  let fr = read(abs);
  fr = cleanPublicClusterLanguage(fr);
  fr = ensureLang(fr, 'fr-CA');
  fr = addBodyClass(fr);
  fr = insertHead(fr, frenchUrl, englishUrl, frenchUrl);
  fr = translateAndLocalizeHtml(fr, imageMap, reviewRows, frenchUrl);
  fr = addFrenchIntro(fr, englishUrl);
  fr = insertToggle(fr, englishUrl, 'fr-CA');
  write(frenchFilePathFor(rel), fr);
}

function updateSitemap(htmlFiles) {
  const sitemap = path.join(root, 'sitemap.xml');
  if (!exists(sitemap)) return { added: 0, reason: 'sitemap.xml not found' };
  let xml = read(sitemap);
  let added = 0;
  for (const abs of htmlFiles) {
    const rel = norm(path.relative(root, abs));
    const frUrl = siteBase + frenchUrlFor(htmlPathToUrl(rel));
    if (xml.includes(`<loc>${frUrl}</loc>`)) continue;
    const entry = `\n  <url>\n    <loc>${frUrl}</loc>\n  </url>`;
    if (xml.includes('</urlset>')) xml = xml.replace('</urlset>', `${entry}\n</urlset>`);
    else xml += entry;
    added++;
  }
  if (added) write(sitemap, xml);
  return { added, reason: '' };
}

function writeImageReviewReport(rows) {
  const report = path.join(root, 'data', 'french-image-review-report.csv');
  const header = 'page,src,alt,class,reason\n';
  const body = rows.map(r => [r.page, r.src, r.alt, r.className, r.reason].map(csvEscape).join(',')).join('\n');
  write(report, header + body + (body ? '\n' : ''));
}

function ensureDataFiles() {
  const dataDir = path.join(root, 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const map = path.join(dataDir, 'french-image-map.csv');
  if (!exists(map)) write(map, 'english_src,french_src,alt_fr,status\n');
  const leads = path.join(dataDir, 'approved-installer-leads.csv');
  if (!exists(leads)) write(leads, 'province,areas,towns,business,phone,website,services,notes,status\n');
}

ensureDataFiles();
const htmlFiles = walk(root);
if (htmlFiles.length === 0) {
  console.log('Scanned English HTML files: 0');
  console.log('Run this from the main website folder beside index.html.');
  process.exit(1);
}
const imageMap = buildImageMap();
const reviewRows = [];
let processed = 0;
for (const abs of htmlFiles) { processEnglishPage(abs, imageMap, reviewRows); processed++; }
const sitemapResult = updateSitemap(htmlFiles);
writeImageReviewReport(reviewRows);

console.log(`Scanned English HTML files: ${htmlFiles.length}`);
console.log(`French pages created or refreshed: ${processed}`);
console.log(`English pages updated with language toggle and hreflang: ${processed}`);
console.log(`Active French image mappings loaded: ${imageMap.size}`);
console.log(`Possible English text images reported: ${reviewRows.length}`);
console.log(`French sitemap URLs added: ${sitemapResult.added}`);
console.log('French folder: /fr/');
console.log('Image report: data/french-image-review-report.csv');
console.log('Check: /fr/ and /fr/quebec/ before deploying.');
