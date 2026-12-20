# Claude Island (egen kod, inget från TwoCode)

En svart ö högst upp på skärmen som visar vad Claude Code gör. Håll musen över den för att fälla ut den.

## Ön
- Ihopfälld: du väljer själv vad som syns (Claude-status, låt som spelas, olästa mail, klocka, jobb idag, CPU, RAM).
- Utfälld, flikar: Hem, Claude (sessioner, verktyg, tokens, modell), Musik (det som spelas i Windows, med skivomslag från Windows eller Apples öppna katalog, spela/pausa/nästa), Fokus (timer med egen tid i timmar, minuter och sekunder, snabbval och lägen Jobb/Plugg/Sömn/Spel; vissa lägen gör ön tyst), Fack (släpp filer, dra ut dem igen), Klipp (urklippshistorik, AV som standard, bara i minnet), Anteckningar, Kalender (lokal), Proton (Mail med olästa, Pass, Authenticator, VPN), Inställn.
- Fälls ut av sig själv när Claude väntar på dig (kan stängas av).
- Ctrl+Alt+C visar/döljer.

## Nytt i den här versionen
- Snabbmeny (⋯) i ön: inställningar, håll öppen, fäll ihop, koppla Claude, starta om, avsluta.
- Nätverkspanel: Wi-Fi-namn och signal (läses med Windows egna netsh), genvägar till Windows Wi-Fi-, Bluetooth- och ljudinställningar.
- Göm automatiskt (Inställningar > Ön): Av / När något täcker skärmen (maximerat eller helskärmsfönster) / Alltid. Ön glider upp, klick går igenom, och den kommer fram när musen når överkanten.
- I spel och helskärm: Genomskinlig (klick går igenom, justerbar), Göm eller Som vanligt. Det aktiva fönstrets storlek läses med det fasta skriptet fg.ps1.txt (ingen titel eller innehåll).
- Placering: ön är låst. Inställningar > Ön > Flytta ön låser upp den så du kan dra den vart du vill; Klar sparar platsen.
- Utseende: storlek, fäst/svävande, genomskinlighet, färg från skivomslaget, öppna vid hovring/klick, välj skärm, 12/24 h.
- Ihopfälld ö kan också visa låttext och batteri.
- Allmänt: hastighet, konfetti, ljud (volym + 4 ljudpaket, genereras i appen), starta med Windows, starta om, avsluta, återställ.
- Kortkommandon: alla går att ändra (klicka och tryck tangenter). Visar om en annan app redan använder dem.
- Proton Kalender via delningslänk (.ics), bara läsning. Väder (av som standard, via open-meteo.com). Låttext (av som standard, via lrclib.net).
- Sök i inställningarna.

## Spel
Fliken Spel: Snake (pilar/WASD, går genom kanterna och kommer ut på andra sidan, mellanslag = paus/spela igen) och Flaxa (egen flygspelsdesign: mellanslag/klick för att flyga, P = paus). Tomtejakten (eget labyrintspel: du är ringen, samla ljuspunkter, pepparkakorna gör jagarna rädda en stund så du kan fånga dem; tre liv, nya nivåer; pilar/WASD, mellanslag = paus). Jagarnas ansikten ligger i app/assets/face0-2.png (beskurna, med röda ögon). Rekord sparas. Ön håller sig öppen medan du spelar och blir större i Spel-fliken (bredd och höjd under Inställningar > Utseende).

## Nytt: fler spel, husdjur, statistik, skärmdump
- Spel: Blockfall (fallande block), 2048 och Minröj, utöver Snake, Flaxa och Tomtejakten. Topplista med rekord och 13 prestationer som låses upp.
- Husdjuret Glimt (Inställningar > Utseende > Husdjur): sitter i den ihopfällda ön och kan läggas som widget. Jobbar när Claude jobbar, hoppar när något blir klart, visar ! när Claude behöver dig, dansar till musik och sover på natten. Klicka för att klappa. Välj namn och färg.
- Fliken Glimt: stort husdjur med Mätt/Glad/Energi och nivåer. Mata, Leka, Klappa, Sova. XP när Claude blir klar, när du fokuserar och när du tar hand om det.
- Appar: Redigera i Appar-fliken ger ✕ för att ta bort en app direkt i ön.
- Statistik (Inställningar > Statistik, eller widgeten Statistik): Claude-jobb, prompter, verktyg, fokusminuter, spel och chattar per dag, diagram över 14 dagar, dagar i rad och favoritspel. Sparas bara lokalt (stats.json).
- Skärmdump till Claude: 📷 i chatten, ⋯ > Skärmdump, /skärmdump eller Ctrl+Alt+S. Dra för att markera (Enter = hela skärmen, Esc = avbryt). Bilden skickas med nästa meddelande till Claude.

## Fokus-alarm
När timern är slut plingar ön om och om igen tills du klickar Stäng av (eller +5 min). Slutar av sig självt efter 10 minuter. Konfettin visas över hela skärmen i ett genomskinligt fönster som släpper igenom klick.

## Chatt med Claude i ön
Claude-fliken > Chatt: skriv till Claude direkt i ön (svaret strömmar in, konversationen fortsätter tills du klickar Ny).
Kräver Claude Code (ditt vanliga Claude-konto, Pro eller högre): i PowerShell `irm https://claude.ai/install.ps1 | iex`, sedan `claude` en gång för att logga in.
Läge: Bara chatt (inga verktyg) / Läsa filer / Ändra filer i vald mapp. Kommandon (Bash) körs aldrig härifrån. Din text skickas via stdin, aldrig på en kommandorad.

Chattval (knappen med modellnamn i chatten, eller Inställningar > Claude Code): modell (Standard/Opus/Sonnet/Haiku/Fable), ansträngning (auto/låg/medel/hög/x-hög/max), utökat tänkande (Standard/På/Av), läge. ⤢ gör chatten större (höjd ställs in). Skriv / för att se kommandon: öns egna (/ny, /stopp, /login, /stor, /modell …, /ansträngning …, /tänk …, /läge …) och dina egna kommandon och skills från ~/.claude.
Sessioner: ✕ tar bort en session ur listan (eller "Ta bort alla"). En klar session visas som Redo igen när du har tittat på den.

