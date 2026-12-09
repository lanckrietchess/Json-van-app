# Verbeterprocessen: Kinderen, Ouderen en Regulier / Pro

Lanckriet Chess Training Hub, stand 9.96.0 (9 december 2026). Per doelgroep staat hieronder wat er nu al in de app zit, waar het vastloopt, welke verbeterprocessen er nodig zijn en hoe je ziet of ze werken. Elke verbetering heeft een prioriteit: **P1** = deze maand, **P2** = dit kwartaal, **P3** = later.

Eén regel geldt voor alle drie: **eerst waarde, dan pas verkopen**. Een kind leert eerst de regels. Een oudere speelt eerst een rustige partij. Een speler ziet eerst de review van zijn laatste verloren partij. Pas daarna komt een betaalstap.

---

## 1. Kinderen (Kids mode, `#kids`, landingspagina `/kids`)

### Wat er nu is
- **Aankoop door ouders**: EUR 9,99 per maand of EUR 79 per jaar via de `stripe`-route `kids`. Er is een vakje voor de toestemming (herroepingsrecht). De licentie is tier 1 met `flags.kids`.
- **Het pad**: 1. de regels (12 lessen met opdrachten op het bord), 2. de basis (6), 3. puzzels (120, elk gecontroleerd met python-chess), 4. de bot van 100 tot 500 Elo (een niveau gaat open na een winst), 5. tegen echte mensen spelen (ChessKid, Chess.com of Lichess met een account van de ouder).
- **Beloningstijd**: 15 minuten per afgewerkte les en 3 minuten per puzzel die in één keer goed is, tot 60 minuten per dag. Het kind verdient de tijd voor apps die de ouder kiest. De ouder geeft die tijd zelf via Google Family Link of Apple Schermtijd en tikt dan op "Given".
- **Hoek voor de ouders**: afgeschermd met een rekensom. Daar staan het e-mailadres, de naam van het kind, de rapporten (dagelijks, wekelijks, maandelijks, in het Nederlands, Engels, Frans of Duits) en "Open the full app".
- **Mijlpaal**: alle regels en de basis af en de 500-bot drie keer verslagen. Dan krijgt het kind een code en 20 % korting op de eerste Pro-betaling (`LC-KIDS20`, 60 dagen geldig).

### Knelpunten
1. **Apps blokkeren kan een web-app niet.** Dat is technisch zo (de app zegt het ook eerlijk). Toch verwachten ouders het. Als de uitleg niet in één scherm klopt, haken ze af.
2. **De installatie** gaat in drie stappen (betalen, aanmelden, Kids mode als startscherm). Elke stap kost ouders.
3. **De rapporten** werken pas als `RESEND_API_KEY` en `WELCOME_FROM` ingesteld zijn. Zonder die sleutels krijgen ouders niets en weten ze niet dat er niets komt.
4. **De overgang naar Pro** rond 500 Elo is nu één kortingscode. De ouder ziet niet waarom het kind klaar is voor de volwassen app.

### Verbeterprocessen
| # | Proces | Hoe | Prio |
|---|---|---|---|
| K1 | **Installatie in één flow** | Na betaling meteen "Wie speelt er? (naam)", dan "Kids mode als startscherm op dit toestel?", dan de eerste les. Aanmelden pas na de eerste les (eerst waarde). | P1 |
| K2 | **Ouderlijk toezicht in 60 seconden** | Eén kaart per toestel (Android: Family Link, iPhone: Schermtijd), met 3 schermafbeeldingen en de knop "Ik heb het ingesteld". Daarna toont de app de beloningsminuten als "klaar om te geven". | P1 |
| K3 | **Rapporten zichtbaar maken** | Zonder e-mailsleutels: een rapport in de hoek voor de ouders ("Dit had je per mail gekregen") en een melding voor de eigenaar. Met sleutels: een testmail bij de eerste instelling. | P1 |
| K4 | **Beloning die gezinnen echt gebruiken** | Een weekdoel voor het gezin ("3 lessen = 45 minuten op zaterdag"), naast de minuten per dag. Ouders kunnen kiezen: een dagelijks of een wekelijks beloningsmoment. | P2 |
| K5 | **Volgen zonder pushen** | In de wekelijkse mail: lessen, puzzels, het bot-niveau en één zin uitleg ("Lou kan nu een vork zien"). Geen ranglijsten, geen tijdsdruk. | P2 |
| K6 | **Pad naar Chess.com** | Na het 400-niveau: een korte checklist voor de ouder (ChessKid of een account van de ouder, alleen vrienden, chat uit). Pas daarna de link. | P2 |
| K7 | **Overgang naar Pro** | Bij de mijlpaal een rapport voor de ouder: "Dit kan Lou nu, dit is de volgende stap". Daarbij de Pro-proefperiode met de 20 % korting en uitleg wat Pro voor een kind van 500 tot 800 Elo doet (de openingscursussen op Level 1 en 2, de Trimbot op eigen partijen). | P2 |
| K8 | **Twee kinderen, één ouder** | Kindprofielen in één account (nu één kind per account). | P3 |

