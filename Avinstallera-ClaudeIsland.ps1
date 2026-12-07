# Tar bort Claude Island, genvägarna och autostart. Frågar om dina inställningar också ska tas bort.
Get-Process ClaudeIsland -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Milliseconds 800
Remove-Item (Join-Path $env:LOCALAPPDATA 'Programs\ClaudeIsland') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup\Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'electron.app.claude-island' -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'ClaudeIsland' -ErrorAction SilentlyContinue

# Koppla bort ön från Claude Code (tar bara bort öns egna hooks, en säkerhetskopia sparas först)
$sp = Join-Path $env:USERPROFILE '.claude\settings.json'
try {
  if (Test-Path $sp) {
    $raw = Get-Content $sp -Raw -Encoding UTF8
    if ($raw -match '127\.0\.0\.1:47821/hook') {
      Copy-Item $sp "$sp.island-backup-avinstallation" -Force
      $j = $raw | ConvertFrom-Json
      foreach ($e in @($j.hooks.PSObject.Properties)) {
        $keep = @($e.Value | Where-Object { -not (($_ | ConvertTo-Json -Depth 30 -Compress) -match '127\.0\.0\.1:47821/hook') })
        if ($keep.Count) { $j.hooks.($e.Name) = $keep } else { $j.hooks.PSObject.Properties.Remove($e.Name) }
      }
      if (-not @($j.hooks.PSObject.Properties).Count) { $j.PSObject.Properties.Remove('hooks') }
      [IO.File]::WriteAllText($sp, ($j | ConvertTo-Json -Depth 30), (New-Object Text.UTF8Encoding $false))
      Write-Host 'Kopplingen till Claude Code är borttagen (säkerhetskopia: settings.json.island-backup-avinstallation).'
    }
  }
} catch { Write-Host "Kunde inte ändra $sp automatiskt. Ta bort raderna med 127.0.0.1:47821 för hand." -ForegroundColor Yellow }

$ud = Join-Path $env:APPDATA 'claude-island'
if (Test-Path $ud) {
  $a = Read-Host 'Ta bort dina inställningar, anteckningar, statistik och Glimt också? (j/n)'
  if ($a -match '^[jJyY]') { Remove-Item $ud -Recurse -Force -ErrorAction SilentlyContinue; Write-Host 'Inställningarna är borttagna.' }
  else { Write-Host "Inställningarna ligger kvar i $ud (används om du installerar igen)." }
}
Write-Host 'Claude Island är borttagen.' -ForegroundColor Green
