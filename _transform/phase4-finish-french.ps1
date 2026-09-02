<#
  PHASE 4 -- finish the French translation on the half-translated fr\ pages.

  These pages had the template chrome translated but the per-town content left
  in English: title, meta description, H1, lede, trust ticks, the badge caption
  (including the broken "Appelez ou textez now"), the service-area copy, the
  FAQ, the footer locality and the Service/FAQPage JSON-LD.

  Every French string here is taken from the Quebec pages under fr\, which WERE
  fully translated -- so the wording matches the site's existing French rather
  than being invented.

  One replacement does a lot of work: the site generator built the French title
  and meta description by interpolating the English H1 ("Services septiques pres
  de Septic Tank Pumping in Abbey, SK"), so translating that one phrase fixes
  the H1, the <title> and the description together.

  Runs only on pages whose H1 is not already French. Idempotent.
  Read-only unless -Apply.
#>
[CmdletBinding()]
param(
  [switch]   $Apply,
  [string[]] $Only,
  [string]   $Root = 'C:\Seo\septic'
)

$ErrorActionPreference = 'Stop'

# --- province names --------------------------------------------------------
$PROV = [ordered]@{
  'Newfoundland and Labrador' = 'Terre-Neuve-et-Labrador'
  'Prince Edward Island'      = 'Ile-du-Prince-Edouard'
  'British Columbia'          = 'Colombie-Britannique'
  'New Brunswick'             = 'Nouveau-Brunswick'
  'Nova Scotia'               = 'Nouvelle-Ecosse'
  'Saskatchewan'              = 'Saskatchewan'
  'Manitoba'                  = 'Manitoba'
  'Ontario'                   = 'Ontario'
  'Alberta'                   = 'Alberta'
  'Quebec'                    = 'Quebec'
}
# Accented forms, written as entities so the file stays ASCII-safe.
$PROV_ACCENT = @{
  'Ile-du-Prince-Edouard' = '&Icirc;le-du-Prince-&Eacute;douard'
  'Nouvelle-Ecosse'       = 'Nouvelle-&Eacute;cosse'
  'Quebec'                = 'Qu&eacute;bec'
}

# --- entity -> literal UTF-8, applied after the replacements ---------------
# Built from char codes so this .ps1 file stays pure ASCII and is immune to
# PowerShell 5.1 reading it in the wrong codepage.
# An array of pairs, not a hashtable: PowerShell hashtable keys are
# case-insensitive, so '&agrave;' and '&Agrave;' would collide.
$DECODE = @(
  @('&agrave;', [char]0x00E0), @('&Agrave;', [char]0x00C0),
  @('&eacute;', [char]0x00E9), @('&Eacute;', [char]0x00C9),
  @('&egrave;', [char]0x00E8), @('&ecirc;',  [char]0x00EA),
  @('&ccedil;', [char]0x00E7), @('&ocirc;',  [char]0x00F4),
  @('&ucirc;',  [char]0x00FB), @('&icirc;',  [char]0x00EE),
  @('&Icirc;',  [char]0x00CE),
  @('&laquo;',  [char]0x00AB), @('&raquo;',  [char]0x00BB),
  @('&rsquo;',  [char]0x2019)
)

# --- ordered replacements. Longest / most specific first. ------------------
$R = New-Object System.Collections.ArrayList
function Add-R($pattern, $replacement) { [void]$R.Add(@{ p = $pattern; r = $replacement }) }

# 1. The H1 phrase -- also fixes <title> and meta description by interpolation.
Add-R 'Septic Tank Pumping in '        'Vidange de fosse septique &agrave; '
Add-R 'Septic Tank Pumping Near '      'Vidange de fosse septique pr&egrave;s de '
Add-R 'Septic Tank Pumping near '      'Vidange de fosse septique pr&egrave;s de '

# 2. Topbar
Add-R 'Serving ([^<>&]+?) and area'    'Service &agrave; $1 et environs'
Add-R 'Call to confirm scheduling'     'Appelez pour confirmer l&rsquo;horaire'

# 3. Header + hero
Add-R '<small>Local contact</small>'   '<small>Contact local</small>'
Add-R 'Use this page to contact the operator listed for ([^<.]+?) and nearby rural properties\. Confirm the exact service, travel area, timing and price directly with the operator\.' `
      'Utilisez cette page pour joindre l&rsquo;op&eacute;rateur inscrit pour $1 et les propri&eacute;t&eacute;s rurales voisines. Confirmez le service pr&eacute;cis, la zone desservie, le d&eacute;lai et le prix directement avec l&rsquo;op&eacute;rateur.'
Add-R 'Listed local contact'           'Contact local inscrit'
Add-R 'Confirm availability'           'Disponibilit&eacute; &agrave; confirmer'
Add-R 'Confirm travel area'            'Zone desservie &agrave; confirmer'
Add-R 'Confirmez le prix actuel'       'Prix actuel &agrave; confirmer'
Add-R 'Appelez ou textez now'          'Appelez maintenant'
Add-R 'Share your location and describe the service you need\.' `
      'Donnez votre emplacement et d&eacute;crivez le service recherch&eacute;.'

# 4. Service-area section
Add-R 'The listed phone number is assigned to this service area of nearby communities\. Confirm travel limits and availability by phone\.' `
      'Le num&eacute;ro inscrit est associ&eacute; &agrave; ce groupe de communaut&eacute;s. Confirmez les limites de d&eacute;placement par t&eacute;l&eacute;phone.'
Add-R 'This page belongs to the grouped contractor territory called ([^<.]+)\.' `
      'Cette page fait partie du territoire group&eacute; &laquo; $1 &raquo;.'

# 5. FAQ headings and questions
Add-R 'Frequently asked questions'     'Questions fr&eacute;quentes'
Add-R 'How often should a septic tank be pumped in ([^?<]+)\?' `
      '&Agrave; quelle fr&eacute;quence faut-il vidanger une fosse septique en $1?'
Add-R 'How often should I pump my septic tank\?' `
      '&Agrave; quelle fr&eacute;quence faut-il vidanger une fosse septique?'
Add-R 'How much does septic pumping cost near ([^?<]+)\?' `
      'Combien co&ucirc;te une vidange pr&egrave;s de $1?'
Add-R 'How much does septic pumping cost in ([^?<]+)\?' `
      'Combien co&ucirc;te une vidange &agrave; $1?'
Add-R 'How much does septic service cost in ([^?<]+)\?' `
      'Combien co&ucirc;te un service septique &agrave; $1?'
Add-R 'What are the warning signs of a full septic tank\?' `
      'Quels signes indiquent une fosse pleine?'
Add-R 'What are the warning signs of a full tank\?' `
      'Quels signes indiquent une fosse pleine?'
Add-R 'Do you service acreages and rural properties outside town\?' `
      'Le service couvre-t-il les propri&eacute;t&eacute;s rurales hors de la ville?'
Add-R 'Do you service acreages and cabins outside of town\?' `
      'Le service couvre-t-il les propri&eacute;t&eacute;s rurales et les chalets hors de la ville?'
Add-R 'Do you service acreages outside of town\?' `
      'Le service couvre-t-il les propri&eacute;t&eacute;s rurales hors de la ville?'

# 6. FAQ answers
Add-R 'Pricing varies by operator, tank size, access and travel\. Call the listed operator for a current quote\.' `
      'Le prix varie selon l&rsquo;op&eacute;rateur, la taille de la fosse, l&rsquo;acc&egrave;s et la distance. Appelez le contact inscrit pour obtenir un prix actuel.'
Add-R 'Pricing varies by operator, job type, access and travel\. Call the listed operator for a current quote\.' `
      'Le prix varie selon l&rsquo;op&eacute;rateur, le type de travaux, l&rsquo;acc&egrave;s et la distance. Appelez le contact inscrit pour obtenir un prix actuel.'
# NOTE: the source uses literal Unicode punctuation, not entities -- U+2013 en
# dash, U+2014 em dash, and a plain ASCII apostrophe (not U+2019). Patterns
# below use codepoint escapes and accept either apostrophe, so they match
# whichever form a given page happens to carry.
Add-R 'Slow drains, gurgling toilets, sewage odours in ([^,<]+), or unusually green grass over the tank or field\. If sewage is backing up into the house, call right away [\u2013\u2014-]+ that[''\u2019]s an emergency pump-out\.' `
      'Des drains lents, des toilettes qui gargouillent, des odeurs d&rsquo;&eacute;gout dans $1, ou une herbe anormalement verte au-dessus de la fosse ou du champ. Si les eaux refoulent dans la maison, appelez imm&eacute;diatement &mdash; c&rsquo;est une vidange d&rsquo;urgence.'
Add-R 'Slow drains, gurgling toilets, sewage odours, wet ground near ([^,<.]+), or a backup into the house indicate a problem\.' `
      'Des drains lents, des toilettes qui gargouillent, des odeurs d&rsquo;&eacute;gout, un sol d&eacute;tremp&eacute; pr&egrave;s de $1, ou un refoulement dans la maison indiquent un probl&egrave;me.'
Add-R 'Slow drains, gurgling toilets, sewage smell in ([^,<]+), or a strip of suspiciously green grass over the tank or field\. Sewage backing up into the house means call right away\.' `
      'Des drains lents, des toilettes qui gargouillent, une odeur d&rsquo;&eacute;gout dans $1, ou une bande d&rsquo;herbe anormalement verte au-dessus de la fosse ou du champ. Un refoulement dans la maison veut dire qu&rsquo;il faut appeler imm&eacute;diatement.'
Add-R 'The listed operator is associated with this service-area service area\. Confirm travel limits and availability by phone\.' `
      'L&rsquo;op&eacute;rateur inscrit est associ&eacute; &agrave; ce territoire group&eacute;. Confirmez les limites de d&eacute;placement et la disponibilit&eacute; par t&eacute;l&eacute;phone.'
Add-R 'The listed operator is associated with this grouped territory\. Confirm travel limits and availability by phone\.' `
      'L&rsquo;op&eacute;rateur inscrit est associ&eacute; &agrave; ce territoire group&eacute;. Confirmez les limites de d&eacute;placement et la disponibilit&eacute; par t&eacute;l&eacute;phone.'
Add-R 'Yes [\u2013\u2014-]+ acreages, farm yards and cabins are most of what we do\. We serve the full area around ([^<]+?) including ([^<.]+)\.' `
      'Oui &mdash; les grands terrains, les cours de ferme et les chalets repr&eacute;sentent l&rsquo;essentiel de notre travail. Nous desservons tout le secteur autour de $1, incluant $2.'

# "Most rural <PROVINCE> households ..." -- two wordings in the source. The
# province name is left as-is where French and English agree (Saskatchewan,
# Ontario, Alberta, Manitoba); the accented ones are fixed by the province
# rules that run later.
Add-R 'Most rural ([A-Za-z ]+?) households should pump every 2[\u2013-]3 years\. Larger families, smaller tanks, or heavy water use can shorten that to every 18[\u2013-]24 months\. If you can[''\u2019]t remember your last pump-out, it[''\u2019]s time\.' `
      'La plupart des m&eacute;nages ruraux en $1 devraient faire vidanger aux 2 &agrave; 3 ans. Les familles nombreuses, les fosses plus petites ou une forte consommation d&rsquo;eau peuvent r&eacute;duire ce d&eacute;lai &agrave; 18 &agrave; 24 mois. Si vous ne vous souvenez plus de la derni&egrave;re vidange, c&rsquo;est le temps.'
Add-R 'Most rural ([A-Za-z ]+?) households pump every 2[\u2013-]3 years\. Heavy use or a smaller tank can shorten that\. If you can[''\u2019]t remember your last pump-out, it[''\u2019]s time\.' `
      'La plupart des m&eacute;nages ruraux en $1 font vidanger aux 2 &agrave; 3 ans. Un usage intensif ou une fosse plus petite peut r&eacute;duire ce d&eacute;lai. Si vous ne vous souvenez plus de la derni&egrave;re vidange, c&rsquo;est le temps.'
Add-R 'Most rural households should pump every 2[\u2013-]3 years\. Bigger families, smaller tanks or heavy water use can shorten that to 18[\u2013-]24 months\. If you can[''\u2019]t remember your last pump-out, it[''\u2019]s time\.' `
      'La plupart des m&eacute;nages ruraux devraient faire vidanger aux 2 &agrave; 3 ans. Les familles nombreuses, les fosses plus petites ou une forte consommation d&rsquo;eau peuvent r&eacute;duire ce d&eacute;lai &agrave; 18 &agrave; 24 mois. Si vous ne vous souvenez plus de la derni&egrave;re vidange, c&rsquo;est le temps.'

# 7. JSON-LD
Add-R '"name":"Septic service referral for ([^"]+)"'  '"name":"R&eacute;f&eacute;rence de service septique pour $1"'
Add-R '"description":"Contact the septic operator listed for ([^.]+)\. Confirm the service offered, travel area, timing and price by phone\."' `
      '"description":"Contactez l&rsquo;op&eacute;rateur septique inscrit pour $1. Confirmez le service offert, la zone desservie, le d&eacute;lai et le prix par t&eacute;l&eacute;phone."'

# 8. Footer locality -- runs last so "Serving ... and area" is already handled.
foreach ($en in $PROV.Keys) {
  $fr = $PROV[$en]
  if ($PROV_ACCENT.ContainsKey($fr)) { $fr = $PROV_ACCENT[$fr] }
  Add-R ("<br/?>([^<]+?) and area, $([regex]::Escape($en))") ('<br/>$1 et environs, ' + $fr)
}

# --- run -------------------------------------------------------------------
$targets = @()
foreach ($f in (Get-ChildItem $Root -Recurse -Filter index.html -File)) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\')
  if ($rel -match '(^|\\)(privacy|terms|thanks)(\\|$)') { continue }
  if ($rel -match '\\en\\index\.html$') { continue }           # English by design
  $isFrPath = ($rel -like 'fr\*') -or ($rel -match '(^|\\)fr\\index\.html$')
  if (-not $isFrPath) {
    $dir = Split-Path $f.FullName -Parent
    if (-not (Test-Path (Join-Path $dir 'en\index.html'))) { continue }   # not a FR-canonical root
  }
  $targets += $rel
}
if ($Only) { $targets = @($targets | Where-Object { $Only -contains ($_ -replace '\\','/') }) }

