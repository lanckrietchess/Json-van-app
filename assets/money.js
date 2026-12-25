/* 9.129.0 (LC173): "about £8.90" next to a euro price on the landing page, the gift page and the Kids page, in the money of the visitor's time zone.
   Stripe charges in that currency by itself (functions/stripe/stripe.js, adaptive pricing); the exact amount is on the payment page.
   The rates come from the `pricing` route of the stripe function (European Central Bank, once a day), with 3% for Stripe's exchange, and stay on the
   device for a day. Somebody who pays in euro sees nothing and no request is made. The table and the rule are the ones of the app (lc173.js):
   tests/lc173_unit.test.js compares the two.  Use: <small data-eur="999"></small>, LCMoney.paint() again after a price changed. */
(function(w,d){
  "use strict";
  var TZ={"Europe/London":"GBP","Europe/Belfast":"GBP","Europe/Jersey":"GBP","Europe/Guernsey":"GBP","Europe/Isle_of_Man":"GBP","Europe/Oslo":"NOK","Arctic/Longyearbyen":"NOK","Europe/Stockholm":"SEK","Europe/Copenhagen":"DKK","Atlantic/Faroe":"DKK","Atlantic/Reykjavik":"ISK","Europe/Warsaw":"PLN","Europe/Prague":"CZK","Europe/Budapest":"HUF","Europe/Bucharest":"RON","Europe/Zurich":"CHF","Europe/Vaduz":"CHF","Europe/Istanbul":"TRY",
    "Asia/Kolkata":"INR","Asia/Calcutta":"INR","Asia/Tokyo":"JPY","Asia/Seoul":"KRW","Asia/Shanghai":"CNY","Asia/Hong_Kong":"HKD","Asia/Singapore":"SGD","Asia/Manila":"PHP","Asia/Kuala_Lumpur":"MYR","Asia/Bangkok":"THB","Asia/Jakarta":"IDR","Asia/Jerusalem":"ILS","Asia/Tel_Aviv":"ILS","Africa/Johannesburg":"ZAR","Pacific/Auckland":"NZD","Pacific/Honolulu":"USD",
    "America/Toronto":"CAD","America/Montreal":"CAD","America/Vancouver":"CAD","America/Edmonton":"CAD","America/Winnipeg":"CAD","America/Halifax":"CAD","America/Regina":"CAD","America/St_Johns":"CAD","America/Moncton":"CAD","America/Whitehorse":"CAD","America/Mexico_City":"MXN","America/Monterrey":"MXN","America/Tijuana":"MXN","America/Cancun":"MXN","America/Merida":"MXN","America/Chihuahua":"MXN",
    "America/Sao_Paulo":"BRL","America/Bahia":"BRL","America/Fortaleza":"BRL","America/Recife":"BRL","America/Manaus":"BRL","America/Belem":"BRL","America/Cuiaba":"BRL","America/New_York":"USD","America/Chicago":"USD","America/Denver":"USD","America/Los_Angeles":"USD","America/Phoenix":"USD","America/Detroit":"USD","America/Anchorage":"USD","America/Boise":"USD","America/Juneau":"USD","America/Puerto_Rico":"USD"};
  function currencyOf(tz){tz=String(tz||"");return TZ[tz]||(/^Australia\//.test(tz)?"AUD":/^America\/(Indiana|Kentucky|North_Dakota)\//.test(tz)?"USD":"")}
  function currency(){try{return currencyOf(Intl.DateTimeFormat().resolvedOptions().timeZone)}catch(e){return""}}
  function convert(cents,cur,fx,loc){
    var r=fx&&+fx[cur];if(!cur||!(r>0)||!(cents>0))return"";var v=cents/100*r*1.03,big=v>=1000||/^(JPY|KRW|HUF|IDR|ISK)$/.test(cur);
    try{return new Intl.NumberFormat(loc||undefined,{style:"currency",currency:cur,minimumFractionDigits:big?0:2,maximumFractionDigits:big?0:2}).format(big?Math.round(v):Math.ceil(v*10)/10)}catch(e){return""}}
  var API="https://wllljllajadiwjdsageu.supabase.co/functions/v1/stripe/pricing",KEY="lc173-fx",asked=null;
  function kept(){try{var k=JSON.parse(localStorage.getItem(KEY)||"null");return k&&k.fx&&Date.now()-k.at<864e5?k.fx:null}catch(e){return null}}
  function rates(){
    var k=kept();if(k)return Promise.resolve(k);
    return asked=asked||fetch(w.__lcFxApi||API,{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"}).then(function(r){return r.ok?r.json():null}).then(function(j){var fx=j&&j.fx||null;if(fx)try{localStorage.setItem(KEY,JSON.stringify({fx:fx,at:Date.now()}))}catch(e){}return fx},function(){return null})}
  function paint(){var c=currency();if(!c)return;rates().then(function(fx){if(!fx)return;[].forEach.call(d.querySelectorAll("[data-eur]"),function(x){var t=convert(+x.getAttribute("data-eur"),c,fx);x.textContent=t?"about "+t:""})})}
  w.LCMoney={paint:paint,convert:convert,currencyOf:currencyOf,currency:currency};
  if(d)d.readyState==="loading"?d.addEventListener("DOMContentLoaded",paint):paint();
})(typeof window!=="undefined"?window:globalThis,typeof document!=="undefined"?document:null);
