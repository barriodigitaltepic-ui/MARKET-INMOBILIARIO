(function(){
const URL="https://yzpcvzmunxhykgbjncml.supabase.co";
const KEY="sb_publishable_MIZuV3tMQUe0q24U4WFZVQ_TY04S3It";
function id(k){try{let v=localStorage.getItem(k);if(!v){v=crypto.randomUUID();localStorage.setItem(k,v)}return v}catch{return crypto.randomUUID()}}
const visitor=id("market_visitor_id"),session=id("market_session_id");
function send(type,extra={}){fetch(URL+"/functions/v1/market-public-event",{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify({event_type:type,visitor_id:visitor,session_id:session,route:location.pathname,property_slug:new URLSearchParams(location.search).get("propiedad")||"",search_payload:extra}),keepalive:true}).catch(()=>{})}
send(location.pathname.endsWith("catalogo.html")?"catalog_view":"page_view");
let timer;
document.querySelectorAll('input[type="search"],#q').forEach(el=>el.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(()=>send("search",{query:String(el.value||"").slice(0,120)}),700)}));
document.querySelectorAll("select").forEach(el=>el.addEventListener("change",()=>send("filter_use",{filter:el.name||el.id||"filter",value:String(el.value||"").slice(0,100)})));
document.addEventListener("click",e=>{const a=e.target.closest("a");if(a&&/propiedad|inmueble/i.test(a.href))send("property_view",{target:a.href.slice(0,200)})});
})();