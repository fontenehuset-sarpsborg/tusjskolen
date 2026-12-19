# Tusjskolen – selvforbedrende arbeidsflyt

Bruk denne rutinen når brukeren ber om en forbedringsrunde, og ved endringer i grensesnitt, verktøy eller scene. Følg omfanget og publiseringstillatelsene i oppdraget. En ren vurdering skal ikke endre appen.

1. Les siste runde i [forbedringsloggen](docs/FORBEDRINGER.md). Ta utgangspunkt i gjeldende commit. Gjenta minst én tidligere feil og velg én ny risikosituasjon per område. Prioriter nye brukerfunn, deretter fare for tap av arbeid, blokkert redigering og synlige avvik.
2. Bruk tre uavhengige testagenter når tilgjengelig. Gi hver agent samme revisjon og egne midlertidige testfiler. Ingen agent skal publisere. Uten agenter kjøres de tre gjennomgangene separat.
   - **UI** tester ved 320, 390, 844 og 1440 piksler, stående og liggende. Kontroller at motivet forblir synlig og at knapper kan nås ved rulling, flytting og bruk av tastatur.
   - **Verktøy** prøver import, ødelagt fil, gjenåpning, farge, materiale, kategori, låser, terning og angre. Sammenlign synlig resultat med faktisk lagret verdi.
   - **3D** kontrollerer kamera, utsnitt, strek, treff på objekter og lys med riktig GLB. Sammenlign referansepunkter i minst to zoomnivåer og med skygger av og på. Skill appfeil fra geometri som må rettes i Blender.
3. Be om korteste reproduksjon, forventet og observert resultat, måling eller skjermbilde og en etterprøvbar test. Slå sammen duplikater. Lag en test som feiler før retting der det er praktisk. Designforslag regnes ikke som bekreftede feil.
4. Rett én årsak om gangen. Bare eksporterte GLB-er som er eksplisitt godkjent for offentlig deling, kan legges i `published-models/`. V10 er godkjent. Ingen andre GLB-er, Blender-kilder, private skjermbilder eller hemmeligheter i Git. Behold lokal import. Kjør kontrollene i loggen. Ved feil skal testen beholdes og årsaken undersøkes. Ikke senk krav for å få grønn status.
5. Be agenten som fant feilen, etterprøve samme situasjon. Ved fortsatt feil, rett og test på nytt. Ved blokkering, noter nøyaktig hva som mangler. Før inn gjentakbare tester i den faste pakken og velg neste risikosituasjon ut fra hva som fortsatt mangler dekning.
6. Oppdater loggen med revisjon, funn, bevis, tiltak og neste test. Samle relaterte endringer. Ved godkjent publisering, kontroller Actions, publiserte filer og nettleser på Pages med både automatisk og lokal modell. Rapporter faktiske tester og begrensninger.
