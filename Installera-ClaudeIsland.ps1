# Installera-ClaudeIsland.ps1
# Installerar Claude Island: hämtar OFFICIELL Electron 44.5.1 (kontrolleras mot publicerad SHA-256),
# lägger appen i %LOCALAPPDATA%\Programs\ClaudeIsland och skapar genvägar i Start-menyn och på skrivbordet.
# Kör i VANLIG PowerShell (inte administratör):  powershell -ExecutionPolicy Bypass -File .\Installera-ClaudeIsland.ps1
$ErrorActionPreference = 'Stop'
Set-Location $env:TEMP   # aldrig stå i appens egen mapp, då går den inte att ta bort
$ver  = '44.5.1'
$url  = "https://github.com/electron/electron/releases/download/v$ver/electron-v$ver-win32-x64.zip"
$sha  = '9b382492dcfee91f8f9e92c91f7972550a1b95d2299cac72279dab33a600d7db'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$dest = Join-Path $env:LOCALAPPDATA 'Programs\ClaudeIsland'
$zip  = Join-Path $env:TEMP "electron-v$ver-win32-x64.zip"

Get-Process ClaudeIsland -ErrorAction SilentlyContinue | Stop-Process -Force
for ($i = 0; $i -lt 20 -and (Get-Process ClaudeIsland -ErrorAction SilentlyContinue); $i++) { Start-Sleep -Milliseconds 500 }
if (-not (Test-Path $zip) -or ((Get-FileHash $zip -Algorithm SHA256).Hash.ToLower() -ne $sha)) {
  Write-Host "Hämtar officiell Electron $ver ..."
  Invoke-WebRequest -Uri $url -OutFile $zip
}
$got = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
if ($got -ne $sha) { Remove-Item $zip -Force; throw "SHA-256 stämmer inte ($got). Avbryter." }
Write-Host 'SHA-256 stämmer med den officiella versionen.'

if (Test-Path $dest) {
  $gone = $false
  for ($i = 0; $i -lt 10 -and -not $gone; $i++) {
    try { Remove-Item $dest -Recurse -Force -ErrorAction Stop; $gone = $true } catch { Start-Sleep -Seconds 1; Get-Process ClaudeIsland -ErrorAction SilentlyContinue | Stop-Process -Force }
  }
  if (-not $gone) { throw 'Kunde inte ta bort den gamla versionen. Avsluta Claude Island (högerklicka ikonen i systemfältet > Avsluta) och kör skriptet igen.' }
}
Expand-Archive -Path $zip -DestinationPath $dest
Remove-Item (Join-Path $dest 'resources\default_app.asar') -Force -ErrorAction SilentlyContinue
Rename-Item (Join-Path $dest 'electron.exe') 'ClaudeIsland.exe'
Copy-Item (Join-Path $here 'app') (Join-Path $dest 'resources\app') -Recurse
Get-ChildItem (Join-Path $dest 'resources\app') -Filter 'test*.cjs' | Remove-Item -Force

$exe = Join-Path $dest 'ClaudeIsland.exe'
$sh = New-Object -ComObject WScript.Shell
foreach ($lnk in @((Join-Path ([Environment]::GetFolderPath('Programs')) 'Claude Island.lnk'), (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claude Island.lnk'))) {
  $s = $sh.CreateShortcut($lnk); $s.TargetPath = $exe; $s.WorkingDirectory = $dest; $s.Description = 'Claude Island'; $s.IconLocation = (Join-Path $dest 'resources\app\icon.ico'); $s.Save()
}
Write-Host ''
Write-Host "Klart! Installerad i: $dest"
Write-Host 'Genvägar: Start-menyn och skrivbordet ("Claude Island").'
Write-Host 'Vill du att den startar med Windows: öppna ön > Inställningar > Allmänt > Starta med Windows.'
Start-Process $exe
