# Arkitektur

## Første iterasjon
- React/TypeScript/Vite: arbeidsflate og kontroller.
- SceneSettings: én kilde for objektparametere og låser.
- LocalStorage: automatisk lokal lagring, uten konto.
- Midlertidig SVG-komposisjon: kan brukes til UI-testing, skal erstattes av Sovekrok V6 uten å binde kontrollene til SVG-koden.

## Planlagte motorer
- THREE/GLB geometri, stabil navngivning av objekter, kamerakalibrering.
- Original strek + geometrisk korrespondanse, separate material-ID-masker og skyggeinformasjon.
- Rask forhåndsvisning; progres­siv kvalitetsgjengivelse ved behov.
- Optisk/empirisk tusjmodell og invers oppskriftsoptimalisering, med fysiske tester.
- Supabase Auth og brukerlagring med RLS; ingen servicetilgang eller hemmelige nøkler i nettleser.

## Neste avklaringer
1. Finn og kartlegg kildefilene til V6 (HTML, GLB, linjeart, masker, markørkalibrering).
2. Erstatt demo-SVG med korrekt projisert V6, test objektvalg og lysretninger.
3. Kartlegg datastruktur for lagringssynkronisering, uten å påvirke andre Supabase-prosjekter.
