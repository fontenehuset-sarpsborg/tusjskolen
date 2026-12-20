# Forbedringslogg

## Kjør en runde

Be om «Kjør en forbedringsrunde på Tusjskolen». [Arbeidsflyten](../AGENTS.md) fordeler kontrollene. Agentene arbeider i en aktiv utviklingsøkt. GitHub Actions kjører de faste testene ved pull request og publisering, med den offentlig godkjente standardmodellen. Lokale importer sendes aldri til GitHub.

Med Node 22.18+ og Python 3.11+ i et virtuelt miljø, kjør fra rotmappen

```sh
npm ci
npm run check
python -m pip install playwright==1.56.0
python -m playwright install chromium
python scripts/review.py
python scripts/review.py --glb published-models/Sovekrok_v10.glb --shots ../bilder-lokalt
```

Bruk eventuelt miljøvariabelen CHROMIUM for en installert nettleser. Den korte testen sjekker automatisk modellvalg, kamera, strek, skjermbredder og angre. Den fulle testen bruker den lokale soveromsmodellen med kjente objektnavn. Bruk V10 for å gjenta siste runde. Den bruker en separat nettleserprofil og ødelegger ingen brukerdata. Se over skjermbildene. En bestått test avgjør ikke om lys eller geometri ser naturlig ut.

Etter publisering kan samme bygg og nettsted sammenlignes med

