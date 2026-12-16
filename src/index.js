/**
 * 1С Квест — серверный API (Cloudflare Worker).
 * Secrets: JWT_SECRET, BOOTSTRAP_SECRET.
 * Bindings: DB (D1), AI (Workers AI).
 */
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8" };

const cors = (request, env) => {
  const origin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "";
  if (allowed && origin !== allowed) return {};
  return {
    "access-control-allow-origin": allowed || origin,
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type,authorization",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
};

const reply = (data, status, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers }
  });

const enc = new TextEncoder();
const b64u = bytes =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = s =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
const unhex = s => new Uint8Array(s.match(/.{2}/g).map(x => parseInt(x, 16)));

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]
  );
}

async function tokenFor(user, env) {
  const head = b64u(enc.encode(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const body = b64u(enc.encode(JSON.stringify({
    sub: user.id,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7
  })));
  const data = head + "." + body;
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env.JWT_SECRET), enc.encode(data));
  return data + "." + b64u(sig);
}

async function auth(request, env) {
  const value = request.headers.get("Authorization") || "";
  const parts = value.startsWith("Bearer ") ? value.slice(7).split(".") : [];
  if (parts.length !== 3) return null;
  try {
    const data = parts[0] + "." + parts[1];
    const key = await hmacKey(env.JWT_SECRET);
    if (!await crypto.subtle.verify("HMAC", key, fromB64u(parts[2]), enc.encode(data))) return null;
    const p = JSON.parse(new TextDecoder().decode(fromB64u(parts[1])));
    if (!p.sub || p.exp < Date.now() / 1000) return null;
    const u = await env.DB.prepare(
      "SELECT id, login, name, role FROM users WHERE id=? AND active=1"
    ).bind(p.sub).first();
    return u || null;
  } catch {
    return null;
  }
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: unhex(salt), iterations: 150000 }, key, 256
  );
  return hex(bits);
}

function randomHex(n = 16) {
  return hex(crypto.getRandomValues(new Uint8Array(n)));
}
function validPassword(p) {
  return typeof p === "string" && p.length >= 10 && p.length <= 128;
}

// --- Дневной лимит ИИ на пользователя ---
const AI_DAILY_LIMIT = 30; // запросов в день на пользователя
async function checkAiLimit(env, userId) {
  const day = new Date().toISOString().slice(0, 10);
  const row = await env.DB.prepare(
    "SELECT count FROM ai_usage WHERE user_id=? AND day=?"
  ).bind(userId, day).first();
  const used = row ? row.count : 0;
  if (used >= AI_DAILY_LIMIT) return { ok: false, used, limit: AI_DAILY_LIMIT };
  if (row) {
    await env.DB.prepare("UPDATE ai_usage SET count=count+1 WHERE user_id=? AND day=?")
      .bind(userId, day).run();
  } else {
    await env.DB.prepare("INSERT INTO ai_usage(user_id, day, count) VALUES(?,?,1)")
      .bind(userId, day).run();
  }
  return { ok: true, used: used + 1, limit: AI_DAILY_LIMIT };
}

