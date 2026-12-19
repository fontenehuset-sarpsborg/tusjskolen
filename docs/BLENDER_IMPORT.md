# Modellbytte i Tusjskolen

## Vanlig bruk

Ved oppstart velger Tusjskolen nyeste publiserte versjon av Kaninens soverom. Du kan også velge **Åpne GLB** eller dra en GLB inn på motivet for å prøve et eget utkast. Se [brukerveiledningen](ILLUSTRASJON.md).

## Publisere en ny standard

1. Eksporter en selvstendig GLB med innebygde ressurser og det ortografiske kameraet Illustrasjon. Prøv filen lokalt. Sjekk kamerautsnitt, originalstrek, objektvalg, lys, tusjguide og navnene som knytter lagrede farger til objekter.
2. Avklar at hele eksporten kan lastes ned offentlig, også skjulte flater og metadata. V10 er godkjent. Behold Blender-kilder og utkast utenfor Git.
3. Legg bare godkjent eksport i `published-models/` med navnet `Sovekrok_vN.glb`, der N er et stigende heltall uten innledende null. Legg kun denne filen til med `git add -f -- published-models/Sovekrok_vN.glb` etter at N er erstattet med riktig nummer. Alle andre GLB-filer forblir ignorert.
4. Kjør `npm run check` og [nettlesertestene](FORBEDRINGER.md). Vite velger høyeste versjonsnummer og lager nytt filnavn når innholdet endres. GitHub Pages publiserer bare denne versjonen av modellen. Tidligere utgaver kan fortsatt være tilgjengelige i det offentlige repoet.
5. Når publiseringen er ferdig, kontroller **Standard · VN** i en ny nettleserøkt og sjekk bytte med lokal modell. Rull tilbake en feil utgivelse ved å reversere endringen i modellmappen og publisere på nytt.

## Historiske målinger fra V6

Brukerens arbeidsfiler: `Sovekrok_v6 (3).glb` (15 767 348 byte) og `Sovekrok_v6 (1).blend` (6,3 MB, Blender intern kompresjon).

GLB-data verifisert direkte fra JSON-header:
- 127 noder, 123 mesh, 24 materialer, ett ortografisk kamera.
- Eksportkameraets node heter `Illustrasjon`.
- Kameraets `xmag = 3.657145` og `ymag = 3.466073`.
- Omtrent 2,6 millioner mesh-indekser (ca. 868 000 trekanter). Begrens skyggeoppløsning for svakere enheter.
- 24 glTF/PBR-materialer med navn som Kalk, Silke, Messing, Fløyel, Bomull, Lin, Eik, Pels og Keramikk.
- Ingen tekstur- eller bildefiler i denne GLB; materialenes grunnfarger, metallverdi og ruhet er med.
- Ingen eksporterte lyskilder. Appen plasserer lys ut fra navn og posisjoner i modellen.

## Avgrensninger
- Kamera og geometri er ekte GLB; lysberegningen er en rask Three.js-forhåndsvisning og ikke en fysisk Blender-match.
- Streken ligger over geometrien. Se [kalibrering](ILLUSTRASJON.md) ved avvik.
- Forskjellige Blender-materialer kan ha andre shader-effekter enn glTF-materialene som støttes av GLTFLoader.
- Ikke bruk dette som bevis på at omfanget/UV, fargekalibreringen eller lysretningene er endelig korrekte.
