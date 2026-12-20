# Kaninens soverom i V0.7

Nyeste publiserte modell åpnes automatisk. Under motivet står for eksempel **Standard · V10**. Ved neste besøk eller oppdatering av siden henter appen versjonsinformasjonen på nytt. Et pågående arbeid bytter dermed aldri modell midt i en økt.

**Filer → Åpne GLB** lar deg prøve et eget utkast i denne økten. En vellykket import erstatter bare din tidligere lokale fil i IndexedDB. Når du åpner siden på nytt, finner du den igjen med **Åpne lokal modell**. Bruk **Til standardmodell** for å gå tilbake eller **Fjern lokal modell** for å slette den lokale kopien. Farger og innstillinger beholdes. V6-bilder er fortsatt en separat, statisk referanse.

Hvis nedlastingen feiler, brukes den lagrede lokale modellen hvis den finnes. Ellers vises skissen. Velg **Prøv igjen** for å hente standardmodellen.

Dersom du bytter lokal modell i en annen fane, kan du fortsette å se på den gamle i den første fanen. **Fjern lokal modell** kan bare slette den versjonen du ser. Last siden på nytt og velg **Åpne lokal modell** for å se den nyeste lagrede kopien.

## Skriv ut strektegning

1. Velg **Filer → Skriv ut strektegning**. Forhåndsvisningen viser hvor stor tegningen blir på arket.
2. Velg **Papirformat** og **Motivbredde**. Bredden måles fra ytterkant til ytterkant av den håndtegnede rammen. Høyden følger proporsjonene i originalen.
3. Velg **Skriv ut** eller **Last ned PDF**. For mest presise mål, skriv ut PDF-en med samme papirformat i **Faktisk størrelse / 100 %** og slå av «Tilpass til side».

| Stående ark | Motivbredder i cm |
|---|---|
| A5 | 8, 10, 12 |
| A4 | 8, 10, 12, 15, **17** (standard), 19 |
| A3 | 8, 10, 12, 15, 17, 19, 21, 24, 27 |

Utskriften viser bare den svarte originalstreken på hvitt papir. Den beholder rammen og de myke kantene. Tomrom og en rest av et sidetall under motivet er utelatt. Zoom, strekinnstillinger, lys og lokal modell påvirker ikke utskriften. Du kan åpne den selv om 3D-modellen ikke har lastet. Vil du ha trinn og tusjkoder på arket, bruk **Tusjguide → Last ned én øvelse**.

## Finn fram på mobil

**Tusjguide** ligger ved motivet. På en bred mobil i liggende format står zoom, **Gråtoner** og guiden til høyre, slik at illustrasjonen får mer plass i høyden. På små skjermer kan deler av verktøyfeltet rulles.

Velg **Vis objektliste** for å finne en liten detalj eller en hel kategori. Med standardmodellen bruker listen plassen til innstillingene. Velg **Skjul objektliste** for å få dem tilbake. Esc lukker først objektvinduet, så listen.

## Kamera og strek

Bruk et ortografisk kamera med nodenavn «Illustrasjon». Ellers brukes første ortografiske kamera, deretter et beregnet reservekamera. Behold kamerautsnitt og navn ved ny eksport. Appen bruker originalnavn, også når glTF deler et objekt i flere materialgrupper.

Illustrasjonsmodus skjuler Himling, Dørvegg, Frontvegg og dørdelene foran motivet. Bakvegg og Vindusvegg beholdes. Slå av modusen for å se rått utsnitt uten strek. Rull eller bruk − og +. Trykk på prosenttallet for å tilpasse utsnittet.

Åpne **Visning og strek**. Originalstrek styrer synlighet fra 0 til 100 %. **Kalibrer strek** viser rutenett og rosa originalstrek. Start ved sløyfen og sammenlign så vinduskarm og lampefot. X og Y angir prosent av kameraets bredde og høyde. Skala endrer begge akser likt rundt midten. Avslutt med **Ferdig med kalibrering**. Appen husker strekinnstillingene separat for hver publiserte versjon og hver ny lokal import. Velg **Åpne lokal modell** for å bruke den lagrede kopien med samme justering. Eldre felles innstillinger følger V10. **Nullstill strek** gjenoppretter utgangspunktet på modellen du ser. Lokale formavvik må korrigeres i Blender.

## Fargestil og lys fra gangen

Velg **Tusj → Dør på gløtt**. På mobil tar **Stil og lys** deg til **Lys i bildet**. Når du har rullet forbi terningen, fører **Til terning** deg tilbake til **Neste kast** uten å endre bildet. Start på 48 % og prøv 0 %, 25 % og 85 %. Se hvordan lyset følger kaninens kinn, dynen og tøflene. Dørbladet er utenfor illustrasjonen. Skyggene kommer fra gjenstandene i det levende rommet.

