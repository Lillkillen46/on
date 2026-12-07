# Installerar den senaste versionen av Claude Island från GitHub (Lillkillen46/on).
# Kör i PowerShell:  irm https://raw.githubusercontent.com/Lillkillen46/on/main/install.ps1 | iex
$ErrorActionPreference = 'Stop'
$base = 'https://raw.githubusercontent.com/Lillkillen46/on/main/updates/'
Write-Host 'Hämtar senaste versionen av Claude Island ...' -ForegroundColor Cyan
$l = Invoke-RestMethod ($base + 'latest.json?t=' + [DateTimeOffset]::Now.ToUnixTimeSeconds())
$v = [int]$l.version; $name = "ClaudeIsland-v$v.zip"
$tmp = Join-Path $env:TEMP "ClaudeIsland-install-v$v"
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue; New-Item -ItemType Directory $tmp | Out-Null
$zip = Join-Path $tmp $name
$ProgressPreference = 'SilentlyContinue'; Invoke-WebRequest ($base + $name) -OutFile $zip -UseBasicParsing
if ($l.sha256 -and ((Get-FileHash $zip -Algorithm SHA256).Hash -ne ([string]$l.sha256).ToUpper())) { throw 'Filen blev fel vid nedladdningen (kontrollsumman stämmer inte). Försök igen.' }
Expand-Archive $zip $tmp -Force
$s = Get-ChildItem $tmp -Recurse -Filter 'Installera-ClaudeIsland.ps1' | Select-Object -First 1
if (-not $s) { throw 'Hittar inget installationsskript.' }
& powershell -NoProfile -ExecutionPolicy Bypass -File $s.FullName
