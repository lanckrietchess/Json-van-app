/* stripe-links (build 9.105.0, first 9.20.5; 9.105.0: the device of client_reference_id is kept, see deviceOf): fulfilment for Stripe PAYMENT LINKS (the app's links and the DM links of LC113).
   9.85.0: - every event row keeps where it came from (source: the link's metadata "dm", or "app" when the app sent client_reference_id,
             else "link"), the tier (pro / vip / ebook), the payment intent and the link id (LC113's DM Sales report);
           - renewals also read the subscription where API versions from 2025-03 put it (invoice.parent.subscription_details);
           - customer.subscription.deleted, and .updated to canceled / unpaid / incomplete_expired, end the licence of that subscription
             (lc113_end_membership; a cancel at the period end only arrives at the end, so the paid period stays);
           - charge.refunded in full of a one-time payment (the e-book) takes the book grant back (lc113_refund_payment).
   A second webhook endpoint, separate from the `stripe` function (so nothing of the live checkout code is touched).
   - verifies the Stripe signature (HMAC-SHA256, 5 minute tolerance)
   - only handles sessions that come from a Payment Link (payment_link is set); sessions made by the stripe function are ignored here
   - email = customer_details.email, else customer_email (that is what ?prefilled_email= fills), else metadata.email
   - token packs  -> a row in public.lc36_token_credits (the member claims it at sign-in with tokens_claim_email, exactly like the old flow)
   - Pro / VIP    -> public.lc45_grant_membership(...) (calls the live public._lc_create_license) + the VIP token credit
   - renewals     -> invoice.paid with billing_reason subscription_cycle grants again and credits the VIP tokens again
   - every event is written to public.lc45_payment_events (idempotent on the session / invoice id); anything that cannot be fulfilled is stored with
     status needs_attention and the reason, never lost.  The function still answers 200 so Stripe does not retry for days. */

export const AMOUNTS = {
  /* amount_subtotal in cents -> what was bought (the owner's Payment Link prices) */
  payment: {100:{kind:"pack",pack:"t3",tokens:3},1000:{kind:"pack",pack:"t100",tokens:100},1999:{kind:"pack",pack:"t300",tokens:300},4999:{kind:"pack",pack:"t1000",tokens:1000}},
  subscription: {19950:{kind:"plan",tier:2,plan:"yearly",name:"pro_yearly"},3900:{kind:"plan",tier:2,plan:"monthly",name:"pro_monthly"},
                 29950:{kind:"plan",tier:3,plan:"yearly",name:"vip_yearly"},5900:{kind:"plan",tier:3,plan:"monthly",name:"vip_monthly"}}
};
const EMAIL=/^[^@\s]{1,64}@[^@\s]{1,120}\.[^@\s]{2,24}$/;
const enc=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,"0")).join("");
const J=(o,s)=>new Response(JSON.stringify(o),{status:s||200,headers:{"Content-Type":"application/json"}});