## Anpassa allt
- Storlek: bredd, höjd, textstorlek, ihopfälld höjd, klockans storlek, flikradens storlek, rundning på kort (reglage under Inställningar > Utseende).
- Färger: enfärgad bakgrund eller toning (egna färger), textfärg, glödens styrka.
- Hemvy-redigerare (Inställningar > Utseende, överst): dra widgets för att flytta dem, dra i högerkanten för storlek (S/M/L), dra in nya från paletten, ✕ tar bort, 1 eller 2 rader.
- Hem: ny vy "Widgets": klocka, musik, Claude, fokus, Proton Mail, väder, nästa händelse, dator, anteckning, appar och enskilda appar. Välj vilka, ordning, storlek (S/M/L) och 1 eller 2 rader direkt i ön (⋯ → Anpassa). Klockan är en widget som kan tas bort.
- Hem: välj upp till 4 kort, även dina appar (t.ex. Spotify). Appikoner bredvid korten (välj vilka). Allt går att ändra direkt i ön: ⋯ → Anpassa.
- Appar: egna genvägar i fliken Appar (Spotify, Discord, Steam …), från en .exe/.lnk eller listan över installerade appar. Bocka "Starta automatiskt" så startar de med Claude Island.
- Hemvy: Kort, Stor klocka eller Mätare. Välj vilka tre kort/mätare som visas (Claude, Musik, Fokus, Proton Mail, Nästa händelse, Väder, CPU/RAM, Proton).
- Klocka: 5 typsnitt, 5 tjocklekar, färg eller färgtoning (egna färger går också).
- Flikar: slå av/på, ändra ordning och färg per flik.
- Ihopfälld ö: slå av/på och ändra ordning på allt den visar.
- Form: hörnradie, kantlinje, typsnitt i ön.
- Direkt i ön: ⋯ → Anpassa (hemvy, klocktypsnitt, tjocklek, färg).

## Inställningsfönster (Inställn. > Alla inställningar > Öppna)
Översikt med statistik och sökbar aktivitet, Ön (vad som visas, placering vänster/mitten/höger, färg, fördröjning, namn), Claude Code (koppla/koppla från hooks, sessioner), Proton (välj app eller webb), Om appen.

## Installera
1. Packa upp zippen (vanliga Utforskaren).
2. Öppna mappen pkg, klicka i adressfältet, skriv powershell.exe och tryck Enter.
3. Kör:  powershell -ExecutionPolicy Bypass -File .\Installera-ClaudeIsland.ps1
4. Appen hamnar i %LOCALAPPDATA%\Programs\ClaudeIsland, får genvägar i Start-menyn och på skrivbordet, och startar.
5. Klicka Koppla (Inställn.) och starta Claude Code. Starta med Windows: ön frågar första gången; annars ⋯-menyn, ikonen i systemfältet eller Inställningar > Allmänt. Den lägger genvägen "Claude Island" i Windows Autostart-mapp.
Uppdatera: kör samma skript igen med en ny zip (dina inställningar ligger kvar).
Avinstallera: Avinstallera-ClaudeIsland.ps1 (klicka "Koppla från" i appen först).

## Proton Mail
Bara Proton, ingen Google. Kräver Proton Mail Bridge (betald Proton-plan). Inställningar > Proton: fyll i IMAP-användarnamn, Bridge-lösenord och port från Bridge, klicka "Testa och spara". Lösenordet krypteras med Windows (safeStorage). Endast antal olästa räknas, via 127.0.0.1.

## Säkerhet
Hookarna (Claude Codes inbyggda http-typ) skickar bara till 127.0.0.1:47821 med en slumpad nyckel. Gamla curl-hooks uppgraderas automatiskt. Säkerhetskopia av ~/.claude/settings.json sparas. Ingen kontakt med internet (utom när du själv klickar på en Proton-knapp i webbläget). Enda PowerShell är det fasta musikskriptet media.ps1.txt (läs det gärna): det läser vad Windows spelar och kan bara spela/pausa/nästa/föregående. Inga tangenttryck, ingen betalning. Anteckningar, kalender och fack sparas i %APPDATA%\\claude-island.
Testat: node app/test.cjs (hooks) och node app/test-mail.cjs (Bridge-räkning mot låtsas-Bridge), plus skärmbilder av alla vyer i Linux. Musik (Windows-specifikt) och riktig Bridge har jag inte kunnat köra.

## Nytt i v34–v35
- **Julkalender** (fliken Jul): en lucka per dag 1–24 december med skämt, fakta, utmaningar, XP och nya kläder till Glimt.
- **Kläder till Glimt**: Glimt-fliken → Kläder. Halsduk, solglasögon, tomteluva, hörlurar, stjärnglasögon och krona låses upp med nivåer; julsjal, renhorn, rosett, luciakrona och julstjärna finns i julkalendern.
- **Pratbubblor**: Glimt säger till när Claude blir klar, när fokus är klart, vid ny nivå med mera. Välj Aldrig/Ibland/Ofta under Inställningar → Glimt och påminnelser.
- **Påminnelser**: vatten, sträcka på dig, paus, vila ögonen och egna påminnelser. Välj hur ofta, vilka tider och dagar, paus när du är borta, under fokus och i helskärm, ljud, Windows-notis och hur länge Senare skjuter upp.
- **Uppdatera-knapp**: spara en ny ClaudeIsland-vNN.zip i Hämtade filer. Ön säger till och du trycker Uppdatera (eller Inställningar → Om appen). Inget PowerShell behövs.
- Låtnamnet syns nu även i en låg musikwidget.

## Nytt i v37
- **Nät-fliken**: VPN-sköld (grön/röd), Wi-Fi eller kabel, lokal IP, trafik just nu, ping, publik IP med land och hastighetstest. Glimt varnar om VPN slås av. VPN-status och ping kan också visas i den ihopfällda ön. Inställningar → Nätverk och VPN.
- **Musikpuls**: ön:s kant slår i takt med musiken och tar färgen från omslaget. Ljudet analyseras bara i ön. Inställningar → Musik.
- **Förklara det här**: kopiera text (Ctrl+C) och tryck Ctrl+Alt+E så förklarar Claude den i ön. Välj Enkelt, Tekniskt eller Översätt under Inställningar → Claude Code.

## Nytt i v42
- **Ljudmixer**: högtalarknappen bredvid Wi-Fi uppe till vänster. Volym och ljud av/på per app (Spotify, FiveM, Discord …) och huvudvolym, med mätare som visar vad som låter.
- **Dra en fil till Claude**: öppna Claude-fliken och släpp en logg, ett skript eller en bild. Tryck Skicka direkt för en sammanfattning, eller skriv en egen fråga. Stora loggar: Claude får den sista delen.
- **Tidslinje**: Claude → Tidslinje visar allt Claude Code gjort idag per projekt: vad du bad om, filer som lästes och ändrades och kommandon som kördes.
- **Glimts kompis**: Katten Måns (nivå 4), Spöket Boo (nivå 8) och Pingvinen Pip (lucka 20). Välj under Glimt → Kläder → Kompisar.
- **Glimts röst**: ett litet pip när Glimt pratar. Pip, Mjuk eller Av, och volym, under Inställningar → Glimt och påminnelser.

