# Create the database tables on Supabase, with the password entered by YOU at a hidden prompt.
# The password is URL-encoded (so characters like # ^ / @ are safe), used once, and never printed or saved.
#
#   powershell -ExecutionPolicy Bypass -File scripts\supabase-db-push.ps1 [-NodeDir <folder with node.exe>]

param(
  [string]$NodeDir,
  [string]$ProjectRef = "dlcerrfvrgoawbovdecb",
  [string]$Region = "ap-south-1"
)

$ErrorActionPreference = "Stop"
if ($NodeDir) { $env:Path = "$NodeDir;$env:Path" }
Set-Location (Split-Path -Parent $PSScriptRoot)

function Plain($s) {
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

Write-Host ""
Write-Host "Create NNUTS database tables on Supabase project $ProjectRef" -ForegroundColor Cyan
$pw = Plain (Read-Host "Database password (input hidden)" -AsSecureString)
if (-not $pw) { throw "No password entered." }
$enc = [Uri]::EscapeDataString($pw)
$pw = $null

# Direct connection first (IPv6); then Supavisor session poolers for the project's region.
$targets = @(
  @{ name = "direct";          url = "postgresql://postgres:$enc@db.$ProjectRef.supabase.co:5432/postgres" },
  @{ name = "pooler (aws-0)";  url = "postgresql://postgres.${ProjectRef}:$enc@aws-0-$Region.pooler.supabase.com:5432/postgres" },
  @{ name = "pooler (aws-1)";  url = "postgresql://postgres.${ProjectRef}:$enc@aws-1-$Region.pooler.supabase.com:5432/postgres" }
)

$ok = $false
foreach ($t in $targets) {
  Write-Host ""
  Write-Host "Connecting via $($t.name)..." -ForegroundColor DarkGray
  & npx --yes supabase@3.4.0 db push --remote=$($t.url) --yes
  if ($LASTEXITCODE -eq 0) { $ok = $true; break }
  Write-Host "That route didn't work; trying the next one." -ForegroundColor Yellow
}
$enc = $null; $targets = $null

if (-not $ok) {
  Write-Host ""
  Write-Host "Couldn't connect automatically. In Supabase: Connect > Session pooler, copy that connection string" -ForegroundColor Yellow
  Write-Host "and run this script again with -Region set to the region shown in it (e.g. -Region eu-central-1)." -ForegroundColor Yellow
  exit 1
}

Write-Host ""
Write-Host "Tables created. Now tell Claude: done" -ForegroundColor Green
Write-Host "Afterwards, reset this database password in Supabase > Project Settings > Database (it was shared in chat)."