Write-Host "== scope ==" -f Cyan
Write-Host "  candidate French-path pages : $($targets.Count)"

$frFormSrc   = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\lead-form.fr.block.html'))
$frStickySrc = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\sticky-call.fr.block.html'))

$enc = New-Object System.Text.UTF8Encoding($false)
$stat = [ordered]@{ scanned=0; translated=0; alreadyFrench=0; notTownPage=0; hitTotal=0 }
$swapFail = @()

foreach ($rel in $targets) {
  $full = Join-Path $Root $rel
  $t0 = [System.IO.File]::ReadAllText($full)
  $stat.scanned++
  $h1 = ([regex]::Match($t0,'<h1[^>]*>(.*?)</h1>').Groups[1].Value -replace '<[^>]+>','')
  if ($h1 -match 'Vidange|fosse septique') { $stat.alreadyFrench++; continue }

  # ONLY the town-page template. The guides ("Septic Alarm Going Off",
  # "Emergency Septic Service") and the province / service-area hubs ("Rural
  # Septic Services Across Alberta", "... Septic Service Area") are bespoke
  # English articles, not this template. Running the rules over them half-
  # translates them -- French FAQ questions above English answers, and phrases
  # replaced mid-sentence like "Prix actuel a confirmer directly." They are
  # left entirely alone and keep the English block Phase 3 gave them.
  if ($h1 -notmatch '^Septic Tank Pumping (in|Near|near) ') { $stat.notTownPage++; continue }

  $t = $t0
  $hits = 0
  foreach ($rule in $R) {
    $before = $t
    $t = [regex]::Replace($t, $rule.p, $rule.r)
    if ($t -ne $before) { $hits++ }
  }

  # The replacements above are written with HTML entities so this script stays
  # ASCII and cannot be mangled by PowerShell's script encoding. Decode them to
  # real UTF-8 now, for two reasons: the rest of the file already uses literal
  # accented characters, and JSON-LD is parsed as JSON -- an entity inside it is
  # NOT decoded, so Google would read a literal "R&eacute;f&eacute;rence".
  # Only the accent entities this script introduces are decoded; &amp;, &mdash;,
  # &ndash; and &#39; are left exactly as the page already had them.
  foreach ($pair in $DECODE) { $t = $t.Replace($pair[0], [string]$pair[1]) }

  # The page is French now, but Phase 3 gave it the English form (its H1 was
  # still English at the time). Swap both injected blocks for the French ones,
  # carrying over the territory Phase 3 already resolved and the page's own
  # number, so nothing is recomputed and nothing drifts.
  if ($t -match 'data-as16="v2"') {
    $terr = [regex]::Match($t, 'name="territory" value="([^"]*)"').Groups[1].Value
    $tel  = [regex]::Match($t, 'class="as16-callbar"[\s\S]{0,200}?href="tel:(\+1\d{10})"').Groups[1].Value
    $disp = [regex]::Match($t, 'class="as16-callbar"[\s\S]{0,300}?(\(\d{3}\) \d{3}-\d{4})').Groups[1].Value
    if ($terr -and $tel -and $disp) {
      $frF = $frFormSrc.Replace('__TERRITORY_SLUG__', $terr).Replace('__PAGE_TEL__', $tel).Replace('__PAGE_DISP__', $disp)
      $frS = $frStickySrc.Replace('__PAGE_TEL__', $tel).Replace('__PAGE_DISP__', $disp)
      $t = [regex]::Replace($t, '(?s)<!-- ={10,}\s*\r?\n\s*Acreage Septic.{0,12}"Get connected" lead form partial.*?end as16 get-connected form ={5,} -->', { $frF })
      $t = [regex]::Replace($t, '(?s)<!-- ={10,}\s*\r?\n\s*Acreage Septic.{0,12}sticky mobile tap-to-call bar.*?end as16 sticky call bar ={5,} -->', { $frS })
      $hits++
    } else {
      $swapFail += $rel
    }
  }
  if ($t -ne $t0) {
    $stat.translated++; $stat.hitTotal += $hits
    if ($Apply) { [System.IO.File]::WriteAllText($full, $t, $enc) }
  }
}

Write-Host ''
Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'DRY RUN (nothing written)' })) -f Cyan
foreach ($k in $stat.Keys) { Write-Host ("  {0,-14}: {1}" -f $k, $stat[$k]) }
if ($stat.translated) {
  Write-Host ("  avg rules hit per page : {0:N1}" -f ($stat.hitTotal / $stat.translated))
}
if ($swapFail.Count -gt 0) {
  Write-Host ''
  Write-Host "BLOCK SWAP FAILED on $($swapFail.Count) page(s) - first 10:" -ForegroundColor Red
  $swapFail | Select-Object -First 10 | ForEach-Object { Write-Host "  $_" }
}