## Nytt i v43
- **FiveM-fliken**: status (online/nere), servernamn, spelare med ping, Anslut-knapp och txAdmin-länk. Valfritt: starta om resurser via RCON. Widget och pill finns också. Inställningar → FiveM-server.
- **Glimts födelsedag**: Glimt firar varje månad och år med konfetti, partyhatt och tårta. Ändra datumet under Glimt och påminnelser.
- **Mat**: Mata öppnar en meny: äpple, kaka, pepparkaka, pizza, glass, sushi, tacos och tårta, som låses upp med nivåer. Pepparkakor i december och fredagstacos ger bonus.
- **Firanden**: konfetti vid 10/25/50/100… jobb, fokus-timmar, ny nivå, fredagsmys och nyår.
- **Väderanimation**: regn, snö, sol, moln, dimma, åska och stjärnor i ön. Inställningar → Kalender och väder.
- **Dagens fakta**: ny widget på Hem med fakta, kodtips eller citat. Klicka för nästa.

## Nytt i v44–v46
- Ljudmixern hoppar inte upp när du scrollar.
- **Flikar och ordning**: bocka i flikarna, tryck Spara. Snabbval: Allt, Enkel, Bara Claude, Kul. Högerklicka på en ikon i ön för att gömma den.
- **Mina funktioner** (Inställningar → Översikt): bocka i allt du vill ha: flikar, Claude Code-koppling, Glimt, röst, påminnelser, ljud, musikpuls, låttext, väderanimation, VPN-varning, ping och autostart.
- **Första start**: när någon installerar ön för första gången öppnas Välkommen-sidan där man bockar i vad man vill ha innan man börjar.

## Nytt i v47–v48
- **Uppdateringar från GitHub**: ön kollar själv (Lillkillen46/on) och installerar bara signerade versioner.
- **Stör ej**: ⋯ → Stör ej, eller Inställningar → Glimt och påminnelser. Inga bubblor från Glimt och påminnelser pausas. Kan slås på automatiskt under fokus och i helskärm/spel. Viktiga varningar (VPN, FiveM) kan släppas igenom.
- **Stäng av ljud**: ⋯ → Stäng av ljud. 🔕/🔇 syns i den ihopfällda ön.
- Rättat: bilder (appikoner och egna bilder) syns i inställningarna, väderanimationen drar inte CPU när den inte syns, påminnelser kan inte fastna.
- Ändrat: Förklara det här är nu Ctrl+Alt+F (Ctrl+Alt+E krockade med € på svenskt tangentbord).

## Nytt i v49
- **Andra program än Proton**: Inställningar → Mail, lösenord och VPN. Välj per ruta: Mail (Proton Mail, Outlook, Thunderbird), Lösenord (Proton Pass, Bitwarden, 1Password, KeePassXC), Tvåstegskoder (Proton Authenticator, Ente Auth), VPN (Proton VPN, Surfshark, NordVPN, Mullvad), eller valfritt eget program. Rutor kan gömmas. Fliken heter "Appar" när du inte bara har Proton.
- **Surfshark, NordVPN och Mullvad** känns igen som VPN i Nät-fliken, och knappen öppnar rätt app.

## Nytt i v50
- **Säkrare uppdateringar**: startar en ny version inte ordentligt läggs den förra tillbaka automatiskt, och Glimt berättar det.
- **Felsökning**: Inställningar → Om appen → Kopiera felsökningsinfo (version, Windows, vilka funktioner som är på, senaste felen, inga lösenord). Loggen ligger i %APPDATA%\claude-island\logg.txt.
- **Egen signeringsnyckel**: verktyg\Skapa-signeringsnyckel.ps1 och verktyg\Signera.ps1.
- **Installera med en rad**: `irm https://raw.githubusercontent.com/Lillkillen46/on/main/install.ps1 | iex`
- **Avinstallera** tar bort kopplingen till Claude Code och frågar om inställningarna ska tas bort.

## Nytt i v51
- Inställningar-fliken längst ner är borttagen: inställningarna finns under ⋯ (uppe till höger). Du kan slå på fliken igen under Flikar och ordning.
- Får inte alla flikar plats blir raden tätare, och till sist går den att scrolla med mushjulet.

## Nytt i v52
- **Sparläge** (Inställningar → Allmänt → Prestanda): Automatiskt slår på för datorer med få kärnor eller lite minne. Inga löpande animationer, ingen musikpuls, väderanimation eller konfetti, och ön kollar saker mer sällan. Kan också slås på eller av för hand.
- Lättare överallt: musikpulsen ritas på ett eget lager och mer sällan, väderanimationen i halv upplösning, Glimt i den ihopfällda ön ritas om mer sällan, GPU-mätningen körs bara när GPU visas.

## Nytt i v53
- **Sök i alla inställningar**: sökrutan (Ctrl+F eller /) hittar allt på alla sidor. Pil upp/ned och Enter, så hoppar den dit och lyser upp raden.
- **Kopiera låten**: klicka på låtnamnet i musikfliken så kopieras "Artist – Låt".

## Nytt i v54
- **Större chatt**: Claude-chatten (och tidslinjen) öppnas stor som standard, 760 × 520. Ändra under Inställningar → Claude Code, eller tryck ⤢ i chatten.
- Sök efter uppdatering frågar GitHub direkt, så en ny version syns med en gång.

## Nytt i v55
- **Påminnelsemallar**: Inställningar → Glimt och påminnelser → Lägg till från mall. Ett klick: Snus (45 min), Ta medicin, Ät något, Gå en sväng, Vädra rummet, Borsta tänderna. Inget är påslaget förrän du väljer det.

## v56 – Tomtejakten 3D
- Nytt spel under Spel: **Tomtejakten 3D**. Samma labyrint och lärare, men i förstapersonsvy med tomteluvor och röda ögon.
- Vänster/höger svänger (köas till nästa korsning), upp = rakt fram, ner = vänd, mellanslag = paus. Man kan också klicka på vänster/mitten/höger del av spelrutan.
- Minikarta uppe till höger, snö och stjärnhimmel. I sparläge stängs snön och ljuseffekterna av.
- Ny prestation: 3D-jägare (1000 poäng).

