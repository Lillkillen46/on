# Claude Island

En egen "ö" överst på skärmen i Windows som visar vad Claude Code gör: status, chatt, tidslinje, musik, fokus-timer, husdjuret Glimt, spel med mera.

## Installera
Öppna **PowerShell** och klistra in:
```
irm https://raw.githubusercontent.com/Lillkillen46/on/main/install.ps1 | iex
```
Det hämtar den senaste versionen, kontrollerar filen och installerar. Sedan får du bocka i vad du vill ha.

Vill du hellre göra det för hand: ladda ner zip-filen i mappen [updates](updates), packa upp och kör `Installera-ClaudeIsland.ps1` i mappen.

## Uppdateringar
Ön kollar själv efter nya versioner här och säger till. Tryck **Uppdatera**, så installeras den nya versionen. Bara filer signerade med utvecklarens nyckel installeras.

Mer info: [LAS-MIG.md](LAS-MIG.md) · [Testlista](Testlista.md)

Avinstallera: kör `Avinstallera-ClaudeIsland.ps1`.

## Telefon (Android)
Få telefonens notiser i ön, krypterat direkt över ditt wifi (ingen server).
1. Ladda ner appen på telefonen: [ClaudeIsland-Telefon.apk](https://github.com/Lillkillen46/on/releases/download/telefon/ClaudeIsland-Telefon.apk) och installera (tillåt "okända appar" för webbläsaren).
2. Öppna appen → **Ge åtkomst till notiser**.
3. I ön: ⋯ → Inställningar → **Telefon** → slå på → **Visa QR-kod**. Skanna med appen.

Med appen kan du också svara på meddelanden från ön, se telefonens batteri och skicka text/filer till telefonen.

**Uppdateringar:** från version 1.0.17 säger appen själv till när det finns en ny version (knapp i appen + notis) och installerar med ett tryck.

**Fast nyckel (en gång):** kör `verktyg\Skapa-telefonnyckel.ps1` på datorn. Den skapar en signeringsnyckel och hjälper dig lägga in den som hemlighet i GitHub. Sedan kan appen uppdateras utan att avinstallera.

Appen byggs från mappen `android/` av GitHub Actions. Bara Android: iPhone låter inte appar läsa andra appars notiser.
