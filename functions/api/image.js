// Cria uma imagem realista para o Lifa App (Cloudflare Pages Function + Workers AI).
// Usa a mesma senha do app (APP_PASSWORD) e a ligação "AI" do wrangler.toml.
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export async function onRequestPost({ request, env }) {
  if (!env.APP_PASSWORD || !env.AI) return json({ error: "not_configured" }, 500);
  if (request.headers.get("x-app-key") !== env.APP_PASSWORD) return json({ error: "bad_password" }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ error: "invalid_request" }, 400); }
  const prompt = String(body.prompt || "").slice(0, 2000);
  if (!prompt) return json({ error: "invalid_request" }, 400);
  try {
    const r = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", { prompt, steps: 6 });
    if (!r?.image) return json({ error: "upstream_error" }, 502);
    return new Response(Uint8Array.from(atob(r.image), (c) => c.charCodeAt(0)), { headers: { "content-type": "image/jpeg", "cache-control": "no-store" } });
  } catch { return json({ error: "upstream_error" }, 502); }
}