## v57
- Kläder hos Glimt: listan hoppar inte längre upp när man har skrollat ner.

## v58
- Tomtejakten 3D: du går lite långsammare, och lärarna är alltid långsammare än du (även på höga nivåer).

## v59
- Tomtejakten 3D: knappen "‹ Spel" fungerar igen (spelrutan låg över den).

## v60 – Larm
- Fokus har nu en knapp **⏰ Larm**. Där ställer du egna larm på ett klockslag, t.ex. för medicin. Inga färdiga larm finns.
- Välj dagar (eller inga = en gång). Larmet plingar tills du trycker Klar, eller +5 min för snooze.
- Ringer även i Stör ej. Är datorn i vila när larmet skulle gå, ringer det när den vaknar (upp till 10 min sent). Ön måste vara igång.

## v61 – Godkänn ändringar i chatten
- När Claude i ön vill ändra en fil men inte får (t.ex. utanför mappen eller i .claude-inställningar) visas ett kort med exakt vad som ändras.
- Tryck **Tillåt ändringen** så gör ön ändringen (med säkerhetskopia bredvid filen) och Claude fortsätter. **Neka** gör ingenting.
- JSON-filer kontrolleras: blir filen trasig görs ingen ändring.

## v62 – Claude kan ta bort filer (med ditt ja)
- I läget Ändra filer kan Claude be om att ta bort filer/mappar. Ett kort visar vad (storlek / antal saker) och du trycker **Flytta till papperskorgen**.
- Allt hamnar i papperskorgen, så det går att ångra. Hemmappen, Skrivbord, Dokument, Hämtade filer, .claude, systemmappar och öns egna filer tas aldrig bort.

## v63 – Google Kalender
- Inställningar → Kalender: klistra in Googles **Hemliga adress i iCal-format**. Händelserna visas i kalenderfliken med en blå GOOGLE-etikett (bara läsning).
- Proton och Google kan vara kopplade samtidigt.
- Återkommande händelser (varje vecka, födelsedagar m.m.) visas nu rätt, även för Proton. Inställda och flyttade tillfällen räknas med.

## v64 – Större kalender
- Ön växer när du öppnar kalendern: större månad, större text och upp till 30 kommande händelser.
- Händelser visar IDAG / IMORGON / datum och tiden i en egen kolumn. Håll musen över en lång titel för att se hela.
- Går att stänga av under Inställningar → Kalender → Större kalender.

## v65 – Telefon (Android)
- Ny sida i Inställningar: **Telefon**. Få telefonens notiser som pratbubbla i ön.
- Appen till telefonen: se README på GitHub (ClaudeIsland-Telefon.apk). Koppla genom att skanna QR-koden i ön.
- Krypterat hela vägen (X25519 + AES-256-GCM), direkt över ditt wifi, ingen server. Engångskod i QR-koden som gäller 5 min, skydd mot omspelning.
- Tysta enskilda appar, se de senaste notiserna, ta bort kopplade telefoner. Följer Stör ej.
- Windows brandvägg frågar första gången: välj Privata nätverk.

## v66 – Telefonen kan mer
- **Svara** direkt i ön på meddelanden (Messenger, SMS, WhatsApp m.fl. som har ett svarsfält). Svaret skickas via telefonen.
- **Telefonens batteri** i ön: välj "Telefonens batteri" bland pillerna. Bubbla när den är fulladdad eller under 15 %.
- **Skicka till telefonen** (Inställningar → Telefon): text hamnar i telefonens urklipp, filer (max 50 MB) i Hämtade filer.
- **Fast nyckel för appen:** kör verktyg\Skapa-telefonnyckel.ps1 en gång, så kan telefonappen uppdateras utan att avinstallera.
- Kräver den nya telefonappen (samma länk som förut).

## v67 – Telefon-flik
- Ny flik **Telefon** i ön (läggs till efter FiveM): telefonens namn och om den är ansluten, batteri med laddning, skicka text och filer, och de senaste notiserna med Svara-knapp.
- Går att ta bort/flytta under Flikar och ordning.

## v68 – Från telefonen till datorn
- Text och filer från telefonen: i appen (Skicka till datorn) eller Dela → Datorn (Claude Island) i vilken app som helst.
- Text hamnar i datorns urklipp. Filer (max 100 MB) sparas i Hämtade filer\\Claude Island, med knappar Öppna / Visa i mappen.
- Krypterat på samma sätt som allt annat. Kräver den nya telefonappen (installeras ovanpå).

## v69 – Telefon via Bluetooth och internet
- Telefonen provar nu: wifi → Bluetooth → internet.
- **Bluetooth** (Inställningar → Telefon): para ihop telefonen med datorn i Windows Bluetooth-inställningar en gång. Fungerar inom ca 10 m utan wifi.
- **Via internet** (av som standard): går krypterat via ntfy.sh när du är borta. Notiser, batteri, svar och kort text. Inga filer. Slå på hemma så att telefonen får veta det.
- Spelet: de riktiga lärarbilderna finns nu med i den publika versionen (game jam, lärarna har sagt ja).

## v70
- Telefonen kan nu kopplas via Bluetooth (utan wifi): para ihop datorn och telefonen, visa QR-koden, skanna.
- Telefonappen har en knapp **Testa Bluetooth** som säger exakt vad som saknas.

## v71 – Ny Telefon-flik
- Större flik med en telefon där notiserna syns som på låsskärmen (klicka på ett meddelande för att öppna det).
- **Meddelanden**: konversationer per avsändare (SMS, Messenger, WhatsApp m.fl.), med pratbubblor och svarsruta. Olästa räknas.
- Flikarna Meddelanden / Notiser / Skicka.
- Byt namn på telefonen under Inställningar → Telefon. "Större telefonflik" går att stänga av.

## v72
- Flikraden längst ner: alla ikoner får plats igen (även Telefon). Den krymper i fler steg och räknas om när fönstret ändrar storlek.

## v73 – Hitta telefonen och Glimt-vänner
- **📳 Hitta** i Telefon-fliken: telefonen ringer högt i 30 sekunder och vibrerar, även på ljudlöst. Stoppa i notisen, öppna appen eller tryck Sluta ringa i ön. Kräver nya telefonappen.
- **Glimt-vänner** (Inställningar → Glimt, av som standard): byt vänkoder med polare. I Glimt-fliken → 👥 Vänner: topplista efter XP, 👋 vinka och 🍪 skicka godis (max 3/dag). Vännens Glimt hälsar på i din ö en stund. Krypterat via ntfy.sh, bara husdjurets uppgifter och smeknamn skickas.

