# Kaninens soverom i V0.6

Velg **Åpne GLB** og bruk en selvstendig Blender-eksport med innebygde ressurser. Uten modell ser du den eldre SVG-skissen. V6-bilder åpner en separat, statisk referanse. GLB-en lagres i IndexedDB i denne nettleseren. **Oppdater GLB** erstatter den. **Fjern lokal modell** beholder farger og innstillinger i localStorage.

## Kamera og strek

Bruk et ortografisk kamera med nodenavn «Illustrasjon». Ellers brukes første ortografiske kamera, deretter et beregnet reservekamera. Behold kamerautsnitt og navn ved ny eksport. Appen bruker originalnavn, også når glTF deler et objekt i flere materialgrupper.

Illustrasjonsmodus skjuler Himling, Dørvegg, Frontvegg og dørdelene foran motivet. Bakvegg og Vindusvegg beholdes. Slå av modusen for å se rått utsnitt uten strek. Rull eller bruk − og +. Trykk på prosenttallet for å tilpasse utsnittet.

Originalstrek styrer synlighet fra 0 til 100 %. **Kalibrer strek** viser rutenett og rosa originalstrek. Start ved sløyfen og sammenlign så vinduskarm og lampefot. X og Y angir prosent av kameraets bredde og høyde. Skala endrer begge akser likt rundt midten. Avslutt med **Ferdig med kalibrering**. Justeringer lagres fortløpende. Nullstill strek gjenoppretter V6-verdiene. Lokale formavvik må korrigeres i Blender.

## Lys og skygger

Start med **Skumring**. Åpne **Lyskilder og skygger** og slå av én lampe om gangen. Se på skuffen, sløyfen og veggen bak kaninen. Avkryssingen tenner eller slukker lyset. Knappen ved siden av velger hvilken kilde du justerer. Status over glidebryterne viser navnet og om kilden er på.

- **Vindu → Lysvinkel** flytter skyggene ved å endre høyden på den direkte lysstrålen. Sammenlign 5° og 65° i dagslys. Kamera og strek står stille.
- **Intensitet** og **Temperatur** gjelder valgt kilde. Lampene har hver sin lysstyrke, fargetone og skygge. Fargen på lampeskjermen påvirker hvordan selve skjermen lyser.
- **Ekstralys** kan flyttes sideveis og i dybden. Det kaster ingen egne skygger.
- **Lysstyrke** styrer eksponeringen for hele bildet. **Løft mørke partier** gir ekstra lys i skyggene. Et svakt grunnlys holder rommet lesbart også når alle kildene er av.
- **Kontaktskygger** understreker sømmer, folder og overganger mellom gjenstander. Ved 0 % beholder du skyggene fra lyskildene. Standard er 74 %. Kontrollen krever illustrasjonsmodus og skygger på.

Ny stemning tilbakestiller kildenes brytere, intensiteter, temperaturer og lysvinkelen. Individuelle farger og materialer bevares. Angre for å gå tilbake. Lysvinklene som følger stemningene er 14° for morgen, 31° for dagslys, 12° for skumring, 35° for natt og 22° for julelys.

| Skygger | Vindu | Per side i lampens skyggekart | Kontaktskygger |
|---|---|---|---|
| Av | Av | Av | Av |
| Normal | 1024 × 1024 | 256 × 256 | 896 piksler bredt |
| Høy | 2048 × 2048 | 512 × 512 | 1536 piksler bredt |

Begynn med Normal. Prøv Av hvis enheten reagerer tregt. Skyggekartene gjenbrukes når du redigerer en farge eller zoomer. Første åpning og bytte av skyggekvalitet kan ta ekstra tid. Kontaktskyggene beregnes fra synlige flater i hele kamerautsnittet og følger det ved zoom og panorering. Delte geometrier, eksisterende skyggeteksturer og enkelte spesialmaterialer får ikke dette laget. Små detaljer kan forsvinne eller gi en svak skyggekant.

Lys, indirekte refleksjoner og temperaturer er kunstneriske tilnærminger. Fylllys kan passere gjennom gjenstander. Appen beregner ingen fysisk lysmåling eller nøyaktig farge på papir.

## Redigering

Klikk i tegningen, velg **Kun dette objektet** eller **Alle** i kategorien. En manuell kategoriendring erstatter også individuelle valg for egenskapen. Låser gjelder terningkast. Bruk hengelåsen øverst for hele objektet. Dra i tittelen for å flytte vinduet eller lukk med ×. Angre henter tidligere innstillinger i denne økten, opptil 40 endringer. Modeller inngår ikke i angreloggen.

