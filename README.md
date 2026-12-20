# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status

V0.7 har Tusjmotor 3.0 for Ohuhu Honolulu 72 Basic med nye og eldre koder. Velg **Fargeprøver** for å måle ekte tusjprøver fra et bilde uten å åpne en modell. Start med side 4 i prøvearket for dyna i V10. [Slik kalibrerer du på eget papir](docs/ILLUSTRASJON.md#fargeprøver-på-eget-papir).

[Åpne Tusjskolen](https://fontenehuset-sarpsborg.github.io/tusjskolen/). Nyeste publiserte soverom åpnes automatisk. Du ser versjonen under motivet. **Filer → Åpne GLB** er valgfritt for egne utkast. Se [modellbytte og publisering](docs/BLENDER_IMPORT.md).

Trykk **[Kast terningen](docs/ILLUSTRASJON.md#kast-terningen)** for nye farger og lys. Omtrent hvert fjerde kast blir en øvelse med én eller to tusjer. Har du lagret egne valg, får du standardoppsettet med **Valg → Standard → Ferdig**. Lås favorittfargen på dyna og kast igjen. Sammenlign med **Angre**, **Gjør om** og **Gråtoner**.

Velg **Se tutorial**. Prøv **Lag på lag** eller **Nærmeste farge** med frie farger. Trykk i motivet for å finne et trinn. Velg **Last ned én øvelse** for å få originalstreken og trinnene på én A4-side. Se [brukerveiledningen](docs/ILLUSTRASJON.md) for innstillinger og begrensninger.

Prøv [White Highlight 2.0](docs/ILLUSTRASJON.md#white-highlight-20) med **Frie farger → Natt** og **Hvit tusj** på **Auto**. Velg **Se tutorial → Vis høylys** for å følge hvert strøk i nærbilde.

**Behold denne** ved terningen legger rommet i **Favoritter** i nettleseren. Under **Filer** kan du eksportere og åpne en JSON-kopi. [Se hva som blir lagret](docs/ILLUSTRASJON.md#favoritter-og-sikkerhetskopier).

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