| Fargestil | Hva du kan øve på |
|---|---|
| Tusj | Fargelegg store felt, bygg opp skyggen med overlappende strøk og spar små høylys. Dette er standarden. |
| Blåtime | Prøv **Natt** og se hvor lyset går fra gyllent til blått. Bruk verdiforskjeller i de blå feltene til å skille gjenstandene. |
| 3D | Studer hvor lyset treffer og se hvordan materialene reagerer før du forenkler bildet med tusjer. |

**Døråpning** kan justeres fra 0 til 100 % uansett stemning. Velg for eksempel **Natt** først for å kombinere dørlyset med lampen. Hvis du velger en ny stemning, stilles åpningen til 48 % for **Dør på gløtt** og 0 % for de andre. Stil og grunnfarger beholdes. Velg **Valg → Bare farger → Ferdig** hvis du vil beholde belysningen ved neste kast.

**Tusjguide** bruker det valgte lyset og stilen. Den forsøker å beholde varme og kjølige felt på samme flate selv ved lik lyshet. Små lysområder får ekstra vekt i kjølige rom med få tusjer. Se etter trinnet **Papir** for de lyse stjernene i vinduet i mørke scener. Dette er en forenkling av motivet. Tusjvalg og overganger påvirkes av antall tusjer og papirprofil.

Favoritter og JSON lagrer både stil og døråpning. Eldre favoritter og JSON-filer uten stil åpnes med **3D**. Ved vanlig oppstart med eldre automatisk lagring vises **Tusj** med de lagrede fargene. Slå på illustrasjonsmodus for å bruke stilene med kameraet i modellen.

## Lys og skygger

Nye rom starter med **Dagslys**, nivå **Klassisk** og en grense på 18 tusjer. Lagrede rom beholder innstillingene sine. Velg **Skumring** for å se lyset fra lampene. Åpne **Lyskilder og skygger** og slå av én lampe om gangen. Se på skuffen, sløyfen og veggen bak kaninen. Avkryssingen tenner eller slukker lyset. Knappen ved siden av velger hvilken kilde du justerer. Status over glidebryterne viser navnet og om kilden er på.

- **Vindu → Lysvinkel** flytter skyggene ved å endre høyden på den direkte lysstrålen. Sammenlign 5° og 65° i dagslys. Kamera og strek står stille.
- **Intensitet** og **Temperatur** gjelder valgt kilde. Lampene har hver sin lysstyrke, fargetone og skygge. Fargen på lampeskjermen påvirker hvordan selve skjermen lyser.
- **Ekstralys** kan flyttes sideveis og i dybden. Det kaster ingen egne skygger.
- **Lysstyrke** styrer eksponeringen for hele bildet. **Løft mørke partier** gir ekstra lys i skyggene. Et svakt grunnlys holder rommet lesbart også når alle kildene er av.
- **Kontaktskygger** understreker sømmer, folder og overganger mellom gjenstander. Ved 0 % beholder du skyggene fra lyskildene. Standard er 74 %. Kontrollen krever illustrasjonsmodus og skygger på.

Ny stemning tilbakestiller kildenes brytere, intensiteter, temperaturer og lysvinkelen. Individuelle farger og materialer bevares. Angre for å gå tilbake. Lysvinklene som følger stemningene er 14° for morgen, 31° for dagslys, 12° for skumring, 35° for natt og dør på gløtt og 22° for julelys.

| Skygger | Direkte sol | Vindusfyll og dør, hver | Hver side av lampens skyggekart | Kontaktskygger |
|---|---|---|---|---|
| Av | Av | Av | Av | Av |
| Normal | 1024 × 1024 | 512 × 512 | 256 × 256 | 896 piksler bredt |
| Høy | 2048 × 2048 | 1024 × 1024 | 512 × 512 | 1536 piksler bredt |

Begynn med Normal. Prøv Av hvis enheten reagerer tregt. Skyggekartene gjenbrukes når du redigerer en farge eller zoomer. Første åpning og bytte av skyggekvalitet kan ta ekstra tid. Kontaktskyggene beregnes fra synlige flater i hele kamerautsnittet og følger det ved zoom og panorering. Delte geometrier, eksisterende skyggeteksturer og enkelte spesialmaterialer får ikke dette laget. Små detaljer kan forsvinne eller gi en svak skyggekant.

Lys, indirekte refleksjoner og temperaturer er kunstneriske tilnærminger. Fylllys kan passere gjennom gjenstander. Appen beregner ingen fysisk lysmåling eller nøyaktig farge på papir.

## Kast terningen

Velg en retning under **Neste kast** og trykk **Kast terningen**. Å velge retning endrer ingenting i bildet før du kaster. **Angre** tar deg ett kast tilbake. **Gjør om** henter akkurat samme bilde. Valget for neste kast huskes i nettleseren, også når du angrer eller åpner en favoritt.

