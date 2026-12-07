// Shared Secret Santa logic used by the Vercel functions (api/) and the local server (server.js).
const crypto = require("crypto");
const list = require("../participants.json");

const MAX_TRIES = 5;
const LOCK_SECONDS = 60;
const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

// participants.json: [{ name, pin, assignment, wish }]. The wishlist shown to a
// Secret Santa is the one written by the person they are gifting.
function validate() {
  const problems = [];
  const byName = new Map();
  for (const p of list) {
    if (!p.name || !String(p.pin || "").trim()) problems.push(`Every participant needs a name and pin: ${JSON.stringify(p)}`);
    else if (byName.has(norm(p.name))) problems.push(`Duplicate name: ${p.name}`);
    byName.set(norm(p.name), p);
  }
  const received = new Map();
  for (const p of list) {
    const target = byName.get(norm(p.assignment));
    if (!target) problems.push(`${p.name}'s assignment "${p.assignment}" isn't in the list`);
    else if (target === p) problems.push(`${p.name} is assigned to themselves`);
    else received.set(target, [...(received.get(target) || []), p.name]);
  }
  for (const [target, givers] of received) {
    if (givers.length > 1) problems.push(`${target.name} is assigned to more than one person: ${givers.join(", ")}`);
  }
  for (const p of list) {
    if (!received.has(p)) problems.push(`Nobody is assigned to ${p.name}`);
  }
  const people = problems.length ? [] : list.map((p) => {
    const target = byName.get(norm(p.assignment));
    return { name: p.name.trim(), pin: String(p.pin).trim(), to: target.name.trim(), wish: target.wish || "" };
  });
  return { people, problems };
}
const { people, problems } = validate();

// ---------- Wrong-PIN lockout (kept in memory; best effort on serverless) ----------
const tries = new Map();
function lockedFor(name) {
  const t = tries.get(norm(name));
  if (!t || t.expires < Date.now()) return 0;
  return t.count >= MAX_TRIES ? Math.ceil((t.expires - Date.now()) / 1000) : 0;
}
function addFailure(name) {
  let t = tries.get(norm(name));
  if (!t || t.expires < Date.now()) t = { count: 0, expires: Date.now() + LOCK_SECONDS * 1000 };
  t.count += 1;
  tries.set(norm(name), t);
  return t.count;
}

// ---------- HTTP handlers (plain Node req/res, so they run on Vercel and locally) ----------
function send(res, code, body) {
  res.statusCode = code;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body;
  let data = "";
  for await (const chunk of req) {
    data += chunk;
    if (data.length > 10_000) throw new Error("Body too large");
  }
  return JSON.parse(data || "{}");
}

const sameText = (a, b) => {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
};

function configError(res) {
  console.error("⚠️  Please fix participants.json:\n - " + problems.join("\n - "));
  send(res, 500, { error: "🎄 participants.json has problems: " + problems.join("; ") });
}

function participantsHandler(req, res) {
  if (req.method !== "GET") return send(res, 405, { error: "Method not allowed" });
  if (problems.length) return configError(res);
  send(res, 200, people.map((p) => ({ name: p.name })));
}

async function revealHandler(req, res) {
  if (req.method !== "POST") return send(res, 405, { error: "Method not allowed" });
  if (problems.length) return configError(res);

  let body;
  try { body = await readBody(req); } catch { return send(res, 400, { error: "Bad request." }); }

  const person = people.find((p) => norm(p.name) === norm(body.name));
  if (!person) return send(res, 404, { error: "🎅 Ho ho no! That name isn't on Santa's list." });

  const wait = lockedFor(person.name);
  if (wait) return send(res, 429, { error: `⏳ Too many wrong PINs. Try again in ${wait}s.` });

  if (!sameText(String(body.pin || "").trim(), person.pin)) {
    const left = MAX_TRIES - addFailure(person.name);
    return send(res, 401, {
      error: left <= 0
        ? `⏳ Too many wrong PINs. Locked for ${LOCK_SECONDS} seconds.`
        : `❌ Wrong PIN for ${person.name}. ${left} ${left === 1 ? "try" : "tries"} left.`,
    });
  }

  tries.delete(norm(person.name));
  send(res, 200, { name: person.name, to: person.to, wish: person.wish });
}

module.exports = { participantsHandler, revealHandler, problems };
