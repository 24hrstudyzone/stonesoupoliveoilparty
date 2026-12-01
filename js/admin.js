// Stone Soup host desk. Every write goes through js/data.js; in live mode the
// database only accepts them from the host's signed-in account.
(function () {
  const DB = window.StoneData, Art = window.StoneArt, D = window.STONE_SOUP_DEFAULTS;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICONS = ["chicken", "beef", "lamb", "meatballs", "sausage", "tofu", "squid", "mussels", "crab", "mushroom-a", "mushroom-b", "corn", "potato", "tomato", "eggplant", "fava", "broccolini", "cabbage", "pasta", "noodles", "bread", "garlic", "spring-onion", "parmigiano", "balsamic", "chili", "basket"];
  const PAGE_NAMES = { 0: "Cover", 1: "Page 1", 2: "Page 2", 3: "Page 3", 4: "Page 4 (choice page)", 5: "Page 5 (neighbors)", 6: "Page 6", 7: "Page 7 (invitation)", 8: "Page 8 (Village Wall)" };
  let data = null, tab = "guests";

  // ------------------------------------------------------------ utilities
  let toastT;
  function toast(msg, err) {
    const t = $("#toast");
    t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
    clearTimeout(toastT); toastT = setTimeout(() => (t.className = "toast" + (err ? " err" : "")), err ? 5000 : 2200);
  }
  async function act(fn, ok) {
    try { await fn(); await reload(); if (ok) toast(ok); return true; }
    catch (e) { toast(DB.friendly(e), true); return false; }
  }
  async function reload() { data = await DB.load(); draw(); }
  const playerName = (id) => (data.players.find((p) => p.id === id) || {}).name || "";
  const cats = () => { const out = []; data.ingredients.forEach((i) => { if (!out.includes(i.category)) out.push(i.category); }); return out; };
  const slug = (s) => (String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "item") + "-" + Math.random().toString(36).slice(2, 6);
  const fmtDate = (s) => { const d = new Date(s); return isNaN(d) ? "" : d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  const safeUrl = (u) => (u && (/^https:\/\//i.test(u) || /^data:image\//i.test(u)) ? u : null);

  // inline "are you sure?" swaps a button for Yes / Cancel
  function confirmInline(btn, label, onYes) {
    const span = document.createElement("span");
    span.className = "confirm-inline";
    span.innerHTML = `<span>${esc(label)}</span><button type="button" class="danger solid">Yes</button><button type="button">Cancel</button>`;
    btn.replaceWith(span);
    const [yes, no] = span.querySelectorAll("button");
    yes.focus();
    no.addEventListener("click", () => span.replaceWith(btn));
    yes.addEventListener("click", () => { yes.disabled = true; onYes(); });
  }

  // ------------------------------------------------------------ tabs
  function draw() {
    document.querySelectorAll(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
    const p = $("#panel");
    const y = window.scrollY;
    p.innerHTML = ({ guests: guestsHtml, ingredients: ingredientsHtml, story: storyHtml, event: eventHtml, reset: resetHtml })[tab]();
    window.scrollTo(0, y);
    if (tab === "reset") bindReset();
  }

  // ---- guests
  function guestsHtml() {
    const free = data.ingredients.filter((i) => !i.claimed_by && i.is_active);
    let h = `<div class="card"><h2>Add a guest</h2>
      <form class="grid2" data-form="addGuest">
        <div class="stack"><label for="ngName">Name</label><input id="ngName" maxlength="30" required></div>
        <div class="stack"><label for="ngMsg">Message (optional)</label><input id="ngMsg" maxlength="140"></div>
        <div class="row"><button class="primary" type="submit">Add guest</button></div>
      </form><p class="help">Give them ingredients after adding, in the table below.</p></div>`;
    h += `<div class="row"><h2 style="margin:0">Guests</h2><span class="count">${data.players.length} coming, ${data.ingredients.filter((i) => i.claimed_by).length} ingredients claimed</span></div>`;
    if (!data.players.length) return h + `<p class="muted">Nobody has signed up yet. When guests add to the pot, they appear here.</p>`;
    h += `<div class="tablewrap"><table><thead><tr><th>Name</th><th>Bringing</th><th>Message</th><th>Joined</th><th></th></tr></thead><tbody>`;
    data.players.forEach((p, k) => {
      const mine = data.ingredients.filter((i) => i.claimed_by === p.id);
      h += `<tr data-player="${esc(p.id)}">
        <td style="min-width:180px"><label class="mini" for="pn${k}">Name</label><input id="pn${k}" data-f="name" maxlength="30" value="${esc(p.name)}">
          <div class="cell-actions"><button type="button" data-a="saveName">Save name</button></div></td>
        <td style="min-width:240px"><div class="chips">${mine.map((i) => `<span class="chip">${esc(i.name)}${i.is_active ? "" : " (hidden)"}<button type="button" data-a="free" data-ing="${esc(i.id)}" aria-label="Take ${esc(i.name)} away from ${esc(p.name)}">&times;</button></span>`).join("") || '<span class="muted">Just me!</span>'}</div>
          <label class="mini" for="pg${k}">Give another ingredient</label>
          <select id="pg${k}" data-a="give"><option value="">Choose...</option>${free.map((i) => `<option value="${esc(i.id)}">${esc(i.name)}</option>`).join("")}</select></td>
        <td style="min-width:240px"><label class="mini" for="pm${k}">Message</label><textarea id="pm${k}" data-f="message" maxlength="140">${esc(p.message || "")}</textarea>
          <div class="cell-actions"><button type="button" data-a="saveMsg">Save message</button><button type="button" data-a="clearMsg">Clear</button></div></td>
        <td class="n">${esc(fmtDate(p.created_at))}</td>
        <td><button type="button" class="danger" data-a="delPlayer">Delete</button></td></tr>`;
    });
    return h + `</tbody></table></div><p class="help">Deleting a guest frees their ingredients. To move an ingredient from one guest to another, take it away (&times;) and give it to the other guest, or use the Ingredients tab.</p>`;
  }

  // ---- ingredients
  function ingredientsHtml() {
    const all = cats();
    let h = `<div class="card"><h2>Add an ingredient</h2>
      <form class="grid2" data-form="addIng">
        <div class="stack"><label for="niName">Name</label><input id="niName" maxlength="80" required></div>
        <div class="stack"><label for="niCat">Category (pick or type a new one)</label><input id="niCat" list="catList" required value="${esc(all[0] || "")}"></div>
        <div class="stack"><label for="niIcon">Picture</label><select id="niIcon">${ICONS.map((k) => `<option value="${k}"${k === "basket" ? " selected" : ""}>${k === "basket" ? "basket (any item)" : k}</option>`).join("")}</select></div>
        <div class="row"><button class="primary" type="submit">Add ingredient</button></div>
      </form><datalist id="catList">${all.map((c) => `<option value="${esc(c)}">`).join("")}</datalist>
      <p class="help">A new category name creates a new group on the market table. Hidden items don't show to guests.</p></div>`;
    all.forEach((cat, ci) => {
      const items = data.ingredients.filter((i) => i.category === cat);
      const anyOn = items.some((i) => i.is_active);
      h += `<div class="cat" data-cat="${esc(cat)}"><div class="cat-head">
        <label class="sr-only" for="cn${ci}">Category name</label><input id="cn${ci}" data-f="catName" value="${esc(cat)}">
        <button type="button" data-a="renameCat">Rename</button>
        <span class="count">${items.length} items</span>
        <button type="button" data-a="${anyOn ? "hideCat" : "showCat"}">${anyOn ? "Hide all" : "Show all"}</button>
        <button type="button" class="danger" data-a="delCat">Delete category</button></div>`;
      items.forEach((i, k) => {
        const id = `${ci}_${k}`;
        h += `<div class="ing${i.is_active ? "" : " off"}" data-ing="${esc(i.id)}">
          <span class="ic">${Art.iconSvg(i.icon || "basket")}</span>
          <span><label class="mini" for="in${id}">Name</label><input id="in${id}" data-f="name" maxlength="80" value="${esc(i.name)}"></span>
          <span><label class="mini" for="ic${id}">Category</label><input id="ic${id}" data-f="category" list="catList" value="${esc(i.category)}"></span>
          <span><label class="mini" for="ii${id}">Picture</label><select id="ii${id}" data-f="icon">${ICONS.map((k2) => `<option value="${k2}"${k2 === (i.icon || "basket") ? " selected" : ""}>${k2}</option>`).join("")}</select></span>
          <span><label class="mini" for="io${id}">Order</label><input id="io${id}" data-f="sort_order" type="number" step="1" value="${Number(i.sort_order) || 0}"></span>
          <span><label class="mini" for="iw${id}">Claimed by</label><select id="iw${id}" data-f="claimed_by"><option value="">Nobody (free)</option>${data.players.map((p) => `<option value="${esc(p.id)}"${p.id === i.claimed_by ? " selected" : ""}>${esc(p.name)}</option>`).join("")}</select></span>
          <span class="act"><label class="mini"><input type="checkbox" data-f="is_active"${i.is_active ? " checked" : ""}> Shown</label>
            <button type="button" class="primary" data-a="saveIng">Save</button><button type="button" class="danger" data-a="delIng">Delete</button></span></div>`;
      });
      h += `</div>`;
    });
    return h;
  }

  // ---- story
  function storyHtml() {
    let h = `<div class="card help"><b>How story text works.</b> Each line is a paragraph. Put sound words between stars: <code>*TAP. TAP. TAP.*</code> makes them bold and bouncy.
      Keep the special lines where they are: <code>[[CHOICE]]</code> on page 4 (the name and ingredient form), <code>[[NEIGHBORS]]</code> on page 5 (the list of real guests), <code>[[INVITATION]]</code> on page 7 (the invitation card).
      On the Cover, the first line is the big title and every other line goes underneath it.</div><div class="pages">`;
    for (let n = 0; n <= 8; n++) {
      const pg = data.pages[n] || { page_number: n, text: "" };
      const custom = safeUrl(pg.illustration_url);
      const plate = (window.STONE_SOUP_PLATES || {})[n];
      const thumb = custom || (plate ? "../" + plate.src : n <= 7 ? Art.scene(n === 0 ? "cover" : n).src : null);
      h += `<div class="card pg" data-page="${n}">
        <div class="stack">${thumb ? `<img class="thumb" src="${esc(thumb)}" alt="">` : '<div class="thumb muted" style="display:grid;place-items:center">No picture on this page</div>'}
          <span class="help">${custom ? "Using your uploaded picture." : plate ? "Using the painted picture that ships with the site." : n <= 7 ? "Using the built-in drawing." : ""}</span>
          ${n <= 7 ? `<label for="pf${n}">Replace picture</label><input id="pf${n}" type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-a="upload">
          <label for="pu${n}">or paste an image link (https)</label><input id="pu${n}" data-f="illustration_url" value="${esc(custom && !custom.startsWith("data:") ? custom : "")}">
          <div class="row"><button type="button" data-a="saveUrl">Use this link</button>${custom ? '<button type="button" data-a="clearArt">Back to the built-in picture</button>' : ""}</div>` : ""}
        </div>
        <div class="stack"><h3>${PAGE_NAMES[n]}</h3>
          <label for="pt${n}">Text</label><textarea id="pt${n}" class="text" data-f="text">${esc(pg.text || "")}</textarea>
          <label for="pn${n}">Illustration notes (also read aloud by screen readers)</label><textarea id="pn${n}" data-f="illustration_notes">${esc(pg.illustration_notes || "")}</textarea>
          <div class="row"><button type="button" class="primary" data-a="savePage">Save page</button><button type="button" data-a="defaultText">Restore original text</button></div>
        </div></div>`;
    }
    return h + "</div>";
  }

  // ---- event
  function eventHtml() {
    const e = data.event;
    return `<form class="card stack" data-form="event" style="max-width:720px">
      <h2>Event details</h2>
      <div class="grid2">
        <div class="stack"><label for="evTitle">Title</label><input id="evTitle" value="${esc(e.title)}" required></div>
        <div class="stack"><label for="evSub">Subtitle</label><input id="evSub" value="${esc(e.subtitle)}"></div>
        <div class="stack"><label for="evDate">Date</label><input id="evDate" type="date" value="${esc(e.date)}"></div>
        <div class="stack"><label for="evTime">Time</label><input id="evTime" type="time" value="${esc(String(e.time || "").slice(0, 5))}"></div>
      </div>
      <label for="evLoc">Location (shown on the invitation card; leave empty to hide)</label><input id="evLoc" value="${esc(e.location)}">
      <label for="evNotes">Notes (one line per row on the invitation card)</label><textarea id="evNotes" rows="4">${esc(e.notes)}</textarea>
      <label for="evHost">Host stone on the Village Wall</label><input id="evHost" value="${esc(e.host_stone)}">
      <div class="row"><button class="primary" type="submit">Save event details</button></div>
    </form>`;
  }

  // ---- reset
  function resetHtml() {
    return `<div class="card stack" style="max-width:620px">
      <h2>Reset all guests and claims</h2>
      <p>This deletes every guest and their message and frees every ingredient. Story pages, ingredients and event details stay. Use it to clear test data before you send the link.</p>
      <p>Guests who already signed up on their phone will be treated as new visitors next time they open the link.</p>
      <label for="resetWord">Type RESET to confirm</label><input id="resetWord" autocomplete="off">
      <div class="row"><button type="button" class="danger solid" id="resetBtn" disabled>Reset everything</button>
      ${DB.mode === "demo" ? '<button type="button" id="sampleBtn">Restore the practice data</button>' : ""}</div></div>`;
  }
  function bindReset() {
    const w = $("#resetWord"), b = $("#resetBtn");
    w.addEventListener("input", () => (b.disabled = w.value.trim() !== "RESET"));
    b.addEventListener("click", () => act(() => DB.resetAll(), "Everything is reset. The pot is empty."));
    const s = $("#sampleBtn");
    if (s) s.addEventListener("click", () => act(() => DB.restoreSample(), "Practice data restored."));
  }

  // ------------------------------------------------------------ actions
  document.addEventListener("submit", async (e) => {
    const f = e.target.closest("[data-form]");
    if (!f) return;
    e.preventDefault();
    const kind = f.dataset.form;
    if (kind === "addGuest") {
      const name = DB.norm($("#ngName").value);
      if (!name) return toast("Please enter a name.", true);
      await act(() => DB.addPlayer(name, DB.norm($("#ngMsg").value) || null), `Added ${name}.`);
    }
    if (kind === "addIng") {
      const name = DB.norm($("#niName").value), cat = DB.norm($("#niCat").value) || "Other";
      if (!name) return toast("Please enter an ingredient name.", true);
      const max = Math.max(0, ...data.ingredients.map((i) => Number(i.sort_order) || 0));
      await act(() => DB.addIngredient({ id: slug(name), name, category: cat, icon: $("#niIcon").value, sort_order: max + 10, is_active: true }), `Added ${name}.`);
    }
    if (kind === "event") {
      await act(() => DB.updateEvent({
        title: DB.norm($("#evTitle").value) || "Stone Soup",
        subtitle: DB.norm($("#evSub").value) || null,
        date: $("#evDate").value || null,
        time: $("#evTime").value || null,
        location: DB.norm($("#evLoc").value) || null,
        notes: $("#evNotes").value.trim() || null,
        host_stone: DB.norm($("#evHost").value) || null,
      }), "Event details saved.");
    }
  });

  document.addEventListener("change", async (e) => {
    const el = e.target;
    if (el.dataset.a === "give" && el.value) {
      const pid = el.closest("[data-player]").dataset.player;
      await act(() => DB.setClaim(el.value, pid), `Given to ${playerName(pid)}.`);
    }
    if (el.dataset.a === "upload" && el.files && el.files[0]) {
      const n = Number(el.closest("[data-page]").dataset.page);
      const file = el.files[0];
      if (file.size > 5 * 1024 * 1024) return toast("Please use a picture under 5 MB.", true);
      toast("Uploading...");
      await act(async () => { const url = await DB.uploadIllustration(n, file); await DB.updatePage(n, { illustration_url: url }); }, "Picture replaced.");
    }
  });

  document.addEventListener("click", async (e) => {
    const t = e.target.closest("[data-tab]");
    if (t) { tab = t.dataset.tab; draw(); return; }
    const b = e.target.closest("button[data-a]");
    if (!b) return;
    const a = b.dataset.a;
    const row = b.closest("[data-player]"), ing = b.closest("[data-ing]"), cat = b.closest("[data-cat]"), pg = b.closest("[data-page]");
    const val = (scope, f) => { const x = scope.querySelector(`[data-f="${f}"]`); return x.type === "checkbox" ? x.checked : x.value; };

    if (a === "saveName") {
      const name = DB.norm(val(row, "name"));
      if (!name || name.length > 30) return toast("Names need 1 to 30 characters.", true);
      await act(() => DB.updatePlayer(row.dataset.player, { name }), "Name saved.");
    }
    if (a === "saveMsg") await act(() => DB.updatePlayer(row.dataset.player, { message: val(row, "message").trim().slice(0, 140) || null }), "Message saved.");
    if (a === "clearMsg") await act(() => DB.updatePlayer(row.dataset.player, { message: null }), "Message cleared.");
    if (a === "free") await act(() => DB.setClaim(b.dataset.ing, null), "Ingredient is free again.");
    if (a === "delPlayer") {
      const name = playerName(row.dataset.player);
      confirmInline(b, `Delete ${name}?`, () => act(() => DB.deletePlayer(row.dataset.player), `${name} removed. Their ingredients are free.`));
    }
    if (a === "saveIng") {
      const name = DB.norm(val(ing, "name"));
      if (!name) return toast("Ingredient name can't be empty.", true);
      const owner = val(ing, "claimed_by") || null;
      await act(() => DB.updateIngredient(ing.dataset.ing, {
        name, category: DB.norm(val(ing, "category")) || "Other", icon: val(ing, "icon"),
        sort_order: Math.round(Number(val(ing, "sort_order")) || 0), is_active: val(ing, "is_active"),
        claimed_by: owner, claimed_at: owner ? new Date().toISOString() : null,
      }), `${name} saved.`);
    }
    if (a === "delIng") {
      const name = DB.norm(val(ing, "name"));
      confirmInline(b, `Delete ${name}?`, () => act(() => DB.deleteIngredient(ing.dataset.ing), `${name} deleted.`));
    }
    if (a === "renameCat") {
      const to = DB.norm(val(cat, "catName"));
      if (!to) return toast("Category name can't be empty.", true);
      await act(() => DB.renameCategory(cat.dataset.cat, to), "Category renamed.");
    }
    if (a === "hideCat") await act(() => DB.setCategoryActive(cat.dataset.cat, false), "Category hidden from guests.");
    if (a === "showCat") await act(() => DB.setCategoryActive(cat.dataset.cat, true), "Category shown to guests.");
    if (a === "delCat") confirmInline(b, `Delete ${cat.dataset.cat} and every item in it?`, () => act(() => DB.deleteCategory(cat.dataset.cat), "Category deleted."));
    if (a === "savePage") {
      const n = Number(pg.dataset.page);
      await act(() => DB.updatePage(n, { text: val(pg, "text"), illustration_notes: val(pg, "illustration_notes") || null }), `${PAGE_NAMES[n]} saved.`);
    }
    if (a === "defaultText") {
      const n = Number(pg.dataset.page);
      const orig = D.pages.find((p) => p.page_number === n);
      pg.querySelector('[data-f="text"]').value = orig ? orig.text : "";
      toast("Original text restored in the box. Press Save page to keep it.");
    }
    if (a === "saveUrl") {
      const n = Number(pg.dataset.page), url = val(pg, "illustration_url").trim();
      if (url && !/^https:\/\//i.test(url)) return toast("Please use a link that starts with https://", true);
      await act(() => DB.updatePage(n, { illustration_url: url || null }), url ? "Picture link saved." : "Picture link cleared.");
    }
    if (a === "clearArt") await act(() => DB.updatePage(Number(pg.dataset.page), { illustration_url: null }), "Back to the built-in drawing.");
  });

  // ------------------------------------------------------------ sign in
  function show(id) { ["login", "notHost", "desk"].forEach((x) => ($("#" + x).hidden = x !== id)); }
  async function enter() {
    const s = await DB.session();
    const who = $("#who");
    if (!s) { who.innerHTML = '<a href="../">Open the book</a>'; show("login"); $("#email").focus(); return; }
    const email = (s.user && s.user.email) || "";
    who.innerHTML = `<a href="../">Open the book</a>${DB.mode === "demo" ? "" : `<span>${esc(email)}</span><button type="button" id="signOut">Sign out</button>`}`;
    const so = $("#signOut"); if (so) so.addEventListener("click", async () => { await DB.signOut(); enter(); });
    let ok = false;
    try { ok = await DB.isAdmin(); } catch (e) { toast(DB.friendly(e), true); }
    if (!ok) {
      $("#notHostMsg").textContent = `You're signed in as ${email}, which isn't on the host list. Sign out and use the host's account, or add this email to the admins table (see README).`;
      show("notHost"); return;
    }
    show("desk");
    try { await reload(); } catch (e) { $("#panel").innerHTML = `<p class="alert">${esc(DB.friendly(e))}</p>`; }
  }
  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#loginBtn"); btn.disabled = true; $("#loginErr").textContent = "";
    try { await DB.signIn($("#email").value.trim(), $("#password").value); $("#password").value = ""; await enter(); }
    catch (err) { $("#loginErr").textContent = DB.friendly(err); }
    btn.disabled = false;
  });
  $("#signOut2").addEventListener("click", async () => { await DB.signOut(); enter(); });
  if (DB.mode === "demo") $("#demoNote").innerHTML = `<div class="demo"><b>Preview mode.</b> There's no database connected yet, so there's no sign-in and every change stays in this browser only. Connect Supabase (see README) to make this the real, protected host desk.</div>`;
  enter();
})();
