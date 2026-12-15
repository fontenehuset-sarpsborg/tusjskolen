# Sovekrok V6 – kildeundersøkelse

Undersøkt 15. desember 2026: `Sovekrok_v6.html` fra brukerens Library (11 548 581 bytes).

## Faktisk innhold
- Enkel HTML/JS-sammenligningsvisning, `<canvas width="2048" height="1941">`.
- 13 PNG-bilder og ett WebP-bilde lagret som `data:image/png;base64` i ett stort JavaScript-array (13 Blender-utsnitt + ett strektegningslag).
- 13 navngitte visninger: Åpen dør, Dag, Direkte, Indirekte, Fluffy, Klassisk, Veske, Fra siden, Kanin, Nattbord, Rom, Vegglampe og Gardin.
- Bildene har ulike oppløsninger: 512, 655, 819, 860 og 2048 bredde. Canvas-størrelsen er ikke faktisk bildekvalitet.
- Originalens HTML viser gjengitte bilder og kan legge strektegningen over visning 0–5 med justerbar opasitet. Den inneholder verken en innebygd GLB, geometri, UV, objekt-ID-er eller egne utklippsmasker.

## Konsekvens for appen
V0.1 kan ikke korrekt gjøre Blender-scenen klikkbar bare ved å importere denne HTML-filen. Vi må eksportere GLB med korrekt kamerakorr­espondanse (helst glTF 2.0), samt bevare originalt streklag og eventuelle id-masker.

## Integrasjonsrekkefølge
1. Vis faktiske V6-rendere som *referansebilder* (ikke som dynamisk render).
2. GLB, material-ID/objekt-ID og kameradata fra 3D-samtalen eksporteres til `public/models/`.
3. Bekreft samme utsnitt og manuell objekttesting mot originalstreken.
4. Bytt fra statiske forhåndsvisninger til dynamiske beregninger, og implementer kalibrert tusjmotor separat.

**Viktig:** Ingen av de 14 bildefilene er ennå lastet opp i repoet. Det ligger bare en midlertidig SVG i appen; den må ikke omtales som V6.