| Neste kast | Hva du får | Prøv dette |
| --- | --- | --- |
| Blandet | Standard med nye farger og lys. Omtrent hvert fjerde standardkast blir en øvelse. | Finn en dyne du liker, lås den og kast igjen. |
| Vakkert | Mykt vinduslys eller en varm lampe mot rolige farger. | Finn den lyseste folden på dyna. La papiret stå bart der. |
| Kult | Farget lys fra to eller tre retninger, eller markante slagskygger. | Følg en lyskant over brettene i dyna. Sammenlign med **Gråtoner**. |
| Utfordring | Én eller to Honolulu-tusjer. Hvert kast er en øvelse i illustrasjonsmodus. | Lag først prøvene under **Lag for lag** på eget papir. Åpne **Tusjguide** og velg dyna. |
| Stemning | Lys fra gangen, nattbordslampen eller skumring ved vinduet. | Se hvor en varm lysstripe treffer ansiktet. Lås grunnfargene du liker og prøv et nytt lys. |

I de fire kreative retningene sammenligner appen åtte forslag når farger eller lys er med. Den vurderer blant annet lyshetsforskjellen mellom ansikt, sløyfe og dyne, hvilke tusjer som kan passe i skyggen, og hvor likt forslaget er forrige kast. Beregningen skjer lokalt, vanligvis i bakgrunnen. Bare vinneren tegnes og legges i historikken. Rangeringen bygger på fargeprøver og lysinnstillinger. Kontroller resultatet med **Gråtoner**, særlig ved sterkt vinduslys.

Når du bytter retning, slår appen på **Farger** og **Lys** og setter **Lysstil** til **Varier**. Egne avkrysninger for **Materialer** og **Nivå** følger med. Bruk **Valg** etter at du har valgt retning for å holde lyset fast eller begrense hva som endres. **Valg → Standard → Ferdig** gjenoppretter **Blandet** med bare farger og lys. **Bare farger** og **Alt** er også snarveier tilbake til Blandet.

| Valg | Hva som kan endre seg |
| --- | --- |
| Farger | Nye kombinasjoner fra Ohuhu Honolulu 72. Dyna gir hovedfargen. Sløyfa gir en kontrast som går igjen i små detaljer. Med et begrenset sett og mange låser kan farger gjenta seg. |
| Lys | Et nytt lysoppsett og en ny stemning. La dette være av hvis du har justert lyset selv. |
| Materialer | Forslag som passer til flaten, for eksempel ulike tekstiler på dyna. Noen flater har bare ett anbefalt materiale. |
| Nivå | Hvor mange tusjer guiden kan foreslå per flate. Grensen for hele motivet beholdes. |

- **Alt** gir knappen **Overrask meg**. **Bare farger** beholder lys, materialer, nivå og eventuell øvelse. Velg **Ferdig** og trykk på terningen når du vil prøve.
- De fem fargeprøvene viser grunnfarger før belysning. Trykk for å låse eller låse opp. **Sløyfe** omfatter begge halvdelene og knuten. **Seng** omfatter begge gavlene. Stiplet ramme betyr at bare noen deler eller egenskaper er låst. En kategorilås endres i objektvinduet under **Alle**.
- Vil du bare endre én ting, trykk på den i bildet og velg **Ny farge**, **Nytt materiale** eller **Nytt nivå** i riktig fane. **Fra siste kast** lar deg hente en av fargene fra det siste fargeforslaget for rommet.
- Åpne **Tusjguide → Tusjlag** for å se hvor fargene kan overlappe og hvilke flater du kan spare som papir. Trykk på en tusjkode for å gå direkte til det trinnet.

### Maks fargetusjer

1. Velg **Tusj** eller **Blåtime** og **Frie farger**. Prøv et kast med **Vakkert** eller **Stemning**. Behold samme motiv og dra **Maks fargetusjer** under terningen fra 3 til 20. Se etter forskjeller i sløyfa, foldene på dyna og overgangen fra lampelys til skygge.
2. Trykk **Vis mål** for å se rommet med samme lys før tusjene er valgt. **Vis tusj** går tilbake. Endrer du grensen mens du ser målet, vises tusjene igjen. I **3D** ser du materialene direkte.
3. Åpne **i bruk** for å se faktiske koder, fargenavn og lyshet fra 0 til 100, sortert fra lyst til mørkt. Fotomålinger av enkeltfarger inngår når **Bruk papirprofil** er på. Uten målinger brukes digitale anslag.
4. I **Tusjguide → Tusjlag → Ferdig** ser du samme resultat. Velg **Lag på lag** for å øve på overganger og gjentatte strøk, eller **Nærmeste farge** for ett strøk per felt. Metoden og grensen følger motivet ved angre, lagring, favoritter og JSON-eksport. Papirprofilen overføres separat.

Grensen gjelder hele motivet og teller hver fargetusj én gang. Lys, skygger og store fargeflater påvirker hvilke tusjer som velges. Med få tusjer må flere flater dele farge. En låst rosa sløyfe beholder grunnfargen, men kan se annerledes ut i tusjversjonen hvis rosa faller ut av utvalget. Ved høy grense kan antallet i bruk bli lavere enn grensen. Da kan to naboverdier gi samme resultat.

