<#
  PHASE 6 — disclose that the toll-free is answered by an AI assistant.

  Travis, 2026-09-02: "we need to put on the website that they are calling an ai
  agent", and "do not put it on Ian's number".

  So this runs ONLY on pages showing the toll-free (+18662044777), which is the
  line Vapi will answer. The 24 Les Collines pages show Ian's +18192010341 and a
  human picks that up -- putting an AI notice there would be false, so they are
  skipped by checking each page's own number rather than by path.

  Three placements, next to each way a visitor can start a call:
    - the hero badge, under "Tap to call"
    - the bottom call-to-action
    - the sticky mobile bar, where a tap dials immediately

  Also rewrites the one line that becomes untrue once a machine answers:
  "Call the listed operator to confirm ..." -- the caller is not reaching the
  operator, they are reaching Acreage Septic's intake.

  Idempotent. Read-only unless -Apply.
#>
[CmdletBinding()]
param(
  [switch]   $Apply,
  [string[]] $Only,
  [string]   $Root = 'C:\Seo\septic'
)

$ErrorActionPreference = 'Stop'

$TOLL = '+18662044777'
$IAN  = '+18192010341'

$NOTE      = 'Answered by an AI assistant that takes your details for a local operator.'
$NOTE_SHORT = 'AI assistant answers'

$enc  = New-Object System.Text.UTF8Encoding($false)
$stat = [ordered]@{ scanned=0; changed=0; skippedIan=0; noPhone=0; badge=0; bigcta=0; callbar=0; copy=0; already=0 }

$files = if ($Only) { $Only | ForEach-Object { Join-Path $Root ($_ -replace '/','\') } }
         else { (Get-ChildItem $Root -Recurse -Filter index.html -File).FullName }

foreach ($full in $files) {
  if (-not (Test-Path $full)) { continue }
  $t0 = [System.IO.File]::ReadAllText($full)
  $t  = $t0
  $stat.scanned++

  # Decide by the page's own number, never by path.
  if ($t -match [regex]::Escape($IAN)) { $stat.skippedIan++; continue }
  if ($t -notmatch [regex]::Escape($TOLL)) { $stat.noPhone++; continue }
  # The three insertions below are guarded so a re-run cannot duplicate them.
  # The copy rewrite at the end is NOT guarded by this, because it must still
  # run on pages that already got the notice in an earlier pass.
  $hasNote = $t -match 'acr-ai-note'
  if ($hasNote) { $stat.already++ }

  if (-not $hasNote) {
    # 1. hero badge -- after the call button, before the existing note
    $before = $t
    $t = [regex]::Replace($t,
      '(<a class="cta" href="tel:\+18662044777">[^<]*</a>)(<p class="badge-note">)',
      "`$1<p class=`"acr-ai-note`">$NOTE</p>`$2")
    if ($t -ne $before) { $stat.badge++ }

    # 2. bottom call-to-action
    $before = $t
    $t = [regex]::Replace($t,
      '(<section class="bigcta">.*?<a class="cta" href="tel:\+18662044777">[^<]*</a>)(</div></section>)',
      "`$1<p class=`"acr-ai-note`">$NOTE</p>`$2")
    if ($t -ne $before) { $stat.bigcta++ }

    # 3. sticky mobile bar -- a tap here dials straight away
    $before = $t
    $t = [regex]::Replace($t,
      '(<div class="as16-callbar"[^>]*>\s*<a href="tel:\+18662044777">[^<]*</a>)(\s*</div>)',
      "`$1<span class=`"acr-ai-note bar`">$NOTE_SHORT</span>`$2")
    if ($t -ne $before) { $stat.callbar++ }
  }

  # 4. the copy that stops being true
  $before = $t
  # Two wordings of this sentence exist -- with and without "current".
  $t = [regex]::Replace($t,
    'Call the listed operator to confirm the job type, travel distance, schedule and (?:current )?price before booking\.',
    'Call and our AI assistant will take your details, then a local operator confirms the job type, travel distance, schedule and price with you directly.')
  $t = $t.Replace('<small>Call or text now</small>', '<small>Call now</small>')
  if ($t -ne $before) { $stat.copy++ }

  if ($t -ne $t0) {
    $stat.changed++
    if ($Apply) { [System.IO.File]::WriteAllText($full, $t, $enc) }
  }
}

Write-Host ('== {0} ==' -f $(if ($Apply) { 'APPLIED' } else { 'DRY RUN (nothing written)' })) -ForegroundColor Cyan
foreach ($k in $stat.Keys) { Write-Host ("  {0,-11}: {1}" -f $k, $stat[$k]) }
