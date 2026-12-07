(() => {
  const cfg = window.SANTA_CONFIG;
  const $ = (id) => document.getElementById(id);
  let people = [];

  // ---------- UI setup ----------
  document.title = `🎅 ${cfg.eventName}`;
  $("title").textContent = cfg.eventName;
  function renderMeta() {
    $("meta").innerHTML = [
      cfg.budget && `💰 Budget: ${cfg.budget}`,
      cfg.exchangeDate && `📅 ${cfg.exchangeDate}`,
      `👥 ${people.length} elves`,
    ].filter(Boolean).map((t) => `<span>${t}</span>`).join("");
  }
  renderMeta();

  // ---------- Santa's List ----------
  async function loadParticipants() {
    try {
      const res = await fetch("/api/participants", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      people = data;
    } catch (err) {
      $("error").textContent = err.message || "🎄 Can't reach Santa's workshop.";
      return;
    }
    renderMeta();
    for (const p of people) {
      const chip = document.createElement("span");
      chip.textContent = `🎄 ${p.name}`;
      chip.onclick = () => { $("name").value = p.name; $("pin").focus(); };
      $("chips").appendChild(chip);
    }
  }
  loadParticipants();

  // ---------- Searchable name dropdown ----------
  const nameInput = $("name"), list = $("nameList");
  let matches = [], active = -1;
  function renderList(showAll) {
    const q = showAll ? "" : nameInput.value.trim().toLowerCase();
    matches = people.map((p) => p.name).filter((n) => n.toLowerCase().includes(q))
      .sort((a, b) => a.toLowerCase().startsWith(q) === b.toLowerCase().startsWith(q) ? 0 : a.toLowerCase().startsWith(q) ? -1 : 1);
    active = matches.length && q ? 0 : -1;
    list.innerHTML = "";
    if (!matches.length) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent = "❄️ No elf by that name";
      list.appendChild(li);
    }
    matches.forEach((n, i) => {
      const li = document.createElement("li");
      li.setAttribute("role", "option");
      const at = n.toLowerCase().indexOf(q);
      li.innerHTML = q ? `${esc(n.slice(0, at))}<b>${esc(n.slice(at, at + q.length))}</b>${esc(n.slice(at + q.length))}` : esc(n);
      li.classList.toggle("active", i === active);
      // pointerdown fires before the input loses focus, so the tap isn't lost on mobile
      li.addEventListener("pointerdown", (e) => { e.preventDefault(); pick(n); });
      list.appendChild(li);
    });
    openList(true);
  }
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  function openList(open) {
    list.classList.toggle("hidden", !open);
    nameInput.setAttribute("aria-expanded", open);
    $("combo").classList.toggle("open", open);
  }
  function pick(n) {
    nameInput.value = n;
    openList(false);
    $("pin").focus();
  }
  nameInput.addEventListener("input", () => renderList(false));
  nameInput.addEventListener("focus", () => renderList(people.some((p) => p.name === nameInput.value)));
  nameInput.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== nameInput) openList(false); }, 120));
  document.addEventListener("pointerdown", (e) => { if (!$("combo").contains(e.target)) openList(false); });
  nameInput.addEventListener("keydown", (e) => {
    if (list.classList.contains("hidden") || !matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
      [...list.children].forEach((li, i) => li.classList.toggle("active", i === active));
      list.children[active].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape") openList(false);
  });
  $("nameToggle").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (list.classList.contains("hidden")) { nameInput.focus(); renderList(true); } else openList(false);
  });

  // Garland on the mantel: greenery, pinecones, berries and twinkling lights
  (function buildGarland() {
    const svg = $("garland");
    const ns = "http://www.w3.org/2000/svg";
    const add = (tag, attrs) => {
      const el = document.createElementNS(ns, tag);
      for (const k in attrs) el.setAttribute(k, attrs[k]);
      svg.appendChild(el);
      return el;
    };
    const greens = ["#1b5e20", "#2e7d32", "#388e3c", "#225c27"];
    for (let row = 0; row < 2; row++) {
      for (let x = -10; x < 510; x += 6) {
        const y = 30 + Math.sin(x / 40) * 6 + (row ? 6 : -4);
        add("ellipse", {
          cx: x, cy: y + (Math.random() * 10 - 5), rx: 17, ry: 7,
          fill: greens[Math.floor(Math.random() * greens.length)],
          transform: `rotate(${Math.random() * 70 - 35} ${x} ${y})`,
        });
      }
    }
    for (let x = 30; x < 500; x += 70) {
      add("ellipse", { cx: x, cy: 34, rx: 9, ry: 12, fill: "#6d4c41", stroke: "#4e342e", "stroke-width": 2 });
      for (let b = 0; b < 3; b++) add("circle", { cx: x + 14 + b * 5, cy: 26 + b * 3, r: 3.5, fill: "#c62828" });
    }
    for (let x = 12; x < 500; x += 22) {
      add("circle", {
        class: "light", cx: x, cy: 24 + Math.random() * 18, r: 2.6, fill: "#fff59d",
        style: `filter: drop-shadow(0 0 3px #ffeb3b); animation-delay: ${Math.random()}s`,
      });
    }
  })();

  // Stars
  for (let i = 0; i < 80; i++) {
    const s = document.createElement("span");
    s.style.left = Math.random() * 100 + "vw";
    s.style.top = Math.random() * 55 + "vh";
    s.style.animationDelay = Math.random() * 3 + "s";
    $("stars").appendChild(s);
  }

  // String lights
  const colors = ["#ff3b3b", "#ffd54f", "#4caf50", "#4fc3f7", "#e040fb"];
  const nLights = Math.floor(window.innerWidth / 45);
  for (let i = 0; i < nLights; i++) {
    const li = document.createElement("li");
    li.style.setProperty("--c", colors[i % colors.length]);
    li.style.animationDelay = (i % 3) * 0.33 + "s";
    $("lights").appendChild(li);
  }

  // ---------- Lookup & reveal ----------
  function fail(msg) {
    $("error").textContent = msg;
    $("lookup").classList.remove("shake");
    void $("lookup").offsetWidth;
    $("lookup").classList.add("shake");
  }

  $("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const pin = $("pin").value.trim();
    const typed = $("name").value.trim().toLowerCase();
    const who = people.find((p) => p.name.toLowerCase() === typed);
    if (!typed) return fail("🎅 Please type or pick your name.");
    if (!who) return fail("❄️ That name isn't on Santa's list. Pick it from the dropdown.");
    $("name").value = who.name;
    openList(false);
    if (!pin) return fail("🔒 Please enter your PIN.");

    $("submit").disabled = true;
    $("submit").textContent = "Checking… 🦌";
    let res, data;
    try {
      res = await fetch("/api/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: $("name").value, pin }),
      });
      data = await res.json();
    } catch {
      data = { error: "🎄 Can't reach Santa's workshop. Is the server running?" };
    }
    $("submit").disabled = false;
    $("submit").textContent = "Reveal 🎄";
    if (!res || !res.ok) return fail(data.error || "Something went wrong.");

    $("error").textContent = "";
    $("pin").value = "";
    $("greet").textContent = "Ho Ho Ho! 🎅 Tap on the stocking to see who you're gifting!";
    $("target").textContent = data.to;
    $("wish").textContent = data.wish ? `💡 Wishlist: ${data.wish}` : "";
    $("gift").classList.remove("open");
    $("hint").style.display = "";
    $("lookup").classList.add("hidden");
    $("reveal").classList.remove("hidden");
  });

  $("gift").addEventListener("click", () => {
    if ($("gift").classList.contains("open")) return;
    $("gift").classList.add("open");
    $("hint").style.display = "none";
    $("greet").textContent = "Ho Ho Ho! 🎅";
    jingle();
    confetti();
  });

  $("back").addEventListener("click", () => {
    $("reveal").classList.add("hidden");
    $("lookup").classList.remove("hidden");
    $("target").textContent = "";
    $("wish").textContent = "";
    $("name").value = "";
    $("name").blur();
    openList(false);
  });

  // ---------- Snow + confetti canvas ----------
  const canvas = $("snow");
  const ctx = canvas.getContext("2d");
  let W, H;
  const resize = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);

  const flakes = Array.from({ length: 160 }, () => ({
    x: Math.random() * W, y: Math.random() * H, r: Math.random() * 3 + 1,
    s: Math.random() * 1 + 0.4, d: Math.random() * Math.PI * 2,
  }));
  let bits = [];

  function confetti() {
    const items = ["🎁", "⭐", "❄️", "🎄", "🔔", "🍬", "🎅"];
    for (let i = 0; i < 120; i++) {
      bits.push({
        x: W / 2, y: H / 2,
        vx: (Math.random() - 0.5) * 16, vy: Math.random() * -16 - 4,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        emoji: Math.random() < 0.3 ? items[Math.floor(Math.random() * items.length)] : null,
        color: colors[Math.floor(Math.random() * colors.length)], life: 160,
      });
    }
  }

  (function frame() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.beginPath();
    for (const f of flakes) {
      f.d += 0.01;
      f.y += f.s;
      f.x += Math.sin(f.d) * 0.6;
      if (f.y > H) { f.y = -5; f.x = Math.random() * W; }
      ctx.moveTo(f.x, f.y);
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    }
    ctx.fill();

    bits = bits.filter((b) => b.life-- > 0);
    for (const b of bits) {
      b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.rot += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.globalAlpha = Math.min(1, b.life / 40);
      if (b.emoji) { ctx.font = "22px serif"; ctx.fillText(b.emoji, -11, 8); }
      else { ctx.fillStyle = b.color; ctx.fillRect(-5, -3, 10, 6); }
      ctx.restore();
    }
    requestAnimationFrame(frame);
  })();

  // ---------- Jingle bells (Web Audio, no files needed) ----------
  let audio;
  function jingle() {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    // "Jingle bells, jingle bells, jingle all the way"
    const E = 659, G = 784, C = 523, D = 587;
    const notes = [[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4]];
    let t = audio.currentTime;
    for (const [f, d] of notes) {
      const dur = d * 0.18;
      const o = audio.createOscillator();
      const g = audio.createGain();
      o.type = "triangle";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.95);
      o.connect(g).connect(audio.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur;
    }
  }
  $("music").addEventListener("click", jingle);
})();