**Én tusj** og **To tusjer** bruker sine egne fastsatte koder. Gå tilbake til **Frie farger** for å få tilbake forrige grense. Flere strøk, bart papir, fargeløs blender 0 og hvit høylystusj bruker ingen ekstra fargeplasser. Hvit tusj legges sist der det er foreslått. Blender 0 kan myke opp en kant. Test på en papirbit først. Appen simulerer ikke nøyaktig hvor langt blenderen flytter blekket.

### Finn en lyssetting du liker

Bruk **Valg → Lysstil** for de neste kastene. Velg **Varier** eller ett fast oppsett. Med **Lysoppsett** i sidepanelet kan du prøve de samme mulighetene på bildet du allerede har. Den lille terningen ved siden av gir en ny variant med samme grunnfarger.

| Lysoppsett | Hva du kan øve på |
| --- | --- |
| Mykt lys | Følg rundingen på dyne og pute med en myk skygge. |
| Slagskygge | Følg én lyskant fra veggen over sengen. Se hvordan formen endrer seg når lyset treffer foldene. Velg minst Normal under Skygger. |
| Hovedlys | Finn den lyseste flaten ved lampen eller i lyset fra døren. La resten av rommet få færre detaljer. |
| To lys | Let etter varme og kjølige sider av samme gjenstand. |
| Tre lys | Finn det tredje fargete lyset på veggen og ved hodegavlen. |

**Gråtoner** viser kontrasten uten farge. Sammenlign særlig sløyfen, hodet og dyna. Trykk på samme knapp for å se fargene igjen. Rommet beholder fargene mens du sammenligner.

### Øv med få tusjer

Velg **Neste kast → Utfordring**. Under **Valg → Utfordring** kan du velge **Varier**, **Én tusj** eller **To tusjer**. Under **Lag for lag** ser du hvitt papir og tre eller fem trinn. Pilen viser rekkefølgen. Ved **R28 → B115** legger du R28 først, lar det tørke og legger B115 oppå. **2× R28** betyr to strøk med R28. **Lås objekter ved kast** viser de fem grunnfargene bak øvelsen. En lås bevarer objektets grunnfarge. Tusjene som brukes til å gjengi den, kan fortsatt endres ved neste kast. Slår du **Farger** av og på igjen i samme vindu, husker appen om du valgte én eller to tusjer. Lukker du med **Farger** av, går neste kast tilbake til **Blandet** og beholder øvelsen på arket.

I **Blandet** med **Valg → Utfordring → Av og til** er omtrent hvert fjerde standardkast en øvelse. Det kommer minst ett fritt kast mellom øvelsene. Velg **Én tusj** eller **To tusjer** for en hel serie. **Ingen** gir frie farger ved neste kast. Med **Behold nåværende** beholder du tusjene i øvelsen. Farger må være valgt for å trekke nye tusjer. Slå på illustrasjonsmodus for å øve.

Med **Øvelse** i sidepanelet kan du prøve samme rom med færre tusjer. Velg **Tusjguide** og trykk på en flate. Følg kodene og skraveringen. Lyshet går fra mørkt ved 0 til lyst ved 100. Prøv en liten stripe på samme papir før du begynner.

- **Én tusj**. La høylyset stå hvitt. Legg ett strøk over resten. La det tørke, og legg et nytt strøk bare i skyggen. Gi den mørkeste delen et tredje lag.
- **To tusjer**. Prøv først den lyse tusjen alene og i to lag. Prøv den mørke alene. Legg så den mørke over den lyse på en egen prøve, og sammenlign med to lag av den mørke. Bruk pilene i guiden for å se rekkefølgen. Ulike flater trenger ulike deler av skalaen.
- Trykk **×** ved tusjkoden under motivet for å avslutte. Grunnfarger og låser ligger fortsatt i rommet. **Angre** tar deg tilbake til forrige tilstand.

### Lær hva lyset gjør med fargen

Åpne **Oransje vase i blått lys** i V10. Bytt mellom **I dagslys** og **I blått lys**. Se på samme sted i vasen. Les navnet på grunnfargen, målfargen i lyset, temperaturen og lysheten. Prøv **Lag på lag** for rekkefølge og overlapp eller **Nærmeste farge** for én tusj per fargefelt. I en øvelse med én eller to tusjer følger du lagene. **Til atelieret** tar deg ut av eksemplet og tilbake til ditt eget utsnitt.

En lyseblå tusj kan gi en kjølig refleks på hvitt papir. Over mørk oransje kan den gjøre fargen brunere. Spar derfor papiret der refleksen skal være. Bruk en smal overgang til den varme siden av vasen. Lyssetting og tusjblandinger er digitale anslag. Egne papirprøver kan endre oppskriften i guiden.

### White Highlight 2.0

Prøv dette i V10. Velg **Tusj**, **Frie farger** og **Natt**. Sett **Hvit tusj** til **Auto**. Sammenlign med **Av**, gjerne i **Gråtoner**. Se etter en kort refleks på lampefoten eller vasen. Plasseringen avhenger av lyset, materialvalgene og originalstreken.

