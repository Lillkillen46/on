# Signerar en Claude Island-zip med din nyckel. Användning:  .\Signera.ps1 C:\sökväg\ClaudeIsland-v51.zip
# Skapar ClaudeIsland-v51.zip.sig bredvid zip-filen och kopierar signaturen till urklipp.
param([Parameter(Mandatory = $true)][string]$Zip)
$ErrorActionPreference = 'Stop'
$exe = Join-Path $env:LOCALAPPDATA 'Programs\ClaudeIsland\ClaudeIsland.exe'
$key = Join-Path $env:USERPROFILE 'ClaudeIsland-nyckel\sign.pem'
if (-not (Test-Path $key)) { throw 'Ingen nyckel. Kör Skapa-signeringsnyckel.ps1 först.' }
$Zip = (Resolve-Path $Zip).Path
$js = "const c=require('crypto'),fs=require('fs'),z=fs.readFileSync(process.argv[1]),s=c.sign(null,z,fs.readFileSync(process.argv[2])).toString('base64');fs.writeFileSync(process.argv[1]+'.sig',s);console.log(s)"
$env:ELECTRON_RUN_AS_NODE = '1'; $sig = (& $exe -e $js $Zip $key | Out-String).Trim(); Remove-Item Env:ELECTRON_RUN_AS_NODE
Set-Clipboard $sig
Write-Host "Signerad: $Zip.sig" -ForegroundColor Green; Write-Host 'Signaturen är kopierad. Skicka den till Claude:'; Write-Host $sig
