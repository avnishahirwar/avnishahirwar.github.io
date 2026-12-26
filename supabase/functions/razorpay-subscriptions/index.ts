import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const URL = Deno.env.get("SUPABASE_URL") || "";
const ORIGINS = new Set(["https://friendlycalculator.in","https://www.friendlycalculator.in"]);
const MAX_BODY = 24000;
const json = (req:Request, body:Record<string,unknown>, status=200) => new Response(JSON.stringify(body),{status,headers:{
 "Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin",
 "Access-Control-Allow-Origin": ORIGINS.has(req.headers.get("origin")||"") ? req.headers.get("origin")! : "https://friendlycalculator.in",
 "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-razorpay-signature, x-razorpay-event-id",
 "Access-Control-Allow-Methods":"POST, OPTIONS"
}});
const clean=(v:unknown,n=200)=>typeof v==="string"?v.trim().slice(0,n):"";
const safeEqual=(a:string,b:string)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
async function hmac(secret:string,value:string){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);const s=await crypto.subtle.sign("HMAC",k,new TextEncoder().encode(value));return [...new Uint8Array(s)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function db(){const keys=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}");const key=keys.default||Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";if(!URL||!key)throw new Error("Database configuration unavailable");return createClient(URL,key,{auth:{persistSession:false,autoRefreshToken:false}})}
function rp(){const keyId=Deno.env.get("RAZORPAY_LIVE_KEY_ID")||Deno.env.get("RAZORPAY_KEY_ID")||"",secret=Deno.env.get("RAZORPAY_LIVE_KEY_SECRET")||Deno.env.get("RAZORPAY_KEY_SECRET")||"";if(!keyId.startsWith("rzp_live_")||!secret)throw new Error("Razorpay Live credentials are not configured. Set RAZORPAY_LIVE_KEY_ID and RAZORPAY_LIVE_KEY_SECRET, or RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.");return {keyId,secret,auth:"Basic "+btoa(keyId+":"+secret)}}
function razorpayErrorDetails(data:any,status:number,path:string){const e=data?.error||{};return {http_status:status,path:clean(path,120),code:clean(e.code,80),description:clean(e.description,240),field:clean(e.field,80),source:clean(e.source,80),step:clean(e.step,80),reason:clean(e.reason,120)}}
async function api(path:string,init:RequestInit={}){const c=rp();const r=await fetch("https://api.razorpay.com/v1"+path,{...init,headers:{"Authorization":c.auth,"Content-Type":"application/json",...(init.headers||{})}});const d=await r.json().catch(()=>({}));if(!r.ok){const details=razorpayErrorDetails(d,r.status,path);const error=new Error("Razorpay API error "+r.status);(error as any).razorpayDetails=details;throw error;}return d}
async function userFrom(req:Request){const bearer=req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1]||"";if(!bearer||!URL)return null;const keys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");const anon=keys.default||Deno.env.get("SUPABASE_ANON_KEY")||"";if(!anon)return null;const c=createClient(URL,anon,{global:{headers:{Authorization:"Bearer "+bearer}},auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await c.auth.getUser(bearer);return error?null:data.user}
async function provision(dbx:any, sub:any, status:string){const {data:row,error}=await dbx.from("user_subscriptions").select("id,user_id,plan_code").eq("razorpay_subscription_id",sub.id).maybeSingle();if(error)throw error;if(!row)return;
 const start=sub.current_start?new Date(sub.current_start*1000).toISOString():null;
 const end=sub.current_end?new Date(sub.current_end*1000).toISOString():null;
 const patch={status,current_start:start,current_end:end,charge_at:sub.charge_at?new Date(sub.charge_at*1000).toISOString():null,ended_at:sub.ended_at?new Date(sub.ended_at*1000).toISOString():null,cancel_at_cycle_end:Boolean(sub.has_scheduled_changes),updated_at:new Date().toISOString()};
 const {error:updateError}=await dbx.from("user_subscriptions").update(patch).eq("id",row.id);if(updateError)throw updateError;
 const {data:plan,error:planError}=await dbx.from("subscription_plans").select("features,api_credits_per_cycle").eq("code",row.plan_code).single();if(planError)throw planError;
 const enabled=status==="active";
 const features=plan.features||{};
 const entitlements=Object.entries(features).map(([feature_code,value])=>({user_id:row.user_id,feature_code,enabled:enabled&&Boolean(value),quota:feature_code==="api_access"&&enabled?Number(plan.api_credits_per_cycle||0):null,valid_until:end,source_subscription_id:row.id,updated_at:new Date().toISOString()}));
 if(entitlements.length){const {error:e}=await dbx.from("feature_entitlements").upsert(entitlements,{onConflict:"user_id,feature_code"});if(e)throw e}
 const {error:apiError}=await dbx.from("api_customer_access").upsert({user_id:row.user_id,plan_code:enabled&&features.api_access?row.plan_code:"free",enabled:enabled&&Boolean(features.api_access),monthly_quota:enabled&&features.api_access?Number(plan.api_credits_per_cycle||0):0,valid_until:end,updated_at:new Date().toISOString()},{onConflict:"user_id"});if(apiError)throw apiError
}
async function handleWebhook(req:Request,raw:string){const secret=Deno.env.get("RAZORPAY_WEBHOOK_SECRET")||"",sig=req.headers.get("x-razorpay-signature")||"",eventId=req.headers.get("x-razorpay-event-id")||"";if(!secret||!sig||!eventId)return json(req,{error:"Webhook authentication unavailable"},401);if(!safeEqual(await hmac(secret,raw),sig))return json(req,{error:"Invalid webhook signature"},401);
 const event=JSON.parse(raw),dbx=db(),type=clean(event.event,100);
 const {error:insertError}=await dbx.from("webhook_events").insert({provider:"razorpay",event_id:eventId,event_type:type,payload:event});
 if(insertError){const {data:prior,error}=await dbx.from("webhook_events").select("id,processed_at").eq("provider","razorpay").eq("event_id",eventId).maybeSingle();if(error)throw error;if(prior?.processed_at)return json(req,{ok:true,duplicate:true});if(!prior)throw insertError;}
 const {data:stored,error:lookupError}=await dbx.from("webhook_events").select("id").eq("provider","razorpay").eq("event_id",eventId).single();if(lookupError)throw lookupError;
 try{
  const sub=event?.payload?.subscription?.entity;
  if(sub?.id){const statusMap:Record<string,string>={"subscription.authenticated":"authenticated","subscription.activated":"active","subscription.pending":"pending","subscription.halted":"halted","subscription.paused":"paused","subscription.resumed":"active","subscription.cancelled":"cancelled","subscription.completed":"completed","subscription.charged":"active"};const status=statusMap[type];if(status)await provision(dbx,sub,status);
   const payment=event?.payload?.payment?.entity;if(payment?.id&&type==="subscription.charged"){const {data:row}=await dbx.from("user_subscriptions").select("id,user_id").eq("razorpay_subscription_id",sub.id).maybeSingle();if(row){await dbx.from("payment_transactions").upsert({user_id:row.user_id,subscription_id:row.id,razorpay_payment_id:payment.id,amount_paise:Number(payment.amount||0),currency:payment.currency||"INR",status:payment.status==="captured"?"captured":"authorized",method:payment.method||null,captured_at:payment.captured_at?new Date(payment.captured_at*1000).toISOString():null,metadata:{source:"razorpay_webhook",event_id:eventId}},{onConflict:"razorpay_payment_id"});}}
  }
  await dbx.from("webhook_events").update({processed_at:new Date().toISOString(),processing_error:null}).eq("id",stored.id);
 }catch(e){await dbx.from("webhook_events").update({processing_error:String(e).slice(0,500)}).eq("id",stored.id);throw e}
 return json(req,{ok:true,received:true});
}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:{"Access-Control-Allow-Origin":"https://friendlycalculator.in","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-razorpay-signature, x-razorpay-event-id"}});
 if(req.method!=="POST")return json(req,{error:"Method not allowed"},405);
 if(Number(req.headers.get("content-length")||"0")>MAX_BODY)return json(req,{error:"Request too large"},413);
 const raw=await req.text();if(raw.length>MAX_BODY)return json(req,{error:"Request too large"},413);
 try{
  if(req.headers.has("x-razorpay-signature"))return await handleWebhook(req,raw);
  const origin=req.headers.get("origin")||"";if(origin&&!ORIGINS.has(origin))return json(req,{error:"Origin not allowed"},403);
  const body=JSON.parse(raw),action=clean(body.action,40),dbx=db(),user=await userFrom(req);
  if(!user)return json(req,{error:"Sign in is required"},401);
  const {data:profile,error:profileError}=await dbx.auth.admin.getUserById(user.id);if(profileError||!profile?.user)return json(req,{error:"Account could not be verified"},401);
  if(action==="list-plans"){const {data,error}=await dbx.from("subscription_plans").select("code,name,billing_interval,amount_paise,currency,features").eq("active",true).in("billing_interval",["monthly","yearly"]).gt("amount_paise",0).order("amount_paise");if(error)throw error;return json(req,{ok:true,plans:data||[]});}
  if(action==="create-subscription"){
   const code=clean(body.plan_code,50);if(!/^(starter|professional|business)_(monthly|yearly)$/.test(code))return json(req,{error:"Missing or invalid plan code. Refresh Pricing and select a plan again.",code:"INVALID_PLAN_CODE"},400);const {data:plan,error}=await dbx.from("subscription_plans").select("code,name,billing_interval,amount_paise,currency,features,active").eq("code",code).eq("active",true).maybeSingle();if(error)throw error;
   if(!plan||!["monthly","yearly"].includes(plan.billing_interval)||Number(plan.amount_paise)<=0)return json(req,{error:"Selected plan is not active in subscription_plans.",code:"PLAN_NOT_AVAILABLE",requested_plan_code:code},404);
   let {data:map,error:mapError}=await dbx.from("razorpay_plan_catalog").select("razorpay_plan_id").eq("plan_code",code).maybeSingle();if(mapError)throw mapError;
   const expectedPeriod=plan.billing_interval==="monthly"?"monthly":"yearly";
   const expectedCurrency=clean(plan.currency||"INR",3).toUpperCase();
   const providerPlanPayload={period:expectedPeriod,interval:1,item:{name:"Friendly Calculator "+plan.name+" plan",amount:Number(plan.amount_paise),currency:expectedCurrency,description:"Friendly Calculator "+plan.name+" subscription"}};
   const createProviderPlan=()=>api("/plans",{method:"POST",body:JSON.stringify(providerPlanPayload)});
   if(!map){const created=await createProviderPlan();if(!created.id)throw new Error("Razorpay plan creation failed");const {error:saveError}=await dbx.from("razorpay_plan_catalog").insert({plan_code:code,razorpay_plan_id:created.id});if(saveError){const {data:again}=await dbx.from("razorpay_plan_catalog").select("razorpay_plan_id").eq("plan_code",code).maybeSingle();if(!again)throw saveError;map=again}else map={razorpay_plan_id:created.id};}
   let providerPlan:any;
   try{providerPlan=await api("/plans/"+encodeURIComponent(map.razorpay_plan_id));}
   catch(e){const details=(e as any)?.razorpayDetails;if(details?.http_status!==404)throw e;const replacement=await createProviderPlan();if(!replacement.id)throw new Error("Razorpay replacement plan creation failed");const {data:updated,error:updateError}=await dbx.from("razorpay_plan_catalog").update({razorpay_plan_id:replacement.id,updated_at:new Date().toISOString()}).eq("plan_code",code).select("razorpay_plan_id").maybeSingle();if(updateError||!updated)throw updateError||new Error("The stale Razorpay plan mapping could not be updated");console.warn("razorpay-plan-mapping-repaired",JSON.stringify({plan_code:code,previous_plan_id:map.razorpay_plan_id,replacement_plan_id:updated.razorpay_plan_id,reason:"mapped plan returned HTTP 404"}));map={razorpay_plan_id:updated.razorpay_plan_id};providerPlan=replacement;}
   const providerItem=providerPlan?.item||{};
   const planMismatch=!providerPlan?.id||providerPlan.id!==map.razorpay_plan_id||providerPlan.active===false||providerPlan.period!==expectedPeriod||Number(providerPlan.interval)!==1||Number(providerItem.amount)!==Number(plan.amount_paise)||clean(providerItem.currency,3).toUpperCase()!==expectedCurrency;
   if(planMismatch){console.error("razorpay-plan-validation-mismatch",JSON.stringify({plan_code:code,razorpay_plan_id:map.razorpay_plan_id,provider_period:clean(providerPlan?.period,20),provider_interval:Number(providerPlan?.interval||0),provider_amount_paise:Number(providerItem.amount||0),provider_currency:clean(providerItem.currency,3),expected_period:expectedPeriod,expected_amount_paise:Number(plan.amount_paise),expected_currency:expectedCurrency,provider_active:providerPlan?.active!==false}));return json(req,{error:"The selected Razorpay plan does not match Friendly Calculator pricing. Please contact support; no payment was taken.",code:"RAZORPAY_PLAN_MISMATCH"},409);}
   const {data:priorSubscription,error:priorError}=await dbx.from("user_subscriptions").select("id,razorpay_subscription_id,razorpay_plan_id").eq("user_id",user.id).eq("plan_code",code).eq("status","created").order("created_at",{ascending:false}).limit(1).maybeSingle();if(priorError)throw priorError;
   if(priorSubscription?.razorpay_subscription_id&&priorSubscription.razorpay_plan_id===map.razorpay_plan_id){try{const existing=await api("/subscriptions/"+encodeURIComponent(priorSubscription.razorpay_subscription_id));if(existing?.id===priorSubscription.razorpay_subscription_id&&existing.plan_id===map.razorpay_plan_id&&existing.status==="created"){return json(req,{ok:true,key_id:rp().keyId,subscription_id:existing.id,short_url:existing.short_url||null,plan:{code:plan.code,name:plan.name,amount_paise:plan.amount_paise,currency:expectedCurrency,interval:plan.billing_interval},local_subscription_id:priorSubscription.id,reused:true});}}catch(e){if((e as any)?.razorpayDetails?.http_status!==404)throw e;}}
   const totalCount=plan.billing_interval==="monthly"?120:10;
   const createdSub=await api("/subscriptions",{method:"POST",body:JSON.stringify({plan_id:map.razorpay_plan_id,total_count:totalCount,quantity:1,customer_notify:true,notes:{user_id:user.id,plan_code:code,product:"Friendly Calculator"}})});
   if(!createdSub.id)throw new Error("Razorpay subscription creation failed");
   const {data:row,error:rowError}=await dbx.from("user_subscriptions").insert({user_id:user.id,plan_code:code,razorpay_plan_id:map.razorpay_plan_id,razorpay_subscription_id:createdSub.id,status:"created",quantity:1,notes:{provider:"razorpay",plan_name:plan.name}}).select("id").single();if(rowError)throw rowError;
   return json(req,{ok:true,key_id:rp().keyId,subscription_id:createdSub.id,short_url:createdSub.short_url||null,plan:{code:plan.code,name:plan.name,amount_paise:plan.amount_paise,currency:"INR",interval:plan.billing_interval},local_subscription_id:row.id});
  }
  if(action==="verify-subscription"){
   const subId=clean(body.razorpay_subscription_id,80),paymentId=clean(body.razorpay_payment_id,80),signature=clean(body.razorpay_signature,128);if(!/^sub_[A-Za-z0-9]+$/.test(subId)||!/^pay_[A-Za-z0-9]+$/.test(paymentId)||!/^[a-f0-9]{64}$/i.test(signature))return json(req,{error:"Invalid verification details"},400);
   const expected=await hmac(rp().secret,paymentId+"|"+subId);if(!safeEqual(expected,signature))return json(req,{error:"Payment signature verification failed"},400);
   const {data:row,error}=await dbx.from("user_subscriptions").select("id,user_id,status").eq("razorpay_subscription_id",subId).eq("user_id",user.id).maybeSingle();if(error)throw error;if(!row)return json(req,{error:"Subscription not found for this account"},404);
   const [sub,payment]=await Promise.all([api("/subscriptions/"+encodeURIComponent(subId)),api("/payments/"+encodeURIComponent(paymentId))]);
   if(payment.subscription_id!==subId||!["captured","authorized"].includes(payment.status)||!["authenticated","active","pending"].includes(sub.status))return json(req,{error:"Provider status has not confirmed this subscription"},409);
   await provision(dbx,sub,sub.status);
   const {error:txError}=await dbx.from("payment_transactions").upsert({user_id:user.id,subscription_id:row.id,razorpay_payment_id:paymentId,amount_paise:Number(payment.amount||0),currency:payment.currency||"INR",status:payment.status,method:payment.method||null,captured_at:payment.captured_at?new Date(payment.captured_at*1000).toISOString():null,metadata:{source:"checkout_verification"}},{onConflict:"razorpay_payment_id"});if(txError)throw txError;
   return json(req,{ok:true,verified:true,status:sub.status,message:"Payment verified with Razorpay. Entitlements are synchronized."});
  }
  if(action==="cancel-subscription"){const id=clean(body.subscription_id,80);if(!/^sub_[A-Za-z0-9]+$/.test(id))return json(req,{error:"Invalid subscription ID"},400);const {data:row,error}=await dbx.from("user_subscriptions").select("id,status").eq("razorpay_subscription_id",id).eq("user_id",user.id).maybeSingle();if(error)throw error;if(!row)return json(req,{error:"Subscription not found"},404);if(["cancelled","completed","expired"].includes(row.status))return json(req,{ok:true,status:row.status});const result=await api("/subscriptions/"+encodeURIComponent(id)+"/cancel",{method:"POST",body:JSON.stringify({cancel_at_cycle_end:1})});await dbx.from("user_subscriptions").update({cancel_at_cycle_end:true,updated_at:new Date().toISOString()}).eq("id",row.id);return json(req,{ok:true,status:result.status||"pending",cancel_at_cycle_end:true});}
  if(action==="my-subscriptions"){
   const {data,error}=await dbx.from("user_subscriptions").select("id,plan_code,status,current_start,current_end,charge_at,cancel_at_cycle_end,created_at").eq("user_id",user.id).order("created_at",{ascending:false}).limit(20);if(error)throw error;return json(req,{ok:true,subscriptions:data||[]});
  }
  return json(req,{error:"Unknown action"},400);
 }catch(e){const detail=String(e);const providerDetails=(e as any)?.razorpayDetails;if(providerDetails){const reference=crypto.randomUUID().replace(/-/g,"").slice(0,12);console.error("razorpay-subscriptions-provider-error",JSON.stringify({reference,...providerDetails}));return json(req,{error:"Razorpay rejected the subscription request. Refresh the page and retry once. Support reference: "+reference,code:"RAZORPAY_API_REJECTED",reference},502);}console.error("razorpay-subscriptions",detail.slice(0,350));if(detail.includes("Razorpay Live credentials are not configured"))return json(req,{error:"Online subscriptions are temporarily unavailable because Razorpay Live credentials are not configured in Supabase. No payment has been taken. Please contact support.",code:"PAYMENTS_NOT_CONFIGURED"},503);return json(req,{error:"The subscription request could not be completed. Please retry or contact support.",code:"SUBSCRIPTION_REQUEST_FAILED"},500)}
});