**Hoe de ouder het beleeft** (doel): "Ik betaal, mijn kind leert binnen 2 minuten de eerste regel, ik krijg elke zondag een korte mail, en de schermtijd is een beloning in plaats van ruzie."

**Meetpunten**: van betaling naar de eerste les binnen 10 minuten (doel 80 %) · ouders die een beloning geven in week 1 (doel 50 %) · open rate van het weekrapport (doel 45 %) · nog actief na 30 dagen (doel 60 %) · van mijlpaal naar een Pro-proef (doel 15 %).

---

## 2. Ouderen (Calm mode, `#seniors`, landingspagina `/seniors`)

### Wat er nu is
- Grote letters (L en XL), de appbalk verborgen, één ding tegelijk op het scherm, geen klok, geen badges, geen verkoopkaarten.
- **Het pad**: 1. de regels, 2. de basisideeën, 3. een rustige computer (100 tot 500, elke zet kan terug), 4. tegen mensen spelen (twee spelers op één scherm, of Chess.com / Lichess met een korte gids).
- **Herhaling**: een les telt pas als geleerd na twee verschillende dagen. "Vandaag" toont eerst de lessen om te herhalen.
- **Beweegpauzes**: 2 minuten na elke les en partij, ook in een zittende versie. Aanbevolen of verplicht.
- **Familie**: "Stuur een update" deelt de week via het deelmenu van de telefoon of via e-mail. Alles blijft op het toestel.
- De landingspagina noemt het onderzoek zonder medische beloftes ("wat je niet gebruikt, verlies je" als motivatie, niet als claim).

### Knelpunten
1. **Inloggen en installeren** zijn de grootste drempels voor deze groep.
2. **Aanraakdoelen en contrast**: de basis is goed, maar nog niet op elk scherm getest met XL-tekst.
3. **Er is geen betaalpad**: Calm mode is nu helemaal gratis, zonder brug naar Pro.
4. **De voorleesstem** gebruikt de stem van het toestel. Die klinkt soms robotachtig.

### Verbeterprocessen
| # | Proces | Hoe | Prio |
|---|---|---|---|
| O1 | **Start zonder account** | Calm mode werkt al zonder account. Laat dat zien: "Je hoeft niets in te vullen". Bewaren via de familie ("Laat je kleinkind dit instellen") met één link die het toestel koppelt. | P1 |
| O2 | **Toegankelijkheid testen** | Op elk Calm-scherm: aanraakdoelen van minstens 48 px, contrast AA, geen tekst onder 20 px bij XL. Een vaste test in de suite (zoals P1 nu voor de landingspagina). | P1 |
| O3 | **Langzaam tempo, vaste herhaling** | Na 7 dagen een "terugblik": 3 lessen van vorige week opnieuw, zonder fouten te tellen. De rustige computer begint elke sessie één niveau lager dan het hoogste. | P2 |
| O4 | **Beweging als vaste gewoonte** | Een weekoverzicht van de beweegpauzes, ook in de familie-update ("5 beweegpauzes deze week"). Een geluidje bij het einde van de pauze. | P2 |
| O5 | **Pad naar online spelen** | Een stap "Mijn eerste online partij" met één spelvorm (Lichess, 15+10, alleen tegen mensen van hetzelfde niveau) en een printbare kaart. | P2 |
| O6 | **Pad naar Pro** | Pas na 30 dagen en minstens 10 geleerde lessen: "Wil je de cursussen van een coach?" met de proefperiode van 7 dagen voor EUR 0. Dezelfde rustige stijl, geen pop-up maar een kaart op "Vandaag". | P3 |
| O7 | **Een menselijke stem** | De lessen van Calm mode als Coach Lanckriet-audio (dezelfde ElevenLabs-flow als bij de MSPC-pagina), trager voorgelezen. | P3 |

