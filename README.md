# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status

V0.7 har Tusjmotor 3.0 for Ohuhu Honolulu 72 Basic med nye og eldre koder. Velg **Fargeprøver** for å måle ekte tusjprøver fra et bilde uten å åpne en modell. Start med side 4 i prøvearket for dyna i V10. [Slik kalibrerer du på eget papir](docs/ILLUSTRASJON.md#fargeprøver-på-eget-papir).

[Åpne Tusjskolen](https://fontenehuset-sarpsborg.github.io/tusjskolen/). Nyeste publiserte soverom åpnes automatisk. Du ser versjonen under motivet. **Filer → Åpne GLB** er valgfritt for egne utkast. Se [modellbytte og publisering](docs/BLENDER_IMPORT.md).

Vil du fargelegge på papir? Velg **[Filer → Skriv ut strektegning](docs/ILLUSTRASJON.md#skriv-ut-strektegning)**. Velg papirformat og motivbredde, og skriv ut den svarte originalstreken eller last ned en PDF. Standard er 17 cm på A4.

Velg **Vakkert**, **Kult**, **Utfordring** eller **Stemning** under **Neste kast**. Trykk **[Kast terningen](docs/ILLUSTRASJON.md#kast-terningen)** for å få det høyest vurderte av åtte forslag. Prøv å låse dyna, kaste igjen og sammenligne med **Angre**, **Gjør om** og **Gråtoner**. **Blandet** er fortsatt standard, med en øvelse omtrent hvert fjerde kast.

Prøv **[Maks fargetusjer](docs/ILLUSTRASJON.md#maks-fargetusjer)** under terningen. Sett grensen til 3 og så 20 på samme motiv. **Vis mål** viser rommet før tusjene er valgt. Åpne **i bruk** for å finne kodene fra lyst til mørkt. Fargene er anslag inntil du måler dem på ditt eget papir.

Trykk på et objekt for å lese fargenavn og lyshet fra 0 til 100. Åpne **Tusjguide** ved motivet. Prøv **Lag på lag** eller **Nærmeste farge** med frie farger. Trykk i motivet for å finne et trinn. Velg **Last ned én øvelse** for å få originalstreken og trinnene på én A4-side. Se [brukerveiledningen](docs/ILLUSTRASJON.md) for innstillinger og begrensninger.

Prøv [White Highlight 2.0](docs/ILLUSTRASJON.md#white-highlight-20) med **Frie farger → Natt** og **Hvit tusj** på **Auto**. Velg **Tusjguide → Vis høylys** for å følge hvert strøk i nærbilde.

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
