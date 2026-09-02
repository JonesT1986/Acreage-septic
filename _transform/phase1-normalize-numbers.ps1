<#
  PHASE 1b — number hygiene.

  Every phone number on the site (display text, tel: href, JSON-LD telephone)
  becomes the canonical toll-free, EXCEPT Ian's Les Collines territory which
  becomes the CallRail tracked number.

  Travis decisions (2026-09-02):
    - Display format (866) 204-4777, matching the site's only existing
      convention, NOT the brief's "1-866-204-4777".
    - 24 files carry the 819: the 20 Les Collines town pages, the 2 Les Collines
      service-area hubs, and the Les Collines directory row on the 2 Quebec
      province hubs. Pontiac's row on those hubs goes to toll-free (flag F4 —
      separate MRC, Ian does not serve it).
    - Remove every <section class="rev"> operator-rating block.

  Idempotent. Read-only unless -Apply.
#>
[CmdletBinding()]
param(
  [switch] $Apply,
  [string] $Root = 'C:\Seo\septic'
)

$ErrorActionPreference = 'Stop'

$TOLL_TEL   = '+18662044777'
$TOLL_DISP  = '(866) 204-4777'
$IAN_TEL    = '+18192010341'
$IAN_DISP   = '(819) 201-0341'
$LC_LABEL   = "Les Collines-de-l'Outaouais"
$LC_TOKEN   = '@@LES_COLLINES_KEEP@@'

# --- the 22 files that are entirely Ian's territory ------------------------
$slugs = @('chelsea-qc','val-des-monts-qc','cantley-qc','la-peche-qc','wakefield-qc')
$ianFull = New-Object System.Collections.Generic.HashSet[string]
foreach ($s in $slugs) {
  foreach ($p in @("$s\index.html", "$s\en\index.html", "fr\$s\index.html", "fr\$s\en\index.html")) {
    if (Test-Path (Join-Path $Root $p)) { [void]$ianFull.Add($p) }
  }
}
foreach ($p in @('service-areas\quebec-les-collines-de-l-outaouais\index.html',
                 'fr\service-areas\quebec-les-collines-de-l-outaouais\index.html')) {
  if (Test-Path (Join-Path $Root $p)) { [void]$ianFull.Add($p) }
}

# --- the 2 province hubs needing per-row treatment -------------------------
$hubMixed = @('quebec\en\index.html', 'fr\quebec\en\index.html')

Write-Host "== scope ==" -f Cyan
Write-Host "  full-819 files : $($ianFull.Count)"
Write-Host "  mixed hubs     : $($hubMixed.Count)"

$files = Get-ChildItem $Root -Recurse -Filter index.html -File
Write-Host "  index.html total: $($files.Count)"

$enc = New-Object System.Text.UTF8Encoding($false)
$telRx  = [regex]'tel:\+1\d{10}'
$dispRx = [regex]'\(\d{3}\) \d{3}-\d{4}'
$jsonRx = [regex]'"telephone":"\+1\d{10}"'
$revRx  = [regex]'(?s)<section class="rev">.*?</section>'

$stat = [ordered]@{
  scanned=0; changed=0; revStripped=0; toToll=0; toIan=0; hubRows=0; violations=0
}
$violations = @()

foreach ($f in $files) {
  $rel = $f.FullName.Substring($Root.Length).TrimStart('\')
  $t0  = [System.IO.File]::ReadAllText($f.FullName)
  $t   = $t0
  $stat.scanned++

  # -- 1. rev block ---------------------------------------------------------
  if ($revRx.IsMatch($t)) { $t = $revRx.Replace($t, ''); $stat.revStripped++ }

  $isIanFull = $ianFull.Contains($rel)
  $isHub     = $hubMixed -contains $rel

  if ($isHub) {
    # Protect the Les Collines row, normalize everything else, then restore it.
    # Done with a token so the blanket replace below cannot touch it. Pontiac
    # shares the same source number and deliberately falls through to toll-free.
    $t = [regex]::Replace($t,
      [regex]::Escape($LC_LABEL) + '(\s*<span class="ph"><a href=")tel:\+1\d{10}(">)\(\d{3}\) \d{3}-\d{4}(</a></span>)',
      "$LC_LABEL`$1${LC_TOKEN}_TEL`$2${LC_TOKEN}_DISP`$3")

    $t = $telRx.Replace($t,  "tel:$TOLL_TEL")
    $t = $dispRx.Replace($t, $TOLL_DISP)
    $t = $jsonRx.Replace($t, "`"telephone`":`"$TOLL_TEL`"")

    $before = $t
    $t = $t.Replace("${LC_TOKEN}_TEL", "tel:$IAN_TEL").Replace("${LC_TOKEN}_DISP", $IAN_DISP)
    if ($t -ne $before) { $stat.hubRows++ }
    $stat.toToll++
  }
  elseif ($isIanFull) {
    $t = $telRx.Replace($t,  "tel:$IAN_TEL")
    $t = $dispRx.Replace($t, $IAN_DISP)
    $t = $jsonRx.Replace($t, "`"telephone`":`"$IAN_TEL`"")
    if ($t -ne $t0) { $stat.toIan++ }
  }
  else {
    $t = $telRx.Replace($t,  "tel:$TOLL_TEL")
    $t = $dispRx.Replace($t, $TOLL_DISP)
    $t = $jsonRx.Replace($t, "`"telephone`":`"$TOLL_TEL`"")
    if ($t -ne $t0) { $stat.toToll++ }
  }

  # -- 2. assert ------------------------------------------------------------
  $allowedTel  = @("tel:$TOLL_TEL", "tel:$IAN_TEL")
  $allowedDisp = @($TOLL_DISP, $IAN_DISP)
  foreach ($m in $telRx.Matches($t))  { if ($allowedTel  -notcontains $m.Value) { $violations += "$rel  TEL  $($m.Value)"; $stat.violations++ } }
  foreach ($m in $dispRx.Matches($t)) { if ($allowedDisp -notcontains $m.Value) { $violations += "$rel  DISP $($m.Value)"; $stat.violations++ } }

  if ($t -ne $t0) {
    $stat.changed++
    if ($Apply) { [System.IO.File]::WriteAllText($f.FullName, $t, $enc) }
  }
}

Write-Host ''
Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'DRY RUN (nothing written)' })) -f Cyan
foreach ($k in $stat.Keys) { Write-Host ("  {0,-12}: {1}" -f $k, $stat[$k]) }

if ($violations.Count -gt 0) {
  Write-Host ''
  Write-Host "VIOLATIONS ($($violations.Count)) - first 25:" -f Red
  $violations | Select-Object -First 25 | ForEach-Object { Write-Host "  $_" }
} else {
  Write-Host ''
  Write-Host 'No violations: every number is the toll-free or Ian 819.' -f Green
}
