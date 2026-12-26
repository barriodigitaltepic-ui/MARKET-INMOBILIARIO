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

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    if (req.headers.get("origin") !== ORIGIN) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.headers.get("origin") !== ORIGIN) return json({ error: "Origen no autorizado." }, 403);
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

  if (cleanText(body.website, 200)) return json({ ok: true });

  const first_name = cleanText(body.first_name, 80);
  const last_name = cleanText(body.last_name, 80);
  const phone = cleanText(body.phone, 40);
  const email = cleanText(body.email, 254).toLowerCase();
  const budget_text = cleanText(body.budget_text, 160);
  const credit_type = cleanText(body.credit_type, 120);
  const notifications_consent = body.notifications_consent === true;

  if (first_name.length < 1 || last_name.length < 1 ||
      phone.replace(/\D/g, "").length < 7 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      budget_text.length < 1 || credit_type.length < 1) {
    return json({ error: "Completa los seis datos del registro e indica si deseas recibir notificaciones." }, 422);
  }

  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(forwarded));
  const ipHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");

  const payload = {
    first_name,
    last_name,
    phone,
    email,
    budget_text,
    credit_type,
    notifications_consent,
  };

  const { data: requestId, error: insertError } = await ctx.supabaseAdmin
    .rpc("market_create_buyer_request", { p_payload: payload, p_ip_hash: ipHash });

  if (insertError) {
    if (String(insertError.message ?? "").includes("submission_rate_limited")) {
      return json({ error: "Recibimos varias solicitudes desde esta conexión. Inténtalo más tarde." }, 429);
    }
    console.error("market buyer registration failed", insertError);
    return json({ error: "No fue posible guardar tu registro. Inténtalo más tarde." }, 500);
  }

  return json({ ok: true, request_id: requestId, notifications_consent });
});
