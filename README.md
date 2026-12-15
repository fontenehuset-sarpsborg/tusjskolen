# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status
V0.2: Grunnleggende arbeidsflate og støtte for å åpne og bruke **ekte GLB-modell** fra Blender lokalt i nettleseren. Nettvisningen bruker Three.js med modellens kamera, mesh og eksporterte PBR-materialer. Fysisk korrekt lys, originalstrek-tilpasning og tusjmotor er **ikke** implementert.

## Lokal utvikling
```bash
npm install
npm run dev
```
Åpne adressen Vite oppgir (normalt http://localhost:5173).

## Teknologi
- React + TypeScript + Vite
- Three.js/WebGL for levende GLB og et midlertidig SVG-bilde før modellen åpnes
- Senere: Three.js, GLB, fysisk lysberegning og tusjmotor
- Supabase: valgfri synkronisering av brukerdata. Ikke konfigurert.

Dette repositoryet er offentlig: **legg aldri inn service-role keys, databasepassord eller andre hemmeligheter i kode**. Bruk miljøvariabler lokalt og egnede hosting-secrets.

Se `docs/DECISIONS.md`, `docs/ARCHITECTURE.md` og `docs/BLENDER_IMPORT.md`.