**Meetpunten**: dag 2 terug (doel 50 %) · lessen geleerd na 2 weken (doel 6) · beweegpauzes per week (doel 4) · familie-updates gedeeld (doel 30 % van de actieve spelers).

---

## 3. Regulier en Pro (de hoofdapp)

### Wat er nu is
- **Onboarding met waarde eerst**: de review van de laatste verloren partij, zonder account. Daarna het cadeau (de 2000 Elo Roadmap), installeren, de onboarding-quest, de Sprint, de proefperiode van dag 7, en daarna de eenmalige maand van EUR 25.
- **MSPC en Trim**: de Trimbot op elke partij, Working Points uit alle partijen (LC119), wat elke fout kost in Elo, één les voor het belangrijkste Working Point en een schema van 3 sessies per week.
- **DM-conversie (nieuw in 9.96.0)**: de juiste tags op elke lead, openers in Kyenzo's eigen schrijfstijl, de brug naar de app met een persoonlijke link per lead, de hele chat mee naar de app, het PRO-keuzemenu (uitleg, video, interactieve tour) en een bulk-update met preview, batches en Copy & open.
- **Retentie**: dag-2, dag-3 en dag-7 berichten van Kyenzo in de app, +50 Elo, uitdagingen, de Sprint met de 13e maand, de vraag voor het opzeggen (LC128).

### Knelpunten
1. **Het 24-uursvenster van Instagram**: de API mag alleen sturen naar mensen die de laatste 24 uur iets schreven. Op 9 december 2026 waren dat 0 van de 170 leads. De bulk-update loopt dus vooral via Copy & open, en dat kost Kyenzo tijd.
2. **De meeste leads zijn stil** (149 van de 170 hebben de tag `no_reply`). Er moet een reden komen om opnieuw te antwoorden, en die moet waarde geven (een review), geen druk.
3. **Te veel losse concepten**: 99 openstaande follow-up drafts. Een draft die niemand verstuurt, is ruis.
4. **De personal link** gaf sinds 9.94.0 een fout. Het Activity log weigerde regels van het type `invite`. Dat is in 9.96.0 hersteld.