## v74 – Lås datorn
- ⋯-menyn i ön: **Lås datorn** (samma som Windows+L).
- Telefonappen: knappen **🔒 Lås datorn** låser datorn på distans (wifi, Bluetooth eller internet).

## v75
- Telefon → Notiser: **🗑 Rensa alla** (tömmer listan i ön) och **🗑 Rensa även på telefonen** (tar också bort notiserna på telefonen, kräver nya telefonappen).

## v76
- Bluetooth: ön berättar sin Bluetooth-kanal för telefonen, så att den kan ansluta direkt även när Android inte hittar tjänsten.

## v77
- Inställningar → Telefon → Bluetooth visar nu de senaste Bluetooth-händelserna (anslutningar, fel, omstarter), för felsökning.

## v78
- Bluetooth: ön skickar alltid sin Bluetooth-kanal till telefonen första gången den hör av sig efter start (förut kunde det utebli).

## v79
- Bluetooth-händelserna visar nu varför en anslutning stängs (felkod), å/ä/ö blir rätt, och omstarter vid uppdatering syns inte som fel.

## v80
- Bluetooth: datorn försöker nu också ringa upp telefonen (åt andra hållet), vilket brukar fungera bättre mellan Windows och Android. Kräver telefonappen 1.0.22.
- Telefonen får alltid Bluetooth-kanalen när Bluetooth-tjänsten startar.

## v81
- Bluetooth: tjänsten startade inte i v80 (skriptet blev för långt för en Windows-kommandorad). Nu körs det som fil, och om det inte kan starta syns felet.

## v82 – Snabbsök
- **Ctrl+Alt+K** öppnar en sökruta i ön: appar i Start-menyn, filer och mappar (Skrivbord, Dokument, Hämtade filer, Bilder, Musik, Videor), flikar, inställningar, anteckningar och snabbkommandon (Lås datorn, Stör ej, Ljud av, Hitta telefonen, Skärmdump, Ny anteckning).
- Räknar också: skriv t.ex. 12*7+3,5 och tryck Enter för att kopiera svaret.
- Enter öppnar, Ctrl+Enter visar filen i mappen, Esc stänger. Sista raden söker på webben (DuckDuckGo).
- Kortkommandot går att ändra under Inställningar → Kortkommandon. Fillistan byggs på datorn och lämnar den aldrig.

## v83
- Snabbsök har nu **Ctrl+Alt+K** (Ctrl+Alt+Mellanslag öppnar Claude-appen). Går att ändra under Kortkommandon.

## v84
- Snabbsök: ön blir högre medan sökrutan är öppen, så hela listan och tipsraden syns.

## v85
- Larm och fokustimern ringer nu även när ett spel eller helskärm täcker ön: ön visas ovanpå (utan att ta fokus från spelet) och ljudet spelas även om Windows har pausat fönstret.

## v86
- Telefonnotiser syns nu även när du spelar eller har något i helskärm: ön visas en stund ovanpå (utan att ta fokus från spelet). Stör ej stoppar dem fortfarande. Går att stänga av: Inställningar → Telefon → Notiser i spel och helskärm.

## v87 – Batterivakt och diskstädning
- **Hörlurar, mus, tangentbord och handkontroll:** batteriet syns i DATOR-rutan på Hem (och som piller om du vill). Ön säger till när något har under 15 %. Fungerar för Bluetooth-enheter som Windows själv visar batteri för.
- **Diskstädning** (Inställningar → Diskstädning): visar ledigt utrymme, hur mycket temp, webbläsar-/Discord-/FiveM-/Spotify-cache, shader-cache, utvecklarcache, kraschrapporter och gamla nedladdningar tar, och de största mapparna. **Töm** frågar först. Cache raderas, gamla nedladdningar går till papperskorgen. Filer som används hoppas över.

## v88 – Fönsterlayouter
- Inställningar → **Fönsterlayouter**: ställ fönstren som du vill, ge layouten ett namn och spara. **Använd** flyttar tillbaka allt (plats, storlek, maximerat). Kan starta program som inte är igång.
- Använd en layout via snabbsöket (skriv namnet) eller ett kortkommando (Fönsterlayout 1–4 under Kortkommandon).

## v89 – Text från bild, översätt urklipp, vilken låt
- **Text från bild** (Ctrl+Alt+T): dra en ruta runt valfri text på skärmen. Windows egen textigenkänning läser den på datorn (inget skickas iväg) och texten hamnar i urklipp. Knappar för att översätta eller fråga Claude om den.
- **Översätt urklipp** (Ctrl+Alt+Y): kopiera text på ett annat språk, tryck kortkommandot, Claude översätter till svenska (svenska blir engelska).
- **Vilken låt är det här?** (Ctrl+Alt+J): ön lyssnar på datorns ljud i 8 sekunder, bara när du ber om det, och AudD känner igen låten. Knapp för att öppna den i Spotify. Utan egen nyckel cirka 10 gånger per dag; egen gratisnyckel under Inställningar → Musik.
- Alla tre finns också i snabbsöket.
- Fix: kortkommandot "Förklara kopierad text" läste inte urklippet efter Electron-uppdateringen.

## v90 – Färgväljare
- **Färgväljare** (Ctrl+Alt+P, eller "färg" i snabbsöket): en lupp följer musen och visar färgkoden. Klicka så hamnar hex-koden i urklipp. Piltangenter flyttar en pixel (Shift = tio), Enter tar färgen, Esc avbryter.
- Bubblan visar färgen och har knappar för att kopiera RGB eller HSL, eller välja en ny färg.

## v91 – Servrar, temperaturer och laptopen
- **Servrar** (ny flik): koppla din Pterodactyl-panel (Inställningar → Servrar, Client API-nyckel ptlc_…). Ön visar alla servrar med status, spelare (med namn), CPU, RAM och upptid, och du kan starta, stoppa och starta om (stoppa/omstart kräver två klick). Glimt säger till när en server går ner eller kommer upp. Finns som widget och i pillen.
- **Temperaturer**: CPU- och GPU-temperatur (plus hotspot och fläktar) via LibreHardwareMonitor. Varning när det blir för varmt (gränser i inställningarna). Syns i Dator-widgeten och i pillen. Guide under Inställningar → Temperaturer.
- **Laptopen** (Linux, t.ex. CachyOS): Inställningar → Laptop → Koppla laptop ger ett kommando att klistra in i laptopens terminal. Sedan: skicka text, länkar och filer åt båda hållen, krypterat. På laptopen: högerklicka på en fil → Skicka till datorn, `ci-laptop text "…"` eller `ci-laptop clip`. I ön: sök "laptop" i snabbsöket. Text funkar även hemifrån om Internet är påslaget för telefonen.

