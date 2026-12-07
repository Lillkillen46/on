# Skapar DIN egen signeringsnyckel för Claude Island-uppdateringar.
# Den hemliga delen stannar på din dator (mappen ClaudeIsland-nyckel i din hemmapp). Dela den ALDRIG.
# Den publika delen kopieras till urklipp: skicka den till Claude, så byggs den in i ön.
$ErrorActionPreference = 'Stop'
$exe = Join-Path $env:LOCALAPPDATA 'Programs\ClaudeIsland\ClaudeIsland.exe'
if (-not (Test-Path $exe)) { throw 'Installera Claude Island först.' }
$dir = Join-Path $env:USERPROFILE 'ClaudeIsland-nyckel'
if (Test-Path (Join-Path $dir 'sign.pem')) { Write-Host 'Du har redan en nyckel. Den används.' -ForegroundColor Yellow }
else {
  New-Item -ItemType Directory $dir -Force | Out-Null
  $js = "const c=require('crypto'),fs=require('fs'),p=require('path'),d=process.argv[1],k=c.generateKeyPairSync('ed25519');fs.writeFileSync(p.join(d,'sign.pem'),k.privateKey.export({type:'pkcs8',format:'pem'}));fs.writeFileSync(p.join(d,'public.txt'),k.publicKey.export({type:'spki',format:'der'}).toString('base64'))"
  $env:ELECTRON_RUN_AS_NODE = '1'; & $exe -e $js $dir; Remove-Item Env:ELECTRON_RUN_AS_NODE
  icacls $dir /inheritance:r /grant:r "$($env:USERNAME):(OI)(CI)F" | Out-Null   # bara du kan läsa mappen
  Write-Host "Nyckel skapad i $dir" -ForegroundColor Green
  Write-Host 'Gör en säkerhetskopia av mappen (t.ex. i Proton Pass eller på ett USB-minne). Tappar du den måste alla installera om för hand.'
}
$pub = (Get-Content (Join-Path $dir 'public.txt') -Raw).Trim(); Set-Clipboard $pub
Write-Host ''; Write-Host 'Din PUBLIKA nyckel (kopierad, skicka den till Claude):' -ForegroundColor Cyan; Write-Host $pub
