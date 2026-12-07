# Tar bort Claude Island, genvägarna och autostart. Dina hooks i ~/.claude/settings.json: klicka "Koppla från" i appen FÖRE avinstallation.
Get-Process ClaudeIsland -ErrorAction SilentlyContinue | Stop-Process -Force
Remove-Item (Join-Path $env:LOCALAPPDATA 'Programs\ClaudeIsland') -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Startup\Claude Island.lnk') -Force -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'electron.app.claude-island' -ErrorAction SilentlyContinue
Remove-ItemProperty 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run' -Name 'ClaudeIsland' -ErrorAction SilentlyContinue
Write-Host 'Claude Island är borttagen. (Dina anteckningar m.m. ligger kvar i %APPDATA%\claude-island om du vill radera dem.)'
