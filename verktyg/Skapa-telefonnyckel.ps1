﻿# Skapar en fast signeringsnyckel för telefonappen (Android) och hjälper dig lägga in den i GitHub.
# Med en fast nyckel kan appen uppdateras ovanpå den gamla, utan att avinstallera och koppla om.
# Nyckeln skapas här på din dator och lämnar den bara när DU klistrar in den i GitHub (som hemlighet).
# Kör från GitHub:  iex ((irm https://raw.githubusercontent.com/Lillkillen46/on/main/verktyg/Skapa-telefonnyckel.ps1).TrimStart([char]0xFEFF))

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
$repo = 'Lillkillen46/on'
$dir = Join-Path $env:APPDATA 'claude-island'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$pfxPath = Join-Path $dir 'telefon-signering.p12'

# ny nyckel med slumpat lösenord (bara bokstäver och siffror, så inget kan bli fel vid inklistring)
$chars = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'.ToCharArray()
$rb = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($rb)
$pass = -join ($rb | ForEach-Object { $chars[$_ % $chars.Length] })
$rsa = [Security.Cryptography.RSA]::Create(3072)
$req = [Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=Claude Island Telefon', $rsa, [Security.Cryptography.HashAlgorithmName]::SHA256, [Security.Cryptography.RSASignaturePadding]::Pkcs1)
$cert = $req.CreateSelfSigned([DateTimeOffset]::Now.AddDays(-1), [DateTimeOffset]::Now.AddYears(30))
try { $cert.FriendlyName = 'island' } catch {}
[IO.File]::WriteAllBytes($pfxPath, $cert.Export([Security.Cryptography.X509Certificates.X509ContentType]::Pkcs12, $pass))
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($pfxPath))

# ett litet fönster med en Kopiera-knapp per hemlighet, så du kan ta dem i vilken ordning du vill
$f = New-Object Windows.Forms.Form
$f.Text = 'Telefonappens nyckel'; $f.Size = New-Object Drawing.Size(560, 390); $f.StartPosition = 'CenterScreen'; $f.TopMost = $true
$f.Font = New-Object Drawing.Font('Segoe UI', 10); $f.FormBorderStyle = 'FixedDialog'; $f.MaximizeBox = $false
$t = New-Object Windows.Forms.Label; $t.Location = '16,12'; $t.Size = '520,90'
$t.Text = "En ny nyckel är skapad. Lägg in två hemligheter i GitHub:`n1. Tryck Öppna GitHub. Finns hemligheten redan: tryck pennan (uppdatera). Annars New repository secret.`n2. Skriv namnet, tryck Kopiera här, klistra in (Ctrl+V) som Secret, tryck Add/Update secret.`n3. Gör samma sak för den andra."
$f.Controls.Add($t)
$open = New-Object Windows.Forms.Button; $open.Text = 'Öppna GitHub'; $open.Location = '16,108'; $open.Size = '170,34'
$open.Add_Click({ Start-Process "https://github.com/$repo/settings/secrets/actions" }); $f.Controls.Add($open)
$y = 160
foreach ($row in @(@('ANDROID_KEYSTORE', $b64, 'lång text'), @('ANDROID_KS_PASS', $pass, '32 tecken'))) {
  $name = New-Object Windows.Forms.TextBox; $name.Text = $row[0]; $name.ReadOnly = $true; $name.Location = "16,$y"; $name.Size = '230,28'; $f.Controls.Add($name)
  $b1 = New-Object Windows.Forms.Button; $b1.Text = 'Kopiera namnet'; $b1.Location = "256,$($y-2)"; $b1.Size = '130,32'; $b1.Tag = $row[0]
  $b1.Add_Click({ [Windows.Forms.Clipboard]::SetText($this.Tag); $this.Text = 'Kopierat ✓' }); $f.Controls.Add($b1)
  $b2 = New-Object Windows.Forms.Button; $b2.Text = "Kopiera värdet"; $b2.Location = "394,$($y-2)"; $b2.Size = '140,32'; $b2.Tag = $row[1]
  $b2.Add_Click({ [Windows.Forms.Clipboard]::SetText($this.Tag); $this.Text = 'Kopierat ✓' }); $f.Controls.Add($b2)
  $h = New-Object Windows.Forms.Label; $h.Text = "Värdet: $($row[2])"; $h.ForeColor = 'Gray'; $h.Location = "16,$($y+30)"; $h.Size = '300,20'; $f.Controls.Add($h)
  $y += 62
}
$done = New-Object Windows.Forms.Button; $done.Text = 'Klar (rensar urklipp)'; $done.Location = '16,300'; $done.Size = '200,34'
$done.Add_Click({ [Windows.Forms.Clipboard]::Clear(); $f.Close() }); $f.Controls.Add($done)
$tip = New-Object Windows.Forms.Label; $tip.Text = "Nyckeln sparas här: $pfxPath"; $tip.ForeColor = 'Gray'; $tip.Location = '230,306'; $tip.Size = '310,40'; $tip.Font = New-Object Drawing.Font('Segoe UI', 8); $f.Controls.Add($tip)
[void]$f.ShowDialog()
Write-Host 'Klart. Säg till Claude att bygga appen igen.' -ForegroundColor Green