## v92 – Airhockey och utvecklarverktyg
- **Airhockey** i Spel: du mot Glimt (mus eller WASD) eller två spelare vid samma tangentbord (WASD mot pilarna). Först till 7. Glimt blir svårare ju fler matcher du vinner i rad; rekordet är flest vinster i rad. Två nya prestationer.
- **Utvecklarverktyg i snabbsöket** (skriv `dev` för listan): `json` (formatera, `json min` komprimerar), `b64` / `b64d`, `uuid`, `sha256` / `sha1` / `sha512` / `md5`, `unix` (tid ⇄ datum, eller bara klistra in en tidsstämpel), `url` / `urld`, `jwt` och `färg`. Skriver du inget efter ordet används urklippet. Enter kopierar svaret.

## v93 – Pingis i stället för Airhockey
- Airhockey är borttaget. I stället finns **Pingis**: klassiskt retrotennis i svartvitt med klossiga siffror och streckad mittlinje. Du mot Glimt (W/S, pilarna eller musen) eller två spelare (W/S mot ↑/↓). Först till 11. Bollen blir snabbare för varje träff, och var på racketen den träffar styr vinkeln. Glimt blir svårare ju fler matcher du vinner i rad.

## v94 – Större Servrar-flik
- Ön växer när du öppnar Servrar så att hela korten syns (höjden anpassas efter hur många servrar du har). Korten fyller bredden. Går att stänga av under Inställningar → Servrar.

## v95 – FiveM: senast inne
- FiveM-fliken visar nu **Senast inne** när ingen är på servern: vilka som var inne de senaste 7 dagarna och hur länge sedan. Bara namn och tid sparas, lokalt på datorn.
- Är det folk inne men servern döljer namnen (players.json avstängd) står det nu hur många som är inne i stället för "Ingen är inne".

## v96 – Lokal AI (LM Studio)
- **Lokal AI i chatten:** välj "💻 Lokal" som modell i Claude-flikens meny (▾). Svaren kommer från modellen i LM Studio (eller Ollama) på din dator, gratis och utan internet. Den kan bara chatta, inte röra filer. Tankarna visas som vanligt och Stopp funkar.
- **Prata med Glimt:** tryck 💬 Prata i Glimt-fliken. Glimt svarar kort och i sin egen stil, och märker om den är hungrig eller trött.
- **Förklara och översätt lokalt:** slå på under Inställningar → Lokal AI så använder Ctrl+Alt+F och Ctrl+Alt+Y den lokala AI:n i stället för Claude.
- Ny inställningssida **Lokal AI**: serverns adress, välj modell, testa anslutningen och en kom-igång-guide.

## v97 – Större Glimt-flik
- Ön växer när du öppnar Glimt så att alla knappar (Prata, Kläder, Vänner) och hela texten syns. Går att stänga av under Inställningar → Glimt.

## v98 – Ljudmixern lagad
- Ljudmixern (högtalarikonen uppe till vänster) startas nu på samma sätt som Bluetooth- och layoutskripten, som en fil i stället för en lång kommandorad.
- Varje fråga till mixern har ett eget nummer, så att ett sent svar aldrig kan hamna hos fel fråga och låsa mixern.
- Om något går fel visar mixern nu vad som hände, och "Försök igen" startar om den på riktigt.

## v99 – Fler låtar får omslag
- När Windows inte ger någon bild letar ön nu både i Apples och Deezers öppna musikkataloger (bara låtnamn och artist skickas).
- Smartare sökning: tar bort "(feat. …)", "- Remastered 2011", "(Official Video)" och liknande, söker på första artisten när flera är med, och klarar å/ä/ö och accenter.
- YouTube i webbläsaren: "Artist - Låt" i titeln tolkas rätt även när artisten är kanalens namn.
- Misslyckade sökningar provas igen efter 10 minuter i stället för aldrig, och pyttesmå "omslag" (oftast bara en appikon) ersätts.

## v100 – Ljudmixern ser alla enheter, omslag från Spotify
- **Ljudmixern** läser nu alla uppspelningsenheter (högtalare, hörlurar, skärm …), inte bara standardenheten. Appar som spelar på en annan enhet syns nu, med enhetens namn under, och "tyst just nu" bygger också på om ljud faktiskt hörs.
- **Omslag från Spotify:** lägg in en egen Client ID och Client Secret under Inställningar → Musik så letar ön i Spotify först. Hemligheten sparas krypterad.
- Ön väntar nu upp till en minut på att Windows ska skicka omslaget efter ett låtbyte (Spotify skickar det ibland sent).

## v101 – Å, ä och ö i låtnamn
- Låtnamn, artister och album med å, ä, ö (och andra tecken) visas nu rätt. Musikskriptet skickar texten på ett sätt som inte kan bli fel på vägen, och ön läser den som UTF-8.
- Därför hittas också omslag för svenska låtar, eftersom sökningen nu får rätt namn.
- Samma skydd i ljudmixern för appnamn med å, ä och ö.

## v102 – Premiumvy för musik
- Omslaget lägger sig suddigt och långsamt rörligt bakom hela ön, och ön färgas av omslagets två starkaste färger.
- Omslaget "andas" i takt med musiken (med Musikpuls på) och krymper lite när du pausar. Ny låt glider in med en glans över omslaget.
- Förloppsmätaren lyser i omslagets färger med en knopp, spela-knappen pulserar i takt, och en liten equalizer rör sig medan musiken spelas.
- Långa låttitlar rullar långsamt fram och tillbaka. Låttextraderna tonar in.
- Jullåtar får snö över ön och sommarlåtar en varm sol.
- Vyn byggs bara om vid låtbyte, så effekterna hackar inte. Av/på under Inställningar → Musik → Premiumvy (stängs av automatiskt i lättviktsläge).