Velg fanen **Materiale**. Prøv bomull og fløyel på dynen eller messing og keramikk på lampefoten med uendret farge. Bomull og tekstilskjermer har en vevstruktur, fløyel og pels har retningsavhengig lysrespons, og tre viser årringer. Tynne mønstre tones ned ved utzooming. Metall og keramikk reflekterer et forenklet rom. Flere av de øvrige materialene deler en grunnprofil.

Valget **GLB** på enkeltobjektet går tilbake til modellens utgangspunkt med appens standard overflatebehandling. Kjente, uteksturerte materialer får ekstra struktur. Blomstens sentrum i V10 deler messing med lampefoten. Standardvisningen bruker fargen fra modellen og gir blomsten matt overflate. Velg Messing eksplisitt for metallglans. Endringer i appen lagres lokalt og endrer aldri Blender-filen.

Behold objektnavn for å videreføre endringer. Nye navn kan knyttes til kategorier i src/scene/blenderMapping.ts. Lysriggen finner Vindussprosse, Lampeskjerm, Vegglampeskjerm og Hode ved navn. Kontroller lys og kalibrering ved større endringer av modell eller kamera.

## Sovekrok V7

V7-eksporten mangler kamera. Når appen kjenner igjen soverommet uten ortografisk kamera, bruker den posisjonen, rotasjonen og utsnittet fra Illustrasjon i V6. Et importert ortografisk kamera har fremdeles prioritet. Hvis begge dynene finnes, vises Fluffy i illustrasjonsmodus. Hjelpeformen utenfor vinduet skjules også. Trykk på prosenttallet for å gå tilbake til 100 %.

## Redigering med tastatur

Åpne **Vis objektliste** og bruk «Velg enkeltobjekt» for å finne et navngitt objekt i en kategori. De andre knappene i listen redigerer hele kategorier. Trykk Esc for å lukke objektvinduet og gå tilbake til valget. Ctrl+Z på Windows eller Cmd+Z på Mac angrer siste endring. Zoomknappene ligger over motivet.

## Sovekrok V10

Velg **Åpne GLB** og velg den private filen `Sovekrok_v10.glb`. Ved senere besøk åpnes den sist lagrede modellen i samme nettleser. Tidligere fargevalg følger Blender-navnene. Velg **Oppdater GLB** ved ny eksport.

Zoom inn og dra med mus eller finger for å flytte utsnittet. Med fokus på lerretet kan du bruke piltastene. Trykk på prosenttallet for å gå tilbake til hele bildet. Panorering påvirker ikke kalibreringen. Ved avkortet fil med avvik i filhodet beholdes gjeldende visning.

### Ny eksport fra Blender

Arbeid videre i den private Blender-filen. Behold kameraet Illustrasjon ortografisk med utsnitt 2048 × 1941 og behold objektnavnene. Originalstreken er pakket som kamerabakgrunn. Vis hjelpelinjer med Overlays. Himling, Dørvegg og Frontvegg kan hentes frem i Outliner. Behold Subsurf på ørene.

Kjør fra repoets rot med Blender på søkestien, og bruk et nytt filnavn utenfor repoet.

```sh
blender -b -Y ../Sovekrok_v10.blend --python-exit-code 1 -P scripts/export-bedroom.py -- ../Sovekrok_test.glb
```

Skriptet er tilpasset soverommet og testet i Blender 4.3.2. Det kjører i bakgrunnen og lagrer ingen endringer i Blender-kilden. Det velger Illustrasjon, tar med konstruksjonsflatene til feilsøking og prioriterer Fluffy når begge dyner finnes. Reserveobjekter og andre kameraer utelates. Tettheten reduseres på blant annet dyne, kurver og tøfler. Kontroller detaljene visuelt etter større endringer i modellen. Skriptet erstatter ingen eksisterende GLB.

Kontroller med `npm run check` og `python scripts/review.py --glb ../Sovekrok_test.glb --shots ../kontroll` med Playwright og Chromium installert. Ved 212 % zoom skal bakgrunnen utenfor venstre øre treffe pute eller gavl. Kontroller også at begge ørene fortsatt kan velges og at skuffen nås etter panorering.

## Tusjguide for Ohuhu Honolulu 72

