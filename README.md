# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status

V0.7 har Tusjmotor 3.0 for Ohuhu Honolulu 72 Basic med nye og eldre koder. Velg **Fargeprøver** for å måle ekte tusjprøver fra et bilde uten å åpne en modell. Start med side 4 i prøvearket for dyna i V10. [Slik kalibrerer du på eget papir](docs/ILLUSTRASJON.md#fargeprøver-på-eget-papir).

[Åpne Tusjskolen](https://fontenehuset-sarpsborg.github.io/tusjskolen/). Nyeste publiserte soverom åpnes automatisk. Du ser versjonen under motivet. **Åpne GLB** er valgfritt for egne utkast. Se [modellbytte og publisering](docs/BLENDER_IMPORT.md).

Velg **[Kast terningen](docs/ILLUSTRASJON.md#kast-terningen)** for å sette sammen en ny fargekombinasjon fra Ohuhu Honolulu 72. Finner du en dyne du liker, kan du låse den og la resten av rommet få nye farger som passer til. Bruk låsen ved siden av terningen for å beholde lyset. Velg **Tusjguide → Tusjlag**. Trykk på en farge i motivet for å se hvilke tusjer du kan prøve og hvor de møtes. Last ned et arbeidsark med en øvelse for valgt flate. Se [brukerveiledningen](docs/ILLUSTRASJON.md) for innstillinger og begrensninger.

## Lokal utvikling
```bash
npm install
npm run dev
```
Åpne adressen Vite oppgir (normalt http://localhost:5173).

## Teknologi
- React + TypeScript + Vite
- Three.js/WebGL for levende GLB og en SVG-skisse ved lastefeil
- Tusjforslag, fotomåling, papirprofiler og utskriftsark beregnes lokalt. Fargene er relative anslag fra bildet.
- Supabase: valgfri synkronisering av brukerdata. Ikke konfigurert.

Dette repositoryet er offentlig: **legg aldri inn service-role keys, databasepassord eller andre hemmeligheter i kode**. Bruk miljøvariabler lokalt og egnede hosting-secrets.

Se `docs/DECISIONS.md`, `docs/ARCHITECTURE.md` og `docs/BLENDER_IMPORT.md`.

Se [arbeidsflyten for forbedringsrunder](AGENTS.md) og [tester og funn](docs/FORBEDRINGER.md).