## v103 – Ny ljudmixer, fler musikeffekter, större hemvy
- **Ljudmixer i stil med EarTrumpet:** en sektion per ljudenhet (högtalare, hörlurar, skärm) med enhetens egen volym och dess appar under. "Gör till standard" byter standardenhet direkt. Skrolla över ett reglage för att ändra 2 % i taget. Tysta appar döljs (knappen "Visa tysta" visar dem). Ön växer när mixern är öppen så att allt får plats.
- **Fler musikeffekter för alla låtar:** ljudstaplar längst ner som följer musiken, svävande ljus i omslagets färger, blixtar i takt med basen, stjärnor på mörka omslag och laserstrålar i klubb-/festlåtar.
- **Lilla equalizern** följer nu musiken på riktigt (fyra band: bas till diskant). Ön analyserar datorns ljud lokalt när musikfliken är öppen, även om Musikpuls är av. Inget spelas in eller sparas.
- **Snön** är mer naturlig: tre lager på olika djup (små och suddiga långt bort, större nära), flingor som svajar i sidled, och mycket fler.
- **Större hemvy:** ön växer på startsidan så att widgetarna får plats (kan stängas av under Inställningar → Glimt).

## v104 – Större musikvy
- Ön växer när musikfliken är öppen. Omslaget, låttiteln och knapparna är större och det finns mer luft runt dem. Kan stängas av under Inställningar → Glimt → "Större musikvy".

## v105 – Egen stil för varje genre, equalizern och kanterna fixade
- **Musikvyn får en egen stil efter låtens genre.** Ön slår upp genren i Apples eller Deezers öppna katalog; bara låtnamn och artist skickas, som för omslagen. Om ingen genre hittas avgör ord i låtnamnet. Stilens namn visas som en liten etikett bredvid equalizern:
  - Klubb/elektroniskt: laserstrålar
  - Rock/metal: gnistor som stiger och röd glöd i takt med basen
  - Hiphop/rap: tryckvågor från omslaget och guldglitter
  - Pop: konfetti
  - R&B/soul och kärlekslåtar: svävande hjärtan
  - Ledsna låtar: regn och blekare färger
  - Jazz/lofi/akustiskt: lugna vågor
  - Klassiskt/soundtrack: ljusstrålar och gyllene damm
  - Latin/reggae/sommar: sol
  - Phonk/mörkt: dimma och röda blixtar
  - Jul: snö
- **Lilla equalizern** rör sig igen. Om ljudfångsten bara ger tystnad går den över till sin vanliga animation i stället för att stå still, och den anpassar sig efter ljudnivån så att även svagt ljud syns.
- **Inga kantiga sidor:** glöden runt omslaget klipptes av rakt vid kanten; nu tonar den ut mjukt.

## v106 – Välj ljudenhet per app, reglagen fungerar
- **Reglagen för appar** i ljudmixern fungerar nu. Förut skickades volymen aldrig vidare, så en app hamnade alltid på 0 och gick inte att dra upp igen. Har en app fastnat på 0 räcker det att dra upp den.
- **Välj vilken ljudenhet en app spelar på:** under varje app finns knappen "🔀 Följer standard ▾". Välj till exempel "SteelSeries Sonar - Media" för Spotify, eller hörlurarna, skärmen och så vidare. "Standardenheten" gör att appen följer Windows igen. Det är samma inställning som Windows sparar under Inställningar → Ljud → Volym och enhetsinställningar för appar (och som EarTrumpet använder), så den sitter kvar efter omstart. Om ljudet inte flyttar direkt: pausa och spela igen.

## v107 – Musikeffekterna följer musiken och volymen
- **Musikvyn lyssnar på musikappen själv** (t.ex. Spotify) i stället för på hela datorns ljud. Förut lyssnade den bara på standardenheten. Om Spotify spelade på en annan enhet (till exempel "SteelSeries Sonar - Media" när "Sonar - Chat" är standard) hörde ön fel ljud, och staplarna rörde sig inte i takt.
- Ljudstaplarna, lilla equalizern, blixtarna och omslagets puls följer nu låten och hur högt du har: lägre volym ger lägre staplar och tyst ger stilla.
- Ön läser bara ljudnivån från Windows mätare (samma som ljudmixern visar). Inget ljud spelas in.

## v108 – Välj vad ön lyssnar på, staplar som följer volymen, renare mixer
- **Lyssna på** (Inställningar → Musik → Musikpuls): "Musikappen (automatiskt)" följer bara appen som spelar (t.ex. Spotify). Välj en ljudenhet, till exempel "SteelSeries Sonar - Media", för att följa allt som spelar där och inget annat. Gäller både pulsen runt ön och musikvyn.
- **Musikpulsen** runt ön använder också detta, och behöver inte längre fånga skärmen för att höra musiken på Windows.
- **Staplarna** räknar nu ljudnivån i decibel, som örat hör: hög volym ger höga staplar, sänkt volym ger lägre.
- **Ljudmixern:** en app som du har valt en ljudenhet för visas bara under den enheten. Windows behåller ofta en gammal tyst koppling på standardenheten, och därför syntes t.ex. Discord även under Media.

## v109 – Riktiga frekvenser i staplarna, fler genrer
- **Staplarna visar riktiga frekvenser:** ön lyssnar på ljudenheten där musiken spelar (t.ex. Sonar Media) och delar upp ljudet i 32 frekvensband. Basen ligger till vänster och diskanten till höger, som en riktig spektrumanalysator. Lilla equalizern visar bas, låg-mellan, mellan och diskant, och takten tas från basen. Allt sker lokalt; inget spelas in eller sparas.
- **Fler genrer med egna stilar:** Emo/alternativt (lila rök och fallande kronblad), Metal (blixtar i takt och röd glöd), House/disco (discokulans ljusprickar), K-pop/J-pop/anime (körsbärsblommor), Country/folk (eldflugor) och Jazz/blues (rökig lounge med strålkastare), utöver de tidigare.
- **Rätt genre:** har du lagt in Spotify-nycklar hämtas artistens genrer från Spotify (de mest detaljerade, t.ex. "emo rap" eller "hardstyle"), annars från Apple och Deezer. Låtar vars genre inte passar någon stil får inte längre "Pop" som reserv.
- **Etiketten** visar den riktiga genren (t.ex. "Emo rap"); håll muspekaren över den för att se vilka effekter den gav.

## v110 – Högre staplar
- Ljudstaplarna i musikvyn kan gå nästan hela vägen upp (förut ungefär halva höjden) och har lite extra förstärkning, så hög musik syns ordentligt. Lilla equalizern slår också högre.