export async function hmac(secret,msg){
  const k=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return hex(await crypto.subtle.sign("HMAC",k,enc.encode(msg)));
}
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
/* Stripe-Signature: t=1700000000,v1=abc...,v1=def... ; several secrets may be given, separated by commas */
export async function verify(raw,header,secrets,nowSec,tol){
  if(!header||!secrets)return false;
  const parts=String(header).split(",").map(x=>x.trim().split("=")),t=(parts.find(p=>p[0]==="t")||[])[1],sigs=parts.filter(p=>p[0]==="v1").map(p=>p[1]);
  if(!t||!sigs.length)return false;
  if(Math.abs((nowSec||Math.floor(Date.now()/1e3))-Number(t))>(tol||300))return false;
  for(const s of String(secrets).split(",").map(x=>x.trim()).filter(Boolean)){
    const want=await hmac(s,t+"."+raw);
    if(sigs.some(g=>same(g,want)))return true;
  }
  return false;
}
export function emailOf(s){
  const c=[s&&s.customer_details&&s.customer_details.email,s&&s.customer_email,s&&s.metadata&&s.metadata.email,s&&s.metadata&&s.metadata.prefilled_email];
  for(const x of c){const e=String(x||"").trim().toLowerCase();if(EMAIL.test(e))return e}
  return "";
}
/* what was bought: the owner's own metadata first (lc_plan / lc_pack on the Payment Link), then the amount */
export function productFor(s,env){
  const m=(s&&s.metadata)||{};
  const mp=String(m.lc_plan||"").toLowerCase(),mk=String(m.lc_pack||"").toLowerCase();
  /* 9.35.0 (LC70 Library): a Payment Link with metadata lc_item=<item id> sells a library item; lc_format=paperback|hardcover makes it a printed book to ship */
  const mi=String(m.lc_item||"").toLowerCase().trim();
  if(/^[a-z0-9-]{3,48}$/.test(mi)){const f=String(m.lc_format||"").toLowerCase();return{kind:"item",item:mi,format:f==="paperback"||f==="hardcover"?f:"",name:"item:"+mi+(f==="paperback"||f==="hardcover"?":"+f:"")}}
  const byName={pro_yearly:AMOUNTS.subscription[19950],pro_monthly:AMOUNTS.subscription[3900],vip_yearly:AMOUNTS.subscription[29950],vip_monthly:AMOUNTS.subscription[5900]};
  if(byName[mp])return byName[mp];
  for(const k of Object.keys(AMOUNTS.payment)){const p=AMOUNTS.payment[k];if(p.pack===mk)return p}
  let extra={};try{extra=JSON.parse((env&&env.LINK_MAP)||"{}")}catch(e){}   /* optional: {"plink_...":"pro_yearly"} */
  if(s&&s.payment_link&&extra[s.payment_link]){const n=extra[s.payment_link];if(byName[n])return byName[n];for(const k of Object.keys(AMOUNTS.payment))if(AMOUNTS.payment[k].pack===n)return AMOUNTS.payment[k]}
  const sub=Number(s&&s.amount_subtotal!=null?s.amount_subtotal:s&&s.amount_total);
  if(s&&s.mode==="subscription")return AMOUNTS.subscription[sub]||null;
  if(s&&s.mode==="payment")return AMOUNTS.payment[sub]||null;
  return null;
}
const vipTokens=(plan,env)=>plan==="yearly"?Number((env&&env.VIP_YEAR_TOKENS)||7000):Number((env&&env.TOKENS_VIP_MONTH)||500);

async function credit(sql,email,tokens,pack,amount,sessionId){
  const r=await sql`insert into public.lc36_token_credits (email,tokens,pack,amount_cents,session_id)
    select ${email},${tokens},${pack},${amount},${sessionId}
    where not exists (select 1 from public.lc36_token_credits where session_id=${sessionId}) returning 1 as n`;
  return r.length>0;
}
async function record(sql,row){
  const r=await sql`insert into public.lc45_payment_events (session_id,event_id,kind,product,email,amount_cents,subscription_id,customer_id,status,source,tier,payment_intent,link_id,device)
    values (${row.session_id},${row.event_id},${row.kind},${row.product},${row.email},${row.amount},${row.sub},${row.customer},'received',${row.source||null},${row.tier||null},${row.pi||null},${row.link||null},${row.device||null})
    on conflict (session_id) do nothing returning session_id`;
  return r.length>0;     /* false = we have seen it already */
}
/* 9.105.0 (LC140): the device the purchase was made on (the app and /buy/* send it as client_reference_id). When that person signs
   in on the device with another e-mail than the one they paid with, lc140_claim_device moves the purchase to that account. */
export function deviceOf(s){
  const c=String((s&&s.client_reference_id)||"");
  return /^[A-Za-z0-9_-]{8,64}$/.test(c)?c:null;
}
/* 9.85.0: where a purchase came from and what tier it is */
export function sourceOf(s){
  const m=(s&&s.metadata)||{},src=String(m.source||"").toLowerCase();
  if(/^[a-z0-9_-]{1,24}$/.test(src))return src;
  return s&&s.client_reference_id?"app":"link";
}
export function tierOf(prod){
  if(!prod)return null;
  if(prod.kind==="item")return "ebook";
  if(prod.kind==="pack")return "tokens";
  return prod.tier===3?"vip":"pro";
}
/* the subscription of an invoice, old and new API versions */
export function subOfInvoice(inv){
  if(!inv)return "";
  if(typeof inv.subscription==="string")return inv.subscription;
  if(inv.subscription&&inv.subscription.id)return inv.subscription.id;
  const p=inv.parent&&inv.parent.subscription_details;
  return p&&(typeof p.subscription==="string"?p.subscription:p.subscription&&p.subscription.id)||"";
}
const ENDED=["canceled","unpaid","incomplete_expired"];
const mark=(sql,id,status,err)=>sql`update public.lc45_payment_events set status=${status},error=${err||null},updated_at=now() where session_id=${id}`;

