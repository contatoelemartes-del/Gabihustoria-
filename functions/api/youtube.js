// Busca músicas no YouTube para o Spotify do Lifa App.
// Precisa do segredo YOUTUBE_API_KEY (YouTube Data API v3) e da senha do app.
const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const ENT = { "&amp;": "&", "&quot;": '"', "&#39;": "'", "&lt;": "<", "&gt;": ">" };
const plain = (s) => String(s || "").replace(/&(amp|quot|#39|lt|gt);/g, (m) => ENT[m]);

export async function onRequestGet({ request, env }) {
  if (!env.APP_PASSWORD) return json({ error: "not_configured" }, 500);
  if (request.headers.get("x-app-key") !== env.APP_PASSWORD) return json({ error: "bad_password" }, 401);
  if (!env.YOUTUBE_API_KEY) return json({ error: "no_youtube" }, 501);
  const q = (new URL(request.url).searchParams.get("q") || "").slice(0, 120).trim();
  if (!q) return json({ items: [] });
  const u = new URL("https://www.googleapis.com/youtube/v3/search");
  u.search = new URLSearchParams({ part: "snippet", type: "video", videoCategoryId: "10", videoEmbeddable: "true", maxResults: "15", q, key: env.YOUTUBE_API_KEY });
  let r;
  try { r = await fetch(u); } catch { return json({ error: "upstream_error" }, 502); }
  if (!r.ok) return json({ error: r.status === 403 ? "youtube_limit" : "upstream_error" }, 502);
  const d = await r.json();
  return json({ items: (d.items || []).filter((i) => i.id?.videoId).map((i) => ({ id: i.id.videoId, title: plain(i.snippet.title), channel: plain(i.snippet.channelTitle) })) });
}