## v111 – Rätt genre på låtarna
- **Genren hämtas från rätt låt:** bara träffar där artisten stämmer räknas. Förut kunde t.ex. en barn- eller vaggvise-version av "Boulevard of Broken Dreams" ge "Children's Music" i stället för Green Days rock. Barn-, karaoke- och träningsversioner hoppas över, och hittas inte låten används artistens egen genre.
- **Alla vanliga genrer från Apple, Spotify och Deezer** har nu en stil. Några exempel: punk, alternativt och grunge ger rock; industrial ger metal; gospel och soundtrack ger klassiskt; easy listening och vocal ger jazz; singer/songwriter och dansband ger country; afrobeats, ska och world ger sommar; riktig barnmusik får såpbubblor.

## v112 – Snabbare och mjukare låtbyten
- **Ny låt syns snabbare:** ön kollar varje sekund medan musik spelar (förut var 2,5:e sekund). När du trycker nästa eller föregående kollar den flera gånger direkt efter, så att den nya låten dyker upp så fort Windows vet om den.
- **Mjuka övergångar:** den nya bakgrunden tonas in medan den gamla tonas ut, det gamla omslaget tonas bort ovanpå det nya, och titel och artist glider in. Förut byggdes allt om på en gång.
- **Inga extra omladdningar:** när omslaget eller genren kommer fram en stund efter låtbytet byts bara den delen (omslaget tonas över och bakgrunden byter stil mjukt), i stället för att hela vyn laddas om och blinkar.

## v113 – Stäng av mjuka låtbyten och snabb låtkoll
- Två nya reglage under Inställningar → Musik:
  - **Mjuka låtbyten:** av betyder att bakgrund, omslag och text byts direkt utan övertoning.
  - **Snabb låtkoll:** av betyder att ön kollar efter ny låt var 2,5:e sekund i stället för varje sekund, och inte extra direkt efter nästa/föregående. Det blir lite mindre arbete för datorn.

## v114 – Ny låt syns nästan direkt
- Medan musik spelar kollar ön efter ny låt ungefär 2,5 gånger i sekunden (förut en gång i sekunden; en gång i sekunden på svag dator). Varje koll är liten, och omslaget skickas bara när det ändras.
- Ön ritas bara om när något faktiskt har ändrats (ny låt, paus, omslag, genre), så de tätare kollarna ger inte mer arbete för datorn.
- Går att stänga av med "Snabb låtkoll" under Inställningar → Musik.

## v115 – Alla språk i musikfliken
- **Omslag och genre hittas för låtar på alla språk:** japanska, koreanska, kinesiska, ryska, arabiska, thailändska, hebreiska, hindi, grekiska och så vidare. Förut tog ön bort allt som inte var a–z när den jämförde titlar, så t.ex. "夜に駆ける" blev tom och matchade ingenting.
- **Rätt land hos Apple:** en japansk låt söks även i Apples japanska katalog, en koreansk i den koreanska och så vidare, om den inte finns i den vanliga.
- **Bredd-varianter och japanska parenteser** hanteras: "Ｌｅｍｏｎ【MV】" matchar "Lemon", och artister som skrivs "A／B", "A、B" eller "A×B" delas upp rätt.
- **Typsnitt och textriktning:** titel, artist och låttext använder Windows typsnitt för japanska, koreanska, kinesiska, thailändska, indiska skriftsystem och emoji. Arabiska och hebreiska skrivs från höger till vänster.

## v116 – Välj varifrån låtinfo hämtas
- Nytt val under Inställningar → Musik: **"Låtinfo från": Automatiskt, Spotify, Apple eller Deezer.** Den katalog du väljer frågas först om omslag och genre; de andra används bara om den inte hittar låten. Automatiskt är som förut (Spotify om nycklar finns, sedan Apple, sedan Deezer).
- Spotify kräver att du har lagt in dina Spotify-nycklar längre ner på samma sida. Bara låtnamn och artist skickas, oavsett källa.

## v117 – Spotify-nycklarna är hopfällda och valfria
- Spotify-nycklarna ligger nu i en hopfälld ruta längst ner under Inställningar → Musik: **"Avancerat (valfritt): Spotify-nycklar"**. De behövs inte: låten, artisten, omslaget och om det spelar läses direkt från datorn (från Windows), och omslag eller genre som saknas hämtas från Apple och Deezer utan konto.
- Texterna på Musik-sidan säger nu tydligt vad som läses från datorn och vad som hämtas från nätet.

## v118 – Claude Island för Linux
- **Ön fungerar på Linux** (testat för KDE Plasma, GNOME, Hyprland med flera; både X11 och Wayland). Ladda ner **ClaudeIsland-x86_64.AppImage** från https://github.com/Lillkillen46/on/releases/tag/linux, gör den körbar och starta den:
  `chmod +x ClaudeIsland-x86_64.AppImage && ./ClaudeIsland-x86_64.AppImage`
  Ön lägger in sig i programmenyn och uppdaterar sig själv med samma signerade uppdateringar som på Windows. En ny AppImage behövs bara när Electron byts (ön säger till).
- **Musik:** läses direkt från datorn via MPRIS (Spotify, webbläsare, VLC, mpv …), inga nycklar behövs. Ny låt syns direkt.
- **Ljudmixer:** via PipeWire/PulseAudio (pactl). Volym per enhet och app, standardenhet, och appar kan flyttas mellan ljudenheter.
- **Ljudstaplar och puls:** riktiga frekvenser från enheten där musiken spelar (parec). Inget spelas in eller sparas.
- **Text från bild:** via tesseract (`sudo pacman -S tesseract tesseract-data-swe tesseract-data-eng`).
- **Temperaturer och GPU-last:** direkt från Linux egna sensorer och nvidia-smi, inget extra program.
- **Autostart, programlistan, lås datorn och Claude Code-inloggning** fungerar också.
- **Fungerar inte (än) på Linux:** Bluetooth-koppling till telefonen (wifi fungerar), fönsterlayouter och diskstädning.
- **KDE Plasma i Wayland:** för att kortkommandona ska fungera när andra program har fokus: Systeminställningar → Säkerhet och integritet → Stöd för äldre X11-program → Alltid.
- Windows: inga ändringar i hur ön fungerar.

## v119 – Laptopläge
- Nytt under Inställningar → Allmänt: **Laptopläge** (Av / På / Bara på batteri), och som bock i ikonens meny i systemfältet.
- Stänger av det som drar mest ström och processor: alla animationer (sparläge), musikvyns effekter och ljudstaplar, pulsen till musiken, mjuka låtbyten och snabb låtkoll, väderanimationen, konfetti och temperaturkollen. Ön kollar också saker mer sällan.
- Dina egna inställningar ändras inte; allt kommer tillbaka när laptopläget stängs av eller laddaren kopplas i ("Bara på batteri").
