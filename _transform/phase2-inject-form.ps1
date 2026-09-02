<#
  PHASE 2 — inject the lead form + sticky mobile call bar into English pages.

  Travis decisions (2026-09-02):
    - Form sits directly below the hero (before <section class="svc">), so the
      town H1, lede and phone CTA card all survive.
    - Sticky mobile tap-to-call bar: build it, phone-only, page's own number.
    - Homepage: replace the old formsubmit.co form with this Formspree block.
      Everything posts to formspree.io/f/mnpaeonw.
    - Secondary line and sticky bar use THAT PAGE's own number, so Ian's Les
      Collines pages show (819) 201-0341 and the rest show (866) 204-4777.

  English only: the /fr/ tree and the French-primary Quebec roots (the ones
  with an /en/ sibling) are excluded — French form is a later phase.

  Idempotent: a page already carrying id="get-connected" is not re-injected.
  Read-only unless -Apply.
#>
[CmdletBinding()]
param(
  [switch]   $Apply,
  [string[]] $Only,                       # optional: limit to these repo-relative paths
  [string]   $Root      = 'C:\Seo\septic',
  [string]   $PhonesCsv = 'C:\Users\Owner\OneDrive\Desktop\Seo\AcreageSeptic\_audit\phones.csv'
)

$ErrorActionPreference = 'Stop'

$formBlock   = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\lead-form.block.html'))
$stickyBlock = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\sticky-call.block.html'))

# --- territory map ---------------------------------------------------------
$clusterOf = @{}
foreach ($row in (Import-Csv $PhonesCsv)) {
  if ($row.page_path) { $clusterOf[$row.page_path] = $row.cluster }
}

function Get-Territory([string]$rel) {
  $key = './' + ($rel -replace '\\','/')
  if ($clusterOf.ContainsKey($key) -and $clusterOf[$key]) { return $clusterOf[$key] }
  $m = [regex]::Match($key, '^\./([a-z\-]+)/')
  if ($m.Success) { return "$($m.Groups[1].Value)-hub" }
  return 'homepage'
}

# --- English page set ------------------------------------------------------
# Legal pages are deliberately excluded: a lead form on Privacy/Terms is not
# what "every English page" is reaching for, and it reads badly. /thanks is the
# post-submit confirmation page -- it already carries the number and must not
# offer the form that just took the visitor there.
$EXCLUDE = '^(privacy|terms|thanks)\\|\\(privacy|terms|thanks)\\'

$all = Get-ChildItem $Root -Recurse -Filter index.html -File
$pages = @()
foreach ($f in $all) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\')
  if ($rel -like 'fr\*')            { continue }   # French tree
  if ($rel -match '(^|\\)fr\\')     { continue }   # per-town French subdir
  if ($rel -match $EXCLUDE)         { continue }   # legal pages
  # French-primary Quebec roots: a page with an /en/ sibling is the French one
  $dir = Split-Path $f.FullName -Parent
  if ((Split-Path $dir -Leaf) -ne 'en' -and (Test-Path (Join-Path $dir 'en\index.html'))) { continue }
  $pages += $rel
}

if ($Only) { $pages = @($pages | Where-Object { $Only -contains ($_ -replace '\\','/') }) }

Write-Host "== scope ==" -f Cyan
Write-Host "  English pages in scope: $($pages.Count)"

$enc = New-Object System.Text.UTF8Encoding($false)
$stat = [ordered]@{ scanned=0; formInjected=0; formSkipped=0; stickyInjected=0; homepageReplaced=0; noAnchor=0; ianPages=0 }
$problems = @()

foreach ($rel in $pages) {
  $full = Join-Path $Root $rel
  $t0 = [System.IO.File]::ReadAllText($full)
  $t  = $t0
  $stat.scanned++

  # -- this page's own number, read from the page itself --------------------
  $telM = [regex]::Match($t, 'tel:(\+1\d{10})')
  $pageTel = if ($telM.Success) { $telM.Groups[1].Value } else { '+18662044777' }
  $dispM = [regex]::Match($t, '\(\d{3}\) \d{3}-\d{4}')
  $pageDisp = if ($dispM.Success) { $dispM.Value } else { '(866) 204-4777' }
  if ($pageTel -eq '+18192010341') { $stat.ianPages++ }

  $territory = Get-Territory $rel
  $block = $formBlock.Replace('__TERRITORY_SLUG__', $territory).Replace('__PAGE_TEL__', $pageTel).Replace('__PAGE_DISP__', $pageDisp)
  $sticky = $stickyBlock.Replace('__PAGE_TEL__', $pageTel).Replace('__PAGE_DISP__', $pageDisp)

  # -- form ------------------------------------------------------------------
  if ($t -match 'id="get-connected"') {
    $stat.formSkipped++
  }
  else {
    # Homepage: swap the old formsubmit.co section out for this block.
    $oldForm = [regex]'(?s)<section class="leadform" id="request-service">.*?</section>\s*(?=<section class="svc">)'
    if ($oldForm.IsMatch($t)) {
      $t = $oldForm.Replace($t, $block)
      $stat.homepageReplaced++; $stat.formInjected++
    }
    elseif ($t -match '<section class="svc">') {
      $t = $t -replace '(?=<section class="svc">)', $block
      $stat.formInjected++
    }
    elseif ($t -match '<footer') {
      $t = $t -replace '(?=<footer)', $block
      $stat.formInjected++
    }
    else { $problems += "$rel  NO-FORM-ANCHOR"; $stat.noAnchor++ }
  }

  # -- sticky bar ------------------------------------------------------------
  if ($t -notmatch 'as16-callbar') {
    if ($t -match '</body>') {
      $t = $t -replace '(?=</body>)', $sticky
      $stat.stickyInjected++
    }
    else { $problems += "$rel  NO-BODY-CLOSE" }
  }

  if ($t -ne $t0 -and $Apply) { [System.IO.File]::WriteAllText($full, $t, $enc) }
}

Write-Host ''
Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'DRY RUN (nothing written)' })) -f Cyan
foreach ($k in $stat.Keys) { Write-Host ("  {0,-17}: {1}" -f $k, $stat[$k]) }

if ($problems.Count -gt 0) {
  Write-Host ''
  Write-Host "PROBLEMS ($($problems.Count)) - first 20:" -f Red
  $problems | Select-Object -First 20 | ForEach-Object { Write-Host "  $_" }
} else {
  Write-Host ''
  Write-Host 'No anchor problems.' -f Green
}
