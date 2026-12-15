# Tusjskolen

Interaktiv fargeleggingsskole for alkoholbaserte tusjer, med original strektegning, Blender-basert geometri, materialbibliotek, dynamisk lys og reproducerbare tusjoppskrifter.

## Status
V0.1: Grunnleggende arbeidsflate og prosjektstruktur. Blender V6 og den fysisk baserte tusjmotoren er **ikke** integrert ennå.

## Lokal utvikling
```bash
npm install
npm run dev
```
Åpne adressen Vite oppgir (normalt http://localhost:5173).

## Teknologi
- React + TypeScript + Vite
- HTML Canvas som midlertidig scenevisning
- Senere: Three.js, GLB, fysisk lysberegning og tusjmotor
- Supabase: valgfri synkronisering av brukerdata. Ikke konfigurert.

Dette repositoryet er offentlig: **legg aldri inn service-role keys, databasepassord eller andre hemmeligheter i kode**. Bruk miljøvariabler lokalt og egnede hosting-secrets.

Se `docs/DECISIONS.md` og `docs/ARCHITECTURE.md`.
