(function () {
  "use strict";
  const DATA = window.DATA;
  const STORAGE_KEY = "petualangan_huruf_angka_stars_v1";
  const SOUND_KEY = "petualangan_huruf_angka_sound_v1";
  const PRAISE = ["Hebat! 🎉", "Pintar! 🌟", "Benar sekali! 👏", "Keren! 🥳"];

  const $ = (sel, root = document) => root.querySelector(sel);
  const stage = $("#stagePanel");

  const load = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* mode privat */ } };

  const state = {
    age: "3-4", mode: "learn", cat: "letters",
    stars: parseInt(load(STORAGE_KEY, "0"), 10) || 0,
    sound: load(SOUND_KEY, "1") === "1",
    writeIndex: 0, penColor: "#845ef7", showGuide: true,
    last: null
  };
  let timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const list = () => DATA[state.age][state.cat];
  const isSentence = () => state.age === "6-7" && state.cat === "letters";
  const rand = (n) => Math.floor(Math.random() * n);
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = rand(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; };

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    if (tag === "button") e.type = "button";
    return e;
  }
  function button(cls, text, onClick) { const b = el("button", cls, text); b.addEventListener("click", onClick); return b; }

  /* ---------- suara ---------- */
  function speak(text) {
    if (!state.sound || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "id-ID"; u.rate = 0.85; u.pitch = 1.15;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("id"));
    if (voice) u.voice = voice;
    window.speechSynthesis.speak(u);
  }
  const sayOf = (it) => it.say || `${it.char}. ${it.word}`;

  let audio;
  function beep(good) {
    if (!state.sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audio = audio || new Ctx();
    (good ? [523, 659, 784] : [220, 180]).forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.1;
      o.frequency.value = f; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.16);
    });
  }

  /* ---------- bintang ---------- */
  function setStars(n) { state.stars = n; save(STORAGE_KEY, String(n)); $("#starCount").textContent = n; }
  function feedback(node, good, text) {
    node.className = "feedback " + (good ? "good" : "try-again");
    node.textContent = text;
  }
  function makeFeedback() { const f = el("div", "feedback"); f.setAttribute("role", "status"); return f; }

  function pickNext() {
    const items = list();
    let it;
    do { it = items[rand(items.length)]; } while (items.length > 1 && it.char === state.last);
    state.last = it.char;
    return it;
  }

  /* ---------- 📖 Kenal ---------- */
  function renderLearn() {
    stage.append(el("p", "panel-title", "Ketuk kartu untuk mendengar bunyinya"));
    const grid = el("div", "cards-grid" + (isSentence() ? " sentence-grid" : ""));
    list().forEach((it) => {
      const card = button("flashcard", undefined, () => speak(sayOf(it)));
      card.style.fontFamily = "inherit";
      card.append(el("div", "big-char" + (isSentence() ? " sentence-text" : ""), it.char));
      const art = el("div", "emoji-art", it.emoji);
      if (it.emoji.length > 6) art.style.cssText = "font-size:1rem;word-break:break-all";
      card.append(art);
      if (it.word) card.append(el("div", "word-label", it.word));
      grid.append(card);
    });
    stage.append(grid);
  }

  /* ---------- 🎯 Tebak ---------- */
  function renderQuiz() {
    const it = pickNext();
    const math = !!it.ask;
    const sentence = isSentence();
    const box = el("div", "quiz-box");
    const prompt = el("div", "prompt-card");
    let question, shown, key, label, spoken;

    if (math) {
      question = "Berapa hasilnya?"; shown = `${it.char} = ?`; key = (x) => x.word; label = key; spoken = it.ask;
    } else if (sentence) {
      question = "Kalimat mana yang cocok dengan gambar ini?"; shown = it.emoji; key = (x) => x.char; label = key; spoken = it.char;
    } else if (state.cat === "numbers") {
      question = "Hitung bendanya. Ada berapa?"; shown = it.emoji; key = (x) => x.char; label = key; spoken = "Ada berapa?";
    } else if (state.age === "5-6") {
      question = "Baca dan pilih kata untuk gambar ini"; shown = it.emoji; key = (x) => x.char; label = key; spoken = it.say;
    } else {
      question = "Dengarkan, lalu pilih yang benar"; shown = `${it.emoji} ${it.word}`; key = (x) => x.char; label = key; spoken = it.word;
    }

    prompt.append(el("div", "word-label", question));
    const big = el("div", "prompt-big" + (sentence ? " sentence-prompt" : ""), shown);
    if (shown.length > 14) big.style.fontSize = "1.7rem";
    prompt.append(big, button("speak-trigger", "🔊 Dengarkan", () => speak(spoken)));

    const answers = new Set([key(it)]);
    shuffle(list()).forEach((x) => { if (answers.size < 4) answers.add(key(x)); });

    const opts = el("div", "options-grid");
    const fb = makeFeedback();
    let done = false;
    shuffle([...answers]).forEach((a) => {
      const b = button("option-btn" + (sentence ? " sentence-opt" : ""), a, () => {
        if (done || b.classList.contains("wrong")) return;
        if (a === key(it)) {
          done = true; b.classList.add("correct"); setStars(state.stars + 1); beep(true);
          feedback(fb, true, PRAISE[rand(PRAISE.length)] + " +1 ⭐");
          later(() => speak(math ? it.say : sayOf(it)), 350);
          later(render, 1900);
        } else {
          b.classList.add("wrong"); beep(false);
          feedback(fb, false, "Belum tepat, coba lagi ya 💪");
        }
      });
      opts.append(b);
    });

    box.append(prompt, opts, fb, actions(button("btn-secondary", "Soal lain ➡️", render)));
    stage.append(box);
    later(() => speak(spoken), 250);
  }

  function actions(...buttons) { const r = el("div", "action-row"); r.append(...buttons); return r; }

  /* ---------- 🧩 Susun ---------- */
  function buildRound() {
    // Angka usia 3-5: urutkan bilangan. Lainnya: susun bagian item.
    if (state.cat === "numbers" && !list()[0].parts) {
      const max = list().length, len = state.age === "3-4" ? 4 : 5;
      const start = 1 + rand(max - len + 1);
      const parts = Array.from({ length: len }, (_, i) => String(start + i));
      return { title: "Urutkan angka dari yang paling kecil", shown: "🔢", parts, say: "Urutkan angkanya" };
    }
    const it = pickNext();
    if (it.ask) return { title: "Susun hitungan yang benar", shown: it.char, parts: it.parts, say: it.say, hint: it.ask };
    if (isSentence()) return { title: "Susun katanya menjadi kalimat", shown: it.emoji, parts: it.parts, say: it.say };
    return { title: "Susun menjadi kata", shown: `${it.emoji} ${state.age === "5-6" ? "" : it.word}`.trim(), parts: it.parts, say: it.word && state.age !== "5-6" ? it.word : it.say };
  }

  function renderBuild() {
    const round = buildRound();
    const box = el("div", "quiz-box");
    const prompt = el("div", "prompt-card");
    prompt.append(el("div", "word-label", round.title), el("div", "prompt-big", round.shown),
      button("speak-trigger", "🔊 Dengarkan", () => speak(round.hint || round.say)));

    const slots = el("div", "build-slots"), pool = el("div", "tile-pool"), fb = makeFeedback();
    const picked = [];
    let locked = false;
    let tiles = shuffle(round.parts);
    for (let i = 0; i < 5 && tiles.join("|") === round.parts.join("|"); i++) tiles = shuffle(round.parts);

    const slotEls = round.parts.map(() => el("div", "slot"));
    slots.append(...slotEls);
    const tileEls = tiles.map((t) => {
      const b = button("tile-btn", t, () => {
        if (locked || b.disabled) return;
        b.disabled = true; picked.push(b); paint();
        if (picked.length === round.parts.length) check();
      });
      pool.append(b);
      return b;
    });

    function paint() {
      slotEls.forEach((s, i) => { s.textContent = picked[i] ? picked[i].textContent : ""; s.classList.toggle("filled", !!picked[i]); });
    }
    function reset() { if (locked) return; picked.length = 0; tileEls.forEach((b) => (b.disabled = false)); paint(); }
    function check() {
      locked = true;
      if (picked.map((b) => b.textContent).join("|") === round.parts.join("|")) {
        setStars(state.stars + 1); beep(true); feedback(fb, true, PRAISE[rand(PRAISE.length)] + " +1 ⭐");
        later(() => speak(round.say), 350); later(render, 2200);
      } else {
        beep(false); feedback(fb, false, "Urutannya belum pas, ayo coba lagi 💪");
        later(() => { locked = false; reset(); }, 1100);
      }
    }
    const undo = button("btn-secondary", "⬅️ Hapus satu", () => {
      if (locked || !picked.length) return;
      picked.pop().disabled = false; paint();
    });

    box.append(prompt, slots, pool, fb, actions(undo, button("btn-secondary", "Ulangi", reset), button("btn-primary", "Soal lain ➡️", render)));
    stage.append(box);
  }

  /* ---------- 🔗 Cocokkan ---------- */
  function renderMatch() {
    stage.append(el("p", "panel-title", "Ketuk kartu kiri, lalu pasangannya di kanan"));
    const seen = new Set(), pairs = [];
    const sentence = isSentence(), math = !!list()[0].ask;
    shuffle(list()).forEach((it) => {
      const k = math ? it.word : it.char;
      if (pairs.length < (sentence ? 3 : 4) && !seen.has(k)) { seen.add(k); pairs.push(it); }
    });

    const board = el("div", "match-board");
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "match-lines");
    const left = el("div", "match-col"), right = el("div", "match-col");
    const fb = makeFeedback();
    const links = [];
    let chosen = null, matched = 0;

    function card(id, side) {
      const it = pairs[id];
      const b = button("match-card", undefined, () => choose(b, id, side));
      if (side === "L") {
        if (math) b.append(el("div", "match-val", it.char));
        else {
          const em = el("div", "match-emoji", it.emoji);
          if (it.emoji.length > 6) em.style.cssText = "font-size:1rem;word-break:break-all";
          b.append(em);
          if (state.cat === "letters" && (state.age === "3-4" || state.age === "4-5")) b.append(el("div", "match-sub", it.word));
        }
      } else {
        b.append(el("div", "match-val" + (sentence ? " sentence-match" : ""), math ? it.word : it.char));
      }
      return b;
    }

    function drawLines() {
      svg.textContent = "";
      const base = board.getBoundingClientRect();
      links.forEach(([a, b]) => {
        const r1 = a.getBoundingClientRect(), r2 = b.getBoundingClientRect();
        const line = document.createElementNS(svg.namespaceURI, "line");
        const set = (k, v) => line.setAttribute(k, v);
        set("x1", r1.right - base.left); set("y1", r1.top + r1.height / 2 - base.top);
        set("x2", r2.left - base.left); set("y2", r2.top + r2.height / 2 - base.top);
        set("stroke", "#2ecc71"); set("stroke-width", "5"); set("stroke-linecap", "round");
        svg.append(line);
      });
    }

    function choose(b, id, side) {
      if (!chosen || chosen.side === side) {
        if (chosen) chosen.b.classList.remove("selected");
        chosen = { b, id, side }; b.classList.add("selected");
        speak(math ? (side === "L" ? pairs[id].ask : pairs[id].word) : sayOf(pairs[id]));
        return;
      }
      const other = chosen; chosen = null; other.b.classList.remove("selected");
      if (other.id === id) {
        const [l, r] = side === "R" ? [other.b, b] : [b, other.b];
        [l, r].forEach((c) => { c.classList.add("matched"); c.disabled = true; });
        links.push([l, r]); drawLines(); matched++; beep(true);
        if (matched === pairs.length) {
          setStars(state.stars + 2); feedback(fb, true, "Semua cocok! +2 ⭐"); later(render, 2200);
        } else feedback(fb, true, "Cocok! 👍");
      } else {
        [other.b, b].forEach((c) => c.classList.add("wrong")); beep(false);
        feedback(fb, false, "Belum cocok, coba lagi ya");
        later(() => [other.b, b].forEach((c) => c.classList.remove("wrong")), 700);
      }
    }

    left.append(...shuffle(pairs.map((_, i) => i)).map((i) => card(i, "L")));
    right.append(...shuffle(pairs.map((_, i) => i)).map((i) => card(i, "R")));
    board.append(svg, left, right);
    stage.append(board, fb, actions(button("btn-primary", "Acak lagi 🔄", render)));
    state.redrawLines = drawLines;
  }

  /* ---------- ✍️ Tulis ---------- */
  function renderWrite() {
    const items = list();
    state.writeIndex = ((state.writeIndex % items.length) + items.length) % items.length;
    const it = items[state.writeIndex];
    const text = it.ask ? `${it.char} = ${it.word}` : it.char;

    const wrap = el("div", "write-wrap");
    const head = el("div", "write-header");
    const go = (d) => () => { state.writeIndex += d; render(); };
    head.append(button("btn-secondary", "⬅️", go(-1)),
      el("strong", "", `Tebalkan: ${text} ${it.ask ? "" : it.emoji.length > 6 ? "" : it.emoji}`),
      button("btn-secondary", "➡️", go(1)));

    const shell = el("div", "canvas-shell");
    const guide = el("div", "guide-layer" + (state.showGuide ? "" : " hidden"), text);
    const len = text.length;
    guide.style.fontSize = len <= 1 ? "16rem" : len <= 2 ? "11rem" : len <= 4 ? "7rem" : len <= 9 ? "4.2rem" : "2.8rem";
    if (len <= 2) guide.style.fontSize = `min(${len === 1 ? "16rem, 60vw" : "11rem, 42vw"})`;
    const canvas = el("canvas"); canvas.id = "writeCanvas";
    canvas.width = 880; canvas.height = 880;
    shell.append(guide, canvas);

    const ctx = canvas.getContext("2d");
    ctx.lineWidth = 26; ctx.lineCap = "round"; ctx.lineJoin = "round";
    let drawing = false, last = null, ink = 0, awarded = false;
    const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; };
    const stroke = (a, b) => { ctx.strokeStyle = state.penColor; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
    canvas.addEventListener("pointerdown", (e) => {
      e.preventDefault(); drawing = true; canvas.setPointerCapture(e.pointerId);
      last = point(e); stroke(last, { x: last.x + 0.1, y: last.y });
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drawing) return;
      const p = point(e); ink += Math.hypot(p.x - last.x, p.y - last.y); stroke(last, p); last = p;
    });
    ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => (drawing = false)));

    const colors = el("div", "color-row");
    ["#845ef7", "#ff6b6b", "#1c7ed6", "#2ecc71", "#f08c00", "#2b2d42"].forEach((c) => {
      const s = button("pen-swatch" + (c === state.penColor ? " active" : ""), "", () => {
        state.penColor = c;
        colors.querySelectorAll(".pen-swatch").forEach((x) => x.classList.toggle("active", x === s));
      });
      s.style.background = c; s.setAttribute("aria-label", "Pilih warna pena");
      colors.append(s);
    });

    const fb = makeFeedback();
    const acts = actions(
      button("btn-secondary", "🧽 Hapus", () => { ctx.clearRect(0, 0, canvas.width, canvas.height); ink = 0; fb.textContent = ""; }),
      button("btn-secondary", "👀 Contoh", () => { state.showGuide = !state.showGuide; guide.classList.toggle("hidden", !state.showGuide); }),
      button("btn-primary", "🔊 Dengarkan", () => speak(sayOf(it))),
      button("btn-success", "✅ Selesai", () => {
        if (ink < 250) return feedback(fb, false, "Ayo tulis dulu ya ✏️");
        if (awarded) return;
        awarded = true; setStars(state.stars + 1); beep(true);
        feedback(fb, true, "Tulisanmu bagus! +1 ⭐");
        later(go(1), 1600);
      }),
      button("btn-info", "🖨️ Cetak Lembar", () => { buildWorksheet(); window.print(); })
    );
    wrap.append(head, shell, colors, acts, fb);
    stage.append(wrap);
  }

  /* ---------- lembar cetak ---------- */
  function buildWorksheet() {
    const sheet = $("#printableWorksheet");
    sheet.textContent = "";
    const header = el("div", "ws-header");
    header.append(el("h2", "ws-title", "Lembar Latihan Menulis"),
      el("div", "ws-meta", `Usia ${state.age.replace("-", "–")} tahun · ${state.cat === "letters" ? "Huruf & Kata" : "Angka & Hitung"}`));
    const name = el("div", "ws-lines", "Nama: ______________________     Tanggal: ______________");
    name.style.whiteSpace = "pre-wrap";
    const grid = el("div", "ws-grid");
    const items = list();
    const start = state.writeIndex;
    for (let i = 0; i < Math.min(8, items.length); i++) {
      const it = items[(start + i) % items.length];
      const box = el("div", "ws-item");
      const top = el("div", "ws-item-top");
      top.append(el("span", "", `${i + 1}. ${it.ask ? "Hitung dan tulis" : it.word || "Salin kalimat"}`),
        el("span", "", it.emoji.length > 6 ? "" : it.emoji));
      const row = el("div", "ws-trace-row");
      const sample = el("div", "ws-trace-sample", it.ask ? `${it.char} =` : it.char);
      if (it.char.length > 9) sample.style.fontSize = "1.2rem";
      row.append(sample);
      const boxes = it.char.length > 9 ? 0 : it.char.length > 3 || it.ask ? 1 : 3;
      for (let b = 0; b < boxes; b++) {
        const w = el("div", "ws-box");
        if (it.char.length > 3 && !it.ask) w.style.width = "100%";
        row.append(w);
      }
      if (!boxes) { const line = el("div", "ws-box"); line.style.width = "100%"; row.append(line); }
      box.append(top, row);
      grid.append(box);
    }
    sheet.append(header, name, grid);
  }

  /* ---------- kerangka ---------- */
  function render() {
    timers.forEach(clearTimeout); timers = [];
    state.redrawLines = null;
    stage.textContent = "";
    ({ learn: renderLearn, quiz: renderQuiz, build: renderBuild, match: renderMatch, write: renderWrite })[state.mode]();
  }

  function bindGroup(containerSel, btnSel, key, attr) {
    $(containerSel).addEventListener("click", (e) => {
      const b = e.target.closest(btnSel);
      if (!b) return;
      state[key] = b.dataset[attr]; state.writeIndex = 0; state.last = null;
      $(containerSel).querySelectorAll(btnSel).forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", x === b); });
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
      render();
    });
  }
  bindGroup("#ageGrid", ".age-btn", "age", "age");
  bindGroup("#modeTabs", ".tab-btn", "mode", "mode");
  bindGroup("#categorySwitch", ".cat-btn", "cat", "cat");

  const soundBtn = $("#toggleSoundBtn");
  const paintSound = () => (soundBtn.textContent = state.sound ? "🔊 Suara: ON" : "🔇 Suara: OFF");
  soundBtn.addEventListener("click", () => {
    state.sound = !state.sound; save(SOUND_KEY, state.sound ? "1" : "0"); paintSound();
    if (!state.sound && "speechSynthesis" in window) window.speechSynthesis.cancel();
  });
  $("#resetStarBtn").addEventListener("click", () => { if (window.confirm("Hapus semua bintang?")) setStars(0); });
  window.addEventListener("resize", () => state.redrawLines && state.redrawLines());
  window.addEventListener("beforeprint", () => { if (!$("#printableWorksheet").childElementCount) buildWorksheet(); });

  paintSound(); setStars(state.stars); render();

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();
