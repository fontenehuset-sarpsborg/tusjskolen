# Forbedringslogg

## Kjør en runde

Be om «Kjør en forbedringsrunde på Tusjskolen». [Arbeidsflyten](../AGENTS.md) fordeler kontrollene. Agentene arbeider i en aktiv utviklingsøkt. GitHub Actions kjører de faste testene ved pull request og publisering, uten å sende modellen til GitHub.

Med Node 22.18+ og Python 3.11+ i et virtuelt miljø, kjør fra rotmappen

```sh
npm ci
npm run check
python -m pip install playwright==1.56.0
python -m playwright install chromium
python scripts/review.py
python scripts/review.py --glb ../Sovekrok_v7.glb --shots ../bilder-lokalt
```

Bruk eventuelt miljøvariabelen CHROMIUM for en installert nettleser. Den korte testen sjekker oppstart, skjermbredder og angre. Den fulle testen trenger V7 på lokal disk. Den bruker en separat nettleserprofil og ødelegger ingen brukerdata. Se over skjermbildene. En bestått test avgjør ikke om lys eller geometri ser naturlig ut.

Etter publisering kan samme bygg og nettsted sammenlignes med

```sh
bash scripts/verify-pages.sh
python scripts/review.py --live --glb ../Sovekrok_v7.glb --shots ../bilder-pages
```

## 19. desember 2026 · første runde fra daf7cbf

| Område | Før | Endring og kontroll |
|---|---|---|
| Lokal lagring | En avkortet GLB med fire byte erstattet V7 | Lagre først når modellen er lest og har mesh. Åpne ødelagt fil, last siden på nytt og klikk på Hode. |
| Låser | Terning på Hode ignorerte låst Kanin | Respekter både kategori- og egenskapslåser. Test manuell farge og terning separat. |
| Angre | Ett drag fra 65 til 21 angret til 27 | Ett sammenhengende drag skal angres til 65. |
| Mobil | Ved justering av Dybde lå motivet helt utenfor skjermen | Eget rulleområde for kontrollene. Ved 390 × 844 er motivet synlig fra y 97 til 455. |
| Objektvindu | Ved 1440 × 900 kunne nedre kant havne på y 1283 | Bruk hele vinduets høyde ved flytting. Nedre kant stopper på y 900. Kontroller også liggende mobil. |
| Kamera | Nytt navn på vindussprossen kunne utløse reservekamera | Kjenn igjen fire kjennemerker. Test navnesuffiks, flytting og ensartet skala på 0,01. Importert kamera prioriteres. |
| Lys og geometri | Vindusveggen slapp gjennom skyggekastende lys. Hjelpeformen var avhengig av Cube.005 | Vindusveggen kan kaste skygge. Knytt skjuling av Icosphere til soverommet og dynegruppen. |

### Neste runde

- Test raske bytter mellom to gyldige modeller og en ødelagt fil under treg lagring.
- Prøv tastaturnavigering og større skrift på fysisk mobil. Se særlig på objektvinduets høyde ved fanebytte.
- Kontroller ny Blender-eksport med eget Illustrasjon-kamera. Sammenlign strek ved pute, gavl og gardin. Verifiser skyggekanten på håndkleet med samme lys og kameravinkel.

Ved neste runde legges nye målinger til med dato og startrevisjon. Behold tidligere resultater så tilbakefall blir synlige.
