#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const siteBase = 'https://acreageseptic.ca';
const version = 'v9';
const contactEmail = 'info@acreageseptic.ca';
const excludedDirs = new Set(['node_modules', '.git', '.vercel', 'tools', 'data', 'fr', 'assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor', 'public', 'media', 'static', 'logos', 'icons']);
const assetFolders = new Set(['assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor', 'media', 'static', 'logos', 'icons']);
const assetExt = new Set(['.png','.jpg','.jpeg','.webp','.gif','.svg','.ico','.css','.js','.woff','.woff2','.ttf','.otf','.pdf','.avif','.mp4','.webm']);

function exists(p){ return fs.existsSync(p); }
function read(p){ return fs.readFileSync(p, 'utf8'); }
function write(p, s){ fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); }
function norm(s){ return String(s || '').replaceAll('\\', '/'); }
function escHtml(s){ return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function escAttr(s){ return String(s ?? '').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;'); }
function stripTags(s){ return String(s || '').replace(/<script\b[\s\S]*?<\/script>/gi,' ').replace(/<style\b[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(); }
function isExternal(u){ return /^(https?:|mailto:|tel:|sms:|javascript:|data:|blob:|#)/i.test(String(u || '').trim()); }
function stripHashAndQuery(u){ return String(u || '').split('#')[0].split('?')[0]; }
function pathExt(u){ return path.extname(stripHashAndQuery(u).toLowerCase()); }
function firstFolder(p){ return String(p || '').replace(/^\.\//,'').replace(/^\/+/,'').split('/')[0]; }
function looksAsset(u){
  const clean = stripHashAndQuery(u || '').trim();
  if (!clean) return false;
  const ext = pathExt(clean);
  if (assetExt.has(ext)) return true;
  return assetFolders.has(firstFolder(clean));
}
function resolveUrl(url, pageUrl){
  const u = String(url || '').trim();
  if (!u || isExternal(u)) return u;
  try {
    const resolved = new URL(u, new URL(pageUrl || '/', siteBase));
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return u;
  }
}
function rootAssetUrl(url, pageUrl){
  const u = String(url || '').trim();
  if (!u || isExternal(u)) return u;
  const resolved = resolveUrl(u, pageUrl);
  if (looksAsset(resolved)) return resolved.startsWith('/') ? resolved : '/' + resolved.replace(/^\/+/,'');
  if (looksAsset(u)) return '/' + u.replace(/^\.\//,'').replace(/^\/+/,'');
  return resolved;
}
function frenchUrlFor(enUrl){ return enUrl === '/' ? '/fr/' : '/fr' + enUrl; }
function englishUrlFromFrench(frUrl){ return frUrl === '/fr/' ? '/' : frUrl.replace(/^\/fr/, '') || '/'; }
function frenchHref(href, pageUrl){
  const h = String(href || '').trim();
  if (!h || isExternal(h)) return h;
  const resolved = resolveUrl(h, pageUrl);
  if (looksAsset(resolved) || looksAsset(h)) return rootAssetUrl(h, pageUrl);
  if (resolved.startsWith('/fr/')) return resolved;
  if (resolved === '/') return '/fr/';
  return '/fr' + resolved;
}
function htmlPathToUrl(rel){
  rel = norm(rel);
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel.replace(/\.html$/i, '/');
}
function frenchFilePathFor(rel){ return path.join(root, 'fr', rel); }
function walk(dir, out=[]){
  for (const item of fs.readdirSync(dir, { withFileTypes:true })) {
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
function ensureLang(html, lang){
  if (/<html\b[^>]*lang=/i.test(html)) return html.replace(/<html\b([^>]*?)lang=["'][^"']*["']([^>]*)>/i, `<html$1lang="${lang}"$2>`);
  if (/<html\b/i.test(html)) return html.replace(/<html\b([^>]*)>/i, `<html$1 lang="${lang}">`);
  return `<!doctype html><html lang="${lang}"><head></head><body>${html}</body></html>`;
}
function stripManaged(html){
  return String(html || '')
    .replace(/\n?\s*<link[^>]+data-as(?:-fr|6|7|8|9|10)?=["'][^"']+["'][^>]*>\s*/gi, '\n')
    .replace(/\n?\s*<style[^>]+id=["']as(?:-fr-v7-css|8-language-css|9-language-css|10-language-css|9-contact-css)["'][\s\S]*?<\/style>\s*/gi, '\n')
    .replace(/\n?\s*<div\b[^>]*class=["'][^"']*as(?:-fr-toggle|8-langbar|9-langbar|10-langbar|9-contactbar)[^"']*["'][\s\S]*?<\/div>\s*/gi, '\n')
    .replace(/\n?\s*<section\b[^>]*class=["'][^"']*as(?:-fr-note|8-fr-intro|9-fr-hero|10-fr-hero|9-contact)[^"']*["'][\s\S]*?<\/section>\s*/gi, '\n')
    .replace(/\s*data-as(?:8|9|10)-review=["']true["']/gi, '')
    .replace(/\s*data-as(?:8|9|10)-fr-image=["'][^"']+["']/gi, '');
}
function cleanCluster(html){
  return String(html || '')
    .replace(/2\s*(?:to|-)\s*3\s+nearby\s+clusters/gi, 'a wider rural area')
    .replace(/nearby\s+clusters/gi, 'nearby service areas')
    .replace(/\bclusters\b/gi, 'service areas')
    .replace(/\bcluster\b/gi, 'service area');
}
function css(){ return `<style id="as9-language-css">
:root{--as9-green:#16a34a;--as9-green-dark:#15803d;--as9-green-soft:#dcfce7;--as9-blue:#0f172a;--as9-muted:#475569;--as9-line:#dbe4ea;--as9-card:#fff}.as9-langbar{max-width:1120px;margin:12px auto 0;padding:0 18px;font-family:inherit;display:flex;justify-content:flex-end;gap:10px}.as9-langbar a,.as9-contactbar a{display:inline-flex;align-items:center;gap:8px;border:1px solid #bbf7d0;background:#fff;color:#166534;border-radius:999px;padding:8px 13px;text-decoration:none;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.06)}.as9-langbar a span{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:999px;background:#16a34a;color:#fff;font-size:.78rem}.as9-contactbar{max-width:1120px;margin:14px auto;padding:0 18px;display:flex;justify-content:center;font-family:inherit}.as9-contactbar a{background:#f0fdf4}.as9-fr-page{font-family:inherit;color:#0f172a;background:#fff}.as9-fr-wrap{max-width:1120px;margin:0 auto;padding:0 18px}.as9-fr-hero{margin:18px auto 18px}.as9-fr-hero-inner{border:1px solid #bbf7d0;border-radius:30px;background:linear-gradient(135deg,#f0fdf4 0%,#fff 58%,#eff6ff 100%);padding:clamp(20px,3.6vw,42px);box-shadow:0 20px 50px rgba(15,23,42,.09);display:grid;grid-template-columns:minmax(0,1.35fr) minmax(260px,.65fr);gap:22px;align-items:center}.as9-kicker{display:inline-flex;border-radius:999px;background:#dcfce7;color:#166534;font-weight:900;padding:8px 13px;margin:0 0 12px}.as9-fr-hero h1{margin:0;color:#16a34a;font-size:clamp(2.15rem,5.2vw,4.9rem);line-height:.94;letter-spacing:-.06em}.as9-fr-hero p{max-width:760px;margin:14px 0 0;color:#475569;font-size:clamp(1rem,1.35vw,1.18rem);line-height:1.56}.as9-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.as9-btn{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;padding:12px 17px;text-decoration:none;font-weight:950;border:1px solid #bbf7d0}.as9-btn.primary{background:#16a34a;color:#fff;border-color:#16a34a}.as9-btn.secondary{background:#fff;color:#166534}.as9-photo{min-height:210px;border-radius:24px;border:1px solid #bbf7d0;background:#dcfce7;overflow:hidden;display:grid;place-items:center}.as9-photo img{width:100%;height:100%;object-fit:cover;display:block}.as9-photo .fallback{padding:24px;text-align:center;color:#166534;font-weight:950;font-size:1.1rem}.as9-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0}.as9-card{background:#fff;border:1px solid #dbe4ea;border-radius:22px;padding:18px;box-shadow:0 12px 28px rgba(15,23,42,.06)}.as9-card strong{display:block;color:#16a34a;font-size:1.05rem;margin-bottom:5px}.as9-card p{margin:0;color:#475569;line-height:1.5}.as9-section{margin:18px auto}.as9-section h2{color:#16a34a;font-size:clamp(1.7rem,3vw,2.55rem);line-height:1;margin:0 0 10px;letter-spacing:-.035em}.as9-split{display:grid;grid-template-columns:1fr 1fr;gap:14px}.as9-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.as9-pill{display:inline-flex;border:1px solid #bbf7d0;background:#f0fdf4;color:#166534;border-radius:999px;padding:8px 12px;text-decoration:none;font-weight:900}.as9-contact-box{border:1px solid #bbf7d0;background:#f0fdf4;border-radius:24px;padding:20px;display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}.as9-contact-box strong{color:#16a34a;font-size:1.2rem}.as9-contact-box a{color:#166534;font-weight:950}.as9-small{color:#64748b;font-size:.95rem}.as9-links a{margin:4px}.as9-review-img{outline:2px dashed rgba(22,163,74,.45);outline-offset:4px}@media(max-width:860px){.as9-fr-hero-inner{grid-template-columns:1fr}.as9-grid{grid-template-columns:1fr 1fr}.as9-split{grid-template-columns:1fr}.as9-langbar{justify-content:flex-start}}@media(max-width:560px){.as9-grid{grid-template-columns:1fr}.as9-contact-box{display:block}.as9-contact-box a{display:inline-block;margin-top:10px}}
</style>`; }
function insertHead(html, currentUrl, englishUrl, frenchUrl, lang){
  html = stripManaged(html);
  const titlePrefix = lang === 'fr-CA' ? '' : '';
  const block = `\n<link data-as9="${version}" rel="canonical" href="${siteBase}${currentUrl}">\n<link data-as9="${version}" rel="alternate" hreflang="en-CA" href="${siteBase}${englishUrl}">\n<link data-as9="${version}" rel="alternate" hreflang="fr-CA" href="${siteBase}${frenchUrl}">\n<link data-as9="${version}" rel="alternate" hreflang="x-default" href="${siteBase}${englishUrl}">\n${css()}`;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, block + '\n</head>');
  return `<!doctype html><html lang="${lang}"><head>${block}</head><body>${html}</body></html>`;
}
function insertToggle(html, targetUrl, lang){
  const label = lang === 'fr-CA' ? 'English' : 'Français';
  const badge = lang === 'fr-CA' ? 'EN' : 'FR';
  const block = `\n<div class="as9-langbar" data-as9="${version}"><a href="${targetUrl}" aria-label="${label}"><span>${badge}</span>${label}</a></div>`;
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${block}`);
  return block + '\n' + html;
}
function insertEmailBar(html, lang){
  const text = lang === 'fr-CA' ? 'Envoyez les demandes et mises à jour de fournisseurs à' : 'Send contractor updates and questions to';
  const block = `\n<div class="as9-contactbar" data-as9="${version}"><a href="mailto:${contactEmail}">${text} ${contactEmail}</a></div>`;
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, block + '\n</body>');
  return html + block;
}
function updateEnglishBodyLinks(html, englishUrl){
  return html.replace(/\b(src|srcset|href)=(['"])([^'"]+)\2/gi, (m, attr, q, val) => {
    if (attr.toLowerCase() === 'href') return m;
    return `${attr}=${q}${escAttr(rootAssetUrl(val, englishUrl))}${q}`;
  });
}
function titleFromHtml(html){
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return stripTags(h1[1]);
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (title) return stripTags(title[1]).replace(/\s*\|\s*Acreage.*$/i,'').trim();
  return '';
}
function slugWords(url){
  const clean = String(url || '/').replace(/^\//,'').replace(/\/$/,'').split('/').pop() || '';
  return clean.split('-').filter(Boolean);
}
function titleCase(s){ return String(s || '').replace(/\b\w/g, c => c.toUpperCase()).replace(/\bSk\b/g,'SK').replace(/\bAb\b/g,'AB').replace(/\bBc\b/g,'BC').replace(/\bMb\b/g,'MB').replace(/\bOn\b/g,'ON').replace(/\bQc\b/g,'QC').replace(/\bNs\b/g,'NS').replace(/\bNb\b/g,'NB').replace(/\bPe\b/g,'PE').replace(/\bNl\b/g,'NL'); }
function cleanName(s, url){
  let out = String(s || '').replace(/Acreage\s*Septic/gi,'').replace(/Septic Pumping.*$/i,'').replace(/Septic.*near you.*$/i,'').replace(/Local\s*/i,'').replace(/[|•].*$/,'').trim();
  if (!out || out.length > 70) out = titleCase(slugWords(url).filter(w => !['sk','ab','bc','mb','on','qc','ns','nb','pe','nl','septic','tank','installation','replacement','holding','field','mound','systems','installers'].includes(w.toLowerCase())).join(' '));
  return out || 'Canada rural';
}
function pageKind(url){
  const u = String(url || '/').toLowerCase();
  if (u === '/') return 'home';
  if (u.includes('septic-tank-installation')) return 'installation';
  if (u.includes('septic-tank-replacement')) return 'replacement';
  if (u.includes('holding-tank-installation')) return 'holding';
  if (u.includes('septic-field-mound-systems')) return 'field';
  if (u.includes('septic-installers')) return 'installers';
  if (/\/(saskatchewan|alberta|manitoba|ontario|quebec|british-columbia|nova-scotia|new-brunswick|prince-edward-island|newfoundland-labrador)\/?$/i.test(u)) return 'province';
  return 'town';
}
function provinceFrench(name){
  const map = {
    'saskatchewan':'Saskatchewan','alberta':'Alberta','manitoba':'Manitoba','ontario':'Ontario','quebec':'Québec','british columbia':'Colombie-Britannique','british-columbia':'Colombie-Britannique','nova scotia':'Nouvelle-Écosse','nova-scotia':'Nouvelle-Écosse','new brunswick':'Nouveau-Brunswick','new-brunswick':'Nouveau-Brunswick','prince edward island':'Île-du-Prince-Édouard','prince-edward-island':'Île-du-Prince-Édouard','newfoundland labrador':'Terre-Neuve-et-Labrador','newfoundland-labrador':'Terre-Neuve-et-Labrador'
  };
  const key = String(name || '').toLowerCase().trim();
  return map[key] || name;
}
function frenchTitleFor(kind, name){
  if (kind === 'home') return 'Services septiques ruraux au Canada';
  if (kind === 'province') return `Services septiques ruraux au ${provinceFrench(name)}`;
  if (kind === 'installation') return 'Installation de fosse septique';
  if (kind === 'replacement') return 'Remplacement de fosse septique';
  if (kind === 'holding') return 'Installation de réservoir de rétention';
  if (kind === 'field') return 'Champs d’épuration et tertres filtrants';
  if (kind === 'installers') return 'Installateurs septiques approuvés';
  return `Services septiques près de ${name}`;
}
function frenchDescriptionFor(kind, name){
  if (kind === 'home') return 'Trouvez un contact pour la vidange, l’installation, le remplacement, l’inspection ou la réparation d’un système septique en milieu rural. Confirmez toujours les services, la zone desservie, les permis et les prix directement avec le fournisseur.';
  if (kind === 'province') return `Trouvez des contacts pour la vidange, l’installation, le remplacement et la réparation septique en milieu rural au ${provinceFrench(name)}. Les installateurs peuvent desservir une zone plus large que les camions de vidange.`;
  if (kind === 'installation') return 'Trouvez des pistes pour l’installation de fosses septiques, réservoirs de rétention, pompes, alarmes, champs d’épuration et tertres filtrants. Utilisez un installateur approuvé lorsque la réglementation locale l’exige.';
  if (kind === 'replacement') return 'Trouvez des pistes pour remplacer une fosse septique, corriger un système vieillissant, changer un réservoir ou planifier une mise à niveau.';
  if (kind === 'holding') return 'Trouvez des pistes pour installer ou remplacer un réservoir de rétention et confirmer la vidange, l’accès au camion, les permis et la capacité requise.';
  if (kind === 'field') return 'Trouvez des pistes pour les champs d’épuration, tertres filtrants, pompes, alarmes et systèmes septiques conçus pour les terrains ruraux.';
  if (kind === 'installers') return 'AcreageSeptic.ca affiche les pistes d’installateurs approuvés fournies et confirmées par zone desservie.';
  return `Trouvez un contact pour la vidange, l’entretien, l’installation, le remplacement ou la réparation septique près de ${name}. Confirmez le service offert, la zone desservie, les permis et les prix directement avec le fournisseur.`;
}
function extractLinks(html, englishUrl){
  const links = [];
  const rx = /<a\b[^>]*href=(['"])([^'"]+)\1[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(html)) !== null) {
    const href = m[2].trim();
    if (!href || isExternal(href) || looksAsset(href)) continue;
    const text = stripTags(m[3]);
    if (!text || text.length > 60 || /^français|english$/i.test(text)) continue;
    const fr = frenchHref(href, englishUrl);
    if (fr === '/fr/' || fr === frenchUrlFor(englishUrl)) continue;
    links.push({ href: fr, text: text.replace(/Quebec/g,'Québec') });
  }
  const seen = new Set();
  return links.filter(l => { const k = l.href + '|' + l.text; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 60);
}
function extractPhones(html){
  const out = [];
  const rx = /<a\b[^>]*href=(['"])(tel:[^'"]+)\1[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  while ((m = rx.exec(html)) !== null) {
    const label = stripTags(m[3]) || m[2].replace(/^tel:/i,'');
    out.push({ href:m[2], label });
  }
  return out.slice(0, 3);
}
function parseCsvLine(line){
  const out=[]; let cur=''; let q=false;
  for (let i=0; i<line.length; i++) { const ch=line[i]; if (ch === '"') { if (q && line[i+1] === '"') { cur += '"'; i++; } else q=!q; } else if (ch === ',' && !q) { out.push(cur.trim()); cur=''; } else cur += ch; }
  out.push(cur.trim()); return out;
}
function csvEscape(v){ const s=String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s; }
function readCsv(file){
  if (!exists(file)) return [];
  const text = read(file).replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  if (!lines.length) return [];
  const headers = parseCsvLine(lines.shift()).map(h => h.trim());
  return lines.map(line => { const vals = parseCsvLine(line); const row={}; headers.forEach((h,i) => row[h] = vals[i] ?? ''); return row; });
}
function loadImageMap(){
  const file = path.join(root, 'data', 'french-image-map.csv');
  const map = new Map();
  for (const row of readCsv(file)) {
    if ((row.status || '').trim().toLowerCase() !== 'active') continue;
    const en = rootAssetUrl(row.english_src || '', '/');
    if (en && row.french_src) map.set(en, { src: rootAssetUrl(row.french_src, '/'), alt: row.alt_fr || '' });
  }
  return map;
}
function imgLooksText(src, alt, cls){
  const hay = `${src} ${alt} ${cls}`.toLowerCase();
  return ['banner','hero','cta','call','approved','installer','install','installation','pumping','pump','replacement','repair','inspection','service-card','badge','logo'].some(t => hay.includes(t));
}
function extractPhoto(html, englishUrl, imageMap, reviewRows, frenchUrl){
  const imgRx = /<img\b([^>]*)>/gi;
  let m;
  while ((m = imgRx.exec(html)) !== null) {
    const tag = m[0];
    let src='', alt='', cls='';
    tag.replace(/\bsrc=(['"])([^'"]+)\1/i, (_m,_q,v) => src = v);
    tag.replace(/\balt=(['"])([^'"]*)\1/i, (_m,_q,v) => alt = v);
    tag.replace(/\bclass=(['"])([^'"]*)\1/i, (_m,_q,v) => cls = v);
    if (!src || /^data:/i.test(src)) continue;
    const rootSrc = rootAssetUrl(src, englishUrl);
    const mapped = imageMap.get(rootSrc);
    if (mapped) return { src:mapped.src, alt:mapped.alt || 'Service septique rural', review:false };
    if (imgLooksText(src, alt, cls)) {
      reviewRows.push({ page:frenchUrl, src:rootSrc, alt, className:cls, reason:'possible English text inside image. Add a French replacement in data/french-image-map.csv or replace text with HTML.' });
      continue;
    }
    return { src:rootSrc, alt: alt ? alt.replace(/septic/ig,'septique').replace(/tank/ig,'fosse') : 'Service septique rural', review:false };
  }
  return null;
}
function serviceCards(kind){
  const common = [
    ['Vidange septique','Fosses pleines, odeurs, refoulements, drains lents et entretien régulier.'],
    ['Installation','Fosses septiques, réservoirs de rétention, pompes, alarmes et nouveaux systèmes.'],
    ['Remplacement','Réservoirs vieillissants, mises à niveau, accès difficile ou système à refaire.'],
    ['Inspection et réparation','Inspection, dépannage, champs d’épuration, tertres et réparations majeures.']
  ];
  if (kind === 'installers') return [
    ['Installateurs approuvés','Les pistes affichées doivent provenir de fournisseurs approuvés ou confirmés.'],
    ['Zone plus large','Les installateurs desservent souvent une plus grande zone que les camions de vidange.'],
    ['Travaux à confirmer','Confirmez permis, conception, capacité, accès, délais et prix.'],
    ['Mise à jour fournisseur',`Envoyez les mises à jour à ${contactEmail}.`]
  ];
  return common;
}
function linksSection(links, kind){
  if (!links.length) return '';
  const title = kind === 'province' ? 'Villes et secteurs' : 'Liens utiles';
  return `<section class="as9-section as9-links"><h2>${title}</h2><div class="as9-list">${links.map(l => `<a class="as9-pill" href="${escAttr(l.href)}">${escHtml(l.text)}</a>`).join('')}</div></section>`;
}
function phoneButtons(phones){
  if (!phones.length) return '';
  return `<div class="as9-actions">${phones.map(p => `<a class="as9-btn primary" href="${escAttr(p.href)}">Appeler ${escHtml(p.label)}</a>`).join('')}</div>`;
}
function metaTitle(kind, title){ return `${title} | AcreageSeptic.ca`; }
function buildFrenchPage({englishHtml, englishUrl, frenchUrl, rel, imageMap, reviewRows}){
  const kind = pageKind(englishUrl);
  let rawName = cleanName(titleFromHtml(englishHtml), englishUrl);
  if (kind === 'province') rawName = provinceFrench(slugWords(englishUrl).join('-'));
  const title = frenchTitleFor(kind, rawName);
  const desc = frenchDescriptionFor(kind, rawName);
  const links = extractLinks(englishHtml, englishUrl);
  const phones = extractPhones(englishHtml);
  const photo = extractPhoto(englishHtml, englishUrl, imageMap, reviewRows, frenchUrl);
  const cards = serviceCards(kind);
  const photoHtml = photo ? `<div class="as9-photo"><img src="${escAttr(photo.src)}" alt="${escAttr(photo.alt)}"></div>` : `<div class="as9-photo"><div class="fallback">AcreageSeptic.ca<br>Services septiques ruraux</div></div>`;
  const cssBlock = css();
  return `<!doctype html>
<html lang="fr-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(metaTitle(kind, title))}</title>
<meta name="description" content="${escAttr(desc)}">
<link data-as9="${version}" rel="canonical" href="${siteBase}${frenchUrl}">
<link data-as9="${version}" rel="alternate" hreflang="en-CA" href="${siteBase}${englishUrl}">
<link data-as9="${version}" rel="alternate" hreflang="fr-CA" href="${siteBase}${frenchUrl}">
<link data-as9="${version}" rel="alternate" hreflang="x-default" href="${siteBase}${englishUrl}">
${cssBlock}
</head>
<body class="as9-fr-page">
<div class="as9-langbar" data-as9="${version}"><a href="${englishUrl}" aria-label="English"><span>EN</span>English</a></div>
<main class="as9-fr-wrap">
<section class="as9-fr-hero"><div class="as9-fr-hero-inner"><div><span class="as9-kicker">AcreageSeptic.ca en français</span><h1>${escHtml(title)}</h1><p>${escHtml(desc)}</p><div class="as9-actions"><a class="as9-btn primary" href="mailto:${contactEmail}">${contactEmail}</a><a class="as9-btn secondary" href="/fr/quebec/">Voir Québec</a></div>${phoneButtons(phones)}</div>${photoHtml}</div></section>
<section class="as9-section"><div class="as9-grid">${cards.map(([h,p]) => `<div class="as9-card"><strong>${escHtml(h)}</strong><p>${escHtml(p)}</p></div>`).join('')}</div></section>
<section class="as9-section as9-split"><div class="as9-card"><h2>Choisir le bon contact</h2><p>Utilisez le contact local pour les vidanges, l’entretien et les urgences simples. Pour les installations, remplacements, réservoirs de rétention, champs d’épuration ou tertres, utilisez une piste d’installateur approuvé lorsque la réglementation locale l’exige.</p></div><div class="as9-card"><h2>Zone desservie</h2><p>Les installateurs desservent souvent une zone rurale plus large que les camions de vidange. Confirmez toujours la disponibilité pour votre propriété avant de réserver.</p></div></section>
${linksSection(links, kind)}
<section class="as9-section"><div class="as9-contact-box"><div><strong>Ajouter ou corriger une piste de fournisseur</strong><p class="as9-small">Envoyez les coordonnées, services offerts et zones desservies.</p></div><a href="mailto:${contactEmail}">${contactEmail}</a></div></section>
</main>
</body>
</html>`;
}
function addEnglishContactAndMeta(html, englishUrl, frenchUrl){
  let out = stripManaged(html);
  out = cleanCluster(out);
  out = ensureLang(out, 'en-CA');
  out = updateEnglishBodyLinks(out, englishUrl);
  out = insertHead(out, englishUrl, englishUrl, frenchUrl, 'en-CA');
  out = insertToggle(out, frenchUrl, 'en-CA');
  out = insertEmailBar(out, 'en-CA');
  return out;
}
function updateSitemap(htmlFiles){
  const sitemap = path.join(root, 'sitemap.xml');
  if (!exists(sitemap)) return { added:0, reason:'sitemap.xml not found' };
  let xml = read(sitemap);
  let added = 0;
  for (const abs of htmlFiles) {
    const rel = norm(path.relative(root, abs));
    const url = siteBase + frenchUrlFor(htmlPathToUrl(rel));
    if (xml.includes(`<loc>${url}</loc>`)) continue;
    const entry = `\n  <url>\n    <loc>${url}</loc>\n  </url>`;
    if (xml.includes('</urlset>')) xml = xml.replace('</urlset>', `${entry}\n</urlset>`);
    else xml += entry;
    added++;
  }
  if (added) write(sitemap, xml);
  return { added, reason:'' };
}
function ensureDataFiles(){
  fs.mkdirSync(path.join(root, 'data'), { recursive:true });
  const map = path.join(root, 'data', 'french-image-map.csv');
  if (!exists(map)) write(map, 'english_src,french_src,alt_fr,status\n');
  const leads = path.join(root, 'data', 'approved-installer-leads.csv');
  if (!exists(leads)) write(leads, 'province,areas,towns,business,phone,website,services,notes,status\n');
}
function writeReview(rows){
  const file = path.join(root, 'data', 'french-image-review-report.csv');
  const header = 'page,src,alt,class,reason\n';
  const body = rows.map(r => [r.page, r.src, r.alt, r.className, r.reason].map(csvEscape).join(',')).join('\n');
  write(file, header + body + (body ? '\n' : ''));
}
ensureDataFiles();
const htmlFiles = walk(root);
if (!htmlFiles.length) {
  console.log('Scanned English HTML files: 0');
  console.log('Run this from the main website folder beside index.html.');
  process.exit(1);
}
const imageMap = loadImageMap();
const reviewRows = [];
for (const abs of htmlFiles) {
  const rel = norm(path.relative(root, abs));
  const englishUrl = htmlPathToUrl(rel);
  const frenchUrl = frenchUrlFor(englishUrl);
  const original = stripManaged(read(abs));
  const englishUpdated = addEnglishContactAndMeta(original, englishUrl, frenchUrl);
  write(abs, englishUpdated);
  const frenchPage = buildFrenchPage({ englishHtml: original, englishUrl, frenchUrl, rel, imageMap, reviewRows });
  write(frenchFilePathFor(rel), frenchPage);
}
const sitemap = updateSitemap(htmlFiles);
writeReview(reviewRows);
console.log(`Scanned English HTML files: ${htmlFiles.length}`);
console.log(`French pages created or refreshed: ${htmlFiles.length}`);
console.log(`English pages updated with language toggle, hreflang, and email: ${htmlFiles.length}`);
console.log(`Active French image mappings loaded: ${imageMap.size}`);
console.log(`Possible English text images reported: ${reviewRows.length}`);
console.log(`French sitemap URLs added: ${sitemap.added}`);
console.log('Fixed in v9: clean French templates, root image paths for localhost, email added, and public cluster wording removed.');
console.log('Check before deploy: /fr/ /fr/quebec/ /fr/septic-installers/');
