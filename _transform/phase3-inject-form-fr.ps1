<#
  PHASE 3 — the pages Phase 2 did not cover.

  Two groups, and the split is by the page's ACTUAL content language, not by
  where it sits in the tree:

    FR  French-content pages get the French block:
          fr\**\index.html            (excluding \en\ subpaths and fr\privacy,
                                       fr\terms)
          <town>\fr\index.html        (per-town French subdir)
          <town>\index.html           where an \en\ sibling exists, i.e. the
                                       Quebec roots whose canonical is French

    EN  fr\<town>\en\index.html are ENGLISH content (H1 "Septic Tank Pumping
        in ...") that merely live under fr\ and are mislabelled lang="fr-CA".
        Phase 2 skipped the whole fr\ tree, so these 300 never got a form.
        They get the ENGLISH block, closing that gap.

  The lang="fr-CA" mislabel on that EN group is pre-existing and is NOT touched
  here -- it is bound up with hreflang and is Travis's call.

  Idempotent. Read-only unless -Apply.
#>
[CmdletBinding()]
param(
  [switch]   $Apply,
  [string[]] $Only,
  [string]   $Root      = 'C:\Seo\septic',
  [string]   $PhonesCsv = 'C:\Users\Owner\OneDrive\Desktop\Seo\AcreageSeptic\_audit\phones.csv'
)

$ErrorActionPreference = 'Stop'

$frForm   = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\lead-form.fr.block.html'))
$frSticky = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\sticky-call.fr.block.html'))
$enForm   = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\lead-form.block.html'))
$enSticky = [System.IO.File]::ReadAllText((Join-Path $Root '_snippets\sticky-call.block.html'))

$clusterOf = @{}
foreach ($row in (Import-Csv $PhonesCsv)) {
  if ($row.page_path) { $clusterOf[$row.page_path] = $row.cluster }
}
function Get-Territory([string]$rel) {
  $key = './' + ($rel -replace '\\','/')
  if ($clusterOf.ContainsKey($key) -and $clusterOf[$key]) { return $clusterOf[$key] }
  $m = [regex]::Match($key, '^\./(?:fr/)?([a-z\-]+)/')
  if ($m.Success) { return "$($m.Groups[1].Value)-hub" }
  return 'unassigned'
}

$EXCLUDE = '(^|\\)(privacy|terms|thanks)(\\|$)'

# Language is decided by the page's OWN H1, never by its path. The fr\ tree is
# not uniformly French: only the Quebec town pages were really translated
# ("Vidange de fosse septique a ..."). The rest of fr\ -- 1,745 town pages, the
# province hubs ("Rural Septic Services Across Quebec"), the service-area hubs
# ("... Septic Service Area") and the guides -- is English content sitting on a
# French path, so it gets the English block.
$FR_H1 = 'Vidange|fosse septique'

$targets = @()   # @{ rel; lang }
foreach ($f in (Get-ChildItem $Root -Recurse -Filter index.html -File)) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\')
  if ($rel -match $EXCLUDE) { continue }
  $t = [System.IO.File]::ReadAllText($f.FullName)
  if ($t -match 'id="get-connected"') { continue }    # Phase 2 already did it

  $h1 = ([regex]::Match($t, '<h1[^>]*>(.*?)</h1>').Groups[1].Value -replace '<[^>]+>','')
  $lang = if ($h1 -match $FR_H1) { 'fr' } else { 'en' }
  $targets += @{ rel = $rel; lang = $lang }
}

if ($Only) { $targets = @($targets | Where-Object { $Only -contains ($_.rel -replace '\\','/') }) }

Write-Host '== scope ==' -f Cyan
Write-Host "  total targets : $($targets.Count)"
Write-Host "  french        : $(@($targets | Where-Object { $_.lang -eq 'fr' }).Count)"
Write-Host "  english       : $(@($targets | Where-Object { $_.lang -eq 'en' }).Count)"

$enc  = New-Object System.Text.UTF8Encoding($false)
$stat = [ordered]@{ scanned=0; frInjected=0; enInjected=0; skipped=0; sticky=0; ian=0; noAnchor=0 }
$problems = @()

foreach ($t in $targets) {
  $full = Join-Path $Root $t.rel
  $s0 = [System.IO.File]::ReadAllText($full)
  $s  = $s0
  $stat.scanned++

  $telM  = [regex]::Match($s, 'tel:(\+1\d{10})')
  $pageTel = if ($telM.Success) { $telM.Groups[1].Value } else { '+18662044777' }
  $dispM = [regex]::Match($s, '\(\d{3}\) \d{3}-\d{4}')
  $pageDisp = if ($dispM.Success) { $dispM.Value } else { '(866) 204-4777' }
  if ($pageTel -eq '+18192010341') { $stat.ian++ }

  $territory = Get-Territory $t.rel
  $formSrc   = if ($t.lang -eq 'fr') { $frForm }   else { $enForm }
  $stickySrc = if ($t.lang -eq 'fr') { $frSticky } else { $enSticky }

  $block  = $formSrc.Replace('__TERRITORY_SLUG__', $territory).Replace('__PAGE_TEL__', $pageTel).Replace('__PAGE_DISP__', $pageDisp)
  $sticky = $stickySrc.Replace('__PAGE_TEL__', $pageTel).Replace('__PAGE_DISP__', $pageDisp)

  if ($s -match 'id="get-connected"') {
    $stat.skipped++
  }
  elseif ($s -match '<section class="svc">') {
    $s = $s -replace '(?=<section class="svc">)', $block
    if ($t.lang -eq 'fr') { $stat.frInjected++ } else { $stat.enInjected++ }
  }
  elseif ($s -match '<footer') {
    $s = $s -replace '(?=<footer)', $block
    if ($t.lang -eq 'fr') { $stat.frInjected++ } else { $stat.enInjected++ }
  }
  else { $problems += "$($t.rel)  NO-FORM-ANCHOR"; $stat.noAnchor++ }

  if ($s -notmatch 'as16-callbar') {
    if ($s -match '</body>') { $s = $s -replace '(?=</body>)', $sticky; $stat.sticky++ }
    else { $problems += "$($t.rel)  NO-BODY-CLOSE" }
  }

  if ($s -ne $s0 -and $Apply) { [System.IO.File]::WriteAllText($full, $s, $enc) }
}

Write-Host ''
Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'DRY RUN (nothing written)' })) -f Cyan
foreach ($k in $stat.Keys) { Write-Host ("  {0,-12}: {1}" -f $k, $stat[$k]) }

if ($problems.Count -gt 0) {
  Write-Host ''
  Write-Host "PROBLEMS ($($problems.Count)) - first 20:" -f Red
  $problems | Select-Object -First 20 | ForEach-Object { Write-Host "  $_" }
} else {
  Write-Host ''
  Write-Host 'No anchor problems.' -f Green
}
