// Stone Soup storybook: page rendering, page turns, the choice page and the wall.
(function () {
  const DB = window.StoneData, Art = window.StoneArt, Wall = window.StoneWall;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const LAST = 8;
  const ME_KEY = "stone-soup-me-" + DB.mode;
  const SOUND_KEY = "stone-soup-sound";
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: fine */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isPhone = () => matchMedia("(max-width: 820px)").matches;

  const S = {
    data: null, page: 0, me: null, sel: new Set(), name: "", msg: "",
    formError: "", nbPage: 0, expanded: new Set(), animating: false, sheetOpen: false,
    sound: !!store.get(SOUND_KEY), lastPhone: isPhone(), updatedAt: 0,
  };

  // ------------------------------------------------------------ helpers
  const book = $("#book");
  const playerById = (id) => S.data.players.find((p) => p.id === id);
  const activeIngredients = () => S.data.ingredients.filter((i) => i.is_active);
  const giftsOf = (pid) => S.data.ingredients.filter((i) => i.claimed_by === pid && i.is_active).map((i) => i.name);
  function listJoin(a) {
    if (a.length <= 1) return a.join("");
    return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  }
  function categories(list) {
    const out = [];
    list.forEach((i) => { if (!out.includes(i.category)) out.push(i.category); });
    return out;
  }
  function safeUrl(u) {
    if (!u) return null;
    u = String(u).trim();
    if (/^https:\/\//i.test(u) || /^data:image\/(png|jpe?g|gif|webp);/i.test(u)) return u;
    return null;
  }

  async function refresh() {
    S.data = await DB.load();
    S.updatedAt = Date.now();
    const me = store.get(ME_KEY);
    const p = me && playerById(me.id);
    if (me && !p) { store.del(ME_KEY); S.me = null; } // host reset or removed this guest
    else S.me = p ? { id: p.id, name: p.name } : null;
  }

  // ------------------------------------------------------------ text markup
  let sfxN = 0;
  function sfx(words) {
    const c = sfxN++ % 6;
    const letters = Array.from(words).map((ch, i) =>
      ch === " " ? '<span class="sp"></span>' : `<b style="animation-delay:${(i * 0.07).toFixed(2)}s">${esc(ch)}</b>`).join("");
    return `<span class="sfx c${c}">${letters}</span>`;
  }
  function inline(line) {
    return line.split(/(\*[^*]+\*)/g).map((seg) => (/^\*[^*]+\*$/.test(seg) ? sfx(seg.slice(1, -1)) : esc(seg))).join("");
  }
  function storyHtml(n) {
    sfxN = n;
    const text = (S.data.pages[n] && S.data.pages[n].text) || "";
    let first = true;
    return text.split("\n").map((raw) => {
      const line = raw.trim();
      if (!line) return "";
      if (line === "[[CHOICE]]") return `<div id="choice">${choiceHtml()}</div>`;
      if (line === "[[NEIGHBORS]]") return `<div id="neighbors">${neighborsHtml()}</div>`;
      if (line === "[[INVITATION]]") return inviteHtml();
      const cls = first && n === 1 ? ' class="lead"' : "";
      first = false;
      return `<p${cls}>${inline(line)}</p>`;
    }).join("");
  }

  // ------------------------------------------------------------ illustrations
  const PLATES = window.STONE_SOUP_PLATES || {};
  function wordsHtml(words) {
    return (words || []).map((w) =>
      `<span class="aw c-${esc(w.c || "terra")}${w.hand ? " hand" : ""}${w.bubble ? " bubble" : ""}" style="left:${Number(w.x)}%;top:${Number(w.y)}%;--r:${Number(w.r) || 0}deg;font-size:${Number(w.s) || 5}cqw"><b>${esc(w.t)}</b></span>`).join("");
  }
  function artHtml(n) {
    const pg = S.data.pages[n] || {};
    const url = safeUrl(pg.illustration_url);
    const alt = esc(pg.illustration_notes || "Illustration");
    if (url) return `<figure class="tip free"><div class="pic" data-zoom><img src="${esc(url)}" alt="${alt}"></div></figure>`;
    const pl = PLATES[n];
    if (pl) {
      return `<figure class="tip" style="--ar:${pl.w}/${pl.h}"><div class="pic" data-zoom><img src="${esc(pl.src)}" width="${pl.w}" height="${pl.h}" alt="${alt}" decoding="async">${wordsHtml(pl.words)}</div></figure>`;
    }
    const sc = Art.scene(n === 0 ? "cover" : n);
    return `<div class="art"><img src="${sc.src}" alt="${alt}"><div class="letters">${sc.letters}</div></div>`;
  }

  // ------------------------------------------------------------ page 4: choice
  function marketHtml() {
    const act = activeIngredients();
    const allTaken = act.length === 0 || act.every((i) => i.claimed_by);
    let h = '<div class="market">';
    categories(act).forEach((cat) => {
      h += `<div class="stall"><h4>${esc(cat)}</h4><div class="items">`;
      act.filter((i) => i.category === cat).forEach((i) => {
        const icon = Art.iconSvg(i.icon || "basket");
        if (i.claimed_by) {
          const by = (playerById(i.claimed_by) || {}).name || "a neighbor";
          h += `<button type="button" class="item taken" disabled aria-disabled="true"><span class="ic">${icon}</span><span class="nm">${esc(i.name)}</span><span class="by">Taken by ${esc(by)}</span></button>`;
        } else {
          const on = S.sel.has(i.id);
          h += `<button type="button" class="item" data-id="${esc(i.id)}" aria-pressed="${on}"><span class="ic">${icon}</span><span class="nm">${esc(i.name)}</span></button>`;
        }
      });
      h += "</div></div>";
    });
    h += "</div>";
    if (allTaken) h += `<div class="all-taken">Every ingredient already has a neighbor! You can still come. Tap the button and we'll write you down as <b>Just me!</b></div>`;
    const picked = act.filter((i) => S.sel.has(i.id)).map((i) => i.name);
    h += `<p class="hint" aria-live="polite">${picked.length ? `You picked ${picked.length}: ${esc(listJoin(picked))}.` : allTaken ? "" : "Tap as many as you like."}</p>`;
    return h;
  }
  function choiceHtml() {
    if (S.me) {
      const gifts = giftsOf(S.me.id);
      const p = playerById(S.me.id) || {};
      return `<div class="done-card"><p><b>You're in the pot, ${esc(S.me.name)}!</b></p>
        <p>You're bringing ${gifts.length ? esc(listJoin(gifts)) : "yourself: <b>Just me!</b>"}.</p>
        ${p.message ? `<p>Your note: “${esc(p.message)}”</p>` : ""}
        <p class="hint">Picks are final. If something changes, tell the host.</p></div>
        <div class="submit-row"><button class="btn" type="button" data-go="5">See what happens next</button></div>`;
    }
    return `<form class="form" id="rsvp" novalidate>
      <div class="field"><label for="nameIn">What's your name?</label>
        <input id="nameIn" name="name" maxlength="30" autocomplete="given-name" value="${esc(S.name)}" required>
        <div class="hint" id="nameHint"></div></div>
      <div><span class="q" id="bringQ">What will you bring to the pot?</span>
        <div id="market" role="group" aria-labelledby="bringQ">${marketHtml()}</div></div>
      <div class="field"><label for="msgIn">Leave a note for the village (optional)</label>
        <textarea id="msgIn" name="message" maxlength="140" placeholder="Say something to the village...">${esc(S.msg)}</textarea>
        <div class="counter" id="msgCount">${S.msg.length}/140</div></div>
      <p class="hint">We only save your name, what you're bringing and your note. Everyone with the invitation can see them on the Village Wall, so please leave out phone numbers, addresses and anything private.</p>
      <div class="alert" id="formErr" role="alert">${esc(S.formError)}</div>
      <div class="submit-row"><button class="btn" type="submit" id="addBtn">Add to the pot!</button></div>
    </form>`;
  }
  function checkName(name) {
    const n = DB.norm(name);
    if (!n) return "";
    const dup = S.data.players.some((p) => DB.norm(p.name).toLowerCase() === n.toLowerCase());
    return dup ? `Someone named “${n}” is already coming. Add a last initial, like “${n} B.”` : "";
  }
  function setError(msg) {
    S.formError = msg;
    const el = $("#formErr");
    if (el) { el.textContent = msg; if (msg) el.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" }); }
  }
  function rerenderMarket() {
    const m = $("#market");
    if (m) m.innerHTML = marketHtml();
  }
  function bindChoice() {
    const form = $("#rsvp");
    if (!form) return;
    const nameIn = $("#nameIn"), msgIn = $("#msgIn");
    nameIn.addEventListener("input", () => { S.name = nameIn.value; const w = checkName(S.name); $("#nameHint").textContent = w; $("#nameHint").className = "hint" + (w ? " warn" : ""); });
    msgIn.addEventListener("input", () => { S.msg = msgIn.value; $("#msgCount").textContent = `${msgIn.value.length}/140`; });
    $("#market").addEventListener("click", (e) => {
      const b = e.target.closest(".item[data-id]");
      if (!b) return;
      const id = b.dataset.id;
      if (S.sel.has(id)) S.sel.delete(id); else S.sel.add(id);
      rerenderMarket();
      const again = $(`.item[data-id="${CSS.escape(id)}"]`);
      if (again) again.focus();
      if (S.formError) setError("");
    });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = DB.norm(nameIn.value);
      if (!name) { setError("Please tell the village your name."); nameIn.focus(); return; }
      if (name.length > 30) { setError("Please keep your name to 30 characters."); nameIn.focus(); return; }
      const btn = $("#addBtn");
      btn.disabled = true;
      try { await refresh(); } catch (err) { /* keep going, the server checks again */ }
      btn.disabled = false;
      rerenderMarket();
      const dup = checkName(name);
      if (dup) { setError(dup); nameIn.focus(); return; }
      const lost = [...S.sel].filter((id) => { const i = S.data.ingredients.find((x) => x.id === id); return !i || !i.is_active || i.claimed_by; });
      if (lost.length) { lostMessage(lost.map((id) => takenInfo(id))); return; }
      const act = activeIngredients();
      const allTaken = act.every((i) => i.claimed_by);
      if (!S.sel.size && !allTaken) { setError("Pick at least one ingredient for the pot."); return; }
      setError("");
      openConfirm(name, DB.norm(msgIn.value));
    });
  }
  function takenInfo(id) {
    const i = S.data.ingredients.find((x) => x.id === id) || { id, name: null };
    return { id, name: i.name, taken_by: (playerById(i.claimed_by) || {}).name || null };
  }
  function lostMessage(taken) {
    taken.forEach((t) => S.sel.delete(t.id));
    rerenderMarket();
    const parts = taken.map((t) => (t.name ? (t.taken_by ? `${t.name} (${t.taken_by} got it)` : `${t.name} (no longer available)`) : "an item that was removed"));
    setError(`Oh no! Someone just grabbed ${listJoin(parts)}. Please pick something else.`);
  }

  function openConfirm(name, msg) {
    const picks = S.data.ingredients.filter((i) => S.sel.has(i.id)).map((i) => i.name);
    const wrap = document.createElement("div");
    wrap.className = "sheet";
    wrap.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="cfT">
      <h3 id="cfT">Ready to add these to the pot?</h3>
      <p>You can't change them later.</p>
      <div class="sum"><p><b>${esc(name)}</b> is bringing:</p>
        <ul>${picks.length ? picks.map((p) => `<li>${esc(p)}</li>`).join("") : "<li>Just me!</li>"}</ul>
        ${msg ? `<p>Note for the village: “${esc(msg)}”</p>` : ""}</div>
      <div class="alert" id="cfErr" role="alert"></div>
      <div class="row"><button class="btn ghost" type="button" id="cfNo">Wait, go back</button>
      <button class="btn" type="button" id="cfYes">Yes, add them!</button></div></div>`;
    document.body.appendChild(wrap);
    S.sheetOpen = true;
    const close = () => { wrap.remove(); S.sheetOpen = false; const b = $("#addBtn"); if (b) b.focus(); };
    $("#cfNo", wrap).addEventListener("click", close);
    wrap.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });
    wrap.addEventListener("click", (e) => { if (e.target === wrap) close(); });
    $("#cfYes", wrap).focus();
    $("#cfYes", wrap).addEventListener("click", async () => {
      const yes = $("#cfYes", wrap); yes.disabled = true; yes.textContent = "Adding...";
      const res = await DB.claim(name, msg, [...S.sel]).catch((err) => ({ ok: false, error: "network", detail: DB.friendly(err) }));
      if (res && res.ok) {
        store.set(ME_KEY, { id: res.player_id, name: res.name });
        S.sel.clear(); S.name = ""; S.msg = ""; S.formError = "";
        try { await refresh(); } catch (e) { S.me = { id: res.player_id, name: res.name }; }
        wrap.remove(); S.sheetOpen = false;
        go(5);
        return;
      }
      try { await refresh(); } catch (e) { /* ignore */ }
      wrap.remove(); S.sheetOpen = false;
      rerenderMarket();
      const err = res && res.error;
      if (err === "taken") lostMessage(res.taken || []);
      else if (err === "name_taken") { setError(checkName(name) || "Someone with that name is already coming. Add a last initial."); $("#nameIn").focus(); }
      else if (err === "pick_one") setError("Something just became free again. Please pick at least one ingredient.");
      else if (err === "bad_name") setError("Please use a name between 1 and 30 characters.");
      else if (err === "message_too_long") setError("Please keep your note to 140 characters.");
      else if (err === "full") setError("The guest list is full. Please message the host.");
      else setError((res && res.detail) || "Could not reach the pot. Check your connection and try again. Nothing was saved.");
    });
  }

  // ------------------------------------------------------------ page 5: neighbours
  function neighborsHtml() {
    const ps = S.data.players;
    if (!ps.length) return `<p><i>The first neighbor is on the way...</i></p>`;
    const per = isPhone() ? 3 : 4;
    const pages = Math.ceil(ps.length / per);
    S.nbPage = Math.min(S.nbPage, pages - 1);
    let h = "";
    ps.slice(S.nbPage * per, S.nbPage * per + per).forEach((p, k) => {
      const g = giftsOf(p.id);
      const me = S.me && p.id === S.me.id;
      sfxN = k;
      h += `<div class="knock${me ? " me" : ""}"><p>${sfx("KNOCK KNOCK.")} Here comes <b>${esc(p.name)}</b> with ${g.length ? esc(listJoin(g)) : "a big appetite"}!</p>
        <p>${sfx("THUMP!")} In it goes!${me ? ' <span class="you">That’s YOU!</span>' : ""}</p></div>`;
    });
    if (pages > 1) {
      h += `<div class="more-row"><button type="button" class="link-btn" data-nb="-1" ${S.nbPage === 0 ? "disabled" : ""}>&larr; earlier neighbors</button>
        <button type="button" class="link-btn" data-nb="1" ${S.nbPage >= pages - 1 ? "disabled" : ""}>more neighbors &rarr;</button></div>`;
    }
    return h;
  }

  // ------------------------------------------------------------ page 7: invitation
  function whenText(ev) {
    let s = "";
    if (ev.date) {
      const d = new Date(ev.date + "T12:00:00Z");
      if (!isNaN(d)) s = d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
    }
    if (ev.time) {
      const [hh, mm] = String(ev.time).split(":").map(Number);
      if (!isNaN(hh)) s += (s ? ", " : "") + `${((hh + 11) % 12) + 1}:${String(mm || 0).padStart(2, "0")} ${hh < 12 ? "AM" : "PM"}`;
    }
    return s;
  }
  function inviteHtml() {
    const ev = S.data.event;
    return `<div class="invite" role="note" aria-label="Invitation">
      <div class="t">${esc(ev.title || "Stone Soup")}</div>
      ${ev.subtitle ? `<div class="st">${esc(ev.subtitle)}</div>` : ""}
      <div class="when">${esc(whenText(ev))}</div>
      ${ev.location ? `<div class="where">${esc(ev.location)}</div>` : ""}
      ${ev.notes ? `<div class="notes">${String(ev.notes).split("\n").filter((l) => l.trim()).map((l) => `<p>${esc(l)}</p>`).join("")}</div>` : ""}
    </div>`;
  }

  // ------------------------------------------------------------ page 8: wall
  const TRUNC = 64;
  function stoneHtml(id, nameHtml, gifts, msg, o = {}) {
    const h = Wall.hash(id);
    const w = o.host ? 280 : 200 + (h % 80);
    const r = ((h >> 3) % 7) - 3;
    let msgH = "";
    if (msg) {
      const long = msg.length > TRUNC && !S.expanded.has(id);
      msgH = `<div class="msg">“${esc(long ? msg.slice(0, TRUNC - 4).trimEnd() + "…" : msg)}”</div>` +
        (msg.length > TRUNC ? `<button type="button" class="more" data-exp="${esc(id)}">${long ? "tap to read" : "show less"}</button>` : "");
    }
    return `<div class="stone${o.host ? " host" : ""}${o.me ? " me" : ""}" style="--w:${w}px;--r:${r * 0.8}deg" data-seed="${esc(id)}">
      <canvas aria-hidden="true"></canvas>${o.me ? '<span class="tag">That’s you!</span>' : ""}
      <div class="nm">${nameHtml}</div>${gifts ? `<div class="gifts">${gifts}</div>` : ""}${msgH}</div>`;
  }
  function wallHtml() {
    const ps = S.data.players;
    const title = inline(((S.data.pages[8] || {}).text || "Look who’s coming to the pot!").split("\n")[0]);
    let h = `<h2 class="wall-title">${title}</h2>
      <p class="wall-sub">${ps.length === 1 ? "1 neighbor is" : `${ps.length} neighbors are`} bringing something to the pot.</p>
      <div class="wall" id="wallStones">`;
    h += stoneHtml("host-stone", esc(S.data.event.host_stone || "Host: broths, olive oil, and all the essentials."), "", "", { host: true });
    ps.forEach((p) => {
      const g = giftsOf(p.id);
      h += stoneHtml(p.id, esc(p.name), g.length ? esc(listJoin(g)) : "Just me!", p.message || "", { me: S.me && S.me.id === p.id });
    });
    h += "</div>";
    const need = activeIngredients().filter((i) => !i.claimed_by).map((i) => i.name);
    h += `<div class="needed">${need.length ? `<h3>Still needed:</h3><ul>${need.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : "<h3>Everything is claimed!</h3>"}
      <p class="note">Don't worry, the host will cover anything left.</p></div>
      <p class="status" id="wallStatus"></p>`;
    return h;
  }
  function drawStones() {
    requestAnimationFrame(() => $$(".stone canvas", book).forEach((c) => {
      const st = c.parentElement;
      Wall.draw(c, st.dataset.seed, { host: st.classList.contains("host"), me: st.classList.contains("me") });
    }));
  }
  function updateStatus() {
    const el = $("#wallStatus");
    if (el && S.updatedAt) el.textContent = `Updated ${new Date(S.updatedAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. The wall refreshes itself.`;
  }

  // ------------------------------------------------------------ page assembly
  function content(n) {
    if (n === 0) return { cover: true };
    if (n === 8) return { wide: true, right: `<div class="scroll">${wallHtml()}</div>` };
    return {
      left: `${artHtml(n)}`,
      right: `<div class="scroll"><div class="story">${storyHtml(n)}</div>${n < 7 && n !== 4 ? '<p class="turn-hint">Turn the page &rarr;</p>' : ""}</div><span class="page-no">${n}</span>`,
    };
  }
  function coverHtml() {
    const ev = S.data.event;
    const me = S.me;
    // The cover shows the Cover page's text from the admin page: the first
    // line is the big title, every other line sits underneath it.
    // If that text is empty, fall back to the event title and subtitle.
    const lines = String((S.data.pages[0] || {}).text || "").split("\n").map((l) => l.trim()).filter(Boolean);
    const title = lines.length ? lines[0] : ev.title || "Stone Soup";
    const subs = lines.length ? lines.slice(1) : ev.subtitle ? [ev.subtitle] : [];
    return `<div class="cover-wrap"><div class="cover" id="cover">
      <div class="plate">${artHtml(0)}</div>
      <h1${title.length > 14 ? ' class="long"' : ""}>${inline(title)}</h1>
      ${subs.map((s) => `<p class="sub">${inline(s)}</p>`).join("")}
      ${me ? `<p class="welcome">Welcome back, <b>${esc(me.name)}</b>!</p>` : ""}
      <div class="actions">${me
        ? '<button class="btn" type="button" data-go="1">Read the story again</button><button class="btn ghost" type="button" data-go="8">Go to the Village Wall</button>'
        : '<button class="btn" type="button" data-go="1">Open the book</button>'}</div>
    </div></div>`;
  }
  function spreadHtml(c) {
    if (c.cover) return coverHtml();
    if (c.wide) return `<div class="spread wide" id="spread"><section class="page right">${c.right}</section></div>`;
    return `<div class="spread" id="spread"><section class="page left">${c.left}</section><section class="page right">${c.right}</section><div class="spine"></div></div>`;
  }
  let current = null;
  function render(n) {
    S.page = n;
    current = content(n);
    book.innerHTML = spreadHtml(current);
    bindPage(n);
    updateChrome();
  }
  function bindPage(n) {
    // fetch the next pictures early so the page turn doesn't wait for them
    [n + 1, n - 1].forEach((k) => { const pl = PLATES[k]; if (pl) { const im = new Image(); im.src = pl.src; } });
    if (n === 4) bindChoice();
    if (n === 8) { drawStones(); updateStatus(); }
  }
  function updateChrome() {
    const n = S.page;
    $("#where").textContent = n === 0 ? "" : n === 8 ? "The Village Wall" : `Page ${n} of 7`;
    $("#nav").hidden = n === 0;
    $("#prevBtn").disabled = n === 0;
    const gated = n === 4 && !S.me;
    $("#nextBtn").disabled = n === LAST || gated;
    $("#nextLbl").textContent = gated ? "Add your gift first" : n === 7 ? "Village Wall" : "Next";
    $("#nextBtn").setAttribute("aria-label", gated ? "Next page (add your gift to the pot first)" : "Next page");
    $("#dots").innerHTML = Array.from({ length: LAST + 1 }, (_, i) =>
      `<button type="button" data-go="${i}" aria-label="${i === 0 ? "Cover" : i === 8 ? "Village Wall" : "Page " + i}"${i === n ? ' aria-current="page"' : ""}${i > 4 && !S.me ? " disabled" : ""}></button>`).join("");
  }

  // ------------------------------------------------------------ turning pages
  function go(n) {
    n = Math.max(0, Math.min(LAST, n));
    if (n > 4 && !S.me) n = 4;
    if (S.animating || n === S.page) return;
    const from = S.page, dir = n > from ? 1 : -1;
    if (n !== 5) S.nbPage = 0;
    playFlip();
    const after = () => {
      S.animating = false;
      if (isPhone() || from === 0) window.scrollTo({ top: 0, behavior: "auto" });
      afterArrive(n);
    };
    if (reduced) { render(n); after(); return; }
    S.animating = true;
    const next = content(n);
    const simple = isPhone() || from === 0 || n === 0 || next.wide || current.wide;
    if (simple) {
      const el = book.firstElementChild;
      if (el) el.classList.add("swap-out", ...(dir < 0 ? ["back"] : []));
      setTimeout(() => {
        S.page = n; current = next;
        book.innerHTML = spreadHtml(next);
        book.firstElementChild.classList.add("swap-in", ...(dir < 0 ? ["back"] : []));
        bindPage(n); updateChrome();
        setTimeout(after, 380);
      }, 300);
      return;
    }
    // desktop: a real leaf flips over the spine
    const old = current;
    book.innerHTML = spreadHtml(dir > 0 ? { left: old.left, right: next.right } : { left: next.left, right: old.right });
    const leaf = document.createElement("div");
    leaf.className = "leaf " + (dir > 0 ? "fwd" : "back");
    leaf.innerHTML = dir > 0
      ? `<div class="face a"><section class="page right">${old.right}</section></div><div class="face b"><section class="page left">${next.left}</section></div>`
      : `<div class="face a"><section class="page left">${old.left}</section></div><div class="face b"><section class="page right">${next.right}</section></div>`;
    book.appendChild(leaf);
    requestAnimationFrame(() => leaf.classList.add("go"));
    let done = false;
    const finish = () => { if (done) return; done = true; render(n); after(); };
    leaf.addEventListener("animationend", finish, { once: true });
    setTimeout(finish, 1100);
  }
  async function afterArrive(n) {
    const focusTarget = $(".page.right .scroll, .cover", book);
    if (focusTarget) { focusTarget.setAttribute("tabindex", "-1"); focusTarget.focus({ preventScroll: true }); }
    if (n === 4 || n === 5 || n === 8) {
      try { await refresh(); } catch (e) { return; }
      if (S.page !== n) return;
      if (n === 4 && !S.me) rerenderMarket();
      else if (n === 5) { const el = $("#neighbors"); if (el) el.innerHTML = neighborsHtml(); }
      else if (n === 8) refreshWall();
    }
  }
  function refreshWall() {
    const sc = $(".page.right .scroll", book);
    if (!sc) return;
    const y = sc.scrollTop;
    sc.innerHTML = wallHtml();
    sc.scrollTop = y;
    drawStones(); updateStatus();
  }

  // ------------------------------------------------------------ sound
  let actx = null;
  function playFlip() {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const dur = 0.42, sr = actx.sampleRate;
      const buf = actx.createBuffer(1, Math.floor(sr * dur), sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        const t = i / d.length;
        d[i] = (Math.random() * 2 - 1) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.6)), 2) * (0.6 + 0.4 * Math.sin(t * 40));
      }
      const src = actx.createBufferSource(); src.buffer = buf;
      const bp = actx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(3200, actx.currentTime);
      bp.frequency.exponentialRampToValueAtTime(700, actx.currentTime + dur);
      const g = actx.createGain(); g.gain.value = 0.35;
      src.connect(bp).connect(g).connect(actx.destination);
      src.start();
    } catch (e) { /* audio is optional */ }
  }
  function updateSoundBtn() {
    const b = $("#soundBtn");
    b.setAttribute("aria-pressed", String(S.sound));
    b.setAttribute("aria-label", `Page-turn sound: ${S.sound ? "on" : "off"}`);
    $("#soundLbl").textContent = S.sound ? "Sound on" : "Sound off";
    $(".on", b).hidden = !S.sound; $(".off", b).hidden = S.sound;
  }

  // ------------------------------------------------------------ events
  function openZoom(pic) {
    const tip = pic.closest(".tip");
    const wrap = document.createElement("div");
    wrap.className = "zoom";
    wrap.setAttribute("role", "dialog");
    wrap.setAttribute("aria-modal", "true");
    wrap.setAttribute("aria-label", "Picture, enlarged. Tap to close.");
    wrap.innerHTML = `<figure class="tip${tip.classList.contains("free") ? " free" : ""}" style="${tip.getAttribute("style") || ""}">${pic.outerHTML}</figure><button type="button" class="zoom-x" aria-label="Close">&times;</button>`;
    document.body.appendChild(wrap);
    S.sheetOpen = true;
    const close = () => { wrap.remove(); S.sheetOpen = false; document.removeEventListener("keydown", onKey); };
    const onKey = (ev) => { if (ev.key === "Escape") close(); };
    wrap.addEventListener("click", close);
    document.addEventListener("keydown", onKey);
    $(".zoom-x", wrap).focus();
  }
  document.addEventListener("click", (e) => {
    const z = e.target.closest(".book [data-zoom]");
    if (z && !S.animating) { openZoom(z); return; }
    const g = e.target.closest("[data-go]");
    if (g && !g.disabled) { go(Number(g.dataset.go)); return; }
    const nb = e.target.closest("[data-nb]");
    if (nb) { S.nbPage += Number(nb.dataset.nb); const el = $("#neighbors"); if (el) el.innerHTML = neighborsHtml(); return; }
    const ex = e.target.closest("[data-exp]");
    if (ex) {
      const id = ex.dataset.exp;
      if (S.expanded.has(id)) S.expanded.delete(id); else S.expanded.add(id);
      refreshWall();
      const again = $(`[data-exp="${CSS.escape(id)}"]`); if (again) again.focus();
    }
  });
  $("#prevBtn").addEventListener("click", () => go(S.page - 1));
  $("#nextBtn").addEventListener("click", () => go(S.page + 1));
  $("#soundBtn").addEventListener("click", () => { S.sound = !S.sound; store.set(SOUND_KEY, S.sound); updateSoundBtn(); if (S.sound) playFlip(); });
  document.addEventListener("keydown", (e) => {
    if (S.sheetOpen || e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowRight" && !$("#nextBtn").disabled && S.page > 0) go(S.page + 1);
    if (e.key === "ArrowLeft" && S.page > 0) go(S.page - 1);
  });
  let touch = null;
  book.addEventListener("touchstart", (e) => { const t = e.touches[0]; touch = { x: t.clientX, y: t.clientY }; }, { passive: true });
  book.addEventListener("touchend", (e) => {
    if (!touch || S.sheetOpen) return;
    const t = e.changedTouches[0], dx = t.clientX - touch.x, dy = t.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) < 60 || Math.abs(dy) > 50 || e.target.closest("input, textarea")) return;
    if (dx < 0 && S.page > 0 && !$("#nextBtn").disabled) go(S.page + 1);
    if (dx > 0 && S.page > 0) go(S.page - 1);
  }, { passive: true });
  let rz;
  window.addEventListener("resize", () => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      const p = isPhone();
      if (p !== S.lastPhone) { S.lastPhone = p; if (!S.animating && !S.sheetOpen) { keepForm(); render(S.page); } }
      else if (S.page === 8) drawStones();
    }, 200);
  });
  function keepForm() { const n = $("#nameIn"), m = $("#msgIn"); if (n) S.name = n.value; if (m) S.msg = m.value; }
  // keep the choice page and the wall up to date while they're open
  setInterval(async () => {
    if (document.hidden || S.animating || S.sheetOpen || ![4, 5, 8].includes(S.page)) return;
    try { await refresh(); } catch (e) { return; }
    if (S.page === 4 && !S.me) rerenderMarket();
    if (S.page === 5) { const el = $("#neighbors"); if (el) el.innerHTML = neighborsHtml(); }
    if (S.page === 8) refreshWall();
  }, 20000);

  // ------------------------------------------------------------ start
  (async function start() {
    updateSoundBtn();
    if (DB.mode === "demo") $("#demoFlag").innerHTML = '<span class="demo-flag" title="Nothing here is saved to the real guest list">Preview<span class="long"> with practice data</span></span>';
    try { await refresh(); }
    catch (e) {
      book.innerHTML = `<div class="loading" role="alert">Could not open the book. Check your connection and refresh the page.</div>`;
      return;
    }
    const want = location.hash === "#wall" && S.me ? 8 : 0;
    render(want);
  })();
})();
