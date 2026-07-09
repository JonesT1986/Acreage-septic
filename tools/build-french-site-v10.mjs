#!/usr/bin/env node
import fs from 'fs';
import path from 'path';

const root = process.cwd();
const siteBase = 'https://acreageseptic.ca';
const version = 'v10';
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
    .replace(/\n?\s*<link[^>]+data-as(?:-fr|6|7|8|9|10)?=["'][^"']+["'][^>]*>\s*/gi, '\n')
    .replace(/\n?\s*<style[^>]+id=["']as(?:-fr-v7-css|8-language-css|9-language-css|10-language-css|9-contact-css|10-contact-css)["'][\s\S]*?<\/style>\s*/gi, '\n')
    .replace(/\n?\s*<div\b[^>]*class=["'][^"']*as(?:-fr-toggle|8-langbar|9-langbar|10-langbar|9-contactbar|10-contactbar)[^"']*["'][\s\S]*?<\/div>\s*/gi, '\n')
    .replace(/\n?\s*<section\b[^>]*class=["'][^"']*as(?:-fr-note|8-fr-intro|9-fr-hero|10-fr-hero|9-contact)[^"']*[\s\S]*?<\/section>\s*/gi, '\n')
    .replace(/\s*data-as(?:8|9|10)-review=["']true["']/gi, '')
    .replace(/\s*data-as(?:8|9|10)-fr-image=["'][^"']+["']/gi, '');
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
function css(){ return `<style id="as10-contact-css">
.as10-langbar,.as10-contactbar{max-width:1120px;margin:12px auto 0;padding:0 18px;font-family:inherit;display:flex;justify-content:flex-end;gap:10px}.as10-langbar a,.as10-contactbar a{display:inline-flex;align-items:center;gap:8px;border:1px solid #bbf7d0;background:#fff;color:#166534;border-radius:999px;padding:8px 13px;text-decoration:none;font-weight:900;box-shadow:0 8px 18px rgba(15,23,42,.06)}.as10-langbar a span{display:inline-grid;place-items:center;width:25px;height:25px;border-radius:999px;background:#16a34a;color:#fff;font-size:.78rem}.as10-contactbar{justify-content:center;margin-bottom:10px}.as10-contactbar a{background:#f0fdf4}.as10-footer-email{margin-top:12px}.as10-footer-email a{color:#16a34a;font-weight:900;text-decoration:none}@media(max-width:760px){.as10-langbar{justify-content:flex-start}.as10-langbar,.as10-contactbar{padding:0 14px}}
</style>`; }
function insertHead(html, currentUrl, englishUrl, frenchUrl, lang){
  html = stripManaged(html);
  const block = `\n<link data-as10="${version}" rel="canonical" href="${siteBase}${currentUrl}">\n<link data-as10="${version}" rel="alternate" hreflang="en-CA" href="${siteBase}${englishUrl}">\n<link data-as10="${version}" rel="alternate" hreflang="fr-CA" href="${siteBase}${frenchUrl}">\n<link data-as10="${version}" rel="alternate" hreflang="x-default" href="${siteBase}${englishUrl}">\n${css()}`;
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, block + '\n</head>');
  return `<!doctype html><html lang="${lang}"><head>${block}</head><body>${html}</body></html>`;
}
function insertToggle(html, targetUrl, lang){
  const label = lang === 'fr-CA' ? 'English' : 'Français';
  const badge = lang === 'fr-CA' ? 'EN' : 'FR';
  const block = `\n<div class="as10-langbar" data-as10="${version}"><a href="${targetUrl}" aria-label="${label}"><span>${badge}</span>${label}</a></div>`;
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${block}`);
  return block + '\n' + html;
}
function insertEmailBar(html, lang){
  if (html.includes(contactEmail)) return html;
  const text = lang === 'fr-CA' ? 'Demandes et mises à jour de fournisseurs :' : 'Contractor updates and questions:';
  const bar = `\n<div class="as10-contactbar" data-as10="${version}"><a href="mailto:${contactEmail}">${text} ${contactEmail}</a></div>`;
  if (/<main\b[^>]*>/i.test(html)) return html.replace(/<main\b([^>]*)>/i, `<main$1>${bar}`);
  if (/<body\b[^>]*>/i.test(html)) return html.replace(/<body\b([^>]*)>/i, `<body$1>${bar}`);
  return bar + html;
}
function addFooterEmail(html, lang){
  if (html.includes('as10-footer-email') || html.includes(contactEmail)) return html;
  const text = lang === 'fr-CA' ? 'Courriel' : 'Email';
  const block = `<p class="as10-footer-email" data-as10="${version}">${text}: <a href="mailto:${contactEmail}">${contactEmail}</a></p>`;
  if (/<\/footer>/i.test(html)) return html.replace(/<\/footer>/i, block + '\n</footer>');
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, block + '\n</body>');
  return html + block;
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
  ['How it works','Fonctionnement'],
  ['From first call to booking','Du premier appel à la réservation'],
  ['Step 1','Étape 1'],
  ['Call or text','Appelez ou envoyez un texto'],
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
function applyPhrases(text, extraPhrases){
  let out = String(text || '');
  const phrases = [...basePhrases, ...extraPhrases].sort((a,b)=>b[0].length-a[0].length);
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
      parts[i] = p.replace(/\b(alt|title|aria-label|placeholder)=(['"])([^'"]*)\2/gi, (m, attr, q, val) => `${attr}=${q}${escAttr(applyPhrases(val, extraPhrases))}${q}`);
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
  const backupDir = path.join(root, 'data', `fr-backup-before-v10-${new Date().toISOString().replace(/[:.]/g,'-')}`);
  fs.mkdirSync(path.dirname(backupDir), { recursive: true });
  fs.renameSync(fr, backupDir);
  return backupDir;
}
function main(){
  const index = path.join(root, 'index.html');
  if (!exists(index)) {
    console.error('ERROR: Run this from the main website folder, the folder with index.html.');
    process.exit(1);
  }
  const backup = backupAndRemoveFr();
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
    en = addFooterEmail(en, 'en-CA');
    if (en !== read(file)) { write(file, en); englishUpdated++; }

    let fr = ensureLang(raw, 'fr-CA');
    fr = updateMeta(fr, frTitle, frDesc);
    fr = updateAssetsAndLinks(fr, enUrl, true);
    fr = translateVisibleText(fr, extraPhrases);
    fr = applyImageMap(fr, enUrl);
    fr = insertHead(fr, frUrl, enUrl, frUrl, 'fr-CA');
    fr = insertToggle(fr, enUrl, 'fr-CA');
    fr = insertEmailBar(fr, 'fr-CA');
    fr = addFooterEmail(fr, 'fr-CA');
    write(frenchFilePathFor(rel), fr);
    frenchCreated++;
    for (const row of imageReviewRows(raw, rel, enUrl)) reviewRows.push(row);
  }
  const sitemapAdded = updateSitemap(htmlUrls);
  write(path.join(root, 'data', 'french-image-review-report.csv'), reviewRows.map(r => r.map(v => /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g,'""') + '"' : String(v)).join(',')).join('\n') + '\n');

  console.log('AcreageSeptic French build V10 complete.');
  console.log('Previous /fr backup:', backup ? norm(path.relative(root, backup)) : 'none');
  console.log('Scanned English HTML files:', files.length);
  console.log('English pages updated:', englishUpdated);
  console.log('French pages created:', frenchCreated);
  console.log('Custom phrase rows loaded:', extraPhrases.length);
  console.log('French sitemap URLs added:', sitemapAdded === false ? 'no sitemap.xml found' : sitemapAdded);
  console.log('Image review report:', 'data/french-image-review-report.csv');
  console.log('Check /fr/ and /fr/quebec/index.html in local preview.');
}
main();