1. Velg **Tusjguide → Vis høylys** når det finnes strøk. Velg **Vis strøket** for å se bevegelsen i nærbildet. Dra glidebryteren for å øve i eget tempo. **Neste høylys** bytter til neste strøk når det er flere.
2. Spar papiret i store lyse felt. Legg fargetusjene først og la blekket tørke. Prøv den hvite pennen på en prøvelapp. Følg formen i ett kort strøk og løft spissen mot slutten.
3. Velg **Strekbredde** i atelieret for å prøve 0,4 eller 0,7 mm. Lengdene i guiden er omtrentlige ved en bildebredde på 17 cm. Med et mindre motiv gjør du strøket tilsvarende kortere.

**Auto** velger opptil tre steder med tydelig lys og kontrast på blanke flater. **På** ser også etter svakere reflekser og kan foreslå opptil seks. Begge kan gi null. Prøv et annet lys eller en blankere overflate. **Av** slår av hvit penn. Valgene følger med i favoritter og JSON. Eldre bilder uten strekbredde bruker 0,4 mm.

Hvit penn er et eget siste trinn i **Tusj** og **Blåtime** med frie farger. Begge metodene i guiden beholder oppskriften på fargene under. I øvelsene med én eller to tusjer er alt hvitt bart papir.

## Favoritter og sikkerhetskopier

- Trykk **Behold denne** ved terningen for å lagre rommet på enheten. På små skjermer vises bare hjertet. Du kan fortsette å kaste og komme tilbake via **Favoritter** ved siden av hjertet.
- **Med lås** viser hvilke objekter eller kategorier du har låst. En favoritt henter frem farger, overflater, låser, lys, nivå og tusjinnstillinger på den åpne modellen. Modellen, strekkalibreringen og papirprofilen beholdes. Bruk **Angre** for å gå tilbake. Søppelbøtten etterfulgt av **Fjern** sletter den valgte favoritten.
- Under **Filer → Eksporter JSON** kan du laste ned en kopi av rommet med den synlige strekjusteringen. Åpne samme modell og velg **Filer → Åpne JSON** på en annen enhet. Du kan angre en import. Modellfil, favorittliste og papirprofiler følger ikke med.
- Hvis appen viser **Kun i denne fanen**, trykk **Last ned kopi** før du lukker siden. Frigjør plass eller tillat lokal lagring og velg **Prøv å lagre**. Du kan også åpne kopien senere. Sletting av nettleserdata kan fjerne favoritter og lokale modeller.
- Angreloggen gjelder den åpne økten. Ved endringer fra en annen fane nullstilles loggen for å unngå at eldre angresteg overskriver nyere arbeid.

## Redigering

I **Farge** står navnet og lysheten på hver fargeprøve. 0 er svart og 100 er hvitt. Haken viser fargen du har valgt. For eksempel kan både **Blå 64** og **Gråblå 64** være like lyse, men den gråblå har svakere farge. Bruk **Gråtoner** for å se om lyse og mørke felt skiller seg fra hverandre i bildet. Fargenavnene er omtrentlige. Tallet er lyshet i OKLab før belysning. Du finner tusjkodene i **Tusjguide**.

**Ny farge** foreslår også nærliggende tusjfarger på blant annet vasen, blomstene og bilderammen. Enkelte små detaljer, som nesa, holder samme farge ved kast. Velg en prøve eller åpne fargevelgeren for å endre en slik detalj selv.

Klikk i tegningen, velg **Kun dette objektet** eller **Alle** i kategorien. En manuell kategoriendring erstatter også individuelle valg for egenskapen. Låser gjelder terningkast. Bruk hengelåsen øverst for hele objektet. Dra i tittelen for å flytte vinduet eller lukk med ×. Angre henter tidligere innstillinger i denne økten, opptil 40 endringer. Modeller inngår ikke i angreloggen.

Velg fanen **Materiale**. Prøv bomull og fløyel på dynen eller messing og keramikk på lampefoten med uendret farge. Bomull og tekstilskjermer har en vevstruktur, fløyel og pels har retningsavhengig lysrespons, og tre viser årringer. Tynne mønstre tones ned ved utzooming. Metall og keramikk reflekterer et forenklet rom. Flere av de øvrige materialene deler en grunnprofil.

Valget **GLB** på enkeltobjektet går tilbake til modellens utgangspunkt med appens standard overflatebehandling. Kjente, uteksturerte materialer får ekstra struktur. Blomstens sentrum i V10 deler messing med lampefoten. Standardvisningen bruker fargen fra modellen og gir blomsten matt overflate. Velg Messing eksplisitt for metallglans. Endringer i appen lagres lokalt og endrer aldri Blender-filen.

