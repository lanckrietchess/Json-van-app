/* landing-i18n.js (9.95.0): the language picker of the landing pages kids.html and seniors.html.
   nl = hand-written (Kyenzo's own market); every other language of the app: Chrome's on-device Translator where the browser has it
   (Chrome on a computer), otherwise the page stays English and the note points to the browser's own "Translate" (Chrome and Safari on
   phones offer it for an English page). The choice is shared with the app (localStorage lc117-lang). Only our own static texts are
   written as HTML; machine translations are written as text. */
(function(){
  "use strict";
  var LANGS=[["en","English"],["nl","Nederlands"],["fr","Français"],["de","Deutsch"],["es","Español"],["pt","Português"],["pl","Polski"],["hu","Magyar"],["hr","Hrvatski"],["nb","Norsk"],["ru","Русский"],["uk","Українська"],["ka","ქართული"],["hy","Հայերեն"],["kk","Қазақша"],["az","Azərbaycanca"],["he","עברית"],["hi","हिन्दी"],["fil","Filipino"],["tr","Türkçe"]];
  var MT={nl:"nl",fr:"fr",de:"de",es:"es",pt:"pt",pl:"pl",hu:"hu",hr:"hr",nb:"no",ru:"ru",uk:"uk",he:"he",hi:"hi",tr:"tr"};
  var page=/seniors/.test(location.pathname)?"seniors":"kids";
  var NL={
    kids:{"hero.h":"Geef je kind <em>schermtijd die het denken traint</em>.","hero.p":"Schaken vraagt een kind om te vertragen, te kijken, te plannen en na een fout opnieuw te proberen. Kids mode van coach Kyenzo Lanckriet maakt daar korte dagelijkse stappen van: de regels, de basis, puzzels en een vriendelijke bot. Geen feed, geen likes, geen vreemden om mee te chatten.",
      "cta.plan":"Kies een abonnement","cta.try":"Probeer de eerste lessen gratis","sci.h":"Wat het onderzoek zegt, eerlijk","sci.1h":"📱 Korte video's en aandacht",
      "sci.1p":"Een overzicht uit 2025 van 71 studies met 98.299 mensen vond dat meer gebruik van korte video's (TikTok, Reels, Shorts) samenging met een zwakkere aandacht en een zwakkere remming: de rem die een impuls tegenhoudt. De meeste studies waren momentopnames, dus ze bewijzen niet dat de video's dat veroorzaken, en dwangmatig gebruik telde zwaarder dan alleen de tijd.<sup><a href=\"#src\">1</a></sup>",
      "sci.2h":"♟️ Wat schaken van een kind vraagt","sci.2p":"Schaken vraagt de omgekeerde gewoonte: bij één probleem blijven, een paar zetten onthouden, kiezen en leven met het resultaat. Dat is oefening in werkgeheugen, plannen en wachten voor je handelt, bij elke zet. In Kids mode herhaalt elke les één regel: stop, kijk, en dan pas zetten.",
      "sci.3h":"🔬 Wat we niet beloven","sci.3p":"Kinderen die schaken, trainen die vaardigheden in het schaken. Of ze overgaan naar school, naar nee zeggen tegen een verleiding of tegen groepsdruk, is niet bewezen: zorgvuldige overzichten vonden kleine effecten die kleiner worden in betere studies.<sup><a href=\"#src\">2</a></sup> Dus geen medische of schoolse claims, alleen dit: schermtijd die je kind laat nadenken in plaats van scrollen.",
      "steps.h":"Vijf stappen, op het tempo van je kind","steps.1h":"Leer de regels","steps.1p":"Hoe elk stuk beweegt, schaak, schaakmat, rokeren en de speciale zetten, telkens één kleine opdracht op het bord.","steps.2h":"De basis","steps.2p":"Je stukken ontwikkelen, je koning beschermen, geen stukken weggeven, kijken wat de andere kant wil.",
      "steps.3h":"Puzzels","steps.3p":"Korte puzzels: win een vrij stuk, vind het schaakmat. Elke puzzel is nagekeken door een schaakengine.","steps.4h":"Speel tegen de bot","steps.4p":"Een vriendelijke bot van 100 tot 500 Elo. Hij wordt pas sterker als je kind van hem wint.",
      "steps.5h":"Speel tegen echte mensen","steps.5p":"Dan de stap naar echte partijen: ChessKid.com (van Chess.com) of Chess.com met een account van een ouder, en de volledige app met partij-analyses en Pro wanneer je kind er klaar voor is.",
      "par.h":"Ook gemaakt voor ouders","par.1h":"📊 Zie op elk moment hoe het gaat","par.1p":"Open het hoekje voor ouders in de app: de tijd in Kids mode deze week, de geleerde regels en basis, de puzzels, de partijen tegen de bot en de verdiende beloningstijd.",
      "par.4h":"⏳ Schermtijd verdienen door te leren","par.4p":"Jij kiest de apps (TikTok, YouTube, games…). Een afgewerkte les levert 15 minuten op, een puzzel die meteen juist is 3 minuten, tot je daglimiet. Je ontgrendelt de minuten in Google Family Link of Apple Schermtijd: geen enkele web-app kan andere apps blokkeren of openen, dus dat blijft in jouw handen.",
      "par.2h":"🏆 De mijlpaal van 500 Elo","par.2p":"Wanneer de regels en de basis klaar zijn en de bot van 500 keer op keer verslagen is, staat er in het hoekje voor ouders een code voor 20% korting op je eerste Pro-betaling.",
      "par.3h":"🔒 Een hoekje voor ouders","par.3p":"Instellingen en de overstap naar de volledige app zitten achter een kleine som die alleen een volwassene oplost. Je kind kan altijd terug naar Kids mode.","plans.h":"Kies een abonnement","src.h":"Bronnen"},
    seniors:{"cta.short":"Rustig beginnen","hero.h":"Wat je niet gebruikt, verlies je. <em>Schaken houdt de geest bezig, zachtjes.</em>",
      "hero.p":"Een rustige schaakcursus voor later: grote stukken, telkens één kleine stap, veel herhaling, een zachte computertegenstander en een korte beweegpauze tussen de partijen. Iets om scherp te blijven, en iets om te delen met je kinderen en kleinkinderen.",
      "cta.main":"Start de eerste les","cta.family":"Voor familie","sci.h":"Wat het onderzoek zegt, eerlijk","sci.1h":"🧠 De geest actief houden",
      "sci.1p":"In een Australische studie die 10.318 mensen van 70 jaar en ouder ongeveer tien jaar volgde, hadden wie vaak spelletjes, kaarten of schaak speelde of kruiswoordraadsels oploste een 9% lager risico op dementie, en leeractiviteiten voor volwassenen gingen samen met een 11% lager risico.<sup><a href=\"#src\">1</a></sup> Een eerdere Franse studie vond dezelfde richting voor bordspelen.<sup><a href=\"#src\">2</a></sup> Onderzoekers noemen dat het opbouwen van \"cognitieve reserve\".",
      "sci.2h":"🪑 Minder zitten, vaak bewegen","sci.2p":"Gezondheidsrichtlijnen voor 65-plussers raden aan lange periodes van zitten zo vaak mogelijk te onderbreken.<sup><a href=\"#src\">3</a></sup> In een proef met oudere volwassenen verbeterden een ochtendwandeling plus wandelpauzes van 3 minuten elke 30 minuten zitten het werkgeheugen en andere denkvaardigheden, vergeleken met een dag alleen maar zitten.<sup><a href=\"#src\">4</a></sup> Daarom vraagt de Rustige modus een korte beweegpauze tussen de partijen.",
      "sci.3h":"🔬 Wat we niet beloven","sci.3p":"Deze studies tonen verbanden, geen bewijs: mensen die spelletjes spelen, zijn misschien ook op andere manieren gezonder, en experts zeggen dat er meer onderzoek nodig is voor men kan zeggen dat schaken achteruitgang voorkomt.<sup><a href=\"#src\">5</a></sup> Dus geen medische claims. Wat schaken zeker geeft: een reden om elke dag na te denken, iets nieuws te leren, en tijd aan het bord met wie je graag ziet.",
      "path.h":"Vier rustige stappen","path.1h":"Leer de regels.","path.1p":"Hoe elk stuk beweegt, schaak en schaakmat, telkens één kleine opdracht. Elke les komt de volgende dag terug tot ze zit.","path.2h":"De basisideeën.","path.2p":"Breng je stukken naar buiten, houd je koning veilig, geef geen stukken weg. Rustig, met grote beelden.",
      "path.3h":"Speel tegen een rustige computer.","path.3p":"Geen klok, neem een zet terug wanneer je wilt, en hij wordt pas sterker als je wint.","path.4h":"Speel tegen mensen.","path.4p":"Een kleinkind op hetzelfde scherm, of echte tegenstanders op Chess.com of Lichess, met een eenvoudige uitleg.",
      "path.move":"Tussen de partijen: een beweegpauze van 2 minuten (rechtstaan en neerzitten, naar het raam wandelen, schouders rollen). Alleen wat goed voelt; houd je vast aan een stoel.",
      "fam.h":"Voor familie","fam.1h":"💬 De vooruitgang delen","fam.1p":"Met één tik stuurt je ouder of grootouder je een update: de lessen, de partijen en de beweegpauzes. Je hebt zelf geen account nodig.",
      "fam.2h":"♟️ Samen een partij","fam.2p":"Speel op dezelfde tablet of telefoon, of elk van thuis op Chess.com of Lichess. Een wekelijkse partij is iets om naar uit te kijken.",
      "cta.setup":"Samen instellen","cta.app":"De volledige app","src.h":"Bronnen","src.note":"De Rustige modus is een schaakcursus, geen medisch product. Vraag je arts om raad voor je met nieuwe oefeningen begint."}};
  var EN={};
  function els(){return Array.prototype.slice.call(document.querySelectorAll("[data-i18n]"))}
  function keepEn(){els().forEach(function(e){if(EN[e.getAttribute("data-i18n")]==null)EN[e.getAttribute("data-i18n")]=e.innerHTML})}
  function note(t){var n=document.getElementById("lc-i18n-note");if(!t){if(n)n.remove();return}if(!n){n=document.createElement("p");n.id="lc-i18n-note";n.style.cssText="position:fixed;left:10px;right:110px;bottom:10px;z-index:9;margin:0;background:#1e293b;border:1px solid #334155;border-radius:10px;padding:8px 10px;font-size:14px;color:#e2e8f0";document.body.appendChild(n)}n.textContent=t}
  async function apply(l){
    keepEn();document.documentElement.lang=l;document.documentElement.dir=l==="he"?"rtl":"ltr";note("");
    els().forEach(function(e){e.innerHTML=EN[e.getAttribute("data-i18n")]});
    if(l==="en")return;
    if(l==="nl"){var d=NL[page]||{};els().forEach(function(e){var v=d[e.getAttribute("data-i18n")];if(v)e.innerHTML=v});return}
    var T=window.Translator,tl=MT[l];
    if(T&&tl&&typeof T.create==="function"){
      try{var av=await T.availability({sourceLanguage:"en",targetLanguage:tl});if(av!=="unavailable"){var tr=await T.create({sourceLanguage:"en",targetLanguage:tl});
        for(var i=0,a=els();i<a.length;i++){var src=a[i].textContent.replace(/\s+/g," ").trim();if(src){var out=await tr.translate(src);if(out)a[i].textContent=out}}return}}catch(e){}
    }
    note("This page is in English. Use your browser's Translate option (menu ⋮ › Translate) to read it in your language; the app itself has the menus and main buttons in your language.");
  }
  function picker(){
    var s=document.createElement("select");s.className="lang";s.setAttribute("aria-label","Language");
    s.innerHTML=LANGS.map(function(x){return'<option value="'+x[0]+'">'+x[1]+"</option>"}).join("");
    var cur="en";try{var v=JSON.parse(localStorage.getItem("lc117-lang")||"null");if(v&&v.l)cur=v.l}catch(e){}
    if(cur==="en"){var n=String((navigator.languages&&navigator.languages[0])||navigator.language||"").toLowerCase().split("-")[0];if(n==="nl")cur="nl"}
    s.value=LANGS.some(function(x){return x[0]===cur})?cur:"en";
    s.onchange=function(){try{localStorage.setItem("lc117-lang",JSON.stringify({l:s.value,at:Date.now()}))}catch(e){}apply(s.value)};
    document.body.appendChild(s);if(s.value!=="en")apply(s.value);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",picker);else picker();
  window.__lcLandingI18n={apply:apply,NL:NL};
})();
