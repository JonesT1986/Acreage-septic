#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const siteBase = 'https://acreageseptic.ca';
const version = 'v15';
const contactEmail = 'info@acreageseptic.ca';
const excludedDirs = new Set(['node_modules', '.git', '.vercel', 'tools', 'data', 'fr', 'assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor', 'public', 'media', 'static', 'logos', 'icons']);
const assetFolders = new Set(['assets', 'images', 'image', 'img', 'css', 'js', 'fonts', 'vendor', 'media', 'static', 'logos', 'icons']);
const assetExt = new Set(['.png','.jpg','.jpeg','.webp','.gif','.svg','.ico','.css','.js','.woff','.woff2','.ttf','.otf','.pdf','.avif','.mp4','.webm']);

function exists(p){ return fs.existsSync(p); }
function read(p){ return fs.readFileSync(p, 'utf8'); }
function write(p, s){ fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s, 'utf8'); }
function norm(s){ return String(s || '').replaceAll('\\', '/'); }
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
  } catch { return u; }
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
    .replace(/\n?\s*<link[^>]+data-as(?:-fr|6|7|8|9|10|11|12|13|14|15)?=["'][^"']+["'][^>]*>\s*/gi, '\n')
    .replace(/\n?\s*<style[^>]+id=["']as(?:-fr-v7-css|8-language-css|9-language-css|10-language-css|9-contact-css|10-contact-css|11-contact-css|12-contact-css|13-contact-css|14-contact-css|15-contact-css)["'][\s\S]*?<\/style>\s*/gi, '\n')
    .replace(/\n?\s*<div\b[^>]*class=["'][^"']*as(?:-fr-toggle|8-langbar|9-langbar|10-langbar|11-langbar|12-langbar|13-langbar|14-langbar|15-langbar|9-contactbar|10-contactbar|11-contactbar|12-contactbar|13-contactbar|14-contactbar|15-contactbar)[^"']*["'][\s\S]*?<\/div>\s*/gi, '\n')
    .replace(/\n?\s*<section\b[^>]*class=["'][^"']*as(?:-fr-note|8-fr-intro|9-fr-hero|10-fr-hero|9-contact|12-contractor-cta|13-contractor-cta|14-contractor-cta|15-contractor-cta)[^"']*[\s\S]*?<\/section>\s*/gi, '\n')
    .replace(/\s*data-as(?:8|9|10|11|12|13|14|15)-review=["']true["']/gi, '')
    .replace(/\s*data-as(?:8|9|10|11|12|13|14|15)-fr-image=["'][^"']+["']/gi, '');
}
function cleanCluster(html){
  return String(html || '')
    .replace(/2\s*(?:to|-)\s*3\s+nearby\s+clusters/gi, 'a wider rural area')
    .replace(/nearby\s+clusters/gi, 'nearby service areas')
    .replace(/operator territory/gi, 'service area')
    .replace(/operator territories/gi, 'service areas')
    .replace(/service-area cluster/gi, 'service area')
    .replace(/\bclusters\b/gi, 'service areas')
    .replace(/\bcluster\b/gi, 'service area');
}
function css(){ return `<style id="as15-contact-css">
.as11-langbar,.as11-contactbar,.as15-langbar,.as15-contactbar{max-width:1120px;margin:12px auto 0;padding:0 18px;font-family:inherit;display:flex;justify-content:flex-end;gap:10px}.as11-langbar a,.as11-contactbar a,.as15-langbar a,.as15-contactbar a{display:inline-flex;align-items:center;gap:8px;border:1px solid #bbf7d0;background:#fff;color:#166534;border-radius:999px;padding:8px 13px;text-decoration:none;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.06)}.as11-langbar a span,.as15-langbar a span{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:999px;background:#16a34a;color:#fff;font-size:.78rem}.as11-contactbar,.as15-contactbar{justify-content:center;margin-bottom:10px}.as11-contactbar a,.as15-contactbar a{background:#f0fdf4}.as11-footer-email,.as15-footer-email{margin-top:12px}.as11-footer-email a,.as15-footer-email a{color:#16a34a;font-weight:900;text-decoration:none}
.as15-contractor-cta{max-width:1120px;margin:34px auto;padding:0 18px;font-family:inherit}.as15-contractor-card{position:relative;overflow:hidden;border:1px solid #bbf7d0;border-radius:28px;background:linear-gradient(135deg,#052e16 0%,#166534 54%,#16a34a 100%);color:#fff;padding:30px;box-shadow:0 22px 54px rgba(15,23,42,.18)}.as15-contractor-card:after{content:"";position:absolute;right:-70px;top:-70px;width:210px;height:210px;border-radius:999px;background:rgba(255,255,255,.12)}.as15-contractor-kicker{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);border-radius:999px;padding:7px 12px;font-weight:900;font-size:.86rem}.as15-contractor-card h2{margin:14px 0 8px;color:#dcfce7;font-size:clamp(2rem,4vw,3.35rem);line-height:1.02;letter-spacing:-.04em}.as15-contractor-card p{max-width:760px;margin:0 0 18px;color:#f0fdf4;font-size:1.04rem;line-height:1.6}.as15-contractor-actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}.as15-contractor-actions a{display:inline-flex;align-items:center;justify-content:center;border-radius:999px;padding:12px 18px;text-decoration:none;font-weight:900}.as15-contractor-actions a:first-child{background:#fff;color:#166534}.as15-contractor-actions a:last-child{background:rgba(255,255,255,.12);color:#fff;border:1px solid rgba(255,255,255,.25)}.as15-contractor-points{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:20px}.as15-contractor-points div{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:13px;font-weight:800;color:#ecfdf5}@media(max-width:760px){.as11-langbar,.as15-langbar{justify-content:flex-start}.as11-langbar,.as11-contactbar,.as15-langbar,.as15-contactbar,.as15-contractor-cta{padding:0 14px}.as15-contractor-card{padding:23px;border-radius:23px}.as15-contractor-points{grid-template-columns:1fr}.as15-contractor-actions a{width:100%}}
</style>`; }
function insertHead(html, currentUrl, englishUrl, frenchUrl, lang){
  html = stripManaged(html);
  const block = `\n<link data-as15="${version}" rel="canonical" href="${siteBase}${currentUrl}">\n<link data-as15="${version}" rel="alternate" hreflang="en-CA" href="${siteBase}${englishUrl}">\n<link data-as15="${version}" rel="alternate" hreflang="fr-CA" href="${siteBase}${frenchUrl}">\n<link data-as15="${version}" rel="alternate" hreflang="x-default" href="${siteBase}${englishUrl}">\n${css()}`;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, block + '\n</head>');
  return `<!doctype html><html lang="${lang}"><head>${block}</head><body>${html}</body></html>`;
}
function insertToggle(html, targetUrl, lang){
  const label = lang === 'fr-CA' ? 'English' : 'Français';
  const badge = lang === 'fr-CA' ? 'EN' : 'FR';
  const block = `\n<div class="as15-langbar" data-as15="${version}"><a href="${targetUrl}" aria-label="${label}"><span>${badge}</span>${label}</a></div>`;
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${block}`);
  return block + '\n' + html;
}
function insertEmailBar(html, lang){
  if (html.includes(contactEmail)) return html;
  const text = lang === 'fr-CA' ? 'Demandes et mises à jour de fournisseurs :' : 'Contractor updates and questions:';
  const bar = `\n<div class="as15-contactbar" data-as15="${version}"><a href="mailto:${contactEmail}">${text} ${contactEmail}</a></div>`;
  if (/<main\b[^>]*>/i.test(html)) return html.replace(/<main\b([^>]*)>/i, `<main$1>${bar}`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${bar}`);
  return bar + html;
}
function addFooterEmail(html, lang){
  if (html.includes('as15-footer-email') || html.includes('as11-footer-email') || html.includes(contactEmail)) return html;
  const text = lang === 'fr-CA' ? 'Courriel' : 'Email';
  const block = `<p class="as15-footer-email" data-as15="${version}">${text}: <a href="mailto:${contactEmail}">${contactEmail}</a></p>`;
  if (/<\/footer>/i.test(html)) return html.replace(/<\/footer>/i, block + '\n</footer>');
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, block + '\n</body>');
  return html + block;
}

function insertContractorCta(html, lang){
  if (html.includes('<section class="as15-contractor-cta"') || html.includes("<section class='as15-contractor-cta'")) return html;
  const isFr = lang === 'fr-CA';
  const subject = isFr ? 'Demande d’ajout à AcreageSeptic.ca' : 'Contractor listing request for AcreageSeptic.ca';
  const mail = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`;
  const block = isFr ? `
<section class="as15-contractor-cta" data-as15="${version}" aria-label="Demande d’ajout de fournisseur">
  <div class="as15-contractor-card">
    <div class="as15-contractor-kicker">Entrepreneurs septiques</div>
    <h2>Vous voulez être ajouté à la liste?</h2>
    <p>Si vous offrez la vidange, l’entretien, l’inspection, la réparation, l’installation, le remplacement, les réservoirs de rétention, les champs d’épuration ou les tertres, envoyez-nous vos coordonnées et les zones que vous desservez. Incluez votre statut d’installateur approuvé, certifié ou autorisé lorsque la réglementation locale l’exige.</p>
    <div class="as15-contractor-actions">
      <a href="${mail}">Écrire à ${contactEmail}</a>
      <a href="${mail}">Envoyer les services offerts</a>
    </div>
    <div class="as15-contractor-points">
      <div>Nom de l’entreprise</div>
      <div>Services offerts</div>
      <div>Zone desservie</div>
    </div>
  </div>
</section>` : `
<section class="as15-contractor-cta" data-as15="${version}" aria-label="Contractor listing request">
  <div class="as15-contractor-card">
    <div class="as15-contractor-kicker">Septic contractors</div>
    <h2>Want to get on the list?</h2>
    <p>If you offer pumping, maintenance, inspections, repairs, installs, replacements, holding tanks, septic fields, or mounds, email your contact details and service areas. Include your approved, certified, or licensed installer status where local rules require it.</p>
    <div class="as15-contractor-actions">
      <a href="${mail}">Email ${contactEmail}</a>
      <a href="${mail}">Send services offered</a>
    </div>
    <div class="as15-contractor-points">
      <div>Business name</div>
      <div>Services offered</div>
      <div>Service area</div>
    </div>
  </div>
</section>`;
  if (/<\/main>/i.test(html)) return html.replace(/<\/main>/i, block + '\n</main>');
  if (/<footer\b/i.test(html)) return html.replace(/<footer\b/i, block + '\n<footer');
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, block + '\n</body>');
  return html + block;
}


function fixContractorCtaLinks(html, lang){
  const isFr = lang === 'fr-CA';
  const subject = isFr ? 'Demande d’ajout à AcreageSeptic.ca' : 'Contractor listing request for AcreageSeptic.ca';
  const mail = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}`;
  let out = String(html || '');
  // Any managed contractor CTA action should open an email draft, not a site page.
  out = out.replace(/<a\b([^>]*class=["'][^"']*as15[^"']*["'][^>]*)href=["'][^"']*["']([^>]*)>/gi, `<a$1href="${mail}"$2>`);
  out = out.replace(/<a\b([^>]*)href=["']\/(?:contractors?|get-listed|join|septic-contractor(?:s)?|contractor-listing)[^"']*["']([^>]*)>/gi, `<a$1href="${mail}"$2>`);
  out = out.replace(/<a\b([^>]*)href=["']\/fr\/(?:contractors?|get-listed|join|septic-contractor(?:s)?|contractor-listing)[^"']*["']([^>]*)>/gi, `<a$1href="${mail}"$2>`);
  // If old versions wrapped the heading in a link, unwrap it and leave only the email buttons.
  out = out.replace(/<a\b[^>]*>(\s*(?:Want to get on the list\?|Vous voulez être ajouté à la liste\?)\s*)<\/a>/gi, '$1');
  return out;
}

function updateAssetsAndLinks(html, pageUrl, makeFrenchLinks){
  return html.replace(/\b(src|href)=(['"])([^'"]+)\2/gi, (m, attr, q, val) => {
    const a = attr.toLowerCase();
    if (a === 'src') return `${attr}=${q}${escAttr(rootAssetUrl(val, pageUrl))}${q}`;
    if (a === 'href') return `${attr}=${q}${escAttr(makeFrenchLinks ? frenchHref(val, pageUrl) : (looksAsset(val) ? rootAssetUrl(val, pageUrl) : val))}${q}`;
    return m;
  }).replace(/\bsrcset=(['"])([^'"]+)\1/gi, (m, q, val) => {
    const parts = String(val).split(',').map(part => {
      const bits = part.trim().split(/\s+/);
      if (!bits[0]) return part;
      bits[0] = rootAssetUrl(bits[0], pageUrl);
      return bits.join(' ');
    });
    return `srcset=${q}${escAttr(parts.join(', '))}${q}`;
  });
}
function titleFromHtml(html){
  const h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1) return stripTags(h1[1]);
  const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (title) return stripTags(title[1]).replace(/\s*[|—-]\s*Acreage.*$/i,'').trim();
  return '';
}
function titleCase(s){ return String(s || '').replace(/-/g,' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/\bSk\b/g,'SK').replace(/\bAb\b/g,'AB').replace(/\bBc\b/g,'BC').replace(/\bMb\b/g,'MB').replace(/\bOn\b/g,'ON').replace(/\bQc\b/g,'QC').replace(/\bNs\b/g,'NS').replace(/\bNb\b/g,'NB').replace(/\bPe\b/g,'PE').replace(/\bNl\b/g,'NL'); }
function cleanName(s, url){
  let out = String(s || '')
    .replace(/Local Septic Pumping,?\s*/gi,'')
    .replace(/Local Septic Service For\s*/gi,'')
    .replace(/Rural Septic Services Across\s*/gi,'')
    .replace(/Rural septic service across\s*/gi,'')
    .replace(/Septic Pumping.*$/i,'')
    .replace(/Septic.*near you.*$/i,'')
    .replace(/[|•].*$/,'')
    .trim();
  if (!out || out.length > 75) {
    const slug = String(url || '/').replace(/^\//,'').replace(/\/$/,'').split('/').pop() || 'canada';
    out = titleCase(slug.split('-').filter(w => !['septic','tank','installation','replacement','holding','field','mound','systems','installers'].includes(w.toLowerCase())).join(' '));
  }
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
  const key = String(name || '').toLowerCase().replace(/\s+/g,'-').trim();
  const map = {'saskatchewan':'Saskatchewan','alberta':'Alberta','manitoba':'Manitoba','ontario':'Ontario','quebec':'Québec','québec':'Québec','british-columbia':'Colombie-Britannique','nova-scotia':'Nouvelle-Écosse','new-brunswick':'Nouveau-Brunswick','prince-edward-island':'Île-du-Prince-Édouard','newfoundland-labrador':'Terre-Neuve-et-Labrador'};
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
  if (kind === 'home') return 'Trouvez un contact pour la vidange, l’installation, le remplacement, l’inspection ou la réparation d’un système septique en milieu rural. Confirmez les services, la zone desservie, les permis et les prix directement avec le fournisseur.';
  if (kind === 'province') return `Trouvez des contacts pour la vidange, l’installation, le remplacement et la réparation septique en milieu rural au ${provinceFrench(name)}. Les installateurs peuvent desservir une zone plus large que les camions de vidange.`;
  if (kind === 'installation') return 'Trouvez des pistes pour l’installation de fosses septiques, réservoirs de rétention, pompes, alarmes, champs d’épuration et tertres filtrants. Utilisez un installateur approuvé lorsque la réglementation locale l’exige.';
  if (kind === 'replacement') return 'Trouvez des pistes pour remplacer une fosse septique, corriger un système vieillissant, changer un réservoir ou planifier une mise à niveau.';
  if (kind === 'holding') return 'Trouvez des pistes pour installer ou remplacer un réservoir de rétention et confirmer la vidange, l’accès au camion, les permis et la capacité requise.';
  if (kind === 'field') return 'Trouvez des pistes pour les champs d’épuration, tertres filtrants, pompes, alarmes et systèmes septiques conçus pour les terrains ruraux.';
  if (kind === 'installers') return 'AcreageSeptic.ca affiche les pistes d’installateurs approuvés fournies et confirmées par zone desservie.';
  return `Trouvez un contact pour la vidange, l’entretien, l’installation, le remplacement ou la réparation septique près de ${name}. Confirmez le service offert, la zone desservie, les permis et les prix directement avec le fournisseur.`;
}
function parseCsvLine(line){
  const out=[]; let cur=''; let q=false;
  for (let i=0; i<line.length; i++) { const ch=line[i]; if (ch === '"') { if (q && line[i+1] === '"') { cur += '"'; i++; } else q=!q; } else if (ch === ',' && !q) { out.push(cur.trim()); cur=''; } else cur += ch; }
  out.push(cur.trim()); return out;
}
function readPhraseMap(){
  const file = path.join(root, 'data', 'french-phrase-map.csv');
  if (!exists(file)) return [];
  const rows = read(file).replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).filter(l => !l.trim().startsWith('#'));
  if (rows.length <= 1) return [];
  return rows.slice(1).map(parseCsvLine).filter(r => r[0] && r[1]).map(r => [r[0], r[1]]);
}
const basePhrases = [

  ['Find your town','Trouver votre localité'],
  ['Find your SERVICE AREA','Trouver votre SECTEUR DE SERVICE'],
  ['Find your service area','Trouver votre secteur de service'],
  ['Find Local Service','Trouver un service local'],
  ['Home','Accueil'],
  ['Septic Articles','Articles septiques'],
  ['Laws & Permits','Lois et permis'],
  ['Search','Rechercher'],
  ['Tank pumping','Vidange de fosse'],
  ['Ask whether the operator handles septic or holding-tank pump-outs at your location.','Demandez si le fournisseur effectue la vidange de fosses septiques ou de réservoirs de rétention à votre emplacement.'],
  ['Ask whether real-estate or maintenance inspections are available.','Demandez si les inspections immobilières ou d’entretien sont offertes.'],
  ['Describe the issue and confirm whether repair work is offered.','Décrivez le problème et confirmez si les réparations sont offertes.'],
  ['New systems','Nouveaux systèmes'],
  ['Confirm whether new or replacement systems are designed or installed.','Confirmez si les systèmes neufs ou de remplacement sont conçus ou installés.'],
  ['How it works','Comment ça marche'],
  ['From first call to booking','Du premier appel à la réservation'],
  ['Call or text','Appelez ou textez'],
  ['Share your location and describe the job you need.','Indiquez votre emplacement et décrivez le travail requis.'],
  ['Confirm service and price','Confirmer le service et le prix'],
  ['Ask whether the operator handles the job, travels to your location, and what the current timing and price are.','Demandez si le fournisseur effectue ce type de travail, se déplace à votre emplacement, et quels sont les délais et prix actuels.'],
  ['Book directly','Réserver directement'],
  ['Book directly with the operator and confirm access instructions before the visit.','Réservez directement avec le fournisseur et confirmez les consignes d’accès avant la visite.'],
  ['Service area','Secteur de service'],
  ['Towns and communities in this territory','Localités et communautés dans ce secteur'],
  ['The listed phone number is assigned to this cluster of nearby communities. Confirm travel limits and availability by phone.','Le numéro indiqué est associé à ce groupe de communautés voisines. Confirmez les limites de déplacement et la disponibilité par téléphone.'],
  ['View the full grouped service area','Voir le secteur de service groupé'],
  ['Customer feedback','Avis clients'],
  ['Need help with a septic issue?','Besoin d’aide pour un problème septique?'],
  ['Call the listed operator to confirm the job type, travel distance, schedule and current price before booking.','Appelez le fournisseur indiqué pour confirmer le type de travail, la distance de déplacement, l’horaire et le prix actuel avant de réserver.'],
  ['Tap to call','Appuyer pour appeler'],
  ['Local septic contact','Contact septique local'],
  ['Services to confirm','Services à confirmer'],
  ['Ask about septic service near','Demander un service septique près de'],
  ['Operator capabilities differ. Confirm each requested service directly by phone.','Les services varient selon le fournisseur. Confirmez chaque service demandé directement par téléphone.'],

  ['Search town or service area','Rechercher une localité ou un secteur'],
  ['Search by town','Rechercher par localité'],
  ['Search town','Rechercher une localité'],
  ['Search towns','Rechercher des localités'],
  ['Search towns, provinces, or service areas','Rechercher des localités, provinces ou secteurs'],
  ['Search your town','Rechercher votre localité'],
  ['Search your town or province','Rechercher votre localité ou province'],
  ['Enter your town','Entrez votre localité'],
  ['Type your town','Tapez votre localité'],
  ['Find service','Trouver un service'],
  ['Find your service area','Trouver votre secteur de service'],
  ['Find your SERVICE AREA','Trouver votre SECTEUR DE SERVICE'],
  ['Septic tank emptying','Vidange de fosse septique'],
  ['Confirm the emptying of the septic tank or retention tank at your location.','Confirmez la vidange de la fosse septique ou du réservoir de rétention à votre emplacement.'],
  ['Confirm the emptying of the septic tank or retention tank.','Confirmez la vidange de la fosse septique ou du réservoir de rétention.'],
  ['Confirm the property or maintenance inspections.','Confirmez les inspections de propriété ou d’entretien.'],
  ['Describe the problem and ask if repairs are offered.','Décrivez le problème et demandez si les réparations sont offertes.'],
  ['New facilities','Nouvelles installations'],
  ['Confirm the design or installation of new or replacement systems.','Confirmez la conception ou l’installation de systèmes neufs ou de remplacement.'],
  ['Confirm whether new or replacement systems are designed or installed.','Confirmez si les systèmes neufs ou de remplacement sont conçus ou installés.'],
  ['A practical homeowner article for Canada rural — useful whether you need routine pumping, a septic inspection, a repair, or help understanding how your system works.','Un guide pratique pour les propriétaires ruraux au Canada, utile pour la vidange régulière, une inspection, une réparation ou pour mieux comprendre le fonctionnement du système.'],
  ['Most rural homes in Canada that are not connected to municipal sewer rely on a septic system. A properly working system quietly handles wastewater every day, but when it is overdue for service or the field area is stressed, problems can show up quickly. Knowing the basics helps you recognize warning signs early, protect the property and book the right service with confidence.','La plupart des maisons rurales au Canada qui ne sont pas raccordées à un égout municipal dépendent d’un système septique. Un système en bon état traite les eaux usées chaque jour, mais des problèmes peuvent apparaître rapidement si l’entretien est en retard ou si le champ d’épuration est surchargé. Comprendre les bases aide à reconnaître les signes d’alerte, à protéger la propriété et à réserver le bon service.'],
  ['How a septic system works','Fonctionnement d’un système septique'],
  ['Wastewater leaves the home and enters the septic tank. Inside the tank, solids settle to the bottom as sludge, lighter material floats to the top as scum, and the liquid effluent stays in the middle. That liquid then flows to the next treatment stage — often a distribution box and drain field — where soil helps complete the treatment process. When the tank is too full, the field is overloaded or a component fails, the system is more likely to show symptoms.','Les eaux usées quittent la maison et entrent dans la fosse septique. Les solides se déposent au fond, les matières légères flottent à la surface et l’eau clarifiée reste au centre. Cette eau passe ensuite vers l’étape suivante, souvent une boîte de distribution et un champ d’épuration, où le sol poursuit le traitement. Quand la fosse est trop pleine, le champ est surchargé ou une pièce fait défaut, des signes de problème apparaissent plus facilement.'],
  ['That is why routine pumping and basic inspections matter. They help prevent solids from moving where they do not belong, help identify damaged lids or baffles, and give homeowners a better chance of catching trouble before it becomes a backup or field failure.','C’est pourquoi la vidange régulière et les inspections de base sont importantes. Elles aident à éviter que les solides se déplacent dans le système, à repérer les couvercles ou déflecteurs endommagés et à corriger un problème avant un refoulement ou une défaillance du champ.'],
  ['When to call for septic service','Quand appeler pour un service septique'],
  ['Many septic issues start with simple warning signs: slow drains, gurgling toilets, sewage odours, wet or soggy ground near the tank or drain field, unusually green grass, or a septic alarm. If wastewater backs up into the house, call right away. Even if the issue seems minor, early service is usually less expensive than waiting.','Beaucoup de problèmes septiques commencent par des signes simples : drains lents, toilettes qui gargouillent, odeurs d’égout, sol humide près de la fosse ou du champ, gazon anormalement vert ou alarme septique. Si les eaux usées refoulent dans la maison, appelez rapidement. Même si le problème semble mineur, une intervention tôt coûte souvent moins cher que d’attendre.'],
  ['Septic pumping is usually needed every 2–3 years, though tank size, household size and water use habits can shorten or extend the interval.','La vidange septique est souvent nécessaire tous les 2 à 3 ans, selon la taille de la fosse, le nombre d’occupants et les habitudes d’utilisation de l’eau.'],
  ['Septic inspections are useful for routine maintenance, troubleshooting, and buying or selling a rural property.','Les inspections septiques sont utiles pour l’entretien, le dépannage et l’achat ou la vente d’une propriété rurale.'],
  ['Septic repairs may involve pumps, alarms, floats, lids, lines or other components when the system is not operating as it should.','Les réparations peuvent toucher les pompes, alarmes, flotteurs, couvercles, conduites ou autres pièces lorsque le système ne fonctionne pas comme prévu.'],
  ['Simple maintenance habits that help','Bonnes habitudes d’entretien'],
  ['Keep a record of pump-outs, inspections and repair dates.','Conservez un registre des vidanges, inspections et réparations.'],
  ['Do not drive or build over the tank or drain field.','Ne circulez pas et ne construisez pas sur la fosse ou le champ d’épuration.'],
  ['Spread out heavy water use rather than sending large surges all at once.','Répartissez les grandes consommations d’eau au lieu de tout envoyer en même temps.'],
  ['Direct surface water away from the system and protect the field from compaction.','Éloignez l’eau de surface du système et protégez le champ contre la compaction.'],
  ['If you own a cabin or seasonal property, include the septic system in opening and closing routines.','Pour un chalet ou une propriété saisonnière, ajoutez le système septique aux routines d’ouverture et de fermeture.'],
  ['If you are not sure what kind of service you need, start by finding your area and calling the listed operator. Describe the symptoms, confirm the company handles that job type, and ask about travel area, timing and current pricing. AcreageSeptic.ca is organized to make that first call easier for rural homeowners.','Si vous ne savez pas quel service demander, commencez par trouver votre secteur et appeler le fournisseur indiqué. Décrivez les symptômes, confirmez que l’entreprise offre ce service et demandez la zone desservie, le délai et le prix actuel. AcreageSeptic.ca vise à simplifier ce premier appel pour les propriétaires ruraux.'],
  ['Septic pumping','Vidange septique'],
  ['Septic inspections','Inspections septiques'],
  ['Septic repairs','Réparations septiques'],
  ['Winter septic care','Entretien septique en hiver'],
  ['Buying or selling a rural property','Achat ou vente d’une propriété rurale'],
  ['Tip: service details differ by operator. Always confirm availability, exact services, travel distance and current pricing directly by phone.','Conseil : les services varient selon le fournisseur. Confirmez toujours la disponibilité, les services exacts, la distance de déplacement et le prix actuel directement par téléphone.'],
  ['A septic system moves wastewater from the home to the tank, then onward for final treatment through the field.','Un système septique déplace les eaux usées de la maison vers la fosse, puis vers le champ pour le traitement final.'],
  ['Quick reminder','Rappel rapide'],
  ['Routine pumping and early attention to warning signs usually protect the drain field — one of the most important and costly parts of the whole system.','La vidange régulière et une réaction rapide aux signes d’alerte aident à protéger le champ d’épuration, l’une des parties les plus importantes et coûteuses du système.'],
  ['These branded guides support the site with useful, reusable media. They also give visitors more reasons to stay on the page, learn the basics, and move deeper into the site.','Ces guides visuels ajoutent du contenu utile et réutilisable au site. Ils aident aussi les visiteurs à comprendre les bases et à explorer les pages de service.'],
  ['Understand how wastewater moves from the home to the tank, distribution box and drain field.','Comprenez comment les eaux usées passent de la maison à la fosse, à la boîte de distribution et au champ d’épuration.'],
  ['See the normal pump-out process from booking to inspection and safe disposal.','Voyez le déroulement habituel d’une vidange, de la réservation à l’inspection et à l’élimination sécuritaire.'],
  ['Learn the early signs of trouble so you can call before a backup happens.','Apprenez les premiers signes de problème pour appeler avant un refoulement.'],
  ['Simple drain field habits can help avoid expensive failures.','De bonnes habitudes autour du champ d’épuration peuvent aider à éviter des bris coûteux.'],
  ['What a septic professional should look at during a routine inspection.','Ce qu’un professionnel septique devrait vérifier lors d’une inspection.'],
  ['A visual guide to why regular pumping matters for rural homes.','Un guide visuel sur l’importance de la vidange régulière pour les maisons rurales.'],
  ['Helpful context for homeowners planning a new or replacement system.','Contexte utile pour les propriétaires qui planifient un système neuf ou de remplacement.'],
  ['Understand common repair situations involving pumps, alarms and components.','Comprenez les réparations courantes liées aux pompes, alarmes et composantes.'],
  ['Why inspections matter for maintenance, buying or selling rural property.','Pourquoi les inspections comptent pour l’entretien, l’achat ou la vente d’une propriété rurale.'],
  ['Useful for cabin and seasonal properties that rely on holding tanks.','Utile pour les chalets et propriétés saisonnières avec réservoirs de rétention.'],
  ['Local Septic Pumping, Tank Installation & Repair Leads Across Rural Canada','Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Rural Canada','Canada rural'],
  ['rural Canada','Canada rural'],
  ['Services to be confirmed','Services à confirmer'],
  ['Services vary depending on the provider. Confirm each service required directly with the contact indicated.','Les services varient selon le fournisseur. Confirmez chaque service demandé directement avec le contact indiqué.'],
  ['Confirm the emptying of the septic tank or retention tank.','Confirmez la vidange de la fosse septique ou du réservoir de rétention.'],
  ['Facility','Installation'],
  ['Septic tanks, retention tanks, pumps, alarms and new systems.','Fosses septiques, réservoirs de rétention, pompes, alarmes et nouveaux systèmes.'],
  ['Functioning','Comment ça marche'],
  ['From the first call to the booking','Du premier appel à la réservation'],
  ['Step 1','Étape 1'],
  ['Step 2','Étape 2'],
  ['Step 3','Étape 3'],
  ['Confirm by phone','Confirmer par téléphone'],
  ['Call or text','Appelez ou textez'],
  ['Indicate your location and describe the work required.','Indiquez votre emplacement et décrivez le travail demandé.'],
  ['Confirm the service and price','Confirmez le service et le prix'],
  ['Ask if the supplier performs this type of work, travels to your home, and what the current price and timeframe are.','Demandez si le fournisseur offre ce type de service, se déplace à votre propriété, et quels sont le prix et le délai actuels.'],
  ['Book directly','Réservez directement'],
  ['Book directly with the supplier and confirm access instructions before the visit','Réservez directement avec le fournisseur et confirmez les consignes d’accès avant la visite'],
  ['Installations and replacements','Installations et remplacements'],
  ['Confirm whether new or replacement systems are designed or installed.','Confirmez si les systèmes neufs ou de remplacement sont conçus ou installés.'],
  ['Rural septic service across Canada — choose your province','Services septiques ruraux au Canada, choisissez votre province'],
  ['Rural septic service across Canada - choose your province','Services septiques ruraux au Canada, choisissez votre province'],
  ['Search towns across Canada','Rechercher une localité au Canada'],
  ['Find your SERVICE AREA','Trouver votre SECTEUR DE SERVICE'],
  ['Find your town','Trouver votre localité'],
  ['Search','Rechercher'],
  ['Home','Accueil'],
  ['Local Septic Service For Rural Canada','Services septiques locaux pour le Canada rural'],
  ['Local Septic Pumping, Tank Installation &amp; Repair Leads Across Rural Canada','Contacts pour vidange, installation et réparation septique en milieu rural au Canada'],
  ['Find septic pumping, holding-tank service, tank installation, replacement, inspections, and repairs across 1,762 Canadian communities. Confirm contractor services, travel area, timing, permits, and price directly by phone.','Trouvez des contacts pour la vidange, le service de réservoir de rétention, l’installation, le remplacement, les inspections et les réparations septiques dans 1 762 collectivités canadiennes. Confirmez les services, la zone desservie, les permis, les délais et les prix directement par téléphone.'],
  ['Find the listed septic operator for 1,762 Canadian communities. Confirm services, travel area, timing and price directly by phone.','Trouvez le fournisseur septique indiqué pour 1 762 collectivités canadiennes. Confirmez les services, la zone desservie, les délais et les prix directement par téléphone.'],
  ['Operator details vary','Les détails varient selon le fournisseur'],
  ['Call for availability','Appelez pour confirmer la disponibilité'],
  ['Listed service-area contact','Contact indiqué pour le secteur'],
  ['Confirm current pricing','Confirmez le prix actuel'],
  ['Find a local operator','Trouver un fournisseur local'],
  ['Serving 1,500+ rural communities','1 500+ collectivités rurales desservies'],
  ['Serving 297+ rural communities','297+ collectivités rurales desservies'],
  ['Pick your area below and you\'ll reach the operator who works those grid roads.','Choisissez votre secteur ci-dessous pour trouver le contact indiqué pour ces routes rurales.'],
  ['Services to confirm','Services à confirmer'],
  ['Common septic service requests','Demandes courantes de service septique'],
  ['Operator capabilities differ. Confirm each required service directly with the listed operator.','Les services varient selon le fournisseur. Confirmez chaque service requis directement avec le contact indiqué.'],
  ['Tank pumping','Vidange de fosse septique'],
  ['Confirm septic or holding-tank pump-out availability.','Confirmez la vidange de fosse septique ou de réservoir de rétention.'],
  ['Inspections','Inspections'],
  ['Confirm real-estate or maintenance inspection availability.','Confirmez la disponibilité des inspections pour entretien ou transaction immobilière.'],
  ['Repairs','Réparations'],
  ['Describe the issue and confirm whether repair work is offered.','Décrivez le problème et confirmez si les réparations sont offertes.'],
  ['New systems','Installations et remplacements'],
  ['Confirm whether new or replacement systems are designed or installed.','Confirmez si les nouveaux systèmes ou les systèmes de remplacement sont conçus ou installés.'],
  ['How it works','Comment ça marche'],
  ['From first call to booking','Du premier appel à la réservation'],
  ['Step 1','Étape 1'],
  ['Call or text','Appelez ou textez'],
  ['Share your location and describe the job you need.','Indiquez votre emplacement et décrivez le travail demandé.'],
  ['Step 2','Étape 2'],
  ['Confirm service and price','Confirmez le service et le prix'],
  ['Ask whether the operator handles the job, travels to your location, and what the current price and timing are.','Demandez si le fournisseur effectue ce type de travail, se déplace chez vous, et quels sont le prix et le délai actuels.'],
  ['Step 3','Étape 3'],
  ['Book directly','Réservez directement'],
  ['Book directly with the operator and confirm access instructions before the visit.','Réservez directement avec le fournisseur et confirmez les consignes d’accès avant la visite.'],
  ['Service area','Secteur desservi'],
  ['Choose your province','Choisissez votre province'],
  ['Browse 1,762 communities across 10 provinces, grouped by the listed operator territory. Confirm travel limits and availability by phone.','Parcourez 1 762 collectivités dans 10 provinces, regroupées par secteur de service. Confirmez les limites de déplacement et la disponibilité par téléphone.'],
  ['Browse all 1,762 communities','Parcourir les 1 762 collectivités'],
  ['Rural Septic Services Across Québec','Services septiques ruraux au Québec'],
  ['Choose your town to contact the operator listed for your area. Confirm the service type, travel distance, timing and price directly by phone.','Choisissez votre localité pour contacter le fournisseur indiqué pour votre secteur. Confirmez le type de service, la distance de déplacement, les délais et le prix directement par téléphone.'],
  ['Acreage Septic covers rural communities right across Québec, grouped by the operator who works each area. Acreage Septic covers rural Québec through 63 operator territories. This page lists 299 communities. Tap your town for local pricing and to call:','Acreage Septic couvre des collectivités rurales partout au Québec, regroupées par secteur desservi. Cette page liste 299 collectivités. Choisissez votre localité pour voir le contact indiqué et confirmer le prix par téléphone :'],

  ['Acreage Septic covers rural communities right across Québec, grouped by the operator who works each area. Acreage Septic covers rural Québec through 63 service areas. This page lists 299 communities. Tap your town for local pricing and to call:','Acreage Septic couvre des collectivités rurales partout au Québec, regroupées par secteur desservi. Cette page liste 299 collectivités. Choisissez votre localité pour voir le contact indiqué et confirmer le prix par téléphone :'],
  ['Diagram showing how wastewater flows from a home through a septic tank, distribution box and drain field.','Diagramme montrant le trajet des eaux usées de la maison vers la fosse septique, la boîte de distribution et le champ d’épuration.'],
  [' &amp; area',' et environs'],
  [' & area',' et environs'],
  ['View grouped service area','Voir le secteur desservi'],
  ['Useful septic article','Article utile sur les installations septiques'],
  ['Featured guide','Guide en vedette'],
  ['How Septic Systems Work and When to Call a Septic Professional','Fonctionnement d’un système septique et moment d’appeler un professionnel'],
  ['Visual septic guides','Guides visuels sur les systèmes septiques'],
  ['Helpful septic articles and diagrams','Articles et diagrammes utiles sur les systèmes septiques'],
  ['Verified customer feedback','Avis clients vérifiés'],
  ['Reviews for listed operators','Avis pour les fournisseurs indiqués'],
  ['Good to know','Bon à savoir'],
  ['Septic questions, straight answers','Questions septiques, réponses simples'],
  ['Need help with a septic issue?','Besoin d’aide pour un problème septique?'],
  ['Call the listed operator to confirm the job type, travel distance, schedule and current price before booking.','Appelez le fournisseur indiqué pour confirmer le type de travail, la distance de déplacement, l’horaire et le prix actuel avant de réserver.'],
  ['AcreageSeptic.ca — Rural septic services','AcreageSeptic.ca, services septiques ruraux'],
  ['Serving rural Canada, province-wide','Services ruraux au Canada, par province'],
  ['Confirm hours directly','Confirmez les heures directement'],
  ['All Canada service areas','Tous les secteurs de service au Canada'],
  ['Privacy','Confidentialité'],
  ['Terms','Conditions'],
  ['Independent local referral service','Service indépendant de référencement local'],
  ['service performed by licensed area contractors.','service effectué par des fournisseurs locaux qualifiés.'],
  ['Pump-out or bigger install job?','Vidange ou travaux plus importants?'],
  ['Choose the right septic contact','Choisissez le bon contact septique'],
  ['Use the local contact for pump-outs. Use an approved installer lead for tanks, replacements, fields, mounds, pumps, and larger repairs.','Utilisez le contact local pour les vidanges. Pour les fosses, remplacements, champs, tertres, pompes et réparations importantes, utilisez une piste d’installateur approuvé lorsque requis.'],
  ['Use listed pump-out contact','Utiliser le contact de vidange indiqué'],
  ['Pump-outs','Vidanges'],
  ['Approved installer leads','Pistes d’installateurs approuvés'],
  ['Wider service area','Zone desservie plus large'],
  ['Pumping and maintenance','Vidange et entretien'],
  ['Full tanks, holding tank pump-outs, backups, odours, slow drains, and routine service.','Fosses pleines, vidange de réservoir de rétention, refoulements, odeurs, drains lents et entretien régulier.'],
  ['Use the closest listed contact.','Utilisez le contact indiqué le plus proche.'],
  ['Install and replacement','Installation et remplacement'],
  ['Tank installs, replacement tanks, holding tanks, fields, mounds, pumps, alarms, and larger repairs.','Fosses neuves, réservoirs de remplacement, réservoirs de rétention, champs, tertres, pompes, alarmes et réparations importantes.'],
  ['Installers may service a wider rural area.','Les installateurs peuvent desservir une zone rurale plus large.'],
  ['Approved installer lead','Piste d’installateur approuvé'],
  ['Installer lead being confirmed','Piste d’installateur à confirmer'],
  ['AcreageSeptic.ca will add approved installer leads for rural Canada after the contractor service area, install work, and contact details are confirmed.','AcreageSeptic.ca ajoutera des pistes d’installateurs approuvés après confirmation de la zone desservie, des travaux offerts et des coordonnées.'],
  ['View installer service areas','Voir les secteurs des installateurs'],
  ['Tank installs','Installations de fosses'],
  ['Tank replacement','Remplacement de fosse'],
  ['Holding tanks','Réservoirs de rétention'],
  ['Fields and mounds','Champs et tertres'],
  ['Septic tank emptying','Vidange de fosse septique'],
  ['Full septic tanks, odors, backups, slow drains and regular maintenance.','Fosses septiques pleines, odeurs, refoulements, drains lents et entretien régulier.'],
  ['Installation','Installation'],
  ['Septic tanks, retention tanks, pumps, alarms and new systems.','Fosses septiques, réservoirs de rétention, pompes, alarmes et nouveaux systèmes.'],
  ['Replacement','Remplacement'],
  ['Aging tanks, upgrades, difficult access or system to be redone.','Réservoirs vieillissants, mises à niveau, accès difficile ou système à refaire.'],
  ['Inspection and repair','Inspection et réparation'],
  ['Inspection, troubleshooting, leach fields, mounds and major repairs.','Inspection, dépannage, champs d’épuration, tertres et réparations importantes.'],
  ['Area served','Zone desservie'],
  ['Installers often serve a larger rural area than vacuum trucks. Always confirm availability for your property before booking.','Les installateurs desservent souvent une zone rurale plus large que les camions de vidange. Confirmez toujours la disponibilité pour votre propriété avant de réserver.'],
  ['Cities and sectors','Localités et secteurs'],
  ['Add or correct a supplier lead','Ajouter ou corriger une piste de fournisseur'],
  ['Send the contact details, services offered and areas served.','Envoyez les coordonnées, les services offerts et les zones desservies.'],
];

const v15HomepagePhrases = [
  ['A practical homeowner article for Canada rural — useful whether you need routine pumping, a septic inspection, a repair, or help understanding how your system works.','Un guide pratique pour les propriétaires ruraux au Canada. Il aide à comprendre la vidange, l’inspection, la réparation et le fonctionnement d’un système septique.'],
  ['A practical homeowner article for Canada rural - useful whether you need routine pumping, a septic inspection, a repair, or help understanding how your system works.','Un guide pratique pour les propriétaires ruraux au Canada. Il aide à comprendre la vidange, l’inspection, la réparation et le fonctionnement d’un système septique.'],
  ['Most rural homes in Canada that are not connected to municipal sewer rely on a septic system. A properly working system quietly handles wastewater every day, but when it is overdue for service or the field area is stressed, problems can show up quickly. Knowing the basics helps you recognize warning signs early, protect the property and book the right service with confidence.','La plupart des maisons rurales au Canada qui ne sont pas raccordées à un réseau d’égout municipal utilisent un système septique. Un système en bon état traite les eaux usées chaque jour sans attirer l’attention. Lorsque la vidange est en retard ou que le champ d’épuration est surchargé, les problèmes peuvent apparaître rapidement. Comprendre les bases aide à reconnaître les signes d’alerte, à protéger la propriété et à réserver le bon service.'],
  ['How a septic system works','Fonctionnement d’un système septique'],
  ['Wastewater leaves the home and enters the septic tank. Inside the tank, solids settle to the bottom as sludge, lighter material floats to the top as scum, and the liquid effluent stays in the middle. That liquid then flows to the next treatment stage — often a distribution box and drain field — where soil helps complete the treatment process. When the tank is too full, the field is overloaded or a component fails, the system is more likely to show symptoms.','Les eaux usées quittent la maison et entrent dans la fosse septique. Dans la fosse, les solides se déposent au fond sous forme de boues, les matières plus légères flottent à la surface, et l’effluent liquide reste au centre. Ce liquide passe ensuite à l’étape de traitement suivante, souvent une boîte de distribution et un champ d’épuration, où le sol complète le traitement. Lorsque la fosse est trop pleine, que le champ est surchargé ou qu’un composant fait défaut, des symptômes peuvent apparaître.'],
  ['Wastewater leaves the home and enters the septic tank. Inside the tank, solids settle to the bottom as sludge, lighter material floats to the top as scum, and the liquid effluent stays in the middle. That liquid then flows to the next treatment stage - often a distribution box and drain field - where soil helps complete the treatment process. When the tank is too full, the field is overloaded or a component fails, the system is more likely to show symptoms.','Les eaux usées quittent la maison et entrent dans la fosse septique. Dans la fosse, les solides se déposent au fond sous forme de boues, les matières plus légères flottent à la surface, et l’effluent liquide reste au centre. Ce liquide passe ensuite à l’étape de traitement suivante, souvent une boîte de distribution et un champ d’épuration, où le sol complète le traitement. Lorsque la fosse est trop pleine, que le champ est surchargé ou qu’un composant fait défaut, des symptômes peuvent apparaître.'],
  ['That is why routine pumping and basic inspections matter. They help prevent solids from moving where they do not belong, help identify damaged lids or baffles, and give homeowners a better chance of catching trouble before it becomes a backup or field failure.','C’est pourquoi la vidange régulière et les inspections de base sont importantes. Elles aident à éviter que les solides se déplacent au mauvais endroit, à repérer les couvercles ou déflecteurs endommagés, et à détecter les problèmes avant un refoulement ou une défaillance du champ d’épuration.'],
  ['When to call for septic service','Quand appeler pour un service septique'],
  ['Many septic issues start with simple warning signs: slow drains, gurgling toilets, sewage odours, wet or soggy ground near the tank or drain field, unusually green grass, or a septic alarm. If wastewater backs up into the house, call right away. Even if the issue seems minor, early service is usually less expensive than waiting.','Plusieurs problèmes septiques commencent par des signes simples : drains lents, toilettes qui gargouillent, odeurs d’égout, sol humide près de la fosse ou du champ d’épuration, gazon anormalement vert, ou alarme septique. Si les eaux usées refoulent dans la maison, appelez rapidement. Même si le problème semble mineur, intervenir tôt coûte souvent moins cher que d’attendre.'],
  ['Septic pumping is usually needed every 2–3 years, though tank size, household size and water use habits can shorten or extend the interval.','La vidange de fosse septique est souvent nécessaire tous les 2 à 3 ans. La taille de la fosse, le nombre d’occupants et les habitudes d’utilisation de l’eau peuvent réduire ou prolonger cet intervalle.'],
  ['Septic pumping is usually needed every 2-3 years, though tank size, household size and water use habits can shorten or extend the interval.','La vidange de fosse septique est souvent nécessaire tous les 2 à 3 ans. La taille de la fosse, le nombre d’occupants et les habitudes d’utilisation de l’eau peuvent réduire ou prolonger cet intervalle.'],
  ['Septic inspections are useful for routine maintenance, troubleshooting, and buying or selling a rural property.','Les inspections septiques sont utiles pour l’entretien, le diagnostic, l’achat ou la vente d’une propriété rurale.'],
  ['Septic repairs may involve pumps, alarms, floats, lids, lines or other components when the system is not operating as it should.','Les réparations septiques peuvent toucher les pompes, alarmes, flotteurs, couvercles, conduites ou autres composants lorsque le système ne fonctionne pas comme prévu.'],
  ['Installations and replacements require local planning and approval, so it is important to confirm what applies to your property before work begins.','Les installations et remplacements exigent souvent une planification locale et des approbations. Confirmez ce qui s’applique à votre propriété avant le début des travaux.'],
  ['Simple maintenance habits that help','Habitudes d’entretien utiles'],
  ['Keep a record of pump-outs, inspections and repair dates.','Conservez les dates de vidange, d’inspection et de réparation.'],
  ['Do not drive or build over the tank or drain field.','Ne circulez pas et ne construisez pas au-dessus de la fosse ou du champ d’épuration.'],
  ['Spread out heavy water use rather than sending large surges all at once.','Répartissez les grandes utilisations d’eau au lieu d’envoyer de gros volumes d’un seul coup.'],
  ['Direct surface water away from the system and protect the field from compaction.','Éloignez les eaux de surface du système et protégez le champ contre le compactage.'],
  ['If you own a cabin or seasonal property, include the septic system in opening and closing routines.','Si vous possédez un chalet ou une propriété saisonnière, incluez le système septique dans les routines d’ouverture et de fermeture.'],
  ['If you are not sure what kind of service you need, start by finding your area and calling the listed operator. Describe the symptoms, confirm the company handles that job type, and ask about travel area, timing and current pricing. AcreageSeptic.ca is organized to make that first call easier for rural homeowners.','Si vous ne savez pas quel service demander, commencez par trouver votre secteur et appelez le fournisseur indiqué. Décrivez les symptômes, confirmez si l’entreprise offre ce type de travail, puis demandez la zone desservie, les délais et le prix actuel. AcreageSeptic.ca est conçu pour rendre ce premier appel plus simple pour les propriétaires ruraux.'],
  ['Browse provinces','Parcourir les provinces'],
  ['Septic pumping','Vidange septique'],
  ['Septic inspections','Inspections septiques'],
  ['Septic repairs','Réparations septiques'],
  ['Winter septic care','Entretien septique en hiver'],
  ['Buying or selling a rural property','Achat ou vente d’une propriété rurale'],
  ['Tip: service details differ by operator. Always confirm availability, exact services, travel distance and current pricing directly by phone.','Conseil : les services varient selon le fournisseur. Confirmez toujours la disponibilité, les services exacts, la distance de déplacement et les prix actuels directement par téléphone.'],
  ['A septic system moves wastewater from the home to the tank, then onward for final treatment through the field.','Un système septique déplace les eaux usées de la maison vers la fosse, puis vers le champ d’épuration pour le traitement final.'],
  ['Quick reminder','Rappel rapide'],
  ['Routine pumping and early attention to warning signs usually protect the drain field — one of the most important and costly parts of the whole system.','La vidange régulière et une intervention rapide aux signes d’alerte aident à protéger le champ d’épuration, l’une des parties les plus importantes et coûteuses du système.'],
  ['Routine pumping and early attention to warning signs usually protect the drain field - one of the most important and costly parts of the whole system.','La vidange régulière et une intervention rapide aux signes d’alerte aident à protéger le champ d’épuration, l’une des parties les plus importantes et coûteuses du système.'],
  ['These branded guides support the site with useful, reusable media. They also give visitors more reasons to stay on the page, learn the basics, and move deeper into the site.','Ces guides visuels ajoutent du contenu utile au site. Ils aident les visiteurs à comprendre les bases et à consulter les pages de service pertinentes.'],
  ['How a Septic System Works','Fonctionnement d’un système septique'],
  ['Understand how wastewater moves from the home to the tank, distribution box and drain field.','Comprenez le trajet des eaux usées de la maison vers la fosse, la boîte de distribution et le champ d’épuration.'],
  ['Septic Tank Pumping Process','Processus de vidange de fosse septique'],
  ['See the normal pump-out process from booking to inspection and safe disposal.','Voyez les étapes normales de la vidange, de la réservation à l’inspection et à l’élimination sécuritaire.'],
  ['Common Septic Warning Signs','Signes d’alerte septiques courants'],
  ['Learn the early signs of trouble so you can call before a backup happens.','Reconnaissez les premiers signes de problème avant qu’un refoulement survienne.'],
  ['How to Protect Your Drain Field','Comment protéger votre champ d’épuration'],
  ['Simple drain field habits can help avoid expensive failures.','De bonnes habitudes autour du champ d’épuration peuvent aider à éviter des réparations coûteuses.'],
  ['Septic Inspection Checklist','Liste de vérification pour inspection septique'],
  ['What a septic professional should look at during a routine inspection.','Ce qu’un professionnel septique devrait vérifier lors d’une inspection de routine.'],
  ['Septic Pumping Service','Service de vidange septique'],
  ['A visual guide to why regular pumping matters for rural homes.','Un guide visuel sur l’importance de la vidange régulière pour les maisons rurales.'],
  ['Septic Installation Service','Service d’installation septique'],
  ['Helpful context for homeowners planning a new or replacement system.','Information utile pour les propriétaires qui prévoient un nouveau système ou un remplacement.'],
  ['Septic Repair Service','Service de réparation septique'],
  ['Understand common repair situations involving pumps, alarms and components.','Comprenez les réparations courantes liées aux pompes, alarmes et composants.'],
  ['Why inspections matter for maintenance, buying or selling rural property.','Pourquoi les inspections comptent pour l’entretien, l’achat ou la vente d’une propriété rurale.'],
  ['Holding Tank Service','Service de réservoir de rétention'],
  ['Useful for cabin and seasonal properties that rely on holding tanks.','Utile pour les chalets et propriétés saisonnières qui utilisent un réservoir de rétention.'],
  ['View guide','Voir le guide'],
  ['AcreageSeptic should display only reviews matched to an operator’s exact business phone number.','AcreageSeptic.ca devrait afficher seulement les avis associés au numéro de téléphone exact du fournisseur.'],
  ['AcreageSeptic should display only reviews matched to an operator\'s exact business phone number.','AcreageSeptic.ca devrait afficher seulement les avis associés au numéro de téléphone exact du fournisseur.'],
  ['Featured guide','Guide en vedette'],
  ['Helpful septic articles and diagrams','Articles et diagrammes utiles sur les systèmes septiques'],
  ['Visual septic guides','Guides visuels sur les systèmes septiques'],
  ['Verified customer feedback','Avis clients vérifiés'],
  ['Reviews for listed operators','Avis pour les fournisseurs indiqués'],
  ['A practical homeowner article for Canada rural','Un guide pratique pour les propriétaires ruraux au Canada'],
  ['Canada rural','Canada rural']
];

function applyPhrases(text, extraPhrases){
  let out = String(text || '');
  const phrases = [...basePhrases, ...v15HomepagePhrases, ...extraPhrases].sort((a,b)=>b[0].length-a[0].length);
  for (const [en, fr] of phrases) {
    if (!en) continue;
    out = out.split(en).join(fr);
  }
  return out;
}
function translateVisibleText(html, extraPhrases){
  const parts = String(html || '').split(/(<[^>]+>)/g);
  let inScript = false, inStyle = false, inCode = false;
  for (let i=0; i<parts.length; i++) {
    const p = parts[i];
    if (p.startsWith('<')) {
      if (/^<script\b/i.test(p)) inScript = true;
      if (/^<\/script/i.test(p)) inScript = false;
      if (/^<style\b/i.test(p)) inStyle = true;
      if (/^<\/style/i.test(p)) inStyle = false;
      if (/^<(code|pre)\b/i.test(p)) inCode = true;
      if (/^<\/(code|pre)/i.test(p)) inCode = false;
      parts[i] = p.replace(/\b(alt|title|aria-label|placeholder|value|data-placeholder|data-label|data-title)=(['"])([^'"]*)\2/gi, (m, attr, q, val) => `${attr}=${q}${escAttr(applyPhrases(val, extraPhrases))}${q}`);
    } else if (!inScript && !inStyle && !inCode) {
      parts[i] = applyPhrases(p, extraPhrases);
    }
  }
  return parts.join('');
}
function updateMeta(html, title, desc){
  const safeTitle = `${title} | AcreageSeptic.ca`;
  if (/<title\b[^>]*>[\s\S]*?<\/title>/i.test(html)) html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  else html = html.replace(/<head\b([^>]*)>/i, `<head$1><title>${safeTitle}</title>`);
  if (/<meta\s+name=["']description["'][^>]*>/i.test(html)) html = html.replace(/<meta\s+name=["']description["'][^>]*>/i, `<meta name="description" content="${escAttr(desc)}">`);
  else html = html.replace(/<head\b([^>]*)>/i, `<head$1><meta name="description" content="${escAttr(desc)}">`);
  return html;
}
function imageReviewRows(html, rel, pageUrl){
  const rows=[];
  const rx = /<img\b([^>]*)>/gi;
  let m;
  while ((m = rx.exec(html)) !== null) {
    const tag = m[0];
    const src = (tag.match(/\bsrc=(['"])([^'"]+)\1/i)||[])[2] || '';
    const alt = (tag.match(/\balt=(['"])([^'"]*)\1/i)||[])[2] || '';
    const combined = `${src} ${alt}`;
    if (/septic|pumping|install|repair|inspection|tank|holding|warning|field|service|call|book|guide|diagram/i.test(combined)) {
      rows.push([rel, rootAssetUrl(src, pageUrl), alt, 'review for English text in image']);
    }
  }
  return rows;
}
function applyImageMap(html, pageUrl){
  const file = path.join(root, 'data', 'french-image-map.csv');
  if (!exists(file)) return html;
  const rows = read(file).replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean).filter(l => !l.trim().startsWith('#'));
  if (rows.length <= 1) return html;
  const map = new Map();
  for (const line of rows.slice(1)) {
    const [englishSrc, frenchSrc, altFr, status] = parseCsvLine(line);
    if ((status || '').toLowerCase() === 'active' && englishSrc && frenchSrc) map.set(rootAssetUrl(englishSrc, pageUrl), { frenchSrc, altFr });
  }
  if (!map.size) return html;
  return html.replace(/<img\b([^>]*)>/gi, (tag) => {
    const src = (tag.match(/\bsrc=(['"])([^'"]+)\1/i)||[])[2] || '';
    const key = rootAssetUrl(src, pageUrl);
    const item = map.get(key);
    if (!item) return tag;
    let out = tag.replace(/\bsrc=(['"])([^'"]+)\1/i, `src="${escAttr(rootAssetUrl(item.frenchSrc, pageUrl))}"`);
    if (item.altFr) {
      if (/\balt=(['"])([^'"]*)\1/i.test(out)) out = out.replace(/\balt=(['"])([^'"]*)\1/i, `alt="${escAttr(item.altFr)}"`);
      else out = out.replace(/<img\b/i, `<img alt="${escAttr(item.altFr)}"`);
    }
    return out;
  });
}

const generatedImageDir = 'assets/fr-generated';
const imageTextCards = [
  { keys:['septic tank emptying','tank pumping','pumping process','vidange de fosse septique'], file:'vidange-fosse-septique.svg', title:'Vidange de fosse septique', sub:'Confirmez la vidange de la fosse ou du réservoir de rétention.' },
  { keys:['inspections','inspection checklist','septic inspections','inspections septiques'], file:'inspections-septiques.svg', title:'Inspections septiques', sub:'Confirmez les inspections pour l’entretien ou une transaction.' },
  { keys:['repairs','septic repair service','septic repair','réparations septiques'], file:'reparations-septiques.svg', title:'Réparations septiques', sub:'Décrivez le problème et confirmez si les réparations sont offertes.' },
  { keys:['new facilities','new systems','installations and replacements','septic installation service','tank installation','nouvelles installations','installations septiques'], file:'installations-septiques.svg', title:'Installations septiques', sub:'Confirmez la conception ou l’installation de systèmes neufs ou remplacés.' },
  { keys:['how a septic system works'], file:'fonctionnement-systeme-septique.svg', title:'Fonctionnement d’un système septique', sub:'Maison, fosse, boîte de distribution et champ d’épuration.' },
  { keys:['common septic warning signs','warning signs'], file:'signes-alerte-septique.svg', title:'Signes d’alerte septiques', sub:'Drains lents, odeurs, refoulement, sol humide ou alarme.' },
  { keys:['how to protect your drain field','drain field'], file:'proteger-champ-epuration.svg', title:'Protéger le champ d’épuration', sub:'Évitez la compaction et éloignez l’eau de surface.' },
  { keys:['holding tank service','holding tank'], file:'reservoir-retention.svg', title:'Réservoir de rétention', sub:'Service utile pour chalets et propriétés saisonnières.' }
];
function svgEsc(s){ return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function writeGeneratedFrenchImages(){
  const dir = path.join(root, generatedImageDir);
  fs.mkdirSync(dir, { recursive: true });
  for (const card of imageTextCards) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="${svgEsc(card.title)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#052e16"/><stop offset="0.55" stop-color="#166534"/><stop offset="1" stop-color="#22c55e"/></linearGradient>
    <filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="24" stdDeviation="24" flood-color="#020617" flood-opacity="0.24"/></filter>
  </defs>
  <rect width="1200" height="675" rx="36" fill="#f0fdf4"/>
  <rect x="42" y="42" width="1116" height="591" rx="34" fill="url(#g)" filter="url(#s)"/>
  <circle cx="1010" cy="110" r="150" fill="#ffffff" opacity="0.12"/>
  <circle cx="160" cy="570" r="115" fill="#ffffff" opacity="0.10"/>
  <text x="92" y="126" fill="#bbf7d0" font-family="Arial, Helvetica, sans-serif" font-size="32" font-weight="800">AcreageSeptic.ca</text>
  <text x="92" y="315" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="76" font-weight="900" letter-spacing="-2">${svgEsc(card.title)}</text>
  <text x="94" y="395" fill="#dcfce7" font-family="Arial, Helvetica, sans-serif" font-size="34" font-weight="700">${svgEsc(card.sub)}</text>
  <rect x="92" y="475" width="360" height="72" rx="36" fill="#ffffff"/>
  <text x="132" y="521" fill="#166534" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="900">Confirmer par téléphone</text>
</svg>`;
    write(path.join(dir, card.file), svg);
  }
}
function applyGeneratedFrenchImages(html, pageUrl){
  return String(html || '').replace(/<img\b([^>]*)>/gi, tag => {
    const src = ((tag.match(/\bsrc=(['"])([^'"]+)\1/i)||[])[2] || '');
    const alt = ((tag.match(/\balt=(['"])([^'"]*)\1/i)||[])[2] || '');
    const title = ((tag.match(/\btitle=(['"])([^'"]*)\1/i)||[])[2] || '');
    const combined = `${src} ${alt} ${title}`.toLowerCase();
    const match = imageTextCards.find(card => card.keys.some(k => combined.includes(k)));
    if (!match) return tag;
    const newSrc = '/' + generatedImageDir + '/' + match.file;
    let out = tag;
    if (/\bsrc=(['"])([^'"]+)\1/i.test(out)) out = out.replace(/\bsrc=(['"])([^'"]+)\1/i, `src="${newSrc}"`);
    else out = out.replace(/<img\b/i, `<img src="${newSrc}"`);
    if (/\bsrcset=(['"])([^'"]+)\1/i.test(out)) out = out.replace(/\bsrcset=(['"])([^'"]+)\1/i, `srcset="${newSrc}"`);
    if (/\balt=(['"])([^'"]*)\1/i.test(out)) out = out.replace(/\balt=(['"])([^'"]*)\1/i, `alt="${escAttr(match.title)}"`);
    else out = out.replace(/<img\b/i, `<img alt="${escAttr(match.title)}"`);
    return out;
  });
}
function hardFrenchStringCleanup(html, extraPhrases){
  let out = String(html || '');
  const pairs = [...basePhrases, ...v15HomepagePhrases, ...extraPhrases].sort((a,b)=>b[0].length-a[0].length);
  for (const [en, fr] of pairs) out = out.split(en).join(fr);
  return out;
}

function updateSitemap(htmlUrls){
  const sitemap = path.join(root, 'sitemap.xml');
  if (!exists(sitemap)) return false;
  let xml = read(sitemap);
  let added = 0;
  for (const enUrl of htmlUrls) {
    const frUrl = siteBase + frenchUrlFor(enUrl);
    if (!xml.includes(frUrl)) {
      xml = xml.replace(/<\/urlset>\s*$/i, `  <url><loc>${frUrl}</loc></url>\n</urlset>`);
      added++;
    }
  }
  if (added) write(sitemap, xml);
  return added;
}
function backupAndRemoveFr(){
  const fr = path.join(root, 'fr');
  if (!exists(fr)) return null;
  const backupDir = path.join(root, 'data', `fr-backup-before-v15-${new Date().toISOString().replace(/[:.]/g,'-')}`);
  fs.mkdirSync(path.dirname(backupDir), { recursive: true });
  fs.renameSync(fr, backupDir);
  return backupDir;
}

const auditEnglishPhrases = [
  'New facilities',
  'Confirm the property or maintenance inspections',
  'Confirm the design or installation',
  'Search towns',
  'Search by town',
  'Search your town',
  'Services to be confirmed',
  'Common septic service requests',
  'Services vary depending on the provider',
  'Septic tank emptying',
  'Confirm by phone',
  'From first call to booking',
  'From the first call to the booking',
  'How it works',
  'Functioning',
  'Call or text',
  'Confirm service and price',
  'Confirm the service and price',
  'Book directly',
  'Installations and replacements',
  'Facility',
  'supplier performs this type of work',
  'Local Septic Pumping',
  'Rural Canada',
  'rural Canada',
  'A practical homeowner article',
  'Most rural homes in Canada',
  'How a septic system works',
  'When to call for septic service',
  'Simple maintenance habits',
  'Browse provinces',
  'Winter septic care',
  'Buying or selling a rural property',
  'Visual septic guides',
  'How a Septic System Works',
  'Septic Tank Pumping Process',
  'Common Septic Warning Signs',
  'How to Protect Your Drain Field',
  'Septic Inspection Checklist',
  'Septic Pumping Service',
  'Septic Installation Service',
  'Septic Repair Service',
  'Holding Tank Service',
  'View guide',
  'Reviews for listed operators'
];
function auditFrenchFiles(){
  const frRoot = path.join(root, 'fr');
  const rows = [['page','remaining_phrase','count']];
  if (!exists(frRoot)) return { rows, total: 0 };
  const files = walk(frRoot, []);
  let total = 0;
  for (const file of files) {
    const rel = norm(path.relative(root, file));
    const text = read(file);
    for (const phrase of auditEnglishPhrases) {
      const count = (text.match(new RegExp(phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      if (count) { rows.push([rel, phrase, String(count)]); total += count; }
    }
  }
  return { rows, total };
}
function csvOut(rows){ return rows.map(r => r.map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g,'""') + '"' : String(v)).join(',')).join('\n') + '\n'; }

function main(){
  const index = path.join(root, 'index.html');
  if (!exists(index)) {
    console.error('ERROR: Run this from the main website folder, the folder with index.html.');
    process.exit(1);
  }
  const backup = backupAndRemoveFr();
  writeGeneratedFrenchImages();
  const extraPhrases = readPhraseMap();
  const files = walk(root);
  let englishUpdated = 0, frenchCreated = 0;
  const reviewRows = [['page','image_src','alt_text','action']];
  const htmlUrls = [];
  for (const file of files) {
    const rel = norm(path.relative(root, file));
    const enUrl = htmlPathToUrl(rel);
    const frUrl = frenchUrlFor(enUrl);
    htmlUrls.push(enUrl);
    const raw = cleanCluster(stripManaged(read(file)));
    const kind = pageKind(enUrl);
    const name = cleanName(titleFromHtml(raw), enUrl);
    const frTitle = frenchTitleFor(kind, name);
    const frDesc = frenchDescriptionFor(kind, name);

    let en = ensureLang(raw, 'en-CA');
    en = updateAssetsAndLinks(en, enUrl, false);
    en = insertHead(en, enUrl, enUrl, frUrl, 'en-CA');
    en = insertToggle(en, frUrl, 'en-CA');
    en = insertEmailBar(en, 'en-CA');
    en = insertContractorCta(en, 'en-CA');
    en = fixContractorCtaLinks(en, 'en-CA');
    en = addFooterEmail(en, 'en-CA');
    if (en !== read(file)) { write(file, en); englishUpdated++; }

    let fr = ensureLang(raw, 'fr-CA');
    fr = updateMeta(fr, frTitle, frDesc);
    fr = updateAssetsAndLinks(fr, enUrl, true);
    fr = applyImageMap(fr, enUrl);
    fr = applyGeneratedFrenchImages(fr, enUrl);
    fr = translateVisibleText(fr, extraPhrases);
    fr = hardFrenchStringCleanup(fr, extraPhrases);
    fr = applyGeneratedFrenchImages(fr, enUrl);
    fr = insertHead(fr, frUrl, enUrl, frUrl, 'fr-CA');
    fr = insertToggle(fr, enUrl, 'fr-CA');
    fr = insertEmailBar(fr, 'fr-CA');
    fr = insertContractorCta(fr, 'fr-CA');
    fr = fixContractorCtaLinks(fr, 'fr-CA');
    fr = addFooterEmail(fr, 'fr-CA');
    write(frenchFilePathFor(rel), fr);
    frenchCreated++;
    for (const row of imageReviewRows(raw, rel, enUrl)) reviewRows.push(row);
  }
  const sitemapAdded = updateSitemap(htmlUrls);
  write(path.join(root, 'data', 'french-image-review-report.csv'), reviewRows.map(r => r.map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g,'""') + '"' : String(v)).join(',')).join('\n') + '\n');
  const audit = auditFrenchFiles();
  write(path.join(root, 'data', 'french-remaining-english-report.csv'), csvOut(audit.rows));

  console.log('AcreageSeptic French build V15 complete.');
  console.log('Previous /fr backup:', backup ? norm(path.relative(root, backup)) : 'none');
  console.log('Scanned English HTML files:', files.length);
  console.log('English pages updated:', englishUpdated);
  console.log('French pages created:', frenchCreated);
  console.log('Custom phrase rows loaded:', extraPhrases.length);
  console.log('French sitemap URLs added:', sitemapAdded === false ? 'no sitemap.xml found' : sitemapAdded);
  console.log('Image review report:', 'data/french-image-review-report.csv');
  console.log('Remaining English phrase report:', 'data/french-remaining-english-report.csv');
  console.log('Remaining watched English phrases:', audit.total);
  console.log('Check /fr/ and /fr/quebec/index.html in local preview.');
}
main();
