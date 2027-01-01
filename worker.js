const ALLOWED_ORIGIN = "https://tarekay002-eng.github.io";
const MODEL = "@cf/zai-org/glm-4.7-flash";
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Vary": "Origin"
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...cors, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (origin !== ALLOWED_ORIGIN) return new Response("Forbidden origin", { status: 403 });
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method === "GET" && new URL(request.url).pathname === "/health") {
      return json({
        service: "mosaedi-ai",
        status: "online",
        ai_binding: Boolean(env.AI),
        app_secret_configured: Boolean(env.APP_SECRET),
        model: MODEL
      });
    }
    if (request.method !== "POST") return json({ error: "Use POST or GET /health" }, 405);
    if (!env.AI) return json({ error: "Workers AI binding named AI is missing." }, 503);
    if (!env.APP_SECRET) return json({ error: "APP_SECRET secret is not configured." }, 503);
    if (request.headers.get("Authorization") !== `Bearer ${env.APP_SECRET}`) {
      return json({ error: "مفتاح الوصول غير صحيح." }, 401);
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 24000) return json({ error: "الطلب كبير جداً." }, 413);
      body = JSON.parse(raw);
    } catch {
      return json({ error: "صيغة الطلب غير صحيحة." }, 400);
    }

    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 14) {
      return json({ error: "عدد الرسائل غير صالح." }, 400);
    }
    const messages = [];
    for (const m of body.messages) {
      if (!m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string") {
        return json({ error: "رسالة غير صالحة." }, 400);
      }
      messages.push({ role: m.role, content: m.content.slice(0, 5000) });
    }

    try {
      const result = await env.AI.run(MODEL, {
        messages: [
          { role: "system", content: "أنت مساعدي، مساعد عربي ذكي وعملي. أجب بلغة المستخدم، وكن صريحاً بشأن ما تستطيع وما لا تستطيع تنفيذه. لا تدّع تنفيذ أي إجراء خارجي دون أداة وصلاحية ونتيجة مؤكدة. اطلب موافقة صريحة قبل الإجراءات الحساسة. لا تخترع معلومات." },
          ...messages
        ],
        max_tokens: 1200
      });
      return json({ reply: result.response || result.output_text || "لم يرجع النموذج نصاً." });
    } catch (error) {
      return json({ error: "فشل تشغيل النموذج: " + (error?.message || "unknown error") }, 502);
    }
  }
};
