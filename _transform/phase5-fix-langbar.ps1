<#
  PHASE 5 — fix the language switcher.

  Travis hit this: on a Quebec page he clicked EN and landed on French.

  There are two switchers per page. The header toggle (.langtog) is correct.
  The as15 pill (.as15-langbar) is not: it assumes /<town>/ is always the
  English page and /fr/<town>/ always the French one. That holds for most of
  the site, but NOT for Quebec towns, where the canonical root IS French:

      /chelsea-qc/         French   <- pill on /fr/chelsea-qc/ points here as "EN"
      /chelsea-qc/en/      English
      /fr/chelsea-qc/      French
      /fr/chelsea-qc/en/   English

  So on Quebec pages the pill sends EN -> French, and on the French root it
  offers "Francais" when the reader is already reading French.

  This script resolves each pill's href to a real file, reads that file's own
  language, and repoints the pill at the nearest page in the OTHER language.
  Language is judged by the page's H1, never by its path.

  -Audit reports without writing. -Apply writes.
#>
[CmdletBinding()]
param(
  [switch] $Apply,
  [string] $Root = 'C:\Seo\septic'
)

$ErrorActionPreference = 'Stop'

function Get-Lang([string]$full) {
  if (-not (Test-Path $full)) { return $null }
  $t = [System.IO.File]::ReadAllText($full)
  $h1 = ([regex]::Match($t,'<h1[^>]*>(.*?)</h1>').Groups[1].Value -replace '<[^>]+>','')
  if ($h1 -match 'Vidange|fosse septique|Services septiques') { return 'fr' }
  return 'en'
}

# url path ("/fr/chelsea-qc/") -> file on disk
function To-File([string]$url) {
  $p = $url.Trim('/') -replace '/','\'
  if ($p -match '\.html$') { return (Join-Path $Root $p) }
  if ($p -eq '') { return (Join-Path $Root 'index.html') }
  return (Join-Path $Root (Join-Path $p 'index.html'))
}

# file on disk -> url path
function To-Url([string]$full) {
  $rel = $full.Substring($Root.Length).TrimStart('\') -replace '\\','/'
  $rel = $rel -replace '/index\.html$','/'
  if ($rel -eq 'index.html') { return '/' }
  return '/' + $rel
}

$cache = @{}
function Lang([string]$full) {
  if (-not $cache.ContainsKey($full)) { $cache[$full] = Get-Lang $full }
  return $cache[$full]
}

$rows = @(); $fixed = 0; $ok = 0; $unresolved = @()

foreach ($f in (Get-ChildItem $Root -Recurse -Filter index.html -File)) {
  $t = [System.IO.File]::ReadAllText($f.FullName)
  $m = [regex]::Match($t, '(<div class="as15-langbar"[^>]*><a href=")([^"]+)(" aria-label="([^"]+)"><span>)([A-Z]{2})(</span>)([^<]+)(</a></div>)')
  if (-not $m.Success) { continue }

  $selfLang = Lang $f.FullName
  $curHref  = $m.Groups[2].Value
  $curFile  = To-File $curHref
  $curLang  = Lang $curFile

  # The pill should always point at the language this page is NOT.
  $wantLang = if ($selfLang -eq 'fr') { 'en' } else { 'fr' }
  if ($curLang -eq $wantLang) { $ok++; continue }

  # Find the nearest page in the wanted language among the four known variants.
  $rel  = $f.FullName.Substring($Root.Length).TrimStart('\')
  $slug = ($rel -replace '\\index\.html$','') -replace '^fr\\','' -replace '\\(en|fr)$',''
  $cands = @(
    "fr\$slug\en\index.html", "$slug\en\index.html",
    "fr\$slug\index.html",    "$slug\fr\index.html",
    "$slug\index.html"
  ) | Select-Object -Unique

  $target = $null
  foreach ($c in $cands) {
    $cf = Join-Path $Root $c
    if ($cf -eq $f.FullName) { continue }
    if (-not (Test-Path $cf)) { continue }
    if ((Lang $cf) -eq $wantLang) { $target = $cf; break }
  }
  if (-not $target) { $unresolved += $rel; continue }

  $newHref  = To-Url $target
  $newLabel = if ($wantLang -eq 'en') { 'English' } else { 'Fran' + [char]0x00E7 + 'ais' }
  $newCode  = if ($wantLang -eq 'en') { 'EN' } else { 'FR' }

  $rows += [pscustomobject]@{ page = $rel; was = $curHref; wasLang = $curLang; now = $newHref; label = $newCode }

  if ($Apply) {
    $new = $m.Groups[1].Value + $newHref + '" aria-label="' + $newLabel + '"><span>' + $newCode + '</span>' + $newLabel + '</a></div>'
    $t2 = $t.Remove($m.Index, $m.Length).Insert($m.Index, $new)
    [System.IO.File]::WriteAllText($f.FullName, $t2, (New-Object System.Text.UTF8Encoding($false)))
  }
  $fixed++
}

Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'AUDIT (nothing written)' })) -ForegroundColor Cyan
Write-Host "  pills already correct : $ok"
Write-Host "  pills wrong           : $fixed"
Write-Host "  unresolved            : $($unresolved.Count)"
$unresolved | Select-Object -First 5 | ForEach-Object { Write-Host "    $_" }
Write-Host ''
Write-Host '  sample of what changes:'
$rows | Select-Object -First 8 | ForEach-Object {
  Write-Host ("    {0}`n        was {1} ({2})  ->  now {3} [{4}]" -f $_.page, $_.was, $_.wasLang, $_.now, $_.label)
}
