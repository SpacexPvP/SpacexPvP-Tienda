export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/verify" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ success: false, error: "invalid_json" }, 400); }
      const token = body?.token;
      if (typeof token !== "string" || !token) return json({ success: false, error: "missing_token" }, 400);
      if (!env.TURNSTILE_SECRET) return json({ success: false, error: "missing_secret_configuration" }, 500);
      const form = new FormData();
      form.append("secret", env.TURNSTILE_SECRET);
      form.append("response", token);
      const ip = request.headers.get("CF-Connecting-IP");
      if (ip) form.append("remoteip", ip);
      try {
        const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
        const data = await result.json();
        return json({ success: data.success === true }, data.success ? 200 : 403);
      } catch { return json({ success: false, error: "verification_unavailable" }, 502); }
    }
    return env.ASSETS.fetch(request);
  }
};
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
