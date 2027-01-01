# Avhandlingsflykt

Ett litet, statiskt webbläsarspel om att hålla sig flygande genom forskarutbildningen. Hela gränssnittet är på svenska. Doktoranden flyger på en uppslagen bok genom ett universitetslandskap i risografistil. Spelet kombinerar en figur i WebP-format, SVG-illustrationer och Canvas med originalmusik i Web Audio. Inga externa resurser, ramverk, API-nycklar eller byggsteg behövs.

Flygturen börjar vid en tolkning av [Arken vid Åbo Akademi](https://sarcsigge.fi/projects/arken/). Längre fram syns former från [Aalto-universitetets campus i Otnäs](https://www.aalto.fi/sites/default/files/2019-02/walking_on_campus_en.pdf#page=2) och [Helsingfors universitets huvudbyggnad](https://blogs.helsinki.fi/hym-kuukauden-esine/2022/04/21/c-l-engelin-rakennuspiirustus-helsingin-yliopiston-paarakennuksesta/). Byggnaderna bildar tillsammans ett fiktivt campus. Himlen, fasaderna och gården rör sig i olika takt. Om du har valt minskad rörelse i systemet står bakgrunden stilla.

Illustrationerna finns i `art/`. Omslaget och spelet använder samma rastrerade porträtt i `researcher.webp`. I `campus.webp` finns tre fasader och i `courtyard.webp` nio detaljer för himlen och gården. I `reactions.webp` finns sex porträtt av Johanna med kaffe, skeptisk blick, stickning, inspiration, skrivkramp och doktorshatt. Varje hinder och åtta bonusar har ett eget fotomontage. Fotnoten ritas som ett numrerat papper. Bilderna ligger fyra i bredd i `obstacles.webp` och `bonuses.webp`. Bonusar känns igen på det vita plustecknet på grön botten.

De lokala typsnitten Anton, Pixelify Sans och DM Sans distribueras under SIL Open Font License 1.1. I `fonts/` finns både WOFF2-filerna från Fontsource och licensen för varje typsnitt.

## Kör lokalt

Från mappen som innehåller `doctoral-flap/`:

```sh
python3 -m http.server 8765
```

Öppna `http://localhost:8765/doctoral-flap/`. Den lokala servern behövs bara för utveckling: JavaScript-moduler och mikrofonbehörighet fungerar inte tillförlitligt via `file://`. Publicerat är spelet helt statiskt.

## Lägg till på din befintliga GitHub Pages-sajt

1. Kopiera hela `doctoral-flap/` till den mapp som din befintliga Pages-konfiguration publicerar. Om sajten publicerar `docs/`, placera spelet i `docs/doctoral-flap/`. Behåll sajtens befintliga startsida och arbetsflöde.
2. Lägg vid behov till en relativ länk från startsidan: `<a href="./doctoral-flap/">Spela Avhandlingsflykt</a>`.
3. Committa och pusha till den gren som redan används för GitHub Pages. Om du har ett eget byggflöde, se till att det kopierar spelmappen oförändrad till publiceringsmappen.
4. Spelet finns på `https://USERNAME.github.io/REPOSITORY/doctoral-flap/` (eller motsvarande adress på din egen domän).

Alla importer, stilmallar och ikoner använder relativa sökvägar. Ingen serverkod eller särskild GitHub Action krävs. Spelet ändrar inga filer utanför sin egen mapp. Detta projekt publiceras på https://tdufva.github.io/avnhandlingsflykt/ från grenen `main` i `tdufva/avnhandlingsflykt`. Repositoryts startsida leder vidare till spelmappen.

## Välj spelläge

- **Klassiskt** ger fri flygning mellan rörliga luckor efter inledningen. Undvik både taket och marken.
- **Röstutmaning** låter dig övertyga finansiärerna, smyga förbi handledaren och försvara din teori. Följ pilen i det gula fältet. Orden är förslag och du kan lika gärna nynna. Vid stark röst och tystnad planar Johanna ut vid en säker höjd.
- **Karonkaläge** använder en gemensam mikrofon. Ställ den så att hela salen hörs och kalibrera tillsammans. Alla når målet efter 90 sekunders aktiv speltid, inklusive slutscenen. Poängen räknas för hela salen. Karonkan ändrar inte personbästat.

Alla tre lägen går också att spela med tangentbord eller pekskärm.

## Visa karonkan på stor skärm

Välj **Karonkaläge** och klicka på **Helskärm** eller tryck **F**. Om webbläsaren blockerar helskärm fyller spelet i stället fönstret. Avsluta helskärm med **F** eller **Esc**. Du kan pausa med **P** även under nedräkningen.

När alla är redo, välj **Öva tillsammans**. Ropa ”Heja Johanna!” när den gula skylten **ROPA!** visas. Johanna stiger. När den blå skylten **TYST!** visas blir hela salen tyst och Johanna sjunker. Övningskortet blir grönt när ni lyckas. Utan mikrofon kan du hålla inne mellanslag eller trycka på spelytan och sedan släppa.

Ni har fyra sekunder på er för varje moment. Därefter räknar spelet automatiskt ner **3, 2, 1**, även om rummet är bullrigt. Först då börjar de 90 spelsekunderna. Följ skyltarna under flygningen. Grönt **PRATA!** betyder vanlig samtalston.

Vid en krock flyger pappren i väg och hindret får en **RETUR!**-stämpel. Efter 1,6 sekunder visar spelet nästa uppmaning och räknar ner **3, 2, 1**. Banan och klockan står stilla under hela avbrottet. Räkna med 4,6 sekunder extra per krock.

## Spela

- Välj mikrofon och ställ in **Mikrofonkänslighet** på startsidan. **Testa mikrofon** visar den aktuella nivån och låter dig byta enhet. **Avsluta test** stänger av mikrofonen.
- **Starta med mikrofon** öppnar kalibreringen. Webbläsaren kan be om behörighet när du väljer att testa eller starta mikrofonen. Kalibrera tystnad, normal röst och starkare röst. Varje mätning startas med en knapp så att instruktionen kan läsas i lugn och ro.
- Tystnad ger fall, normal röst ger ungefärlig svävning och starkare röst ger stigkraft. Provflyg före start.
- **Spela utan mikrofon**: håll mellanslag, uppåtpil, musknappen eller fingret på spelytan för att stiga. Släpp för att sjunka.
- **P** pausar. Utanför helskärm fungerar också **Esc**. Spelet pausar också när fönstret tappar fokus eller fliken döljs.
- De första tio sekunderna kan du prova styrningen utan att krascha. Sedan följer tre omgångar med en hög och en låg passage i varje. Prata högt genom den höga luckan och var tyst genom den låga. Med tangentbord eller pekskärm håller du inne och släpper när pilen vänder.
- Mätaren ovanför spelet visar hur mycket lyft du får med vald känslighet. Sikta på 70–100 % för att stiga snabbt och 0–15 % för att sjunka. Det gula strecket vid 42 % visar nivån för att sväva.
- Efter första försöket kan du hoppa över uppvärmningen i klassiskt läge och röstutmaningen. Karonkan har alltid samma speltid.
- Efter den sjätte luckan börjar fri flygning. Håll dig nära mitten av luckan för en perfekt passage. Tre i rad ger sju sekunders **Akademiskt flyt** med dubbla poäng och skydd. **Nära ögat!** ger en extra poäng när du precis klarar kanten.
- **Kaffekick** bromsar banan och gör styrningen kvickare i sju sekunder. En **Fotnot** räddar dig vid nästa krock. Du kan bära en i taget.
- I klassiskt läge och röstutmaningen ger varje avklarat hinder två procentenheter. I karonkan styr klockan avhandlingsprocenten.

## Kapitel och disputation

Färger, kollage och musik skiftar mellan Entusiasm (0 %), Teoribildning (15 %), Existentiell kris (35 %), Prokrastinering (55 %), Slutspurten (75 %) och Disputation (95 %).

Efter öppningen kommer slumpade händelser med en förvarning och fem sekunders effekt. Reviewer 2 flyttar en lucka, Teoretisk vändning vänder campus upp och ner, en rödpenna faller över texten och en stickning växer in från kanterna. Administrativ omorganisation vänder styrningen. Följ då den omvända mätaren. Akademiskt självförtroende gör Johanna stor och osårbar.

Första gången du når 100 % får du ett mejl från handledaren och återgår till 93 %. Andra gången möter du opponenten, kustos och en fråga från publiken. Efter disputationen väntar doktorshatten. Både mejlet och ansökan om postdoktoral finansiering är skämt i spelet. Inget skickas.

## Mikrofon, ljud och integritet

`microphone.js` använder `getUserMedia`, ett högpassfilter och RMS-amplitud från en `AnalyserNode`. Ingen taligenkänning eller inspelning används. Signalvägen slutar vid analysatorn: mikrofonens noder ansluts **aldrig** till högtalarutgången. Ljudet skickas inte över nätverket.

Startsidan och Inställningar listar samma `audioinput`-enheter. Vissa webbläsare visar bara standardmikrofonen tills du ger tillstånd. Vid byte stoppas den gamla strömmen innan nästa öppnas. `devicechange` uppdaterar listan. Om den aktiva enheten försvinner aktiveras reservstyrning. Mikrofonen stängs av vid seger och när du går till startsidan. Under en vanlig paus är den aktiv.

Om en sparad mikrofon saknas försöker spelet använda standardmikrofonen. Mikrofonfel ger svensk återkoppling och aktiverar tangentbord eller touch.

Musik och effekter har egna gain-bussar, på/av-val och volymreglage. Kalibrering tystar båda. Vid aktiv mikrofon sänks spelljudet ytterligare till en fjärdedel; ekosläckning begärs av webbläsaren. Hörlurar rekommenderas: akustiskt ljud från fysiska högtalare kan fortfarande nå mikrofonen, och ingen webbsida kan garantera fullständig ekosläckning på alla enheter.

Endast inställningar och personbästa sparas i `localStorage`. Lagringsfel hindrar inte spel. Kalibreringen är tillfällig och görs om för en ny mikrofon. Mikrofonljudet analyseras endast lokalt i din webbläsare och spelas inte in eller skickas någonstans.

## Kodkarta

| Fil | Ansvar |
| --- | --- |
| `config.js` | Gravitation, lyftkraft, utjämning, hastighet, luckor och kalibreringstid |
| `fullscreen.js` | Helskärm och reservläge för visning i fönster |
| `main.js` | Tillstånd, skärmar, kalibrering, inmatning och koppling mellan moduler |
| `game.js` | Tidsbaserad fysik, hinder, cirkel/rektangel-kollisioner, poäng och bonusar |
| `story.js` | Spellägen, kapitel, repliker, händelser och disputation |
| `scoreboard.js` | Spelinstruktioner, mätare, varningar, klocka och mejl |
| `collage.js` | Kapitelbilder, tankebubblor, specialeffekter och fest |
| `obstacles.js` | 24 strukturerade hinder, 8 bildbonusar och milstolpar |
| `renderer.js` | Originalgrafik, figurens röstreaktioner och responsiv Canvas |
| `campus.js` | Bildutsnitt och parallax för himlen, universitetsbyggnaderna och gården |
| `prints.js` | Fotomontage, färgfält och placering av bild och text vid varje lucka |
| `microphone.js` | Behörighet, val av enhet, ljudnivå, utjämning och strömhantering |
| `audio.js` | Procedurmusik, adaptivt tempo, effekter och separata ljudbussar |
| `settings.js` | Validerade, lokalt sparade användarval och personbästa |
| `style.css` | Responsiv layout och inställningspanel |

Fysiken använder en logisk höjd på 510 enheter. Porträttet är 144 enheter brett och 120 högt under flygningen. Kollisioner mäts med en cirkel med radien 18 i figurens mitt. Boken, halsduken och de lösa pappren kan därför nudda hindren.

Första uppmaningen kommer efter 10 sekunder och första hindret når doktoranden efter 13 sekunder oavsett skärmbredd. Under den styrda delen har spelaren tre sekunder att byta höjd. Fri flygning börjar efter cirka 36 sekunder. Då tillkommer bonusar, ökande fart och gradvis smalare luckor. Efter 42 sekunder kan rörliga hinder dyka upp. `prefers-reduced-motion` begränsar dekorativ rörelse.

## Verifiering

Se `../tests/README.md` för automatiska browserkontroller och kvarvarande manuella kontroller. Testverktygen ingår inte i spelmappen och behöver inte publiceras.
