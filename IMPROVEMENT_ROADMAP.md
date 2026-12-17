# IMPROVEMENT_ROADMAP.md — Lanckriet Chess Training Hub

Versie 17 dec 2026, na build **9.111.0** (branch `leak-tags-mspc-schedule`).
Eerlijke analyse van wat nieuwe spelers uit Instagram- en TikTok-DM's nog tegenhoudt, en wat de waarde van Pro groter maakt.

---

## 0. Wat er in 9.111.0 veranderd is

| # | Vraag | Wat er nu staat |
|---|---|---|
| 1 | Werkpunt → oplossing | Elk werkpunt, elke fout en elke lekkende fase in het schema (`#my-plan` en `#system`) krijgt één tag. "Fully covered in Pro" voor openingen die van de theorie afwijken, middenspelplannen en eindspelen. "Covered in Book" voor blunders die blijven terugkomen omdat er geen reviewkader is. "Covered in Book / Pro" voor tactiek, rekenen en de klok. De tag linkt naar de pagina die het traint. Onderaan staat één rustige kaart: "Your best support to fix these leaks fast is Pro", met één knop. VIP verschijnt alleen als één lek lang blijft en duur is (≥ 150 Elo, ook in oude games). Pro-leden zien "In your Pro" en geen kaart. |
| 2 | Lege staat | Zonder games is het schema nooit leeg. Er staat één duidelijke stap (je Chess.com- of Lichess-naam; de import start op de achtergrond). Daaronder, rustig: een voorbeeldschema op een echte stelling, en de opties boek €9,99, gratis proef en Pro. |
| 3 | MSPC + dynamisch | Bovenaan het schema staat "Built on the MSPC System", met de vier letters en je grootste lek gemarkeerd. Ook staat er uit hoeveel recente games het schema komt en wanneer het is bijgewerkt. Het schema bouwt zichzelf opnieuw op na elke nieuw geanalyseerde game, op dezelfde tab en scrollpositie. Het rekent met de 100 meest recente games. |
| 4 | Telefoon | Getest op 360 px: geen horizontaal scrollen (schema, alle tabs, `#system`, DM-review, lege staat). Op touchscreens zijn knoppen, tabs, chips en tags minstens 44 px hoog. De tourkaart is lager op kleine schermen. |
| 5 | Reviews | De reviewkaart toont nu "What happened" in drie regels. 1: wat je speelde, met de evaluatie van Stockfish (+0.2 → −2.9, −3.1 pionnen). 2: de concrete straf (mat, hangend stuk, vork, slechte ruil, genegeerde dreiging). 3: de betere zet plus de MSPC-stap die hem vindt. Daarbij staan tags zoals "Hanging piece", "Allowed mate", "Missed fork" en "King safety down". Alles komt van het bord (chess.js) en de cijfers van Stockfish; er wordt niets gegokt. "Your thought process" (de gok wat er in je hoofd gebeurde) is weg. De centipawn-bug is ook weg: eerst stond er "−312.0 points" in plaats van "−3.1". De kaart in de eerste review (LC42) krijgt dezelfde strafregel. Bovenaan de review staat waar de game de openingscursus verliet. |
| 6 | Tour | De voice-over spreekt "2105" uit als "twenty-one-oh-five" en "304" als "three-oh-four". Dat gebeurt via een apart `say`-veld; de tekst op het scherm blijft 2105. "Schedule" komt per stap nog maar één keer voor. Er is één vaste stem per tour; zie hieronder waarom de stem wisselde. |

**Waarom de stem wisselde** (drie oorzaken, alle drie gefixt):

1. De eerste stap werd uitgesproken voordat het toestel zijn stemmen had geladen. Die stap kreeg dus de standaardstem, de volgende stappen de en-GB-stem. Bovendien zette `voiceschanged` de keuze halverwege terug.
2. In de in-app browser van Instagram/TikTok mag een nieuw audio-element alleen spelen als een tik het startte. Stappen die automatisch volgden, vielen daardoor terug op de toestelstem, terwijl andere stappen jouw ElevenLabs-opname speelden.
3. Een stap zonder passende opname viel per stap terug.

Nu kiest de tour **één keer** zijn motor: jouw opnames alleen als **elke** stap een opname heeft, anders de toestelstem voor alles. Eén audio-element wordt ontgrendeld bij de tik op Automatic/Manual. Eén vaste toestelstem met dezelfde rate en pitch, van de eerste stap tot de laatste.

**Wat jij nog moet doen:** de workflow "Tour audio (Coach Lanckriet)" draait vanzelf bij de push van deze branch. Hij maakt de clips opnieuw voor de stappen waarvan de gesproken tekst veranderde (app-think, pro-p-think, pro-p-system, app-back). Tot die klaar is, gebruikt de tour overal de toestelstem: consequent, nooit gemengd. Ik kon de mp3's niet beluisteren. Of "schedule" in de oude opname echt dubbel klonk, kon ik dus niet zelf horen. De tekst is aangepast, de nieuwe clips moet je één keer beluisteren.

