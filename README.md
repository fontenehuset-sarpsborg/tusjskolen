# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status
V0.5 lager en tusjguide fra den belyste, lokale Blender-modellen. Velg **Åpne GLB** og deretter **Tusjguide**. Fargekartet bruker Ohuhu Honolulu 72 Basic med nye og eldre koder. Se [brukerveiledningen](docs/ILLUSTRASJON.md) for kalibrering og begrensninger.

## Lokal utvikling
```bash
npm install
npm run dev
```
Åpne adressen Vite oppgir (normalt http://localhost:5173).

## Teknologi
- React + TypeScript + Vite
- Three.js/WebGL for levende GLB og et midlertidig SVG-bilde før modellen åpnes
- Tusjforslag, trinnvis markering og utskriftsark beregnes lokalt. Fysisk kalibrering av blekk og papir gjenstår.
- Supabase: valgfri synkronisering av brukerdata. Ikke konfigurert.

Dette repositoryet er offentlig: **legg aldri inn service-role keys, databasepassord eller andre hemmeligheter i kode**. Bruk miljøvariabler lokalt og egnede hosting-secrets.

Se `docs/DECISIONS.md`, `docs/ARCHITECTURE.md` og `docs/BLENDER_IMPORT.md`.

Se [arbeidsflyten for forbedringsrunder](AGENTS.md) og [tester og funn](docs/FORBEDRINGER.md).
