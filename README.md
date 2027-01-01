# Avhandlingsflykt

[Spela Avhandlingsflykt](https://tdufva.github.io/avnhandlingsflykt/)

Ett svenskt webbläsarspel om akademisk överlevnad, styrt med mikrofon eller tangentbord/touch. Välj klassisk flygning, röstutmaningen eller en 90 sekunder lång karonka för hela salen. Sex kapitel med egna risografiska kollage och procedurmusik. Ingen inspelning, uppladdning eller serverkod.

Spelet finns i [`doctoral-flap/`](./doctoral-flap/README.md). Alla resurser använder relativa sökvägar. GitHub Pages publicerar `main` från repositoryts rot; startsidan leder vidare till spelmappen. `.nojekyll` låter GitHub publicera de statiska filerna direkt.

Starta en lokal förhandsvisning med `python3 -m http.server 8765` och öppna `http://localhost:8765/doctoral-flap/`.

Browserkontroller och manuella hårdvarukontroller finns i [`tests/`](./tests/README.md).