---

## 1. Frictie die er nog is voor nieuwe spelers uit IG/TikTok-DM's

Eerst de cijfers die we al hebben:

- 13 dec: **70 first opens → 7 namen → 3 reviews**.
- 12–15 dec: vijf echte bezoekers bereikten de DM, maar typten nooit een schaaknaam.

De grootste lek zit dus **vóór** de eerste waarde, niet bij de prijs.

1. **De naamstap in de DM is de grootste muur.** Iemand uit een reel moet in een vreemde app, in een in-app browser, zijn gebruikersnaam typen. Veel mensen weten hun Chess.com-naam niet uit het hoofd, of spelen op de Chess.com-app en kennen de webnaam niet.
   - De ManyChat-flow kan de naam al vragen in Instagram zelf (de diepe link met `?u=`). Dan is de app open en de review al bezig zonder één tik.
   - Waar dat niet kan: toon één voorbeeldreview van een echte game, op 1 tik, terwijl het naamveld eronder blijft staan.
2. **Wachten in een in-app browser.**
   - De eerste review (Stockfish op de telefoon) en daarna 10 games voordat het schema opengaat (tot 12 minuten): dat is lang voor iemand die uit TikTok komt.
   - De analyse pauzeert ook als de tab verborgen is, en in Instagram schakelen mensen constant.
3. **Te veel schermen die "schema" heten.** `#my-plan` (3 tabs), `#system` (MSPC System-pagina, "live schema") en `#schedule` (3 sessies per week) tonen deels hetzelfde, met verschillende kopjes. Een nieuwe speler weet niet welke "zijn" schema is.
4. **Installeren in het midden van de weg.**
   - "Download the app first" vóór het schema, en de installatiemuur op `#system` zonder sluitknop. In Instagram/TikTok betekent dat: de browser wisselen, en op iPhone verlies je je lokale data tenzij je eerst met Google opslaat.
   - Elke wissel kost mensen. De muur is een harde blokkade op het moment dat iemand net waarde wil zien.
5. **De tour is lang en vergrendeld.**
   - 2 minuten, 6 stops, het scherm op slot. Op een telefoon in een in-app browser staat het geluid vaak uit, dus Automatic praat tegen niemand.
   - Mensen die "×" drukken, zien de tags/het schema daarna pas na nog een kaart.
6. **Engelse automatische teksten.** De UI vertaalt (LC117), maar Kyenzo's eigen berichten niet. Spelers die geen Engels lezen, haken af in de DM zelf.

## 2. De perceived value van Pro flink verhogen (zonder rommel)

1. **Maak Pro persoonlijk, met de tags.** Nu staat er per lek "Fully covered in Pro". De volgende stap:
   - één regel bovenaan het schema: "4 of your 5 leaks are trained in Pro";
   - per tag een **voorvertoning van 30 seconden** van precies die les of dat hoofdstuk (eerste stelling + eerste uitleg), met een slotje erna.
   - Waarde zien die op jou gemaakt is, verkoopt beter dan een featurelijst.
2. **Bewijs met hun eigen cijfers.**
   - Na 7 dagen Pro of proef: "blunders per game 2.4 → 1.6, accuracy 71 → 76", uit `#progress`, als DM van Kyenzo.
   - Zelfde cijfers in de offerkaart voor niet-betalers: "dit zou Pro de komende 4 weken met jou trainen".
3. **Eén menselijk moment.** Een nieuw Pro-lid krijgt binnen 24 uur een korte voice note of schermopname van Kyenzo over zijn schema (20–40 s).
   - Bij 16 Pro per maand is dat haalbaar.
   - Het maakt "AI-app" tot "coach die naar mij keek", en het is ook content (met toestemming, LC141).
4. **Drie beloftes in plaats van tien features.** Pro = (1) elke opening van je repertoire, elk niveau; (2) elke game wordt een les (10 diepe reviews per dag); (3) een schema dat je lekken volgt.
   - Dezelfde drie overal: tourslot, offerkaart, `#upgrades`.
5. **Prijs per lek.** "€3.84 per week" staat er al. "Minder dan één privéles per kwartaal voor je hele jaar" zegt hetzelfde, maar dan tegenover het anker van €80 per uur.

## 3. De 3–5 aanpassingen met de grootste impact (in volgorde)

1. **De naam vóór de app vragen (ManyChat) + een voorbeeldreview op 1 tik in de DM.** Raakt de grootste lek (70 → 7). Meet: name_entered / first_open.
2. **Eerste schema na 3 games, niet na 10.**
   - Toon het schema zodra 3 games geanalyseerd zijn (met de tags en de Pro-kaart), en laat de rest stil op de achtergrond bijwerken. Het schema doet dat sinds 9.111.0 vanzelf.
   - Analyseer de eerste 3 op lagere diepte: blunders vind je ook op diepte 8–10.
   - Meet: plan_seen / review_done.
