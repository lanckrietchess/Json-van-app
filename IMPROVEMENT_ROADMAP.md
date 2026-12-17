# IMPROVEMENT_ROADMAP.md — Lanckriet Chess Training Hub (v2, 17 december 2026)

Dit document hoort bij release 9.112.0 (PR #102). Het vervangt de versie van 9.111.0. Alles hieronder is gebouwd op:
- de echte cijfers van de laatste 30 dagen uit Supabase (`lc94_funnel`, `lc126_invites`, `lc129_guest`; jouw eigen toestellen en testers tellen niet mee);
- wat ik in de app zelf zag op een telefoonscherm.

Elk project heeft dezelfde vorm:
- **Wat** we bouwen;
- **Waarom**: het lek of de kans, met cijfer waar dat kan;
- **Hoe**: concreet, met de module waar het in komt;
- **Meten**: welk getal moet bewegen;
- **Werk**: S = een dag, M = enkele dagen, L = een week of meer.

Waar ik iets niet zeker weet, staat dat er. Ik verzin geen cijfers.

---

## 0. In één minuut

1. **Het grootste lek zit vóór de review, niet bij de prijs.**
   - 134 nieuwe toestellen openden de app. Maar 21 gaven een username, en 9 kregen hun eerste review.
   - In de DM-flow is het nog scherper: 22 mensen openden je DM, maar 2 vulden hun username in.
   - De oorzaak heb ik gevonden en in 9.112.0 opgelost (zie 1.1).
2. **Niemand zag de Pro-tour of het aanbod**, omdat bijna niemand tot de review kwam. Prijs en aanbod testen heeft pas zin als stap 1 lekdicht is. Dus: eerst frictie, dan waarde, dan prijs.
3. **9.112.0 zet de pijnpunten om in Pro-verkoop**:
   - elke werkpunt-kaart noemt de pijn, het Elo-verlies, de oplossing in Pro en heeft één knop "Fix this with Pro";
   - die knop opent de uitleg (Think / Theory / Trim, het coach-anker, de tour) en de checkout.
4. **Nieuw in 9.112.0**:
   - de review maakt zelf een werkpunt;
   - de DM-berichten worden vertaald, ook op telefoons;
   - gratis AI in twee tikken;
   - studentengames komen naar jouw Creator Studio, kopers eerst;
   - een knop "Record framework video" in je DM's.

---

## A. De cijfers: waar mensen afhaken (laatste 30 dagen)

| Stap | Toestellen | Van de vorige stap |
|---|---|---|
| App geopend (`first_open`) | 134 | – |
| Username ingevuld (`name_entered`) | 21 | 16 % |
| Eerste review klaar (`first_review_done`) | 9 | 43 % |
| App geïnstalleerd (`install`) | 8 | – |
| Schema gezien (`plan_seen`) | 4 | – |
| Ingelogd (`signed_in`) | 3 | – |
| Terug op dag 2 (`day2_return`) | 3 | – |
| Paywall gezien (`paywall_seen`) | 2 | – |
| Checkout gestart | 1 | – |
| Betaald | 0 | – |

DM-flow (persoonlijke link):
- 22 mensen kwamen aan;
- 2 kregen een reviewkaart;
- 0 startten de tour.

**Wat dit zegt:**
- Op 134 bezoekers verlies je er 113 vóór ze één waarde-moment zien. Daar zit 80 % van de groei.
- Bij 10 % meer mensen die tot de review komen, kijken er drie keer zoveel naar je aanbod.
- Wees voorzichtig met conclusies verder in de trechter: de aantallen zijn er te klein (onder de 10).

---

## 1. Minder frictie

### 1.1 De username-stap in de DM (OPGELOST in 9.112.0)
- **Wat ik vond:**
  - In een Instagram- of TikTok-browser (ongeveer 390 × 640) stonden de twee username-vakjes en de knop "Claim my free game review" onder de vouw, in de eigen scroll van de chat.
  - Het enige vak in beeld was "Write to Kyenzo…".
  - Iemand typte op 16 december zijn username twee keer in dat chatvak. Dat ging als bericht naar jou, en er startte geen review.
  - Van de 12 mensen sinds 16 december stopten er 11 hier.
- **Wat 9.112.0 doet:**
  - Zolang de username ontbreekt, vraagt het chatvak onderaan (dat altijd in beeld staat) zelf de username: "Chess.com or Lichess username" met de knop "Claim".
  - Een naam of profiellink daar start de review. De app zoekt de site zelf: eerst Chess.com, dan Lichess, via hun publieke API's.
  - Een gewone vraag gaat nog altijd naar jou, met een hint erbij.
  - De tip en de content-balk wijken; de twee vakjes blijven in het gesprek voor wie beide accounts wil geven.
  - De badge "Status unlocked: OG" die in de eerste seconden over je welkomstbericht sprong, wacht nu tot na deze stap.
- **Meten:**
  - `dm_claim` / `dm_open` moet van 9 % naar boven de 50 %.
  - Kijk na 7 dagen in #growth of #dm-funnel.

### 1.2 Eén vak in plaats van twee (grotendeels GEDAAN)
Het chatvak is nu dat ene vak, en de site zoekt de app zelf. Volgende stap (S): de twee vakjes in het gesprek inklappen achter "I have both accounts", zodat er echt maar één vraag op het scherm staat. Meten: `dm_claim` / `dm_open`.

### 1.3 Geen account? Toch een review
- **Wat:** wie geen Chess.com of Lichess heeft, krijgt in de DM de knop "I don't have an account". Die opent een mini-review op een partij van jou (Kyenzo's Games), met dezelfde kaart, hetzelfde werkpunt en dezelfde tour.
- **Waarom:**
  - Veel kinderen en ouders, en een deel van je TikTok-publiek, spelen op de schoolapp of offline.
  - Nu is er voor hen een doodlopende weg. Alleen de landing heeft zo'n link.
- **Meten:** het aandeel mensen dat een review krijgt. **Werk:** M.

### 1.4 De ManyChat-stap
- Je zei: de naamstap gaat niet makkelijker via ManyChat. Klopt: ManyChat vult `{{username}}` alleen in als de persoon die eerst heeft getypt.
- De link `/l/<code>/{{username}}` werkt al (9.80.0). Vult iemand zijn naam in ManyChat in, dan slaat hij stap 1.1 helemaal over.
- **Advies:** vraag in de ManyChat-flow "What's your Chess.com or Lichess name?" vóór de link. Het is één bericht extra in ManyChat, maar je wint een stap in de app. Optioneel, geen code nodig.

### 1.5 Laadtijd van de eerste review
- **Wat:**
  - Toon de bekende "Step 1 of 2" al vóór de eerste partij binnen is.
  - Toon meteen het bord van de verloren partij, met de zetten die al gespeeld zijn.
  - Stockfish rekent in de achtergrond.
- **Waarom:** 21 mensen gaven een naam, 9 kregen hun review. Een deel haakt af tijdens het wachten:
  - `closed_early` en `engine` staan in de reden-log;
  - de meeste mensen sluiten zonder reden.
- **Meten:** `first_review_done` / `name_entered` van 43 % naar boven de 70 %. **Werk:** M.

### 1.6 De installatie-stap laten zoals hij is
Jij wilt dit duwtje houden, en dat is logisch. Wel één aanpassing: toon de installatie-vraag nooit vóór de eerste review. Ook niet als de link van de landing komt. Nu is dat zo (9.105.0); hou het zo bij elke nieuwe flow.

### 1.7 De tour zoals hij is
Je vindt hem niet te lang, en hij blijft. In 9.112.0:
- zegt de tour "schedule" zoals jij het zegt ("SKED-jool"). Het Engelse woord is correct gespeld; het probleem was de Britse uitspraak "SHED-yool" van de stemmen;
- maakt de workflow "Tour audio" de twee clips opnieuw met jouw stem.

### 1.8 Taal: duidelijk en eerlijk
9.112.0 vertaalt de automatische berichten ook op telefoons:
- via de gedeelde cache, en dan DeepL of MyMemory;
- alleen echte automatische berichten. Jouw eigen berichten en die van de persoon nooit.

Bovenaan de DM staat in hun taal: "The automatic messages come in your language. If you want to talk to Kyenzo himself, write in English or Dutch: he answers only in those two languages."

**Volgende stap (S):** zet het geheim `DEEPL_API_KEY` in Supabase (gratis plan, 500.000 tekens per maand). DeepL is merkbaar beter dan MyMemory en het gratis plan is ruim genoeg.

---

## 2. Meer perceived value van Pro

### 2.1 Pijn → oplossing per werkpunt (GEDAAN in 9.112.0)
Elk werkpunt en elke fout in het schema (#my-plan, #system) en in de review toont:
- de pijn in hun woorden, bijvoorbeeld "You lose games in the first 15 moves";
- wat het kost (≈ Elo);
- "Fully covered in Pro" en de belofte, bijvoorbeeld "Get my whole repertoire, every line and level, easy to train today";
- één knop "Fix this with Pro".

De tags volgen nu jouw regel:
- **Book** = jouw verhaal en systemen, alleen voor het denksysteem zelf. Dat zit ook in Pro.
- **Pro** = al je cursussen in de app. Dit is de standaard.
- **VIP** wordt nooit geduwd.

### 2.2 Think / Theory / Trim als verkoopverhaal (GEDAAN)
De knop opent "Your best support: Pro" met jouw drie zinnen:
- think correctly with less chaos;
- everything from my repertoires and courses to convert;
- every game a learning moment.

Daarna het coach-anker ("a private coach costs about €80 an hour…"), Upgrade en de Pro-tour.

**Te checken door jou:** klopt €80 per uur als prijs van een privécoach in jouw markt? Pas het aan in `lc145.js` (`anchorHTML`) of vraag het me.

### 2.3 Hun eigen getallen als bewijs
- **Wat:** onder het Pro-aanbod staat één regel met hun eigen data, bijvoorbeeld "In your last 37 games you lost ≈ 140 Elo to Specifics and ≈ 60 to the clock. Pro trains exactly these two."
- **Hoe:** LC126 `costs()` en LC119 hebben die getallen al. LC138 `offer` en LC145 `supportHTML` krijgen ze mee.
- **Meten:** `pro_click` / `offer_seen`. **Werk:** S.

### 2.4 "Record framework video" (GEDAAN in 9.112.0)
- In #dm-funnel staat boven elk gesprek de knop "🎥 Record framework video".
- Je ziet hun schema als slides (werkpunten met pijn en tag, hun drie fouten op een bord, een Pro-slide) met jouw camera erbij.
- Je neemt op en stuurt het in één klik naar hun DM. Daar speelt het af als video.
- **Advies:** doe dit voor iedereen die de tour deed en niet kocht. Een persoonlijke video van 60 tot 90 seconden verkoopt beter dan elke automatische tekst.
- **Meten:** het verschil in aankopen tussen mensen met en zonder video. Daarvoor bestaat `video_at`.

### 2.5 Wat zit er in Pro: één scherm met jouw cijfers
- **Wat:** een pagina "What's inside Pro" met tellers uit `content.json`: aantal openingshoofdstukken en lijnen per niveau, middenspellessen, eindspelregels, posities uit jouw partijen. Geen beloftes, alleen hoeveelheden die kloppen.
- **Waarom:** "everything" is vaag. "1.840 lines in 5 levels" is tastbaar.
- **Werk:** S. De getallen komen uit de data zelf, nooit hardcoded.

### 2.6 Een gratis proefstuk van elk deel
- **Wat:** elk werkpunt in het schema heeft één gratis oefening uit het Pro-deel dat het oplost. Daarna komt het slot met dezelfde "Fix this with Pro"-knop.
- **Waarom:** mensen kopen wat ze al geproefd hebben. LC124 heeft al gratis hoofdstukken. Koppel die aan het werkpunt.
- **Werk:** M.

---

## 3. Meer resultaat voor de spelers

### 3.1 Het weekritme afdwingen, vriendelijk
- **Wat:** het schema (#schedule) heeft drie sessies per week. Stuur op de afgesproken dag een automatisch bericht in hun DM: "Today: session B, 12 minutes. Your Working Point: Specifics."
- **Hoe:** LC126 heeft de dagen al. Er is een server-tick nodig zoals `lc135_tick`, plus een `lc72_auto`-tekst.
- **Meten:** `day7_return`, nu 1 op 30 dagen. **Werk:** M.

### 3.2 Vóór en na: elke 10 partijen
- **Wat:** na elke 10 nieuwe partijen een kaart "Since your plan started" met fouten per partij, het werkpunt dat zakt en de rating. Alleen verbeteringen die echt zo zijn, zoals in LC106.
- **Waarom:** resultaat zien = blijven = kopen. Het is ook proof voor jou (zie 8).
- **Werk:** S. `progress7` van LC139 bestaat al, maar loopt maar één keer.

### 3.3 Werkpunt "afgerond"
- **Wat:** een werkpunt dat in 15 partijen niet meer terugkomt, krijgt "Fixed" met een badge en XP. Het volgende werkpunt schuift door.
- **Waarom:** een gevoel van vooruitgang. Nu groeit de lijst alleen.
- **Werk:** M (Framework + LC119).

### 3.4 De review van elke nieuwe partij in één tik
- **Wat:** LC119 analyseert al elke nieuwe partij. Toon bovenaan Home: "Your game vs X (lost): your biggest moment, 1 tap".
- **Werk:** S.

---

## 4. Meer omzet en conversie

### 4.1 Eerst de trechter lekdicht
Zie sectie 1. Zonder dat zijn alle prijsexperimenten ruis.

### 4.2 De checkout korter maken
- **Wat:** van "Upgrade to Pro" naar Stripe zijn er nu twee schermen (LC99-voorwaarden en dan Stripe).
- **Hoe:** zet de voorwaarden en het vinkje in de support-sheet zelf. Dan is er één tik minder.
- **Let op:** het vinkje en de herroepingstekst moeten blijven (de juridische regel van 9.65.0). Alleen de plaats verandert.
- **Werk:** S.

### 4.3 Betalen zonder account, inloggen erna
Dat werkt al via `client_reference_id` + `lc140_claim_device`. Test het zelf één keer met een echte betaling van €0 (trial) in een privévenster, want dit is nooit live gebeurd.

### 4.4 Eén aanbod met een deadline die klopt
- De 10-tokens-bonus binnen het uur (LC138) staat er al.
- **Advies:** test na 30 echte aanbiedingen of hij helpt (A/B in LC137). Zet hem uit als hij niets doet; een nep-gevoel van haast schaadt je merk.

### 4.5 Coaching (VIP-tier) los verkopen aan wie erom vraagt
- **Wat:** het triggerwoord COACHING bestaat. Voeg een vaste prijs toe, bijvoorbeeld "one 45-minute call + framework video". Dat kan een Payment Link zijn.
- **Waarom:** het geeft een duur anker naast Pro. Duw het niet, maar wie vraagt, kan meteen.
- **Werk:** S (Payment Link + tekst). Jij beslist de prijs.

### 4.6 Jaar-Pro als "€3,84 per week"
Dat staat er al (LC128). Herhaal het in de support-sheet (gedaan in 9.112.0 via `priceOf`). Verder niets.

### 4.7 Downsell-volgorde
- De volgorde is nu: Pro → (nee) → boek → (nee) → trial of gratis.
- **Advies:** na 30 echte "nee"s kijken welke stap verkoopt. Gebruik daarvoor `lc135_admin` + `lc139_sales`.

---

## 5. Meer dagelijks gebruik

### 5.1 De dagelijkse puzzel uit hun eigen fouten
- **Wat:** elke dag één positie uit hun eigen partijen (LC119 `worst`), met dezelfde "find the better move"-flow als de review. Een streak erbij.
- **Waarom:** hun eigen fout is de sterkste puzzel die er is. Elke dag 30 seconden.
- **Werk:** M.

### 5.2 Pushmeldingen (alleen geïnstalleerd)
- **Wat:** web push voor wie de app installeerde: het weekritme (3.1), een nieuw bericht van jou, de dagpuzzel.
- **Hoe:**
  - service worker + VAPID-sleutels in Supabase secrets;
  - op iPhone alleen vanuit de beginscherm-app.
- **Werk:** L. **Kosten:** geen.

### 5.3 De streak die vergeeft
Eén gemiste dag mag ("freeze", één per week). Dit is de regel van je boek: "if you skip one, don't skip two".

---

## 6. Een cult-achtige following

### 6.1 De MSPC-identiteit
- **Wat:** een naam en een badge voor wie de 30 dagen afrondt, bijvoorbeeld "MSPC Graduate", zichtbaar op hun profiel en het leaderboard.
- **Waarom:** mensen worden lid van een methode, niet van een app.
- **Werk:** S (LC109 + badge).

### 6.2 Wekelijkse "Kyenzo reviews your game" live
- **Wat:** één stream of video per week waarin je een studentenpartij uitlegt. De partijen komen uit de nieuwe Student Games (9.112.0), kopers eerst.
- **Waarom:** kopers zien hun eigen partij bij jou. Dat is waar mensen over praten.
- **Werk:** geen code. De Creator Studio heeft nu "Student games".

### 6.3 Leaderboard per werkpunt
- **Wat:** "Most Specifics leaks fixed this month". Het meet vooruitgang, niet Elo, zodat 800-spelers ook kunnen winnen.
- **Werk:** M.

### 6.4 Rituelen in de community
- Vaste momenten: maandag het weekdoel, vrijdag de "best save of the week" (een ingestuurde redding).
- **Werk:** S. Het is vooral jouw ritme.

---

## 7. Meer feedback krijgen

### 7.1 De vraag op het juiste moment
- Feedback vraag je nu in `wait_body` en via de knop in de DM. Het beste moment is net nadat ze iets kregen: na de review, na het schema, na hun eerste "Fixed".
- **Hoe:** één vraag (1 tot 5 sterren), geen formulier. Bij 4 of 5 komt de vraag "May I share this?" (LC141 regelt de toestemming).
- **Werk:** S.

### 7.2 Waarom niet gekocht?
- **Wat:** bij "Maybe another offer" één keuzevraag: too expensive / not now / not sure it works / other.
- **Waarom:** nu weet je niet waarom er 0 betaald werd.
- **Werk:** S (`lc139_reason` kind `offer` bestaat al).

---

## 8. Meer proof krijgen

### 8.1 Proof uit de data, met toestemming
- **Wat:** wie +50 Elo haalt (LC126 `elo50` bestaat al) krijgt een kaart "Share your progress". Die toont een PNG met hun voor/na, zonder namen tenzij ze dat aanzetten. De kaart gaat ook naar de Wall of Love-wachtrij bij jou.
- **Werk:** M.

### 8.2 De studentengames als case studies
De Creator Studio pakt nu studentmomenten. Vraag bij elke video die je maakt in hun DM toestemming om hun naam te tonen (de username-switch van LC141).

### 8.3 Het getal op de landing
Zodra er 10 echte resultaten zijn: "Players following the plan made N fewer mistakes per game after 4 weeks". Berekend, nooit gekozen. **Werk:** S.

---

## 9. De contentmachine (nieuw in 9.112.0)

- **Studentengames:**
  - Elke geanalyseerde partij van een speler gaat (met toestemming; standaard aan, uit te zetten) naar jouw database.
  - Er gaan maximaal 2 slechte en 2 goede momenten per partij mee. Tegenstandersnamen gaan nooit mee.
  - In Creator Studio > ♞ Position kies je "Student games". Kopers (VIP, Pro, boek, tokens) komen eerst, daarna de grootste fout.
  - "Make a project" markeert het moment als gebruikt.
- **Framework-video's:** zie 2.4.
- **Volgende stap:** een wekelijkse lijst "10 best student moments this week" in #dm-funnel, zodat je in één keer kunt opnemen. **Werk:** S.

---

## 10. Meten en testen

- Eén dashboard is genoeg: #growth (LC137 + LC139).
- Voeg toe: `dm_claim / dm_open` als eerste kaart, met de doelwaarde 50 %.
- **Regel:** geen winnaar kiezen onder de 30 per variant. LC137 doet dat al.

---

## 11. Volgorde

**Nu (week 1):**
1. PR #102 mergen (9.111.0 + 9.112.0).
2. Na 7 dagen `dm_claim / dm_open` bekijken.
3. `DEEPL_API_KEY` zetten.
4. Voor elke tour-zonder-aankoop een framework-video opnemen.

**Week 2–3:**
- 1.2 één vak;
- 1.5 snellere review;
- 2.3 hun eigen getallen;
- 4.2 korter afrekenen;
- 7.2 waarom niet gekocht.

**Week 4–6:**
- 3.1 weekritme in de DM;
- 3.2 vóór en na;
- 5.1 dagpuzzel;
- 1.3 review zonder account.

**Daarna:**
- 5.2 push;
- 3.3 werkpunt afgerond;
- 6.3 leaderboard per werkpunt;
- 8.1 proof-kaarten.

---

## 12. Eerlijk: wat niet getest is

- **Echte telefoons:** getest is in Chromium op 390 × 640 en 360 × 740, niet in de echte Instagram- of TikTok-browser. Test de DM-flow één keer zelf vanuit een Instagram-DM met `?test=1` achter de link.
- **MyMemory:** werkt live (getest via de database, Frans). De kwaliteit is matig en er is een daglimiet per IP. DeepL is beter.
- **Opnemen in Safari:** MediaRecorder op iPhone/Safari geeft mp4 en geen webm. Opnemen is bedoeld voor jouw computer (Chrome).
- **Video's uploaden:** de bucket en de schrijfregel staan live, maar een echte upload van 20–50 MB heb ik niet gedaan. Doe één testvideo naar een test-DM.
- **Chrome's eigen AI:** werkt alleen in Chrome op een computer met het model gedownload. Op telefoons blijft de gratis Gemini-sleutel de weg.
- **Kleine aantallen:** alle cijfers in sectie A zijn klein. Behandel ze als signaal, niet als bewijs.
