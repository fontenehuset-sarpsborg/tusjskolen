# Importere levende Blender-scene i Tusjskolen V0.2

## Hva er undersøkt?
Brukerens arbeidsfiler: `Sovekrok_v6 (3).glb` (15 767 348 byte) og `Sovekrok_v6 (1).blend` (6,3 MB, Blender intern kompresjon).

GLB-data verifisert direkte fra JSON-header:
- 127 noder, 123 mesh, 24 materialer, ett ortografisk kamera.
- Eksportkameraets node heter `Illustrasjon`.
- Kameraets `xmag = 3.657145` og `ymag = 3.466073`.
- Omtrent 2,6 millioner mesh-indekser (ca. 868 000 trekanter). Begrens skyggeoppløsning for svakere enheter.
- 24 glTF/PBR-materialer med navn som Kalk, Silke, Messing, Fløyel, Bomull, Lin, Eik, Pels og Keramikk.
- Ingen tekstur- eller bildefiler i denne GLB; materialenes grunnfarger, metallverdi og ruhet er med.
- Ingen eksporterte lyskilder. Den første nettvisningen bruker midlertidig omgivelseslys + retningslys.

## Bruk
1. Åpne Tusjskolen i nettleseren.
2. Trykk **Åpne GLB** øverst og velg den eksporterte Blender-filen, eller dra GLB inn på arbeidsflaten.
3. Modellen lagres bare lokalt i nettleserens IndexedDB. Den blir forsøkt hentet automatisk ved neste besøk.
4. Klikk på enkelte mesh for å åpne fargevinduet. Fargeendringen er en *forhåndsvisning i 3D*, ikke en kalibrert tusjoppskrift.
5. Når Blender-modellen oppdateres, åpner du ny GLB på samme måte; den erstatter din lokale versjon. Ingen kodelasting nødvendig.

## Avgrensninger
- Kamera og geometri er ekte GLB; lysberegningen er en rask Three.js-forhåndsvisning og ikke en fysisk Blender-match.
- Objektmasker, original strektegning og geometrisk korrespondanse er **ikke** ferdige.
- Forskjellige Blender-materialer kan ha andre shader-effekter enn glTF-materialene som støttes av GLTFLoader.
- Ikke bruk dette som bevis på at omfanget/UV, fargekalibreringen eller lysretningene er endelig korrekte.
- GLB er en arbeidsfil, og skal byttes ut etter neste modelleringsrunde.
- Den opprinnelige GLB er ikke lagt i GitHub: bruker laster den som fil i nettleseren, og nettleseren husker den lokalt. Dette er en bevisst mellomløsning slik at nye modeller kan prøves uten Git-commits.