3. **De installatiemuur zacht maken.** Laat het schema eerst zien in de browser. Vraag pas bij het verlaten of bij het tweede bezoek "Save my schedule" (Google/e-mail of installeren), en altijd met een sluitknop. Eén stap tegelijk blijft, maar de waarde komt vóór de vraag.
4. **Eén schemapagina.** Voeg `#my-plan`, `#system` en `#schedule` samen tot één pagina met drie tabs: Waar je staat · Je lekken (met tags) · Wat nu (inclusief de 3 sessies). Oude links leiden ernaartoe. Minder verwarring, en elke speler ziet de tags en de Pro-kaart op dezelfde plek.
5. **Meten welke tag verkoopt.** Log een klik op een tag (`data-lc145-tag`) en op de Pro-kaart (`data-lc145-cta`) als funnelstap in LC137. Dan weet je na 2 weken of "Opening" of "Endgame" de beste verkoper is, en dat stuurt je reels.

Kleiner, maar goedkoop:

- **Tour standaard Manual in in-app browsers.** Daar staat het geluid meestal uit. Kort de tour in tot 4 stops / 60 s.
- **De dag-7-pop-up en de DM-offer laten verwijzen naar de tags:** "Jouw grootste lek (Move) traint Pro zo: …".

## 4. Gratis AI voor de reviews: kan het veilig en schaalbaar?

Kort: **nee, niet als basis.** De deterministische Stockfish-logica van 9.111.0 blijft de motor. AI blijft een optionele laag.

| Optie | Waarom niet als basis |
|---|---|
| **Chrome built-in AI** (Gemini Nano, `LanguageModel`) | Alleen in desktop-Chrome met de juiste versie/hardware. Niet in Instagram/TikTok-webviews, niet op iPhone, niet in Safari. Je doelgroep zit juist daar. |
| **Gratis API-tiers** (Gemini, Groq, OpenRouter free) | Rate-limits per sleutel (per minuut en per dag). Met jouw sleutel voor iedereen loop je bij 50 tegelijk vast. Daarnaast zou de sleutel in de pagina staan, en dat verbiedt de architectuurregel (geen AI op jouw rekening, geen sleutel voor leden in de pagina). Ook de gratis voorwaarden veranderen zonder waarschuwing. |
| **In-browser modellen** (WebLLM via WebGPU) | 1–4 GB downloaden. Geen WebGPU in de meeste in-app browsers en op veel Android-toestellen. Te zwaar voor een eerste review. |

**Wat wel werkt, en er al is:** LC92 (eigen sleutel van de speler of Chrome's AI) mag als extra uitleg ✨ blijven. Elk zet- en veldnaam in het AI-antwoord wordt al gecontroleerd tegen het bord. Een verzonnen zet = antwoord weg.

Volgende stap als je meer "menselijke" zinnen wilt zonder AI: **meer templates per motief**, uit je eigen woorden (pin, deflection, overbelaste verdediger, achterste rij). Dat is volledig gratis en blijft 100 % juist.

---

## 5. Niet getest / eerlijk

- **Vercel-preview.** De nieuwe tags, de lege staat en de review zijn getest in Chromium met een gestubde Supabase, op 360 en 1280 px. Niet op een echte telefoon, niet in de echte Instagram/TikTok-webview.
- **Geluid.**
  - Getest dat er één motor per tour is, en geen mix van opnames en toestelstem.
  - Het ontgrendelen van audio-element en spraak bij de tik is niet getest op een echte iPhone in Instagram.
  - De nieuwe ElevenLabs-clips bestaan pas nadat de workflow gedraaid heeft; beluister ze één keer.
  - De keuze van de toestelstem hangt af van wat het toestel heeft (Google UK English Male / Daniel / Microsoft Ryan / …).
- **Tag-keuzes om te bevestigen.**
  - Klok → "Book / Pro". Ik weet niet zeker of het boek klokdiscipline behandelt.
  - Eindspel → altijd "Pro", ook al zijn de basis-eindspelen (Part 0, Tier 0–1) gratis.
  - Tactiek → "Book / Pro".
  - VIP alleen bij ≥ 150 Elo en een hardnekkig lek.
  - Zeg het als je een andere verdeling wilt: het staat in één tabel (`LC145` `CATS`).
- **Tegenstrijdigheid.** Je regel "altijd maar één volgende stap" botst een beetje met "toon meteen de route naar voorbeeld én opties". Ik koos één grote knop (naam invullen), met daaronder ingeklapt "Not ready yet? See an example and the options".
- `r9110` V3 ("elke stap heeft zijn clip") faalt lokaal tot de workflow de nieuwe clips gemaakt heeft. Dat is verwacht.
