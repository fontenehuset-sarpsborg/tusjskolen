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

## 19. desember 2026 · andre runde fra ab9fe94

| Område | Før | Resultat |
|---|---|---|
| Modellbytte | Ved forsinket åpning av IndexedDB kunne lagringen av V7 fullføres etter V6 og erstatte den ved neste besøk. | Hver gyldige lagring og sletting får et løpenummer. Forsinkede operasjoner forkastes før transaksjonen starter. Agenten gjentok V7 → V6 → skadet fil med forsinkelse. V6 ble beholdt. |
| Oppstart | Feilimport mens den lagrede modellen ble lest ga tom skisse. | Den lagrede modellen brukes som reserve til en gyldig import eller sletting har tatt over. Ny test forsinker lesingen til etter feilen. |
| Tastatur | Enkeltobjekter krevde museklikk og objektvinduet tok ikke fokus. | Velg et Blender-navn i objektlisten. Esc lukker og returnerer fokus. Ctrl+Z eller Cmd+Z angrer. Testen sjekker fokus, enkeltvalg og angre. |
| Objektvindu | Etter flytting og fanebytte på 390 × 844 lå toppen 32 px utenfor skjermen. | Vinduet følger endringer i innholdshøyde. Etterkontroll ga topp ved 0 px og bunn ved 439 px. |
| Små skjermer | På 568 × 320 var bare 36 px satt av til innstillinger, inkludert 36 px luft. | Sidepanelet får egen plass i liggende visning. Stående visning reserverer plass til kontrollene også med større skrift. |
| 3D-treff | Ved 844 × 390 dekket zoomknappene skuffen. | Zoom ligger over arbeidsområdet. Klikk på 80 % fra venstre og 88 % fra toppen treffer Skuff i begge retninger. |

Kontrollen av V7 ved 64 og 100 % zoom traff de samme fem referanseobjektene. Dagslys ved håndkleet ga RGB (118, 89, 76) med normale skygger og (130, 106, 97) med skygger av i testmiljøet. Dette er en sammenligning av gjengivelsen, ingen fargekalibrering. V6 er referanse for eksport med kamera, V7 for eksport uten kamera.

### Neste runde

- Sammenlign ørets ytterkant mot puten ved 212 % zoom i en ny Blender-eksport. Modellens venstre øre stikker utenfor originalstreken i V7. Behold resten av strekens plassering.
- Kontroller tastaturet med skjermleser og stor skrift på fysisk mobil. Test også når tastaturet på skjermen åpnes.
- Test flere faner med samtidig lagring. Versjonskontrollen i denne runden gjelder én åpen app.
