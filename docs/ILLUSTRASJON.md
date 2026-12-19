# Kaninens soverom i V0.3

Velg **Åpne GLB** og bruk en selvstendig Blender-eksport med innebygde ressurser. Uten modell ser du den eldre SVG-skissen. V6-bilder åpner en separat, statisk referanse. GLB-en lagres i IndexedDB i denne nettleseren. **Oppdater GLB** erstatter den. **Fjern lokal modell** beholder farger og innstillinger i localStorage.

## Kamera og strek

Bruk et ortografisk kamera med nodenavn «Illustrasjon». Ellers brukes første ortografiske kamera, deretter et beregnet reservekamera. Behold kamerautsnitt og navn ved ny eksport. Appen bruker originalnavn, også når glTF deler et objekt i flere materialgrupper.

Illustrasjonsmodus skjuler Himling, Dørvegg, Frontvegg og dørdelene foran motivet. Bakvegg og Vindusvegg beholdes. Slå av modusen for å se rått utsnitt uten strek. Rull eller bruk − og +. Trykk på prosenttallet for å tilpasse utsnittet.

Originalstrek styrer synlighet fra 0 til 100 %. **Kalibrer strek** viser rutenett og rosa originalstrek. Start ved sløyfen og sammenlign så vinduskarm og lampefot. X og Y angir prosent av kameraets bredde og høyde. Skala endrer begge akser likt rundt midten. Avslutt med **Ferdig med kalibrering**. Justeringer lagres fortløpende. Nullstill strek gjenoppretter V6-verdiene. Lokale formavvik må korrigeres i Blender.

## Lys

Velg en stemning før finjustering. Ny stemning erstatter brytere, temperaturer og intensiteter. Under **Lyskilder og skygger** velger du kilden med navnet og slår den av eller på med avkryssingen. Ekstralys kan flyttes sideveis og i dybden. Lysstyrke styrer eksponering. Løft mørke partier tilfører mykt fylllys.

Bare vinduslyset kaster dynamiske skygger. Normal bruker 1024 × 1024, Høy bruker 2048 × 2048. Velg Av på trege enheter. Temperaturer og lampelys er kunstneriske tilnærminger. Lys kan gå gjennom gjenstander.

## Redigering

Klikk i tegningen, velg **Kun dette objektet** eller **Alle** i kategorien. En manuell kategoriendring erstatter også individuelle valg for egenskapen. Låser gjelder terningkast. Bruk hengelåsen øverst for hele objektet. Dra i tittelen for å flytte vinduet eller lukk med ×. Angre henter tidligere innstillinger i denne økten, opptil 40 endringer. Modeller inngår ikke i angreloggen.

Materialer bruker glTF som utgangspunkt. Bomull, fløyel, tre, messing, keramikk, pels og tekstilskjerm varierer i glans, ruhet, metallandel eller tekstilrefleksjon. Øvrige valg deler enklere profiler. Det er ingen simulering av fibre eller tusjblanding. GLB-valget på enkeltobjektet gjenoppretter original overflate. Fargen er separat.

Behold objektnavn for å videreføre endringer. Nye navn kan knyttes til kategorier i src/scene/blenderMapping.ts. Lysriggen finner Vindussprosse, Lampeskjerm, Vegglampeskjerm og Hode ved navn. Kontroller lys og kalibrering ved større endringer av modell eller kamera.

## Sovekrok V7

V7-eksporten mangler kamera. Når appen kjenner igjen soverommet uten ortografisk kamera, bruker den posisjonen, rotasjonen og utsnittet fra Illustrasjon i V6. Et importert ortografisk kamera har fremdeles prioritet. Hvis begge dynene finnes, vises Fluffy i illustrasjonsmodus. Hjelpeformen utenfor vinduet skjules også. Trykk på prosenttallet for å gå tilbake til 100 %.

## Redigering med tastatur

Åpne **Vis objektliste** og bruk «Velg enkeltobjekt» for å finne et navngitt objekt i en kategori. De andre knappene i listen redigerer hele kategorier. Trykk Esc for å lukke objektvinduet og gå tilbake til valget. Ctrl+Z på Windows eller Cmd+Z på Mac angrer siste endring. Zoomknappene ligger over motivet.