Behold objektnavn for å videreføre endringer. Nye navn kan knyttes til kategorier i src/scene/blenderMapping.ts. Lysriggen finner Vindussprosse, Lampeskjerm, Vegglampeskjerm og Hode ved navn. Dørlyset bruker Hengseltapp, Dørvegg og Dørblad med samme orientering som i V10. Hvis de mangler, anslås plasseringen ut fra hodet eller kameraet. Kontroller lys og kalibrering ved større endringer av modell eller kamera.

## Sovekrok V7

V7-eksporten mangler kamera. Når appen kjenner igjen soverommet uten ortografisk kamera, bruker den posisjonen, rotasjonen og utsnittet fra Illustrasjon i V6. Et importert ortografisk kamera har fremdeles prioritet. Hvis begge dynene finnes, vises Fluffy i illustrasjonsmodus. Hjelpeformen utenfor vinduet skjules også. Trykk på prosenttallet for å gå tilbake til 100 %.

## Redigering med tastatur

Åpne **Vis objektliste** og bruk «Velg enkeltobjekt» for å finne et navngitt objekt i en kategori. De andre knappene i listen redigerer hele kategorier. Trykk Esc for å lukke objektvinduet og gå tilbake til valget. Ctrl+Z på Windows eller Cmd+Z på Mac angrer siste endring. Zoomknappene ligger over motivet.

## Sovekrok V10

V10 er den første modellen som åpnes automatisk. Tidligere fargevalg følger Blender-navnene. Se [rutinen for ny eksport](BLENDER_IMPORT.md).

Zoom inn og dra med mus eller finger for å flytte utsnittet. Med fokus på lerretet kan du bruke piltastene. Trykk på prosenttallet for å gå tilbake til hele bildet. Panorering påvirker ikke kalibreringen. Ved avkortet fil med avvik i filhodet beholdes gjeldende visning.

### Ny eksport fra Blender

Arbeid videre i den private Blender-filen. Behold kameraet Illustrasjon ortografisk med utsnitt 2048 × 1941 og behold objektnavnene. Originalstreken er pakket som kamerabakgrunn. Vis hjelpelinjer med Overlays. Himling, Dørvegg og Frontvegg kan hentes frem i Outliner. Behold Subsurf på ørene.

Kjør fra repoets rot med Blender på søkestien, og bruk et nytt filnavn utenfor repoet.

```sh
blender -b -Y ../Sovekrok_v10.blend --python-exit-code 1 -P scripts/export-bedroom.py -- ../Sovekrok_test.glb
```

Skriptet er tilpasset soverommet og testet i Blender 4.3.2. Det kjører i bakgrunnen og lagrer ingen endringer i Blender-kilden. Det velger Illustrasjon, tar med konstruksjonsflatene til feilsøking og prioriterer Fluffy når begge dyner finnes. Reserveobjekter og andre kameraer utelates. Tettheten reduseres på blant annet dyne, kurver og tøfler. Kontroller detaljene visuelt etter større endringer i modellen. Skriptet erstatter ingen eksisterende GLB.

Kontroller med `npm run check` og `python scripts/review.py --glb ../Sovekrok_test.glb --shots ../kontroll` med Playwright og Chromium installert. Ved 212 % zoom skal bakgrunnen utenfor venstre øre treffe pute eller gavl. Kontroller også at begge ørene fortsatt kan velges og at skuffen nås etter panorering.

## Tusjguide for Ohuhu Honolulu 72

1. Velg en stemning. Prøv **Dagslys** på kaninens hode eller **Skumring** på dyna.
2. Trykk på en flate og åpne **Teknikk**. **Enkel**, **Klassisk** og **Avansert** bruker inntil henholdsvis to, tre og fire tusjer per materialflate. Hvitt papir kommer i tillegg. Velg **Tusjguide**. Du kan også gå rett inn fra knappen ved motivet. Les det første rådet under tusjkoden før du ruller videre til fargeprøvene.
3. Velg en ny flate i bildet eller listen. Dyna har egne oppskrifter for stoff og kant. Skravering og omriss markerer feltet du skal arbeide med. Ligger feltet utenfor bildet, flyttes utsnittet automatisk ved valg. Zoomnivået beholdes. Prosenten gjelder den synlige delen av den valgte flaten i hele illustrasjonen, uavhengig av zoom.
4. Spar de lyse feltene som skal være bart papir. Følg pilene fra lys grunnfarge mot skygge. Bruk omrisset til å finne feltet og rådet ved tusjkoden til å se hvor strøkene skal overlappe. Blender 0 er fargeløs og kan flytte blekk. Legg eventuelle strøk med hvit penn helt til slutt.
5. **Alle tusjer** viser en forenklet fargefordeling i hele motivet. **3D** viser lys og materialer. **Trinn** viser arbeidsfeltet igjen. **Til atelieret** eller Esc går tilbake. Guiden bruker illustrasjonsmodus midlertidig hvis du hadde slått den av. Går du tilbake til guiden uten å endre rom eller papirprofil, fortsetter du på samme trinn i samme visning.
6. Med frie farger justerer **Maks fargetusjer** fra 3 til 72 det samme utvalget i guiden og atelieret. Åpne **Finn fram** for å se hele tusjlisten. Prøv seks eller flere hvis en viktig detaljfarge mangler. Bruk **Angre** for å gå tilbake.
7. Velg **Tusjlag** (**Lag** på smal skjerm). Trykk direkte i motivet for å finne trinnet for akkurat det stedet. Bruk **Til trinn** og pilene for å bygge opp den valgte flaten. Resten av motivet forblir ferdig. **Overlapp** viser med lilla omriss hvor to tusjer legges over hverandre. Knappen vises bare hvis trinnet inneholder slike områder. **Ferdig** viser hele resultatet.
8. Velg for eksempel **Dyne • Fluffy · Bomull** og trykk **Last ned én øvelse**. Åpne HTML-filen i nettleseren og skriv ut på A4. Den viser originaltegningen i svart med plass til fargelegging, utsnitt med lilla markeringer og tusjkoder for flaten. Zoom og strekstyrke på skjermen påvirker ikke den store tegningen.
9. **Last ned arbeidsark** gir en lokal HTML-fil med det ferdige motivet, en øvelse for valgt flate, tusjliste med avkryssing og rekkefølge for hver flate. Åpne filen i en nettleser og skriv ut med Ctrl+P eller Cmd+P. Arket inneholder et bilde av motivet og navn fra modellen. GLB-filen følger ikke med. Last ned på nytt etter endringer.