```sh
bash scripts/verify-pages.sh
python scripts/review.py --live --glb published-models/Sovekrok_v10.glb --shots ../bilder-pages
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

## Runde 3 – Blender og arbeidsflate fra 88a259a

- Årsaken til øreavviket var eksport uten Subsurf. Kameraet fantes også i Blender-kilden. En test med alle modifikatorer ga 872 942 trekanter. Den selektive eksporten beholder 121 mesh og 24 materialer med 250 134 trekanter, mot 373 552 i opprinnelig V7. Modellene forblir private.
- Ved 212 % zoom i et lerret på 726 × 688 traff (229,140) nå Hodepute og (297,10) Hodegavl. Før traff begge Kaninøre. Begge ører kan fortsatt velges. Ved 100 % traff alle seks kontrollpunktene i V8.
- Før åpnet et drag ved høy zoom objektvinduet. Kamera, klipping og strek deler nå samme forskyvning. Testen drar ved 201 %, velger Skuff og tilpasser. Chromium ble også kontrollert med simulert berøring.
- En avkortet GLB kunne avbryte kalibrering. Filhodet kontrolleres før modellbytte. Testen dekker både avkortet fil og feil i selve JSON-innholdet.
- Uendrede vindusskygger brukes på nytt. I Chromium med V7 falt antall WebGL-tegnekall ved fargeendring fra 266 til 133. Fem sammenligningsbilder var byteidentiske. Det er ingen måling av bildefrekvens.
- Neste kontroll er sløyfekanten og høyre gavl mot originalstreken, samt panorering i Safari på fysisk mobil.
- To faner kunne overskrive ulike objektvalg. Ved forsinket lagringshendelse leses siste lagrede tilstand før endringene flettes. Testet med Hode og Dyne i to Chromium-faner med og uten hendelsen, inkludert ny innlasting. Ved eksterne endringer tømmes gammel angrehistorikk. Samme felt følger siste lagring. Helt samtidige skrivinger er ikke transaksjonssikre.

## 19. desember 2026 · lys og materialer fra 0ff0e4c

Fem agentoppdrag dekket materialer, skygger, 3D, verktøy og grensesnitt. Samme private V10-eksport ble brukt gjennom hele runden. Ingen ny geometri eller kalibrering. De visuelle målingene under er fra Chromium med programvarerendering. De viser endringer i denne scenen og er ikke målinger av lysstyrke i den virkelige verden.

| Område | Utgangspunkt | Endring og kontroll |
|---|---|---|
| Lamper | I Natt med Vindu slått av var bildet identisk med og uten skygger for hver lampe. | Hver lampe har et eget skyggekart. Ved 726 × 688 piksler og både strek og kontaktskygger på 0 % ga Av → Normal synlig forskjell på 24 410 piksler med nattbordslampen og 10 609 med vegglampen. Målt i et felt med 436 248 piksler med vektet absolutt RGB-endring over 5. |
| Vindu | Lyset siktet mot sprossen. Lys over vindusveggen ga en skarp trekant på bakveggen. | Himlingen kan skjerme mot sol selv når den er skjult for kameraet. Kontroller lysvinklene 5° og 65° i Dagslys. Angre og ny innlasting gjenopprettet bildet ved 5°. Dagslys gjenopprettet 31°. |
| Dybde | På første prøve ga en fast ring av dybdeprøver synlige trinn på bakveggen. | Fordel prøvene over nabopiksler og filtrer innen samme dybde. I prøvefeltet bak kaninen gikk 95-persentilen for sprang i lyshet mellom nabopiksler fra 4,06 til 1,00. Sjekk ved 212 % zoom og etter panorering. |
| Materialer | Ved 200 % effekt på nattbordslampen ble blå og gul skjerm nesten like. Midten av blomsten delte messingen til lampefoten. | Lysgjennomgangen tar hensyn til valgt farge. I deltesten for lampeskjermen i Natt økte gjennomsnittlig absolutt forskjell mellom #6d91a4 og #f0d6a5 fra 2,2 til 40,2 per RGB-kanal i et felt på 36 × 61 piksler. Blomsten får matt overflate uten å endre lampefoten. |
| Redigering | Tidligere feil med låser og tap av lokale valg kunne berøre nye materialvalg. | Test Hode mot begge ører med individuell lås, manuell endring, kategori, terning, angre, lysbytte og skadet GLB. Farger og materialer var bevart etter ny innlasting. |
| Grensesnitt | Ved 320 × 568 kunne det være uklart hvilken avslått kilde glidebryteren styrte. Objektvinduet kunne skjule Skuff eller zoom. | Kilden og status følger kontrollene. Test ved 320, 390, 844 og 1440 px, med tastatur, flytting og fanebytte. |
| Ressurser | Lampenes seks skyggeflater per lyskilde kan bli dyre å tegne på nytt. | Skygger gjenbrukes ved fargeendring, ny eksponering og zoom. Sjekk også Av → Høy → Normal og simulert WebGL-avbrudd. I nettlesertesten ga gjenoppretting samme bilde og objektvalg. |

### Neste kontroll

Test første oppstart, høy kvalitet og langvarig bruk på fysisk iPhone og en PC med integrert grafikk. Ved 212 % zoom kan en se en tynn fold i hodegavlen bak høyre øre. Den er også synlig i startversjonen uten skygger. Undersøk gavlens flater rundt (1221, 737) i originalutsnittet ved neste Blender-runde.

## 19. desember 2026 · tusjguide fra ed438e6

Fem agentoppdrag dekket koder, fargevalg og utskrift, 3D, redigering og grensesnitt. Den private V10-modellen og Chromium med programvarerendering ble brukt til sammenligningene.

| Område | Funn og etterprøving |
|---|---|
| Farger | De nye YR112 og YR515 er avkortet i oversiktsbildet. Kontroller mot etikettene og produktnavnene. Test 72 unike kodepar, fargeløs 0, hvitt papir, rekkefølge og felles grense. |
| Materialflater | En liste gruppert på objektnavn mistet skillet mellom stoff og kant. I V10 gir kartet 99 synlige modellflater og himmelen. I 1024 × 971 dekker stoffets tre trinn til sammen 99 852 piksler og kanten 20 256. Himmelen dekker 27 348 piksler på begge sider av sprossen. |
| Lys og kamera | Sammenlign Dagslys og Skumring på himmelen. Her ga dagslys papir og skumring BV310. Ved 100 og 212 % med panorering besto 41 trykk og 19 kontroller av markeringer på tre skjermbredder. Bildet var identisk før åpning, i 3D og etter lukking. |
| Valg | Første utkast åpnet dyna fra kategorien Kanin. Nå åpner **Vis objektliste → Kanin → Teknikk → Tusjguide** største synlige flate i kategorien, Hode i V10. Direkte trykk beholder valgt materialflate. Kontroller alle tre skuffefeltene. |
| Angre og lagring | Kontroller farge, lås, terning, ny import, skadet GLB og gjenåpning. 15 bilder fra redigering var identiske med utgangspunktet. Angre fra en grense på 3 gjenopprettet både 18 og de opprinnelige kodeforslagene. |
| Mobil | Ved 390 × 844 kunne dialogen skjule gulvet i et speilvendt rektangel. Dialogen tegnes separat, og listen skjules under redigering. Test flytting og Esc ved 320, 390, 844 og 1440 px. Etter rulling til arbeidsarket skal retur gi fokus på Tusjguide øverst i sidepanelet. |

Neste kontroll bør sammenligne en fysisk prøve av grunnfarge og skygge på dyna mot forslaget ved to lysstemninger. Sjekk spesielt mørke blåtoner, tørketid og papirtype. Kontroller også gjentatt åpning, minnebruk og nedlasting i Safari på en fysisk iPhone.

## 19. desember 2026 · tusjlag fra 85baaef

Fem agentoppdrag dekket lagberegning, 3D, redigering, grensesnitt og arbeidsark. Test med privat V10, Chromium og programvarerendering. Velg Dyne • Fluffy · Bomull, Klassisk, grense 18, maks to lag, vått i vått og 80 % mykhet.

| Lys og skygger | Nabopar ved trinnskiller | Sprang i lyshet fra Alle tusjer til Tusjlag | Absolutt avvik per RGB-kanal fra 3D |
|---|---:|---:|---:|
| Skumring med Normal | 5 781 | 38,56 → 6,12 | 26,33 → 14,36 |
| Dagslys med Av | 6 099 | 39,52 → 7,22 | 12,95 → 8,62 |

Sammenlign de samme 99 852 pikslene før originalstreken i 1024 × 971. Finn vannrette og loddrette nabopar innenfor bomullsflaten som har ulik kode i det flate kartet. Beregn gjennomsnittlig absolutt forskjell i lyshet ved de samme parene i hvert bilde med vekter 0,2126, 0,7152 og 0,0722 på kanalene fra 0 til 255. RGB-avviket gjelder hele bomullsflaten. Dette måler overgangen på skjermen og likheten med den belyste modellen. Papir og blekk er ikke målt.

- I skumring var skyggen for blå. Økt tusjgrense fra 18 til 36 og 72 endret ingen av dynas koder. Et tynt lag BGY24 under B115 reduserte avviket fra 21,42 i første utkast til 14,36. I dagslys forble alle 40 738 papirpunkter i hele motivet hvite.
- En brå lyskant kunne gi råd om overlapp uten en eneste blandet piksel. Mykhet kunne påvirke ett lag selv når kontrollen var skjult. Begge tilfeller har egne tester i scripts/test-ink.mjs.
- Sjekk forrige flate ved bytte av lys og ved nytt objektvalg. Etter rulling til arbeidsarket skal trykk på samme felt vise koden igjen. 15 gjentatte trykk besto. Overlapp skal kunne brukes med 22 px tekst også ved 320 og 844 px bredde.
- Test trinn 2 og 3 i Overlapp. Kontroller at bytte av lag og angre virker uten ny avlesning fra grafikkortet. Zoom og panorering skal holde visning og treff sammen. På V10 med standardinnstillinger gir eksport fra alle tre lagvisningene samme ferdige bilde, øvelse på side 2, 18 tusjer og 100 oppskrifter på 7 A4-sider.
- Verktøytesten dekker gjenåpning, erstatning av modell, ugyldig fil, farge, materiale, kategori, lås, terning, angre og endringer fra en annen fane. Den faste nettlesertesten er utvidet i scripts/review.py.

Neste kontroll er å sammenligne B115 alene og over BGY24 på samme papir, både fuktig og tørt, under fast lys. Sjekk også minnebruk og utskrift fra Safari på fysisk iPhone.

## 19. desember 2026 · fysisk fargekalibrering fra e0e2cc6

Seks agentoppdrag dekket målemetoden, prøvearket, lagberegning, mobil, redigering og V10. Testene brukte den private GLB-filen, Chromium med programvarerendering og syntetiske kontrollbilder. Ingen av fargene i testene er målinger fra brukerens fysiske tusjer.

| Område | Funn, tiltak og etterprøving |
|---|---|
| Måling | Prøver som ligner blankt papir kan gi feil kodeverdier. Blanke felt og tydelig ujevne måleområder avvises. 72 kjente digitale farger med simulert fargestikk ble gjenfunnet innen ett kanaltrinn i enhetstesten. |
| Prøveark | Feil arknummer kunne knytte 24 farger til feil koder. Innførte optiske sidemerker og manuell bekreftelse som reserve. Test 2 → 4 → 3 → 1 og JPEG med rotasjon og perspektiv. 85 utfylte testfelt ga 72 enkeltfarger og 10 lagprøver. Alle blanke felt på utskriften ble avvist. |
| Lag | Sammenlign samme motiv med og uten profil. I Skumring med 18 tusjer endret kontrollen BGY15 → BGY24 vått (#887799) 29 976 piksler, alle i riktig overlapp på dyna. Omvendt rekkefølge og tørre lag ga ingen treff for denne prøven. Aktiv enkeltprøve kunne endre valgt mellomtone. |
| 3D | 32 treff ved 100 og 212 % med panorering. Bilde og objektnummer i 3D var uendret. Alle 40 738 papirpunkter var urørte i Dagslys uten skygger. Fire profilbytter, deaktivering og angre krevde ingen nye GPU-avlesninger. |
| Mobil | Etter gjentatt trykk kunne tusjkoden havne utenfor 320 × 568. Kortet rulles nå inn i synsfeltet. Test store bokstaver, forstørrelse, to fingre, tastatur og retur med Esc. Egen knapp går til kontroll av målingene. En gammel regel skjulte dialogens bunn når en GLB var åpen. Regelen gjelder nå bare bunnteksten i atelieret. |
| Lagring | Test angre, farge, fløyel, lås, terning, ugyldig GLB, to faner, kvotefeil og skadet profillager. 16 ugyldige profilfiler ble avvist. Egen sikkerhetskopi og nullstilling gjør gjenoppretting mulig uten å slette scenen. Bilder ble ikke sendt ut eller funnet i lagringen. |

Kjør `npm run check` og `python scripts/review.py --glb published-models/Sovekrok_v10.glb --shots ../kontroll`. Uten GLB testes også den lokale bildeavlesningen i Actions. Neste kontroll bør bruke foto av side 4 med fysiske tusjer på to papirtyper, gjentatt med samme lys og kamera. Mål spredning og vurder rådene for BGY24 og B115. Prøv utskrift og store kamerabilder i Safari på fysisk iPhone.

## 19. desember 2026 · automatisk modellvalg fra 196e915

- Første besøk viste en skisse og krevde manuell import. Nå velger bygget høyeste godkjente versjon, fra og med V10. Bekreft at en ny profil viser **Standard · V10** uten filvalg.
- Sammenlign med den samme GLB-en importert i forrige versjon. Tre agentkontroller dekket blant annet 21 pikselidentiske bilder og 32 korrekte objektvalg ved to zoomnivåer, oppgradering med lagret modell, treg import, blokkert lagring og nettfeil.
- Ved utilgjengelig standardmodell lå **Prøv igjen** nedenfor skjermen på mobil. Knappen står nå først i sidepanelet når ingen modell kan åpnes. Test ved 320 × 568, 390 × 844 og 844 × 390. Tastaturfokus skal følge knappen ved bytte mellom standard og lokal modell.
- Byggkontrollen sammenligner manifest og modell med godkjent eksport. Pages-kontrollen sammenligner begge filene byte for byte etter publisering. Neste kontroll ved en ny eksport er å åpne med eksisterende V10-innstillinger og sjekke om objektnavn, materialer og strek fortsatt stemmer.

## 19. desember 2026 · terningkast fra f18f7a3

**Utgangspunkt.** Den gamle terningen valgte blant sju materialer uansett hva objektet var. Med V10 i Chromium ga tre av tolv kast messingdyne, og tre andre ga messingkanin. Med tusjgrensen 18 og uten egen papirprofil anbefalte «Alle tusjer» svart 120 på over halve hodet i åtte kast og over halve dyna i seks.

**Fremgangsmåte.** Fem uavhengige vurderinger dekket fargeharmoni, 3D-materialer, gjennomførbarhet med tusj, arbeidsflyt på mobil og redigering med låser. Sammenlign tolv kast fra ren lagring på samme V10, ved 100 % zoom med originalstreken. For å gjenta rekkefølgen i testen ble kun knappeklikket gitt en repeterbar tallfølge. Start med 1234, oppdater n til `(Math.imul(1664525,n)+1013904223)>>>0` per trekk og returner `n/4294967296`. Appen bruker vanlig tilfeldighet.

**Endringer.** Tolv paletter, myk pels, lyse ansikter, tekstildyner og felles aksenter. Egne regler for ansiktsdetaljer, skjerm, bladverk, sømmer og beslag. Brukeren kan låse lyset. Fargeprikkene følger også individuelle låser og manuelle endringer. Den første prøveversjonen ga for mange røde sløyfer. «Tusjlag» viste at noen av de påfølgende blågrønne tonene ble nesten svarte. Siste runde lysnet disse og justerte lyset i Markjordbær.

**Kontroller.** Modellens flate-ID-er innenfor illustrasjonsutsnittet ga i snitt 12,73 % synlig metall før og 0,52 % etter, med små originale beslag bevart. Dette måler flater med metallmateriale, ikke glans. Ingen av 1 200 ekstra kast fra standardinnstillingene gjentok dynas farge direkte eller ga metall på dyna eller kaninen. Test 320 × 568, 390 × 844, 568 × 320, 844 × 390 og skrivebord. Lås lys, kast to ganger, angre tre ganger. Hele tilstanden skal stemme. Lås farge, materiale og vanskelighetsgrad hver for seg. Terningen i objektvinduet skal være deaktivert. Se `scripts/test-roll.mjs` og `scripts/review.py`.

**Neste runde.** Test med målte farger på papir, lavere tusjgrenser, låst nattlys og mettede, låste farger. Se spesielt på kontrast mellom forgrunnsplante og fotgavl i Fersken. Vurderingene gjelder digitale forslag.

## 19. desember 2026 · genererte fargekombinasjoner fra 91760be

**Utgangspunkt.** I 1 200 kast med V10 ga den forrige utgaven bare 12 ulike kombinasjoner på dyne, hodegavl, pute, gardin og bakvegg. Å låse dyna til en egendefinert farge påvirket ikke de andre valgene. I tillegg ønsket vi å beholde kontrasten mellom plante og fotgavl.

**Endring.** Terningen komponerer farger etter flatenes rolle. Den velger blant tusjene i Honolulu 72, tilpasser omgivelsene til låste flater og sammenligner med nylige kast. Sløyfa er med blant de fem prikkene. Det er fortsatt mulig å gå tilbake til et eldre rom med navngitt palett. Se [brukerveiledningen](ILLUSTRASJON.md#kast-terningen) og [arkitekturen](ARCHITECTURE.md).

**Gjenta målingen.** Bruk standardinnstillinger og den samme tallfølgen med startverdi 1234 som i forrige runde. Les de fem grunnfargene i rekkefølgen over etter hvert helkast. Tell unike rekker uten å ta med lys, materiale eller smådetaljer. Sammenlign med de 50 foregående kastene. Første 100 var ulike. I 1 200 kast fant vi 1 165 ulike rekker og ingen eksakt gjentakelse innen 50 kast. Dette er et utvalg. Antall unike kombinasjoner begrenses av tusjene og låsene. Den faste testen i `scripts/test-roll.mjs` bruker 180 kast og gjenåpner lagret tilstand mellom kastene.

**Fem gjennomganger.** Fargeharmoni, variasjon, 3D, tusjlag og brukergrensesnitt ble kontrollert separat. I første utkast lignet ni av 24 forgrunner på en tidligere i serien. Etter endringene var det to. Her regnet vi to ganger OKLab-avstanden på dyna pluss avstanden på senga og sløyfa, med en samlet grense på 0,26. Alle 24 par av dyne og seng var forskjellige. På V10 fulgte strek og klikk kamerautsnittet ved 100 og 212 % med skygger på og av. Minste målte avstand mellom blad og fotgavl økte fra 0,025 i forrige runde til 0,086 i denne.

**Feil rettet underveis.** Like tekstilvalg kunne gi tomt utvalg for tøflene. Låst hodegavl kunne binde fotgavlen ved enkeltkast. Ved låst lys dyne kunne pelsen få samme farge. Det finnes nå egne regresjonstester for disse situasjonene. 14 kast med låst rosa dyne og nattlys ga 14 ulike rom på mobil. På 480 × 320 var deler av motivet skjult bak panelet. Landskapsvisningen starter nå ved 480 piksler.

**Neste runde.** Prøv kalibrerte farger på eget papir. Vurder spesielt overgangene i mørke scener med få tusjer. Ved låst Natt og seks tusjer fikk omtrent 31 % av dyna svart 120 i ett forsøk. Enkelte brune dyner og lyse gardiner kan fortsatt gi lignende uttrykk, selv om fargekodene er forskjellige.

## 19. desember 2026 · arbeidsflate og terning fra 08224e8

**Utgangspunkt.** I V10 endret første kast med startverdi 1234 grunnfargen på 88 av 112 synlige, kategoriserte objektdeler. Det endret også 81 materialer, 73 nivåer og lysriggen. Egen silke, avansert teknikk og ekstralys forsvant ved et nytt kast. På en skjerm på 390 × 844 lå de første tusjkodene i Tusjlag under skjermkanten.

**Valgt standard.** Nye rom starter i Dagslys med Klassisk og opptil 18 tusjer. Eldre lagrede valg beholdes. Terningen starter med bare farger. Samme test ga igjen 88 fargeendringer, ingen material- eller nivåendringer og samme lys. Prøv også med egen lampe og manuelt valgt materiale. Å bytte terningvalg skal ikke ta en plass i angreloggen.

**Fem gjennomganger.** Agentene undersøkte mobil og tastatur, utforsking og sammenligning av forslag, låser og lagring, tusjguide og 3D-treff. 384 testkast dekket alle 16 kombinasjoner av avkrysninger, inkludert tomt valg i motoren. Testen av et låst objekt ved kategorikast ble gjentatt for hvert felt. I en egen serie på 400 materialkast på flater med flere gyldige valg gikk antall umiddelbare gjentakelser fra 192 til 0. Hele rommet beholder de tidligere materialvektene når materialer er valgt.

**Rettet underveis.** Ved 320 × 568 forsvant «Ferdig» utenfor synlig område. Ved 480 × 320 ble «Tusjguide» delt i tre. Valgene åpnes nå i et eget vindu, og knappene er kontrollert på nytt. En fargelås på kategorien Dyne så ulåst ut i hurtigvalget. Det vises nå en stiplet lås. Ved åpning av objektvinduet var det ingen overlapp med tegneflaten i de elleve skjermstørrelsene som ble kontrollert. Kontroll av 10 objektklikk og 32 treff i guiden ved to zoomnivåer med og uten skygger besto.

**Gjenta.** Kjør `npm run check` og `python scripts/review.py --glb published-models/Sovekrok_v10.glb --shots /tmp/tusj-bilder`. Velg «Nye farger», lås sløyfa, kast igjen og sammenlign med «Angre» og «Gjør om». Begge halvdelene og knuten skal være bevart uten å låse veska. Prøv så «Valg», bare «Lys», lukk og last på nytt. Sammenlign lagret farge, materiale og nivå før og etter «Nytt lys».

**Neste runde.** Prøv med nye brukere og en fysisk mobiltelefon. Undersøk om de finner avkrysningene og forstår forskjellen på stiplet og hel lås uten veiledning. På de minste mobilene må man fortsatt rulle i objektvinduet for å se alle fargene.

## 20. desember 2026 · kanten rundt illustrasjonen fra 729d198

**Funn.** Bak 3D-lerretet lå to lyse bakgrunner og en lys skyggeramme. I V10 ved 100 % zoom og 1440 × 900 målte den lyse kanten 19 piksler til venstre, 25 til høyre og 8 øverst. Nederst gikk originalstreken allerede nesten helt ut til kanten.

**Rettelse.** Arbeidsflaten synes nå rundt streken. Hjørnene i 3D-visningen og tusjguiden følger samme omriss målt i originalbildet. Ved 45 % zoom skjulte den første avrundingen litt av motivet i hjørnene. Radiene følger nå zoomnivået. Kamera, originalstrek, Blender-fil og utskriftsgrunnlag er uendret.

**Kontroll.** Nettlesertesten i `scripts/review.py` oppdaget den lyse bakgrunnen før retting. Sammenlign et nytt rom ved 320 × 568, 390 × 844, 568 × 320, 844 × 390, 844 × 1120, 900 × 1440 og 1440 × 900. I Chromium forsvant den lyse margen i alle sju oppsett, og tegning og strek beholdt samme størrelse og plassering. Kontroller også 87 % zoom i Tusjlag, zoom inn og flytt motivet helt til et hjørne. Tusjkart og de fire bildene i testens arbeidsark var identiske med førversjonen.

**Neste kontroll.** Prøv ytterstreken ved flere zoomnivåer i Safari på en fysisk mobil, særlig med manuelt justert strek.

## 20. desember 2026 · fra favoritt til papir, basert på 902a749

**Utgangspunkt.** Etter gjennomgangen med åtte testagenter prioriterte vi lagring, mobilvinduet, favoritter, fargeforslag og første papirøvelse. Vi brukte den godkjente V10-modellen og originalstreken i alle visuelle kontroller.

**Lagring.** Med full nettleserkvote forsvant neste kast ved omlasting. Gjenta ved å fylle lagringsplassen i en isolert testprofil. «Last ned kopi» skal gi den synlige scenen. Frigjør plass, trykk «Prøv å lagre» og last på nytt. Den nye paletten og stemningen kom tilbake. Åpne den nedlastede JSON-filen, angre og prøv en fil med manglende eller dupliserte kategorier. Ugyldig import skal la rommet stå. En egen test lagret en låst dyne i nattlys som favoritt. Gjenåpning, angre og gjør om gjenopprettet farger og låser.

**To faner og kalibrering.** Importer en lokal kopi i A og deretter i B. Ved fjerning i A ble den nyere kopien i B tidligere slettet. Den ble nå bevart, også etter omlasting. Flytt streken i en lokal modell 5 % til høyre og last siden på nytt. Standard V10 beholdt riktig strek, og «Åpne lokal modell» hentet tilbake den justerte plasseringen. En skadet bildefil ved «Bytt bilde» beholder også den forrige papirprøven og målepunktene.

**Mobil.** Etter at objektvinduet ble flyttet 237 piksler opp ved 390 × 844 og skjermen rotert, var «Ny farge» helt utenfor skjermen. Etter retting kunne vi nå både fargeknappen og «Lukk» i begge retninger. Ved 320 × 568 var første prøverad synlig uten rulling. Ved å blokkere henholdsvis 3D-modulen og originalstreken i Chromium fikk vi også kontrollert at feilmeldinger og ny innlasting virker.

**Farger.** I 20 rom med 112 deler prøvde vi fem enkeltkast per del. Før fikk 51 deler aldri en ny farge. Nå endret de 76 justerbare delene seg i alle 7 600 forsøk, uten endring på nabodeler. De øvrige 36 beholdt fargen i 3 600 forsøk, med forklaring og manuell redigering. For 12 rom i dagslys med startverdi 1234 ga tusjgrensene 3, 6, 12 og 18 henholdsvis 1, 10, 12 og 12 ulike sett før retting. Nå fikk vi 12 ulike sett på hvert nivå. Ved 12 og 18 var tusjvalgene identiske med før. Resultatet gjelder dette utvalget.

**Tusjguide.** Velg alle flatene i listen ved 201 % zoom. Antallet første trinn helt utenfor utsnittet gikk fra 72 til 0 av 100. Ved direkte retur fra atelieret var trinn og visning bevart. Underlaget får én instruksjon med markering av hele feltet. I standardrommet med grensene 18 og 3 kontrollerte vi til sammen 429 trinn. Seks utskriftsprøver av «Last ned én øvelse» ga én A4-side hver. Konturen beholdt den opprinnelige alfakanalen på 2048 × 1941 piksler. Det komplette arbeidsarket er fortsatt tilgjengelig.

**Gjenta kontrollene.** Kjør `npm run check` og `python scripts/review.py --glb published-models/Sovekrok_v10.glb --shots ../kontroll`. Tester for lagringssvikt, JSON, favoritter, rotasjon, omriss ved zoom og utskriftsgrunnlag inngår. Kontroller deretter `bash scripts/verify-pages.sh` og bruk `--live` i nettlesertesten.

**Neste kontroll.** Prøv fysisk telefon og utskrift med ekte tusjer. Undersøk mørke partier i Natt med tre tusjer og avvik i pastellfarger. Skuffefronten og blomsten deler fortsatt objekt når man fargelegger i atelieret. Vurder eget valg for hver materialflate.

## 20. desember 2026 · skygger, dørlys og tusjpreg fra 611af99

Seks agenter undersøkte lysriggen, referansene, tusjstrøk, stilvalg, tusjguiden og verktøyene. Alle bilder og målinger kom fra V10 med originalstrek. Referansebildene er inspirasjon og inngår ikke i prosjektfilene.

**Kastskygger.** Velg 3D og Dagslys, sett kontaktskygger til 0 og sammenlign Skygger av med Normal. I et Chromium-vindu på 1190 × 716 målte vi andelen piksler som ble minst 25 av 255 lyshetstrinn mørkere. Utsnittet var illustrasjonen uten de ytterste 35 pikslene på hver side og 20 øverst og nederst. I denne prøven gikk andelen fra 0,7 % til 18,9 %. Vinduet har nå en egen skygge for det brede lyset. Se etter formen av vegglampen på veggen og skyggen fra skaftet på nattbordet om natten.

**Dør.** Velg Dør på gløtt. Ved 48 % skal det varme lyset nå kinnet, høyre del av dynen og tøflene. Ved 0 % forsvinner det. Et eget kamera ser inn i rommet gjennom døråpningen. Et lagret dybdekart stopper lyset mot modellen. Den første prøven ga striper på gulv og dyne. Forskyvning etter dybdehelning og filtrering av sammenligninger dempet stripene. Kjennemerker og skala testes ved å flytte modellen, endre størrelse og zoome. Blink mellom 100 % og 201 % zoom. Sammenlign lys og originalstrek og klikk på hodet ved begge utsnitt.

**Fargestil.** Tusj er standard. Blåtime samler skyggene i blåtoner. 3D beholder glans og opprinnelig materialrespons med den nye lysriggen. Etter fem strøkprøver valgte vi korte merker på tekstil, overlappende strøk og spredte lyspunkter i vinduet. På mobil tar Stil og lys deg til dørkontrollen. Testene omfattet blant annet 320 × 568, 390 × 844, 568 × 320, 844 × 390 og 1440 × 900 i Chromium.

**På papir.** Med like lyse blå og gule prøver på samme flate kunne guiden foreslå én grønn tusj. Vi skiller nå også mellom varmt og kaldt i slike felt og gir små, varme lyskilder større vekt i kjølige rom med få tusjer. I tre V10-prøver med Tusj og Dør på gløtt, Blåtime og Dør på gløtt samt Tusj og Natt beholdt alle 48 kombinasjoner med 3–18 tusjer både varme og kalde farger. Lyse stjerner markeres som papir. Resultatene er digitale anslag.

**Gjenta.** Kjør kontrollene øverst i loggen. Nettlesertesten måler lysendring i bildet ved tre åpninger og sammenligner stilene. Den sjekker også at en endret åpning alene oppdaterer tusjkartet, at en JSON-eksport er riktig, at endringer kan angres og at kontrollene er synlige på mobil. Neste steg er fysisk utskrift og prøver med tre og seks tusjer, en måling av mobilrespons med Høy og kontroll av dørplassering når et nytt GLB-utkast kommer.

**Etterkontroll av d7eeddd på små skjermer.** GitHubs nettleser viste bare 57 % av glidebryteren etter trykk på Stil og lys. Når verktøylinjen gikk over to rader, hadde panelet 142 piksler til rådighet. Dette kunne gjentas ved 320 × 521. Panelet krever nå 138 piksler og viser hele glidebryteren og alle ni knapper i de testede størrelsene. Nettlesertesten kontrollerer både øverste og nederste rad ved 320 × 521, 320 × 568 og 390 × 844.

## 20. desember 2026 · lysvariasjon og øvelser fra 8f04493

**Gjenta utgangspunktet.** Åpne V10 i en tom nettleserprofil og kast flere ganger. Tidligere beholdt standardkastet samme dagslys. Det var vanskelig å skille bildene ved bare å se på lyse og mørke partier. Prøv nå Standard, så Bare farger, og sammenlign. Lås dyna og kontroller grunnfargen etter et kast og etter Angre. Låste grunnfarger kan se annerledes ut i annet lys.

**Lys og kast.** Terningen varierer lys og farger. Brukeren kan låse typen lysoppsett for videre øving. Materiale og nivå krever egne valg. I 1 000 simulerte kast med fast startverdi fikk vi 185 myke lys, 227 slagskygger, 209 hovedlys, 187 med to lys og 192 med tre lys. 81 kast brukte én tusj og 172 brukte to. Den automatiske blandingen la alltid et fritt kast mellom øvelsene. Et eget utvalg av tusjer med ulik digital lyshet og en historikk på fire øvelser reduserer gjentakelser.

**Lesbarhet.** To uavhengige gjennomganger i farger og gråtoner pekte på de samme tre vanskelige bildene blant 36 kast. Lyse gjenstander i skygge havnet i samme lag som mørkere stoff. Vi lot grunnfargens lyshet få mer vekt i skyggen og åpnet de mørke mellomtonene i vinduslys. Lastet inn de samme rommene igjen med JSON. Avstanden i median lyshet mellom målefelt på hode og sløyfe gikk fra null til 23,5 på R28 og G315, og til 8,4 på begge BV29-bildene (OKLab L × 100). Det er fortsatt liten avstand i de mørkeste blå bildene. Gråtoner kontrollerer lyshet, ikke individuell fargeoppfattelse.

**Læring.** Se tutorial skiller mellom nærmeste farge på en flate og en oppskrift med overlapp. Test med den oransje vasen i V10. I samme utsnitt skal rådet endre seg med lyset, og Til atelieret skal hente frem rommet og utsnittet ditt. Prøv én og to tusjer på dyna. Åpne Finn fram og sammenlign antall koder med øvelsen og med utskriften. Hvit Posca er et eget siste trinn ved utvalgte reflekser i frie bilder. Øvelser med én og to tusjer bruker bare papir til hvitt.

**Kontroll.** Kjør kommandoene øverst. Nettlesertesten kontrollerer standardkast, gråtoner, begge tusjbudsjetter, metodebytte, lysbytte og retur fra eksemplet. Test lukkeknappen på varselet om ugyldig import, siden en gyldig import kan bruke mer tid på å tegne rommet enn meldingen står fremme. Kontroller fortsatt at gyldig import blir lest inn og kan angres.

**Neste prøve.** Sammenlign en tørr fargestripe i tre lag med guiden på brukerens eget papir. Kontroller særlig de mørkeste tusjene og en varm og en kjølig farge lagt over hverandre. Test deretter med en fysisk mobil i dagslys. Lysstyrke, skjerm og papir kan endre hvor godt feltene skilles.

## 20. desember 2026 · White Highlight 2.0 fra edf04ba

**Utgangspunkt.** V10 med tydelig rettet lys ga en rekke små, løsrevne hvite felt. Sammenlign samme JSON med Hvit tusj på Auto og Av. Se spesielt etter refleks på matte dyner, hakk langs kanten og strøk gjennom svart strek.

**Tiltak.** Finn korte buer langs den kalibrerte originalstreken og synlige objektgrenser. Vektlegg direkte lys etter skygger, kontrast og overflate. Legg strøkene over samme fargegrunnlag i atelieret, begge veiledningene og arbeidsarket. Vis bevegelsen med retning, lengde og avspilling. Hvis originalstreken mangler, venter appen med høylys til bildet er lastet.

**Etterprøving.** Fire lagrede V10-scener ga til sammen 12 automatiske strøk. Ingen av de 12 traff mørk originalstrek ved tersklene 10 % dekning for pennen og 50 % for streken. Kontrollerte også zoom, forskjøvet strek, materiale, lampe av og på og begge bredder. Første forsøk endret tusjlag utenfor strøkene. Etter retting var de uendret med begge metoder i den testede dørscenen med 18 tusjer. På små skjermer ble avspillingen kortet ned i høyden for å vise neste-knappen sammen med strøket.

**Gjenta.** Kjør kontrollene øverst. Nettlesertesten velger Natt, bytter bredde, spiller av et strøk, slår av hvitt og angrer. Prøv også én og to tusjer, en eldre favoritt, manglende originalstrek og gjenlasting. Sammenlign Auto med På. Kontroller at markeringene ligger i ro ved zoom og at objektet kan velges gjennom dem.

**Neste prøve.** Skriv ut motivet i 17 cm bredde og prøv begge pennene på tørt blekk. Sjekk om den korteste buen kan tegnes med en 0,7 mm spiss, og sammenlign resultatet med guiden på en fysisk mobil.

## 20. desember 2026 · Kreativ terning fra e55f789

**Utgangspunkt og tiltak**

På V10 kunne samme blanding gi et rolig rom, en skarp slagskygge eller en øvelse. Nå kan en velge **Vakkert**, **Kult**, **Utfordring** eller **Stemning**. **Blandet** beholder den gamle fordelingen. Se [Kast terningen](ILLUSTRASJON.md#kast-terningen) for valg og låser.

Appen rangerer åtte forslag per kreativt kast med lys eller farger. Alle starter med samme rom og låser. Den vurderer blant annet gråtoneforskjeller, avstand til tusjprøvene og nylig brukte farger. I øvelser må nabotrinn bli mørkere både i OKLab og i gråtoner. Kun vinneren går til redigering og historikk. En lokal bakgrunnstråd kan forberede kastet. Raske bytter av valg, angre eller endrede låser forkaster et utdatert forslag.

**Funn underveis**

- Fire sterke vinduskast i første øvelsesrunde ga samme gråtone i ansikt og dyne. Vektet lokalt lys høyere og dempet anslaget for hvor mye av solstrålen som treffer sengen. To små nettleserserier før og etter første lysjustering skilte ansikt fra dyne i henholdsvis tre og fem av sju bilder. I fem av de siste sju var sløyfen like lys som ansiktet. Konturen er viktig. Dette er stikkprøver med ulike bilder.
- Kult kunne veksle mellom blå + oker og oker + blå. Ved å vurdere paret samlet gikk omvendte gjentakelser fra 12 til 0 av 237 overganger i en kontroll med tre like startfrø før og etter. Begge seriene hadde 15 ulike fargepar.
- Skillet mellom grunnfarge og belyst flate var uklart. Paletten viser nå **Farger før lys**. Øvelsene viser papir, koder og lag. De fem låsene finnes under **Lås objekter ved kast**.
- Ufullstendig lokal lagring med manglende låser eller lyskilder kunne stoppe innlasting. Fyll inn manglende verdier uten å miste bevarte låser. Gjentok åtte feiltilfeller og kontrollerte 80 kast med gjenåpning.

**Kontroll med V10**

180 kast per retning med standardrom og fast startfrø 631772 i Node. Vakkert ga 123 med mykt lys og 57 med lamper ved skumring. Kult ga 40 med slagskygge, 72 med to lys og 68 med tre. Utfordring ga 65 med én tusj og 115 med to, i alt 55 ulike tusjvalg. Stemning ga 77 med dørlys alene eller sammen med lampen. Dette er observerte utfall av rangeringen. Ingen fordelinger er låst.

Kjør kontrollene øverst. Testene i `scripts/test-creative.mjs` bruker V10-navnene, prøver lag, låser, historikk, lagrede valg og variasjon. `scripts/review_practice.py` prøver Neste kast, lagprøvene og ett angretrinn. I tillegg er retningene prøvd i Chromium med zoom, skygger, gråtoner, smale skjermer, favoritter, veiledning, lagring og raskt bytte mens et forslag var klart. Kontrollerte også kast uten støtte for bakgrunnstråd.

**Neste prøve**

Sammenlign samme dørlys og to fargede lys på tørt papir. Sjekk spesielt sløyfen mot ansiktet og den kjølige delen av bakveggen. Lag på lag kan gi varme og kjølige felt på én flate samme oppskrift når de er like lyse. Rangeringen anslår tegnbarhet fra digitale prøver og lysverdier. Den ser ikke det ferdige bildet eller brukerens papir.

## 20. desember 2026 · enklere mobilvisning og fargevalg fra f6c139f

**Samme rom i Chromium med V10**

- Ved 844 × 390 og 100 % zoom økte motivet fra 238 × 226 til 342 × 324 piksler. Verktøyene står til høyre i liggende format. Ved 390 × 844 var motivet uendret med dagslys og dørlys. Treff på hode og dyne ble gjentatt etter panorering og rotasjon med objektlisten åpen.
- Ved 320 × 568 og 1440 × 900 skjøv objektlisten Tusjguide ut av syne. Med standardmodellen åpnes listen i plassen til innstillingene. I en tidlig test ble snarveien stående på **Stil og lys** etter bytte fra skjult panel. Nå kontrollerer den terningens plassering ved rulling og størrelsesendring. Test også Escape etter at siste objekt i listen har fått fokus.
- Ved 390 × 844 på dyna begynte første veiledning ved y = 858. Når fremgangsmåten flyttes foran tekniske detaljer, begynner den ved y = 753. Ved 320 × 568 gir retur fra guiden synlig fokus på **Tusjguide** ved motivet.
- Panelet viser navn, lyshet og en hake på valgt farge. Et kast ga to blåtoner med avrundet lyshet 64. Den svakere blåtonen #6D91A4 kalles nå gråblå, den sterkere #2197C9 blå. Gjenta med fem farger fra siste kast og de ti vanlige prøvene på smal skjerm.
- **Utfordring → To tusjer** gikk tilbake til **Blandet** ved **Farger** av og på i samme dialog. Valget beholdes, også ved endring av lys og nivå underveis. Øvelsen viser kodene i strøkrekkefølge. Favorittlisten viser navn på låste objekter og kategorier. Test gjenåpning og angre med to ellers like favoritter.

**Faste kontroller**

Kjør kommandoene øverst. Se `scripts/test-roll.mjs` for fargenavn og lyshet, `scripts/review_practice.py` for terningvalg og strøkrekkefølge, `scripts/review_style.py` for snarvei og objektliste og `scripts/review.py` for favoritter, tastatur og fargevalg. Kontroller hele tegneflaten med `.threeRoot`. Selve 3D-laget er klippet langs originalstreken.

**Neste prøve**

Prøv Safari på en fysisk iPhone med større tekst. Bytt mellom stående og liggende med åpen liste, lokal modell og en skyggelagt flate i guiden. Sammenlign to like lyse farger på eget papir. De digitale fargenavnene og lyshetsverdiene er anslag.

### Oppfølging av 176087e · fra lys via objektlisten

Når **Stil og lys** allerede hadde rullet panelet ned, ga **Vis objektliste → Til terning** fokus utenfor skjermen ved 320 × 568 og 390 × 844. Nettleseren ignorerte rulling mens panelet var skjult. Vent til neste bilderamme før både rulling og fokus. Ved nytt forsøk var **Neste kast** synlig etter ett trykk på begge breddene. Begge veier mellom lys og terning via objektlisten prøves i `scripts/review_style.py`.

## 20. desember 2026 · svart originalstrek til utskrift fra a1474f8

**Filer → Skriv ut strektegning** gir én side med bare motivet. Størrelsen gjelder den håndtegnede rammen. Kilden er fortsatt `public/lineart/original.webp`. Selve motivet fyller 1786 × 1787 piksler fra (123, 86). Etter 41 tomme rader lå en rest av et sidetall. Utskriften utelater den og de tomme margene. Kontroller utsnittet på nytt ved bytte av kildebilde. GLB-bytte påvirker ikke utsnittet.

- Ved 480 × 320 måtte man rulle 92 piksler for å nå begge knappene. Vis arket ved siden av valgene på lave skjermer fra 450 piksler. Etter endringen var begge knappene synlige uten rulling ved 450 × 320 og 480 × 320.
- Testet alle 18 kombinasjoner av ark og bredde både i Chromium-utskrift og som direkte PDF. Alle 36 filer hadde én side uten tekst og beholdt svart strek med original dekning i alle piksler. Direkte PDF traff valgt mål. Chromium avrundet bredden med opptil 0,253 mm.
- Samme PDF med 3D, lokal modell, skjult eller flyttet strek, zoom, kalibrering, guide og uten GLB. Samme motiv før og etter utskrift ved 132 % zoom. Kontrollerte også objektvalg, skygger, låser, angre og gjenåpning etter bildefeil.

**Faste kontroller**

`scripts/test-print-pdf.mjs` tester blant annet mål, bildeinnhold og komprimert og ukomprimert PDF. `scripts/review_print.py` åpner dialogen, sammenligner originalstrek og svart utskriftsbilde piksel for piksel og kontrollerer papirbytte, nedlasting, utskriftsstil og fokus etter lukking.

**Neste prøve**

Skriv ut A4 med 17 cm bredde fra Safari på iPhone og fra en PDF-leser ved 100 %. Mål fra ytterkant til ytterkant av rammen på papiret. Kontroller også at hele rammen er med ved 19 cm på A4.

## 20. desember 2026 · maks fargetusjer i atelieret fra cd513ce

**Funn og retting**

- På samme V10-kast endret 3 → 20 tusjer ingen av 270 204 piksler i atelieret. Bare guiden beregnet en tusjplan. Nå bruker atelieret samme fargevalg, papirprofil og ferdige tusjlag. Et nytt kast er unødvendig. Grensen endrer verken lys, grunnfarger, låser eller utsnitt.
- Med åpen liste flyttet skyvefeltet i guiden seg fra y 471 til y 807 på en skjerm på 320 × 568. Både listen og lagkontrollene ligger nå nedenfor feltet. Ved ny prøve i 3D og Tusjlag forble grensen tilgjengelig også på de minste skjermene.
- En ventende høylysberegning kunne miste mottakeren ved rask overgang fra kalibrering til tusjvisning. Den planlagte jobben leverer nå til den nye mottakeren. Endring av bare grensen gjenbruker lys og geometri.
- Ugyldig tusjgrense i lokal lagring går tilbake til 18. Ugyldige importfiler avvises. Valget mellom lag og nærmeste farge lagres med scenen. Målte tørre lag i øvelser vises også i fargeprøvene under terningen.

**Kontroller**

Med samme morgenmotiv endret 225 475 av 270 204 piksler seg ved 3 → 20 tusjer. Angre gjenopprettet motivet nøyaktig. Om natten stemte hele tusjlaget og kodene med Tusjguide ved begge grenser. Testet også skygger, zoom, objektvalg, favoritter, ny innlasting, låser og kalibrering med kontrollverdier. Målingene gjelder disse motivene.

Bruk kommandoene øverst. `scripts/review_budget.py` sammenligner lerretene og tusjkoder før og etter endring. `scripts/test-markers.mjs`, `scripts/test-storage.mjs` og `scripts/test-highlights.mjs` kontrollerer blant annet grenser, profiler, lag, lagring og forsinket avlesning.

**Neste prøve**

Fargelegg samme motiv på samme papir med tre og tjue tusjer. Sammenlign de lyse feltene, slagskyggene og overgangen til lampelys med aktiv papirprofil. Kalibrer lagene i riktig rekkefølge og kontroller på en fysisk telefon.