### Verbeterprocessen
| # | Proces | Hoe | Prio |
|---|---|---|---|
| R1 | **Dagelijkse DM-routine van 15 minuten** | Inbox › "Needs a reply" › elke draft lezen, Send (binnen 24 uur) of Copy & open. Daarna Bulk update › "Copy & open list" voor 10 mensen per dag. Het lijstje toont wie het eerst moet. | P1 |
| R2 | **Bulk-update in golven** | Golf 1: wie de laatste 30 dagen antwoordde. Golf 2: 30 tot 90 dagen. Nooit twee keer binnen 7 dagen (de app bewaakt dat). Meten: geopende links en aanmeldingen per golf (staat in de lijst). | P1 |
| R3 | **De review als gespreksopener** | Wie de link opent, krijgt na 3 minuten de review in de app. Kyenzo stuurt in de DM één zin met de belangrijkste fout ("je zette je dame op h5 en verloor de partij op zet 4"). Dat opent het 24-uursvenster weer. | P1 |
| R4 | **PRO-menu meten** | Per optie (1, 2, 3) het aantal keren gekozen, en welke optie tot een proef leidt. Zet de video bij optie 2 zodra hij klaar is (#dm-funnel › woord PRO › Option 2 › Video). | P1 |
| R5 | **Concepten opruimen** | Een follow-up draft die ouder is dan 7 dagen en niet verstuurd werd, vervalt automatisch (status discarded, niet gewist). De bulk-update vervangt ze nu al. | P2 |
| R6 | **Meta's Human Agent-goedkeuring aanvragen** | Daarmee mag de API 7 dagen na het laatste bericht antwoorden (nu 24 uur). Dat bespaart de meeste Copy & open-werk. In de app: de instelling `human_agent` aanzetten na de goedkeuring. | P2 |
| R7 | **Onboarding tot de eerste les** | Meten: van de review naar het MSPC-schema naar de eerste les. De grootste uitval ligt waarschijnlijk tussen de review en het aanmelden. | P2 |
| R8 | **Retentie via het schema** | Elke week een "weekscore" in de coach-chat: 3 van de 3 sessies gedaan, minder blunders per partij. Een gemiste week geeft één vriendelijk bericht, nooit twee. | P2 |
| R9 | **Coach-workflow** | Eén scherm "Vandaag voor Kyenzo": DM-drafts, guest-threads in #dm-funnel, coach-chat ongelezen, opzegredenen. Nu staan die op vier plaatsen. | P2 |

**Meetpunten (per maand, afgeleid van het KPI-model met 16 nieuwe Pro-leden)**: geopende persoonlijke links · aanmeldingen via een link · reviews afgerond · gestarte proefperiodes · omgezet naar Pro · antwoordtijd van Kyenzo (mediaan) · minuten per dag aan DM's.

---

## 4. Extra verbeterpunten (eigen voorstellen)

### UX
- **Eén startpunt voor de eigenaar**: een "Vandaag"-dashboard (zie R9) met de vijf dingen die vandaag aandacht vragen, gesorteerd op omzetimpact.
- **Minder pop-ups, meer kaarten**: LC88 houdt nu al één gids tegelijk. Doe hetzelfde voor alle verkoopmomenten: hoogstens één aanbod per dag per speler.
- **De Pro-tour als vaste uitleg**: link `#pro-tour` ook op de Upgrades-pagina en in de mail na de proefperiode, niet alleen in de DM's.

### Conversie
- **Bewijs bij elke stap**: op de Upgrades-pagina één echt resultaat van een speler met dezelfde rating als de bezoeker (uit de Wall of Love, gefilterd op Elo).
- **Prijs per week** staat al op Upgrades. Zet dezelfde zin in optie 1 van het PRO-menu en in de Pro-follow-up.
- **Een A/B-test op de brug** (de boodschap na "wat houdt je tegen?"): de champion tegen een korte versie met alleen de link. De Playbook kan dat al.

### Automatisering
- **Uurlijkse job** (`lc132-smm-hourly`): tags corrigeren en drafts voor open leads. Hij draait al. Volgende stap: oude follow-up drafts laten vervallen (R5).
- **Automatische terugkoppeling**: wanneer iemand via een link aanmeldt, krijgt de lead een notitie in het Activity log en verschijnt hij in de Inbox-weergave "In the app". Voeg een melding toe voor Kyenzo ("Anna heeft haar review geopend").

### Betrouwbaarheid
- **Elke nieuwe log-soort testen**: de fout van 9.94.0 (het log weigerde `invite`) bestond omdat de tests een vereenvoudigde tabel gebruikten. De SQL-test van 9.96.0 gebruikt nu de echte tabellen. Houd dat zo voor elke nieuwe SMM-functie.
- **Een rookproef na elke deploy**: na een SQL- of functie-update een klein script dat `smm_invite_create`, `smm_bulk_preview` en `lc129_trigger_test('PRO')` op de live database aanroept met een testlead.
- **TikTok los houden**: TikTok heeft een eigen status (Setup check). Een TikTok-fout mag nooit Instagram of de app blokkeren. Zo is het nu ook gebouwd.

### Tijdwinst voor Kyenzo
- Snelle antwoorden (Playbook › Quick replies) voor de 10 meest gestelde vragen.
- De bulk-update vervangt het handwerk van "iedereen opnieuw aanschrijven". De persoonlijke links maakt de app zelf.
- De Trimbot-draft bevat nu het Working Point, het alarmsignaal en de actieve gedachte. Kyenzo hoeft alleen nog te lezen en op Send te drukken.

---

*Bijwerken wanneer een proces live gaat. Zet dan de prioriteit om naar ✓ met de versie.*