### Prøv på dyna

Velg Skumring, Dyne • Fluffy og Bomull i V10 med standardfarger, Klassisk og 18 tusjer. I dette eksemplet går du fra BGY15 til BGY24. I skyggen legger du først BGY24 tynt og deretter B115 lett over. Prøv på en papirbit før du fyller ut tegningen. Sammenlign **Overlapp** i trinn 2 og 3. Bytter du lys, farger, materialer eller tusjgrense, kan koder og råd endre seg.

| Innstilling | Hva den gjør |
|---|---|
| Maks lag | 1 holder feltene atskilt. 2 er standard og tillater blanding. 3 kan gi et ekstra strøk med den lyse tusjen i overgangen. Antallet gjelder ett sted på papiret. |
| Vått i vått | Standard. Gir en bredere overgang mellom nabofarger. |
| La tørke | Gir en smalere overgang som kan bli mørkere der strøkene møtes. |
| Mykhet | Begynner på 80 %. Velg 0 % for å slå av blanding. |

Disse innstillingene gjelder hele motivet og lagres lokalt. **Angre** gjenoppretter forrige valg. Flater med en skarp refleks får smalere overganger. Stor fargeforskjell eller svart gir et mer forsiktig råd. Når du kommer tilbake fra atelieret etter et lysbytte, finner guiden igjen forrige flate så lenge du ikke har valgt et annet objekt eller byttet modell.

### Hva fargene betyr

