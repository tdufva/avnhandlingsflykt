# Avhandlingsflykt

Ett litet, statiskt webbläsarspel om att hålla sig flygande genom forskarutbildningen. Hela gränssnittet är på svenska. Originalgrafik ritas med Canvas och originalmusiken skapas med Web Audio. Inga externa resurser, ramverk, API-nycklar eller byggsteg behövs.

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

## Spela

- **Starta med mikrofon** ber om behörighet först när du klickar. Kalibrera tystnad, normal röst och starkare röst. Varje mätning startas med en knapp så att instruktionen kan läsas i lugn och ro.
- Tystnad ger fall, normal röst ger ungefärlig svävning och starkare röst ger stigkraft. Provflyg före start.
- **Spela utan mikrofon**: håll mellanslag, uppåtpil, musknappen eller fingret på spelytan för att stiga. Släpp för att sjunka.
- **P / Esc** pausar. Spelet pausar också när fönstret tappar fokus eller fliken döljs.
- Två procentenheter per hinder. Bonusar ger poäng, sju sekunders osårbart **flyt**, eller långsammare **andrum**. Flyt skyddar även mot tak och golv.
- Vid 100 % har handledaren små kommentarer. Efter två sekunder återgår framstegen till 93 %. Forskningen fortsätter.

## Mikrofon, ljud och integritet

`microphone.js` använder `getUserMedia`, ett högpassfilter och RMS-amplitud från en `AnalyserNode`. Ingen taligenkänning eller inspelning används. Signalvägen slutar vid analysatorn: mikrofonens noder ansluts **aldrig** till högtalarutgången. Ljudet skickas inte över nätverket.

Inställningar listar `audioinput`-enheter. Före behörighet visas reservnamn; därefter visas webbläsarens enhetsnamn. Vid byte stoppas den gamla strömmen innan nästa öppnas. `devicechange` uppdaterar listan, och både borttagna enheter och avslutade ljudspår aktiverar reservstyrning. En avbruten behörighetsfråga får inte lämna en försenad ström aktiv. Till startsidan stoppar mikrofonen. Under en vanlig paus är den aktiv för att undvika ett nytt behörighets-/anslutningsflöde.

Mikrofonfel ger svensk återkoppling och aktiverar tangentbord/touch. En tidigare sparad enhet som inte längre finns kan väljas om i Inställningar.

Musik och effekter har egna gain-bussar, på/av-val och volymreglage. Kalibrering tystar båda. Vid aktiv mikrofon sänks spelljudet ytterligare till en fjärdedel; ekosläckning begärs av webbläsaren. Hörlurar rekommenderas: akustiskt ljud från fysiska högtalare kan fortfarande nå mikrofonen, och ingen webbsida kan garantera fullständig ekosläckning på alla enheter.

Endast inställningar och personbästa sparas i `localStorage`. Lagringsfel hindrar inte spel. Kalibreringen är tillfällig och görs om för en ny mikrofon. Mikrofonljudet analyseras endast lokalt i din webbläsare och spelas inte in eller skickas någonstans.

## Kodkarta

| Fil | Ansvar |
| --- | --- |
| `config.js` | Gravitation, lyftkraft, utjämning, hastighet, luckor och kalibreringstid |
| `main.js` | Tillstånd, skärmar, kalibrering, inmatning och koppling mellan moduler |
| `game.js` | Tidsbaserad fysik, hinder, cirkel/rektangel-kollisioner, poäng och bonusar |
| `obstacles.js` | 24 strukturerade hinder, 8 bonusar och milstolpar |
| `renderer.js` | Originalgrafik, figurens röstreaktioner, parallax och responsiv Canvas |
| `microphone.js` | Behörighet, val av enhet, ljudnivå, utjämning och strömhantering |
| `audio.js` | Procedurmusik, adaptivt tempo, effekter och separata ljudbussar |
| `settings.js` | Validerade, lokalt sparade användarval och personbästa |
| `style.css` | Responsiv layout och inställningspanel |

Spelets tillstånd: `START`, `SETTINGS`, `MICROPHONE_PERMISSION`, `CALIBRATION`, `READY`, `PLAYING`, `PAUSED`, `GAME_OVER`. Fysiken använder en logisk höjd på 510 enheter. Kollisionsradien är avsiktligt något generös mot spelaren; lösa papper och utsträckta ben hör inte till kollisionskroppen. Svårigheten börjar öka efter 22 sekunder och öppnar gradvis mer abstrakta hinder. Rörliga luckor börjar efter 42 sekunder. `prefers-reduced-motion` begränsar dekorativ rörelse, men själva flygningen behöver fortsätta röra sig.

## Verifiering

Se `../tests/README.md` för automatiska browserkontroller och kvarvarande manuella kontroller. Testverktygen ingår inte i spelmappen och behöver inte publiceras.