1. Åpne GLB-filen og velg en stemning. Prøv **Dagslys** på kaninens hode eller **Skumring** på dyna.
2. Trykk på en flate og åpne **Teknikk**. **Enkel**, **Klassisk** og **Avansert** bruker inntil henholdsvis to, tre og fire tusjer per materialflate. Hvitt papir kommer i tillegg. Velg **Tusjguide**. Du kan også gå rett inn fra sidepanelet.
3. Velg en ny flate i bildet eller listen. Dyna har egne oppskrifter for stoff og kant. Det lilla omrisset markerer feltet du skal arbeide med. Prosenten gjelder den synlige delen av den valgte flaten i hele illustrasjonen, uavhengig av zoom.
4. Spar markerte høylys. Følg pilene fra lys grunnfarge mot skygge. Bruk omrisset til å finne feltet og rådet ved tusjkoden til å se hvor strøkene skal overlappe. Blender 0 er fargeløs og kan flytte blekk. Bruk det hvite papiret til høylys.
5. **Alle tusjer** viser en forenklet fargefordeling i hele motivet. **3D** viser lys og materialer. **Trinn** viser arbeidsfeltet igjen. **Til atelieret** eller Esc går tilbake. Guiden bruker illustrasjonsmodus midlertidig hvis du hadde slått den av.
6. Juster **Tusjgrense** fra 3 til 72 for hele bildet. En lav grense gjør at flere flater deler tusj, og noen trinn kan gå sammen. Åpne listen under glidebryteren for å finne tusjene. Begrensningen og objektvalgene lagres lokalt. Bruk Angre for å gå tilbake.
7. Velg **Tusjlag** (**Lag** på smal skjerm). Trykk direkte i motivet for å finne trinnet for akkurat det stedet. Bruk **Til trinn** og pilene for å bygge opp den valgte flaten. Resten av motivet forblir ferdig. **Overlapp** viser med lilla omriss hvor to tusjer legges over hverandre. Knappen vises bare hvis trinnet inneholder slike områder. **Ferdig** viser hele resultatet.
8. **Last ned arbeidsark** gir en lokal HTML-fil med det ferdige motivet, en øvelse for valgt flate, tusjliste med avkryssing og rekkefølge for hver flate. Åpne filen i en nettleser og skriv ut med Ctrl+P eller Cmd+P. Skriv ut side 2 for bare øvelsen. Arket inneholder et bilde av motivet og navn fra modellen. GLB-filen følger ikke med. Last ned på nytt etter endringer.

### Prøv på dyna

Velg Skumring, Dyne • Fluffy og Bomull i V10 med standardfarger, Klassisk og 18 tusjer. I dette eksemplet går du fra BGY15 til BGY24. I skyggen legger du først BGY24 tynt og deretter B115 lett over. Prøv på en papirbit før du fyller ut tegningen. Sammenlign **Overlapp** i trinn 2 og 3. Bytter du lys, farger, materialer eller tusjgrense, kan koder og råd endre seg.

| Innstilling | Hva den gjør |
|---|---|
| Maks lag | 1 holder feltene atskilt. 2 er standard og tillater blanding. 3 kan gi et ekstra strøk med den lyse tusjen i overgangen. Antallet gjelder ett sted på papiret. |
| Vått i vått | Standard. Gir en bredere overgang mellom nabofarger. |
| La tørke | Gir en smalere overgang som kan bli mørkere der strøkene møtes. |
| Mykhet | Begynner på 80 %. Velg 0 % for å slå av blanding. |

Disse innstillingene gjelder hele motivet og lagres lokalt. **Angre** gjenoppretter forrige valg. Flater med en skarp refleks får smalere overganger. Stor fargeforskjell eller svart gir et mer forsiktig råd. Når du kommer tilbake fra atelieret etter et lysbytte, finner guiden igjen forrige flate så lenge du ikke har valgt et annet objekt eller byttet modell.

### Hva fargene betyr

Den store koden er den nye, og «Eldre kode» svarer til eldre hetter. Kildene er [Ohuhus kodeoversikt](https://ohuhu.com/pages/color-codes-index), [fargekartet for Honolulu 72 Basic V3](https://cdn.shopify.com/s/files/1/0555/4212/0735/files/Honolulu_B_72_Basic_V3.jpg?v=1788766925) og [etikettene for 72-settet](https://cdn.shopify.com/s/files/1/0555/4212/0735/files/Honolulu72-Digital-Stickers-US.pdf?v=1752119247). For to avkortede koder i bildet brukes de fullstendige kodene [YR112](https://eu.ohuhu.com/products/ohuhu-honolulu-yr3-individual-marker-brush-chisel) og [YR515](https://ohuhu.com/products/ohuhu-honolulu-yr5-individual-marker-brush-chisel).

Fargene er digitale anslag fra produsentens fargefelt. Prøv tusjene på samme papir som illustrasjonen. Tusjlag simulerer hvordan transparente farger demper lys, med forenklede valg for tørking og overlapp. Modellen er ikke kalibrert mot fysisk blekk, en bestemt papirtype eller tørketider i sekunder. Svært mørkt lys og få tilgjengelige tusjer kan gi store fargeavvik. Små detaljer kan forsvinne i forenklingen. En feiljustert originalstrek kan ligge utenfor feltet i modellen.