Den store koden er den nye, og «Eldre kode» svarer til eldre hetter. Kildene er [Ohuhus kodeoversikt](https://ohuhu.com/pages/color-codes-index), [fargekartet for Honolulu 72 Basic V3](https://cdn.shopify.com/s/files/1/0555/4212/0735/files/Honolulu_B_72_Basic_V3.jpg?v=1788766925) og [etikettene for 72-settet](https://cdn.shopify.com/s/files/1/0555/4212/0735/files/Honolulu72-Digital-Stickers-US.pdf?v=1752119247). For to avkortede koder i bildet brukes de fullstendige kodene [YR112](https://eu.ohuhu.com/products/ohuhu-honolulu-yr3-individual-marker-brush-chisel) og [YR515](https://ohuhu.com/products/ohuhu-honolulu-yr5-individual-marker-brush-chisel).

Farger uten egne prøver er digitale anslag fra produsentens fargefelt. Prøv tusjene på samme papir som illustrasjonen. Tusjlag simulerer hvordan transparente farger demper lys, med forenklede valg for tørking og overlapp. Med papirprofil bruker både bildet og guiden dine målte fargefelt. Appen simulerer resten av overgangen og beregner ikke tørketid i sekunder. Svært mørkt lys og få tilgjengelige tusjer kan gi store fargeavvik. Små detaljer kan forsvinne i forenklingen. En feiljustert originalstrek kan ligge utenfor feltet i modellen.

## Fargeprøver på eget papir

Hvis et nytt bilde ikke kan åpnes med **Bytt bilde**, kan du fortsette med det forrige bildet og punktene du hadde merket.

**Fargeprøver** åpner uten GLB og finnes også i tusjguiden. Du kan begynne med én tusj. Appen bruker de vanlige fargeverdiene for resten av settet. «Kalibrer strek» er fortsatt en egen innstilling for plassering av originaltegningen.

### Start med dyna i V10

1. Velg **Fargeprøver → Last ned prøveark**. Åpne HTML-filen i en nettleser og skriv ut side 4 på samme hvite papir som tegningen. Behold de fire kryssene og de svarte sidemerkene. Legg et beskyttelsesark under.
2. Fyll de tre øverste firkantene med ett jevnt strøk hver. Bruk BGY15 (GG5), BGY24 (CGII07) og B115 (PB6). La sirklene stå helt hvite. Du kan hoppe over prøver du mangler.
3. Følg pilene i radene under. I venstre kolonne legger du neste strøk med én gang, i høyre venter du til første lag er tørt. To like koder betyr to strøk med samme tusj. La hele arket tørke før fotografering.
4. Legg arket flatt. Bruk jevnt dagslys uten direkte sol, skygger, filtre eller blits. Hold kameraet mest mulig parallelt med arket. Ta med alle fire kryss, og sjekk at papiret fortsatt har synlige detaljer i lyse områder.
5. Velg **Prøveark → Velg bilde**. Trykk på midten av kryss 1, 2, 3 og 4 i nummerrekkefølge. Hold og dra for å sikte. Du kan også bruke piltaster, Skift for større steg og Enter. Velg **Angre punkt** eller **Nullstill** ved feil.
6. Kontroller sidenummer og ringene i bildet. Hvis sidemerket ikke kan leses, velger og bekrefter du siden selv. Trykk **Kontroller prøven** på mobil. Fjern avkryssing for usikre prøver og trykk **Lagre**. En lagret kode erstattes bare hvis samme prøve er valgt igjen. **Lukk** forkaster alle prøver som ikke er lagret.
7. Velg **Bruk papirprofil**. I V10 velger du **Skumring → Tusjguide → Tusjlag**. Trykk på dyna og se hvordan treffene endres når du bytter mellom vått og tørt. En målt enkeltfarge kan gi andre kodeforslag enn før. En målt blanding påvirker visningen bare når koder, strøkrekkefølge og tørkemåte stemmer med rådet.

Ark 1–3 har 24 enkeltfarger hver. Ark 4 gjentar tre av dem og legger til ti lagprøver. Alle fire ark gir dermed inntil 82 forskjellige prøver. Hvis du bare vil legge til blandinger fra ark 4, fjern avkryssingen for de tre første.

### Mål uten utskrift

Velg **Enkeltprøve** og et bilde med rent papir ved siden av tusjfeltet. Trykk først på papiret, så midt i tusjfeltet. Velg antall strøk, tusjkoder og eventuell tørking. **Fra guiden** henter rekkefølgen for gjeldende trinn. Kontroller fargen før og etter korrigering og trykk **Lagre prøve**. Hvis flere felt har lik belysning, kan du beholde papirpunktet og velge neste farge og tilhørende kode.

Appen skiller mellom rekkefølgene A → B og B → A. Ved tre strøk foreslår guiden foreløpig A → A → A eller A → B → A. Andre rekkefølger kan lagres for senere bruk. Ett lag har ingen innstilling for tørking.

### Papirprofiler og overføring

- Velg **Papirprofiler**, skriv navnet på papiret og trykk **Nytt papir** for en tom profil. Velg papir før du åpner bildet. Bytte av papir nullstiller målepunktene. **Bruk papirprofil** slår profilen av og på uten å fjerne prøvene.
- **Angre profilendring** har sin egen historikk på opptil 20 endringer i denne økten. Den nullstilles ved ny innlasting og ved endringer fra en annen fane. Hovedknappen Angre gjelder fremdeles scenen.
- **Eksporter profil** på mobilen og **Importer profil** på PC eller Mac. JSON-filen inneholder navn, koder, strøkrekkefølge, tørkemåte og fargeverdier. Import oppretter en egen profil. **Eksporter JSON** i hovedmenyen lagrer bare sceneinnstillinger.
- Fotografiet behandles lokalt og følger ikke med i profilen, arbeidsarket eller sceneeksporten. Arbeidsarket fra guiden viser navnet på aktiv profil, antallet målte tusjer i bruk, samt hvilke lagprøver som brukes i øvelsen. Bruk et papirnavn du vil dele.
- Ta vare på eksporten hvis du skal tømme nettleseren eller bytte enhet. Ved uleselige data kan du laste ned rådata før du nullstiller bare papirprofilene og importerer en tidligere eksport.

### Hva en fotomåling kan fortelle

Papiret nær hvert felt brukes som lokal referanse. Den korrigerte prøven viser et anslag på hvordan fargen ville se ut med tegningens lyse papir som utgangspunkt. Jevnt lys og hvitt papir gir et bedre sammenligningsgrunnlag. Farget papir, kamerabehandling, glans og overeksponering kan gi feil. Bilder i JPEG og PNG er enklest å åpne. Andre mobilformater avhenger av nettleseren.

En rød ring betyr at feltet ikke kan brukes. Svært lyse farger kan ligne blankt papir. Mål i så fall enkeltvis i litt dempet lys. Store avvik fra fargekartet er ikke forhåndsvalgt på et helt ark. Kontroller feltet før du eventuelt tar det med. Ingen skjermmåling garanterer nøyaktig fysisk farge.
