# Skapar en fast signeringsnyckel för telefonappen (Android) och hjälper dig lägga in den i GitHub.
# Med en fast nyckel kan appen uppdateras ovanpå den gamla, utan att avinstallera och koppla om.
# Nyckeln skapas här på din dator och lämnar den bara när DU klistrar in den i GitHub (som hemlighet).
# Kör: högerklicka → Kör med PowerShell, eller:  powershell -ExecutionPolicy Bypass -File Skapa-telefonnyckel.ps1

$ErrorActionPreference = 'Stop'
$repo = 'Lillkillen46/on'
$dir = Join-Path $env:APPDATA 'claude-island'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$pfxPath = Join-Path $dir 'telefon-signering.p12'

if (Test-Path $pfxPath) {
  Write-Host "Det finns redan en nyckel: $pfxPath" -ForegroundColor Yellow
  Write-Host "Skapar du en ny kan appen inte uppdateras ovanpå versioner signerade med den gamla."
  if ((Read-Host 'Skapa en ny ändå? (j/n)') -ne 'j') { exit }
}

# slumpat lösenord (32 tecken)
$bytes = New-Object byte[] 24; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$pass = [Convert]::ToBase64String($bytes) -replace '[+/=]', 'x'

$rsa = [Security.Cryptography.RSA]::Create(3072)
$req = [Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=Claude Island Telefon', $rsa, [Security.Cryptography.HashAlgorithmName]::SHA256, [Security.Cryptography.RSASignaturePadding]::Pkcs1)
$cert = $req.CreateSelfSigned([DateTimeOffset]::Now.AddDays(-1), [DateTimeOffset]::Now.AddYears(30))
try { $cert.FriendlyName = 'island' } catch {}
[IO.File]::WriteAllBytes($pfxPath, $cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pkcs12, $pass))
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($pfxPath))

Write-Host ''
Write-Host 'Nyckeln är skapad och sparad i:' -ForegroundColor Green
Write-Host "  $pfxPath"
Write-Host '  (spara gärna en kopia på ett säkert ställe, men lägg den aldrig i repot)'
Write-Host ''
Write-Host 'Nu lägger vi in två hemligheter i GitHub. Sidan öppnas i webbläsaren.' -ForegroundColor Cyan
Start-Process "https://github.com/$repo/settings/secrets/actions/new"
Write-Host ''
Write-Host 'HEMLIGHET 1' -ForegroundColor Cyan
Write-Host '  Name:   ANDROID_KEYSTORE'
Set-Clipboard -Value $b64
Write-Host '  Secret: (ligger nu i urklipp, tryck Ctrl+V)'
Read-Host '  Tryck Add secret i GitHub, sedan Enter här'
Start-Process "https://github.com/$repo/settings/secrets/actions/new"
Write-Host 'HEMLIGHET 2' -ForegroundColor Cyan
Write-Host '  Name:   ANDROID_KS_PASS'
Set-Clipboard -Value $pass
Write-Host '  Secret: (ligger nu i urklipp, tryck Ctrl+V)'
Read-Host '  Tryck Add secret i GitHub, sedan Enter här'
Set-Clipboard -Value ' '
Write-Host ''
Write-Host 'Klart! Urklipp är rensat.' -ForegroundColor Green
Write-Host "Kör bygget igen: https://github.com/$repo/actions (Telefon-app → Run workflow), eller vänta på nästa uppdatering."
Write-Host 'Första appen med den nya nyckeln måste installeras efter att du avinstallerat den gamla. Sedan uppdateras den ovanpå.'
Read-Host 'Enter för att stänga'
