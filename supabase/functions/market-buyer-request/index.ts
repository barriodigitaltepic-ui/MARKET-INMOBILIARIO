import { createSupabaseContext } from "npm:@supabase/server@1";

const ORIGIN = "https://barriodigitaltepic-ui.github.io";
const corsHeaders = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function normalize(value: unknown): string {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function operationFromObjective(value: string): string | null {
  const v = normalize(value);
  if (v.includes("renta") || v.includes("rentar") || v.includes("alquiler") || v === "rent") return "rent";
  if (v.includes("compra") || v.includes("comprar") || v.includes("inversion") || v.includes("invertir") || v.includes("venta") || v === "sale") return "sale";
  return null;
}

function canonicalOperation(value: unknown): string | null {
  const v = normalize(value);
  if (v.includes("renta") || v.includes("rentar") || v.includes("alquiler") || v === "rent") return "rent";
  if (v.includes("venta") || v.includes("vender") || v.includes("compra") || v.includes("comprar") || v.includes("inversion") || v.includes("sale")) return "sale";
  return null;
}

function canonicalPropertyType(value: unknown): string {
  const v = normalize(value);
  if (v.includes("casa")) return "casa";
  if (v.includes("departamento") || v.includes("depa")) return "departamento";
  if (v.includes("terreno")) return "terreno";
  if (v.includes("local")) return "local comercial";
  if (v.includes("bodega")) return "bodega";
  if (v.includes("desarrollo") || v.includes("preventa")) return "desarrollo / preventa";
  return v;
}

function parseBudgetAmount(value: string): number | null {
  const normalized = normalize(value).replace(/,/g, "");
  const matches = [...normalized.matchAll(/\d+(?:\.\d+)?/g)].map((m) => Number(m[0])).filter(Number.isFinite);
  if (!matches.length) return null;
  const amount = Math.max(...matches);
  if (/millon(?:es)?|mdp|\bm\b/.test(normalized)) return amount * 1_000_000;
  if (/\bmil\b|\bk\b/.test(normalized)) return amount * 1_000;
  return amount;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    if (origin !== ORIGIN) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const origin = req.headers.get("origin");
  if (origin !== ORIGIN) return json({ error: "Origen no autorizado." }, 403);
  if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > 12000) return json({ error: "La solicitud es demasiado grande." }, 413);

  const { data: ctx, error: authError } = await createSupabaseContext(req, { auth: "publishable" });
  if (authError || !ctx) return json({ error: "No se pudo validar la solicitud." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (raw.length > 12000) return json({ error: "La solicitud es demasiado grande." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Formato de solicitud inválido." }, 400);
  }

  // Honeypot: bots that fill this hidden field are silently rejected.
  if (cleanText(body.website, 200)) return json({ ok: true });

  const full_name = cleanText(body.full_name, 160);
  const phone = cleanText(body.phone, 40);
  const email = cleanText(body.email, 254).toLowerCase();
  const property_types = Array.isArray(body.property_types)
    ? [...new Set(body.property_types.map((v) => cleanText(v, 60)).filter(Boolean))].slice(0, 2)
    : [];
  const location = cleanText(body.location, 240);
  const objective = cleanText(body.objective, 120);
  const needs = cleanText(body.needs, 2000);
  const budget_text = cleanText(body.budget_text, 160);
  const credit_type = cleanText(body.credit_type, 120);
  const purchase_stage = cleanText(body.purchase_stage, 120);
  const notifications_consent = body.notifications_consent === true;

  const numberOrNull = (v: unknown) => {
    if (v === null || v === undefined || v === "") return null;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 50 ? n : NaN;
  };
  const bedrooms = numberOrNull(body.bedrooms);
  const bathrooms = numberOrNull(body.bathrooms);
  const levels = numberOrNull(body.levels);

  if (full_name.length < 2 || phone.replace(/\D/g, "").length < 7 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      property_types.length < 1 || location.length < 2 || objective.length < 2 ||
      [bedrooms, bathrooms, levels].some((n) => Number.isNaN(n))) {
    return json({ error: "Revisa los campos obligatorios e inténtalo de nuevo." }, 422);
  }

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ipBytes = new TextEncoder().encode(forwarded);
  const digest = await crypto.subtle.digest("SHA-256", ipBytes);
  const ipHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");

  const payload = {
    full_name, phone, email, property_types, location, objective,
    bedrooms, bathrooms, levels, needs, budget_text, credit_type,
    purchase_stage, notifications_consent,
  };

  const { data: requestId, error: insertError } = await ctx.supabaseAdmin
    .rpc("market_create_buyer_request", { p_payload: payload, p_ip_hash: ipHash });

  if (insertError) {
    if (String(insertError.message ?? "").includes("submission_rate_limited")) {
      return json({ error: "Recibimos varias solicitudes desde esta conexión. Inténtalo más tarde." }, 429);
    }
    console.error("market buyer request insert failed", insertError);
    return json({ error: "No fue posible guardar tu solicitud. Inténtalo más tarde." }, 500);
  }

  const { data: properties, error: propertiesError } = await ctx.supabaseAdmin
    .from("market_properties")
    .select("id,title,property_type,operation,city,state,zone,price_amount,currency,bedrooms,bathrooms,levels,description,features,image_paths,advisor_id,market_advisors(display_name,profile_url)")
    .eq("status", "published")
    .limit(250);

  if (propertiesError) {
    console.error("market property matching failed", propertiesError);
    return json({ ok: true, request_id: requestId, exact_matches: [], similar_matches: [], matching_pending: true });
  }

  const wantedTypes = property_types.map(normalize);
  const wantedLocation = normalize(location);
  const wantedOperation = operationFromObjective(objective);
  const budgetAmount = parseBudgetAmount(budget_text);

  const scored = (properties ?? []).map((p: any) => {
    const typeMatch = wantedTypes.map(canonicalPropertyType).includes(canonicalPropertyType(p.property_type));
    const city = normalize(p.city);
    const state = normalize(p.state);
    const zone = normalize(p.zone);
    const locationMatch = wantedLocation.includes(city) || city.includes(wantedLocation) ||
      wantedLocation.includes(state) || state.includes(wantedLocation) ||
      (zone && (wantedLocation.includes(zone) || zone.includes(wantedLocation)));
    const operationMatch = !wantedOperation || canonicalOperation(p.operation) === wantedOperation;
    // Un dato ausente en la ficha nunca se considera una coincidencia exacta.
    const bedroomMatch = bedrooms === null || (p.bedrooms !== null && p.bedrooms >= bedrooms);
    const bathroomMatch = bathrooms === null || (p.bathrooms !== null && p.bathrooms >= bathrooms);
    const levelMatch = levels === null || (p.levels !== null && p.levels >= levels);
    const budgetMatch = budgetAmount === null || (p.price_amount !== null && Number(p.price_amount) <= budgetAmount);
    let score = 0;
    if (typeMatch) score += 30;
    if (locationMatch) score += 25;
    if (operationMatch) score += 15;
    if (bedroomMatch) score += 5;
    if (bathroomMatch) score += 5;
    if (levelMatch) score += 5;
    if (budgetMatch) score += 15;
    return { property: p, score, typeMatch, locationMatch, operationMatch, bedroomMatch, bathroomMatch, levelMatch, budgetMatch };
  }).filter((x: any) => x.typeMatch)
    .sort((a: any, b: any) => b.score - a.score);

  const exact = scored.filter((x: any) =>
    x.locationMatch && x.operationMatch && x.bedroomMatch && x.bathroomMatch && x.levelMatch && x.budgetMatch
  );
  const exactIds = new Set(exact.map((x: any) => x.property.id));
  const similar = scored.filter((x: any) => !exactIds.has(x.property.id) && x.score >= 40);

  const matchRows = [
    ...exact.map((x: any) => ({ buyer_request_id: requestId, property_id: x.property.id, match_type: "exact", score: x.score })),
    ...similar.map((x: any) => ({ buyer_request_id: requestId, property_id: x.property.id, match_type: "similar", score: x.score })),
  ];
  if (matchRows.length) {
    const { error: matchError } = await ctx.supabaseAdmin.from("market_matches").insert(matchRows);
    if (matchError) console.error("market match audit insert failed", matchError);
  }

  const publicCard = (x: any) => ({
    id: x.property.id,
    title: x.property.title,
    property_type: x.property.property_type,
    operation: x.property.operation,
    city: x.property.city,
    state: x.property.state,
    zone: x.property.zone,
    price_amount: x.property.price_amount,
    currency: x.property.currency,
    bedrooms: x.property.bedrooms,
    bathrooms: x.property.bathrooms,
    levels: x.property.levels,
    description: x.property.description,
    features: x.property.features,
    image_paths: x.property.image_paths,
    advisor: x.property.market_advisors,
    score: x.score,
  });

  return json({
    ok: true,
    request_id: requestId,
    exact_matches: exact.map(publicCard),
    similar_matches: similar.map(publicCard),
  });
});
