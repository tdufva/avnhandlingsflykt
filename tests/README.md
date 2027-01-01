# Verifiering av Avhandlingsflykt

## Kör testerna

Testerna kräver Node.js 22.12 eller senare och Playwright med Chromium. Dessa är utvecklingsverktyg; spelet har inga paketberoenden.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
python3 -m http.server 8765
# I en annan terminal:
node tests/browser.cjs
node tests/story.cjs
```

`GAME_URL` kan ange en annan serveradress (inklusive undermapp). `CHROMIUM_PATH` kan ange en redan installerad Chromium-binär. Skärmbilder skrivs till testmappen.

## Automatiskt kontrollerat

Kontroller i Chromium på macOS

- Ingen mikrofonförfrågan innan ett aktivt knapptryck.
- Nekad behörighet ger svensk återkoppling och tangentbord/touch.
- Tre kalibreringssteg med kontrollerade ljudnivåer i verkliga Web Audio-noder.
- Två simulerade mikrofoner; byte använder rätt enhet och stoppar den gamla strömmen utan omladdning.
- `devicechange` uppdaterar listan när en enhet tillkommer och aktiverar reservstyrning när den aktiva försvinner.
- Mikrofonval och känslighet på startsidan sparas. Provlyssningen visar nivån och samma ljudström används vid kalibrering.
- Den stora mätaren ovanför spelet reagerar på ljudnivå och känslighet.
- Tio sekunders säker uppvärmning, tre höga och tre låga passager i tur och ordning, följt av fri flygning. Simulerat mikrofonljud följer spelets instruktioner genom alla sex passager.
- På tre olika spelbredder kontrolleras att första hindret når spelaren efter 13 sekunder och att det behåller avståndet vid ändrad skärmbredd.
- Mikrofonens käll-, filter- och analysnoder har ingen anslutning till högtalarutgången.
- Musik och effekter kan tystas oberoende via separata gain-noder; kalibrering tystar dem omedelbart.
- Tangentbord, paus, återupptagning, kollision med första hindret och omstart med tio nya sekunders uppvärmning.
- Touch ned/upp ger lyft respektive fall; inställningspanelen går att rulla på mobil.
- Inställningar för styrning, känslighet och ljud överlever omladdning.
- Produktionens fysik ger stabil svävning vid normalnivå, fall i tystnad och lyft vid hög nivå.
- Produktionens cirkel/rektangel-kollisioner, bonusinsamling, osårbarhet och 100 → 93 %-skämt.
- En simulering med återkopplad styrning tar sig igenom klassiskt läge och disputationen. Detta kontrollerar att banan är möjlig att passera, inte att mänsklig röststyrning är likvärdig med en automatisk styrenhet.
- 24 hinderdefinitioner nås under progressionstestet.
- Alla 24 hinder och 8 bonusar har unika motiv i bildfilerna. Hinderbildernas storlek kontrolleras i båda ändlägena för rörliga luckor.
- Desktop 1440 × 1100 och mobil 390 × 844 utan horisontellt överflöde.
- Startsidans illustrationer och lokala typsnitt laddas. Vid 320 × 640 lämnar instruktionerna plats för doktorandens provflygning.
- Alla tre lager i universitetslandskapet kan läsas in. De tolv bildutsnitten ryms i bildfilerna och samma porträtt av Johanna visas i spelet och på startsidan.
- På en smal spelyta kontrolleras att det större porträttet ryms i bild och att kollisionsradien fortfarande är 18 enheter.
- Lokala relativa tillgångar fungerar under `/doctoral-flap/`.
- Inga observerade JavaScript-fel under browserkontrollerna.
- Försenade behörighetssvar stoppas rent efter avbruten mikrofonstart eller stängda inställningar.

Med `story.cjs` testas dessutom följande moment.

- 27 fullständiga flygningar i tre lägen, på tre spelbredder och vid 25, 60 och 120 bilder per sekund. Karonkan ska nå målet vid 90 sekunder även om ingen säger något.
- Alla kapitelgränser, bonus för tre perfekta passager, precis klarad lucka, fotnot, kaffekick och sex förvarnade händelser.
- Samtliga sex röstuppmaningar i rätt ordning, två olika slut vid 100 %, e-postpausen och de tre sista frågorna.
- Publikövningen prövas med simulerad röst och tangentbord. Fyra sekunder med stark röst följs av fyra sekunders tystnad och nedräkningen 3, 2, 1. Testerna kontrollerar höjd, återkoppling, paus samt att banan och spelklockan väntar på startsignalen.
- Karonkalägets helskärm, stora publikskyltar, krockanimering och nedräkning kontrolleras på dator och mobil. Varje krock ska ge exakt tre steg före omstart. Varken avbrottet eller manuell paus under nedräkningen får förbruka speltid.
- I Chromium kontrolleras även omstart utan uppvärmning, paus, båda svaren på postdoktorfrågan, mobil och stor skärm, kalibrering med simulerad rumsmikrofon och avslutad mikrofonström efter seger.

Skärmbilder av start, spel och inställningar har granskats visuellt. Ett överlapp mellan hinderetikett och kommentar korrigerades efter granskningen.

## Återstående manuella hårdvaru-/webbläsarkontroller

Automationen använder syntetiska ingångar för reproducerbara mikrofonfall. Ingen åtkomst till användarens verkliga mikrofon begärdes under testerna.

- Prova din riktiga röst med den inbyggda mikrofonen och justera känsligheten.
- Byt mellan fysisk USB-/Bluetooth-mikrofon och inbyggd mikrofon; koppla ur den aktiva enheten under paus och spel.
- Lyssna på balans och karaktär hos musik/effekter med hörlurar och med laptopens högtalare. Akustiskt läckage beror på maskinvara och webbläsarens ekosläckning.
- Verifiera behörighetsdialoger och ljudstart i aktuella Safari, Firefox och Edge samt på fysisk iPhone/Android. Implementationens API:er är valda för moderna webbläsare, men dessa motorer/enheter kördes inte här.
- Öppna den faktiska HTTPS-adressen efter kopiering till din GitHub Pages-sajt. Projektets GitHub Pages-adress är https://tdufva.github.io/avnhandlingsflykt/.