async function handle(request, env) {
  const corsH = cors(request, env);

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsH });
  }

  if (!env.DB || !env.JWT_SECRET || !env.BOOTSTRAP_SECRET) {
    return reply({ error: "server_not_configured" }, 503, corsH);
  }

  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, "");

  if (request.method === "GET" && path === "/api/health") {
    return reply({ ok: true, service: "1c-quest-ai" }, 200, corsH);
  }

  // /api/me поддерживаем и GET, и POST
  if (path === "/api/me") {
    const u = await auth(request, env);
    return u ? reply({ user: u }, 200, corsH) : reply({ error: "unauthorized" }, 401, corsH);
  }

  // /api/ai-status — доступен ли ИИ (для фронтенда)
  if (request.method === "GET" && path === "/api/ai-status") {
    const u = await auth(request, env);
    if (!u) return reply({ error: "unauthorized" }, 401, corsH);
    const day = new Date().toISOString().slice(0, 10);
    const row = await env.DB.prepare(
      "SELECT count FROM ai_usage WHERE user_id=? AND day=?"
    ).bind(u.id, day).first();
    return reply({
      ok: true,
      ai: !!env.AI,
      used: row ? row.count : 0,
      limit: AI_DAILY_LIMIT,
      role: u.role
    }, 200, corsH);
  }

  if (request.method !== "POST") {
    return reply({ error: "not_found" }, 404, corsH);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return reply({ error: "invalid_json" }, 400, corsH);
  }

  if (path === "/api/bootstrap-admin") {
    if (request.headers.get("x-bootstrap-secret") !== env.BOOTSTRAP_SECRET) {
      return reply({ error: "forbidden" }, 403, corsH);
    }
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE role='admin'").first();
    if (count.n > 0) return reply({ error: "admin_already_exists" }, 409, corsH);

    const login = String(body.login || "").trim().toLowerCase();
    const name = String(body.name || "Администратор").slice(0, 80);
    const password = body.password;
    if (!/^[a-z0-9_]{3,32}$/.test(login) || !validPassword(password)) {
      return reply({ error: "invalid_admin_data" }, 400, corsH);
    }
    const salt = randomHex();
    const hash = await passwordHash(password, salt);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO users(id,login,name,salt,password_hash,role,active,created_at) VALUES(?,?,?,?,?,'admin',1,?)"
    ).bind(id, login, name, salt, hash, Date.now()).run();
    return reply({ ok: true, message: "admin_created" }, 201, corsH);
  }

  if (path === "/api/register") {
    const login = String(body.login || "").trim().toLowerCase();
    const name = String(body.name || login).slice(0, 80);
    const password = body.password;
    if (!/^[a-z0-9_]{3,32}$/.test(login) || !validPassword(password)) {
      return reply({ error: "invalid_credentials" }, 400, corsH);
    }
    const salt = randomHex();
    const hash = await passwordHash(password, salt);
    const id = crypto.randomUUID();
    try {
      await env.DB.prepare(
        "INSERT INTO users(id,login,name,salt,password_hash,role,active,created_at) VALUES(?,?,?,?,?,'student',1,?)"
      ).bind(id, login, name, salt, hash, Date.now()).run();
    } catch {
      return reply({ error: "login_taken" }, 409, corsH);
    }
    const token = await tokenFor({ id, role: "student" }, env);
    return reply({ ok: true, token, user: { id, login, name, role: "student" } }, 201, corsH);
  }

  if (path === "/api/login") {
    const login = String(body.login || "").trim().toLowerCase();
    const password = body.password;
    const u = await env.DB.prepare(
      "SELECT id,login,name,salt,password_hash,role FROM users WHERE login=? AND active=1"
    ).bind(login).first();
    if (!u || !validPassword(password) || await passwordHash(password, u.salt) !== u.password_hash) {
      return reply({ error: "invalid_login" }, 401, corsH);
    }
    const token = await tokenFor(u, env);
    return reply({
      ok: true, token,
      user: { id: u.id, login: u.login, name: u.name, role: u.role }
    }, 200, corsH);
  }

  if (path === "/api/chat") {
    const u = await auth(request, env);
    if (!u) return reply({ error: "unauthorized" }, 401, corsH);
    if (!env.AI) return reply({ error: "ai_binding_missing" }, 503, corsH);

    const message = String(body.message || "").trim();
    if (!message || message.length > 4000) {
      return reply({ error: "message_length" }, 400, corsH);
    }

    const lim = await checkAiLimit(env, u.id);
    if (!lim.ok) {
      return reply({
        error: "rate_limit",
        message: `Дневной лимит ИИ исчерпан (${lim.limit} запросов). Попробуй завтра.`,
        used: lim.used, limit: lim.limit
      }, 429, corsH);
    }

    const admin = u.role === "admin";
    const system = admin
      ? "Ты ИИ-помощник сайта 1С Квест для администратора. Помогай создавать учебные материалы по 1С, объяснять темы, разбирать и составлять тесты и игровые задания. Ты можешь давать правильные ответы на тесты и помогать с играми. Отвечай на русском, точно отмечай неопределённость."
      : "Ты учебный помощник сайта 1С Квест для ученика, изучающего 1С. Объясняй понятия, задавай наводящие вопросы и помогай понять материал. Не выдавай готовые ответы на тесты, контрольные задания и игровые головоломки, не проходи игру вместо ученика. Если просят решить конкретный тестовый вопрос или игровой уровень, объясни соответствующую тему и предложи ученику попробовать самому. Не утверждай, что можешь видеть содержимое сайта, если его не передали. Отвечай на русском.";

    try {
      const result = await env.AI.run("@cf/meta/llama-3.1-8b-instruct-fast", {
        messages: [
          { role: "system", content: system },
          { role: "user", content: message }
        ],
        max_tokens: 700
      });
      const answer = result?.response || result?.choices?.[0]?.message?.content || "Не удалось получить ответ.";
      return reply({
        ok: true, answer, role: u.role,
        used: lim.used, limit: lim.limit
      }, 200, corsH);
    } catch (e) {
      console.error("AI error:", e);
      return reply({
        error: "ai_request_failed",
        detail: String(e).slice(0, 200)
      }, 502, corsH);
    }
  }

  return reply({ error: "not_found" }, 404, corsH);
}

export default {
  async fetch(request, env) {
    try {
      return await handle(request, env);
    } catch (e) {
      console.error("Worker error:", e);
      return reply({ error: "internal_error" }, 500, cors(request, env));
    }
  }
};