/* fulfil one purchase (a Payment Link checkout, or a renewal invoice) */
export async function fulfil(sql,env,o){
  const {id,email,prod,amount,sub,customer,eventId,renewal}=o;   /* o.ship: Stripe shipping details for a printed book */
  /* library items are logged with kind "pack" (the kinds the payment-events table already knows) and product "item:<id>" */
  const fresh=await record(sql,{session_id:id,event_id:eventId,kind:(prod.kind==="item"?"pack":prod.kind)+(renewal?"_renewal":""),product:prod.pack||prod.name,email:email,amount:amount,sub:sub||null,customer:customer||null,
    source:o.source||null,tier:tierOf(prod),pi:o.pi||null,link:o.link||null,device:o.device||null});
  if(!fresh){
    const st=await sql`select status from public.lc45_payment_events where session_id=${id}`;
    if(st[0]&&st[0].status==="done")return{ok:true,duplicate:true};
    /* received or needs_attention from an earlier try: run it again (the steps below are idempotent) */
  }
  try{
    if(prod.kind==="item"){
      const g=prod.format?await sql`select public.lc70_order_paid(${email},${prod.item},${prod.format},${id},${amount},${JSON.stringify(o.ship||{})}::jsonb) as r`
                         :await sql`select public.lc70_grant_paid(${email},${prod.item},${id},${amount}) as r`;
      const r=g[0]&&g[0].r;
      if(!r||r.ok!==true){await mark(sql,id,"needs_attention","library: "+JSON.stringify(r||{}).slice(0,400));return{ok:false,error:"library_failed",detail:r}}
    }else if(prod.kind==="pack"){
      await credit(sql,email,prod.tokens,prod.pack,amount,id);
    }else{
      const g=await sql`select public.lc45_grant_membership(${email},${prod.tier},${prod.plan},${id},${sub||null},${customer||null},${amount}) as r`;
      const r=g[0]&&g[0].r;
      if(!r||r.ok!==true){await mark(sql,id,"needs_attention","grant: "+JSON.stringify(r||{}).slice(0,400));return{ok:false,error:"grant_failed",detail:r}}
      if(prod.tier===3)await credit(sql,email,vipTokens(prod.plan,env),"vip_"+(prod.plan==="yearly"?"year":"month"),0,id+":vip");
    }
    await mark(sql,id,"done",null);
    return{ok:true};
  }catch(e){
    await mark(sql,id,"needs_attention",String(e&&e.message||e).slice(0,400));
    return{ok:false,error:"exception"};
  }
}

/* 9.129.0: a Payment Link may be paid in the customer's own money (adaptive pricing is always on for them). The product is found by its euro amount, so an
   event of an older Stripe version, whose session stands in the other currency, is turned back into euro first (currency_conversion) */
export function inEuro(s){const c=s&&s.currency_conversion;if(!c||String(c.source_currency||"").toLowerCase()!=="eur"||c.amount_total==null)return s;
  return Object.assign({},s,{currency:"eur",amount_total:c.amount_total,amount_subtotal:c.amount_subtotal!=null?c.amount_subtotal:c.amount_total})}
export async function handle(req,ctx){
  const {sql,env,nowSec}=ctx;
  if(req.method==="OPTIONS")return new Response(null,{status:204});
  if(req.method!=="POST")return J({ok:false,error:"method"},405);
  const raw=await req.text();
  if(!(await verify(raw,req.headers.get("stripe-signature"),env.STRIPE_LINKS_WEBHOOK_SECRET,nowSec)))return J({ok:false,error:"bad_signature"},400);
  let ev;try{ev=JSON.parse(raw)}catch(e){return J({ok:false,error:"bad_json"},400)}
  const type=ev&&ev.type,obj=ev&&ev.data&&ev.data.object;
  try{
    if(type==="checkout.session.completed"||type==="checkout.session.async_payment_succeeded"){
      const s=inEuro(obj);
      if(!s||!s.payment_link)return J({ok:true,ignored:"not_a_payment_link"});
      if(s.payment_status!=="paid"&&s.payment_status!=="no_payment_required")return J({ok:true,ignored:"unpaid"});
      const email=emailOf(s),prod=productFor(s,env);
      if(!prod||!email){
        await record(sql,{session_id:s.id,event_id:ev.id,kind:"unmatched",product:null,email:email||null,amount:Number(s.amount_subtotal||s.amount_total||0),sub:s.subscription||null,customer:s.customer||null,
          source:sourceOf(s),tier:null,pi:s.payment_intent||null,link:s.payment_link||null,device:deviceOf(s)});
        await mark(sql,s.id,"needs_attention",!prod?"unknown product (amount "+(s.amount_subtotal||s.amount_total)+" "+s.mode+")":"no email on the session");
        return J({ok:true,needs_attention:true});
      }
      const sh=(s.collected_information&&s.collected_information.shipping_details)||s.shipping_details||null;
      const r=await fulfil(sql,env,{id:s.id,email:email,prod:prod,amount:Number(s.amount_subtotal||s.amount_total||0),sub:s.subscription,customer:s.customer,eventId:ev.id,ship:sh,
        source:sourceOf(s),pi:typeof s.payment_intent==="string"?s.payment_intent:null,link:s.payment_link,device:deviceOf(s)});
      return J(Object.assign({ok:true},r));
    }
    if(type==="invoice.paid"){
      const inv=obj,isub=subOfInvoice(inv);
      if(!inv||inv.billing_reason!=="subscription_cycle"||!isub)return J({ok:true,ignored:"not_a_renewal"});
      const known=await sql`select email,product,source from public.lc45_payment_events where subscription_id=${isub} and kind in ('plan') order by created_at limit 1`;
      if(!known.length)return J({ok:true,ignored:"unknown_subscription"});
      const name=known[0].product,prod={pro_yearly:AMOUNTS.subscription[19950],pro_monthly:AMOUNTS.subscription[3900],vip_yearly:AMOUNTS.subscription[29950],vip_monthly:AMOUNTS.subscription[5900]}[name];
      if(!prod)return J({ok:true,ignored:"unknown_product"});
      const r=await fulfil(sql,env,{id:"inv_"+inv.id,email:known[0].email,prod:prod,amount:Number(inv.amount_paid||0),sub:isub,customer:inv.customer,eventId:ev.id,renewal:true,source:known[0].source||null});
      return J(Object.assign({ok:true},r));
    }
    if(type==="customer.subscription.deleted"||type==="customer.subscription.updated"){
      const sb=obj;
      if(!sb||!sb.id)return J({ok:true,ignored:"no_subscription"});
      if(type==="customer.subscription.updated"&&ENDED.indexOf(String(sb.status))<0)return J({ok:true,ignored:"still_running"});
      const g=await sql`select public.lc113_end_membership(${sb.id},${type==="customer.subscription.deleted"?"deleted":String(sb.status)}) as r`;
      return J({ok:true,ended:g[0]&&g[0].r});
    }
    if(type==="charge.refunded"){
      const ch=obj,pi=ch&&(typeof ch.payment_intent==="string"?ch.payment_intent:ch.payment_intent&&ch.payment_intent.id);
      if(!pi||!(Number(ch.amount_refunded||0)>=Number(ch.amount||0)))return J({ok:true,ignored:"partial_or_unknown"});
      const g=await sql`select public.lc113_refund_payment(${pi},${"refunded"}) as r`;
      return J({ok:true,refund:g[0]&&g[0].r});
    }
    return J({ok:true,ignored:type||"none"});
  }catch(e){
    console.error("stripe-links",e);
    return J({ok:false,error:"server"},500);         /* a database problem: let Stripe retry */
  }
}
