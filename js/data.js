// Data access for Stone Soup.
// Two interchangeable backends with the same methods:
//   live  Supabase (used when js/config.js has a URL and anon key)
//   demo  an in-browser copy, for previewing (used when config is empty, or
//         when the page address ends in ?demo). Demo data never leaves the
//         browser and is clearly labelled on screen.
(function (root) {
  const cfg = root.STONE_SOUP_CONFIG || {};
  const D = root.STONE_SOUP_DEFAULTS;
  const wantsDemo = /[?&]demo\b/.test(location.search) || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;

  const clone = (x) => JSON.parse(JSON.stringify(x));
  const byOrder = (a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name);
  const byJoined = (a, b) => (a.created_at < b.created_at ? -1 : a.created_at > b.created_at ? 1 : 0);
  const norm = (s) => String(s || "").replace(/\s+/g, " ").trim();

  function shape(event, pages, ingredients, players) {
    const pageMap = {};
    D.pages.forEach((p) => (pageMap[p.page_number] = { ...p, illustration_url: null }));
    (pages || []).forEach((p) => (pageMap[p.page_number] = p));
    return {
      event: { ...D.event, ...(event || {}) },
      pages: pageMap,
      ingredients: (ingredients && ingredients.length ? ingredients : []).slice().sort(byOrder),
      players: (players || []).slice().sort(byJoined),
    };
  }

  // Friendly wording for errors that reach the host.
  function friendly(err) {
    const m = (err && (err.message || err.error_description || err.msg)) || String(err);
    if (/players_name_key|duplicate key/i.test(m)) return "Someone already has that name. Add a last initial.";
    if (/row-level security|permission denied|42501/i.test(m)) return "Only the host account can do that. Try signing in again.";
    if (/Invalid login credentials/i.test(m)) return "That email and password did not match.";
    if (/Failed to fetch|NetworkError/i.test(m)) return "Could not reach the database. Check your connection and try again.";
    return m;
  }

  // ------------------------------------------------------------------ live
  function liveBackend() {
    const sb = root.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    const must = async (p) => {
      const { data, error } = await p;
      if (error) throw new Error(friendly(error));
      return data;
    };
    return {
      mode: "live",
      async load() {
        const [ev, pages, ings, players] = await Promise.all([
          must(sb.from("event_settings").select("*").eq("id", 1).maybeSingle()),
          must(sb.from("story_pages").select("*")),
          must(sb.from("ingredients").select("*")),
          must(sb.from("players").select("*")),
        ]);
        const time = ev && ev.time ? String(ev.time).slice(0, 5) : undefined;
        return shape(ev ? { ...ev, time } : null, pages, ings.length ? ings : clone(D.ingredients), players);
      },
      async claim(name, message, ids) {
        const { data, error } = await sb.rpc("claim_ingredients", {
          p_name: name, p_message: message || null, p_ingredient_ids: ids,
        });
        if (error) return { ok: false, error: "network", detail: friendly(error) };
        return data;
      },
      // ---- host
      async session() { const { data } = await sb.auth.getSession(); return data.session; },
      async signIn(email, password) { await must(sb.auth.signInWithPassword({ email, password })); },
      async signOut() { await sb.auth.signOut(); },
      async isAdmin() { return !!(await must(sb.rpc("is_admin"))); },
      async addPlayer(name, message) { await must(sb.from("players").insert({ name: norm(name), message: message || null })); },
      async updatePlayer(id, patch) { await must(sb.from("players").update(patch).eq("id", id)); },
      async deletePlayer(id) { await must(sb.from("players").delete().eq("id", id)); },
      async setClaim(ingId, playerId) {
        await must(sb.from("ingredients").update({ claimed_by: playerId || null, claimed_at: playerId ? new Date().toISOString() : null }).eq("id", ingId));
      },
      async addIngredient(row) { await must(sb.from("ingredients").insert(row)); },
      async updateIngredient(id, patch) { await must(sb.from("ingredients").update(patch).eq("id", id)); },
      async deleteIngredient(id) { await must(sb.from("ingredients").delete().eq("id", id)); },
      async renameCategory(from, to) { await must(sb.from("ingredients").update({ category: to }).eq("category", from)); },
      async setCategoryActive(cat, on) { await must(sb.from("ingredients").update({ is_active: on }).eq("category", cat)); },
      async deleteCategory(cat) { await must(sb.from("ingredients").delete().eq("category", cat)); },
      async updatePage(n, patch) { await must(sb.from("story_pages").upsert({ page_number: n, ...patch })); },
      async uploadIllustration(n, file) {
        const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "");
        const path = `page-${n}-${Date.now()}.${ext}`;
        await must(sb.storage.from("illustrations").upload(path, file, { upsert: true, contentType: file.type }));
        return sb.storage.from("illustrations").getPublicUrl(path).data.publicUrl;
      },
      async updateEvent(patch) { await must(sb.from("event_settings").upsert({ id: 1, ...patch })); },
      async resetAll() { await must(sb.rpc("admin_reset_all")); },
    };
  }

  // ------------------------------------------------------------------ demo
  function demoBackend() {
    const KEY = "stone-soup-demo-v1";
    const uid = () => "demo-" + Math.random().toString(36).slice(2, 10);
    function seed() {
      const ings = clone(D.ingredients);
      const t = Date.now() - 3 * 864e5;
      const players = [
        { id: "demo-sample-a", name: "Sample Guest A", message: "This is example data for the preview.", created_at: new Date(t).toISOString() },
        { id: "demo-sample-b", name: "Sample Guest B", message: null, created_at: new Date(t + 36e5).toISOString() },
      ];
      ings.find((i) => i.id === "mussels").claimed_by = "demo-sample-a";
      ings.find((i) => i.id === "bread").claimed_by = "demo-sample-a";
      ings.find((i) => i.id === "corn").claimed_by = "demo-sample-b";
      return { event: clone(D.event), pages: clone(D.pages).map((p) => ({ ...p, illustration_url: null })), ingredients: ings, players };
    }
    let mem = null;
    // Re-read storage every time so two tabs behave like two guests.
    const read = () => {
      let fresh = null;
      try { fresh = JSON.parse(localStorage.getItem(KEY)); } catch (e) { fresh = null; }
      if (fresh && fresh.ingredients) mem = fresh;
      if (!mem) { mem = seed(); write(); }
      return mem;
    };
    const write = (obj) => { if (obj) mem = obj; try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { /* preview only */ } };
    const S = () => read();
    const nameTaken = (name, exceptId) => S().players.some((p) => p.id !== exceptId && norm(p.name).toLowerCase() === norm(name).toLowerCase());
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    return {
      mode: "demo",
      async load() { const s = S(); return shape(s.event, s.pages, s.ingredients, s.players); },
      async claim(name, message, ids) {
        await wait(250);
        const s = S();
        const n = norm(name), msg = norm(message) || null;
        if (n.length < 1 || n.length > 30) return { ok: false, error: "bad_name" };
        if (msg && msg.length > 140) return { ok: false, error: "message_too_long" };
        if (nameTaken(n)) return { ok: false, error: "name_taken" };
        ids = [...new Set(ids || [])];
        if (!ids.length && s.ingredients.some((i) => i.is_active && !i.claimed_by)) return { ok: false, error: "pick_one" };
        const taken = ids.map((id) => s.ingredients.find((i) => i.id === id) || { id, name: null })
          .filter((i) => !i.is_active || i.claimed_by)
          .map((i) => ({ id: i.id, name: i.name, taken_by: (s.players.find((p) => p.id === i.claimed_by) || {}).name || null }));
        if (taken.length) return { ok: false, error: "taken", taken };
        const p = { id: uid(), name: n, message: msg, created_at: new Date().toISOString() };
        s.players.push(p);
        s.ingredients.forEach((i) => { if (ids.includes(i.id)) i.claimed_by = p.id; });
        write(s);
        return { ok: true, player_id: p.id, name: n };
      },
      // ---- host (no login in demo)
      async session() { return { user: { email: "demo" } }; },
      async signIn() {},
      async signOut() {},
      async isAdmin() { return true; },
      async addPlayer(name, message) {
        if (!norm(name)) throw new Error("Name is required.");
        if (nameTaken(name)) throw new Error("Someone already has that name. Add a last initial.");
        S().players.push({ id: uid(), name: norm(name), message: message || null, created_at: new Date().toISOString() }); write();
      },
      async updatePlayer(id, patch) {
        if (patch.name !== undefined && nameTaken(patch.name, id)) throw new Error("Someone already has that name. Add a last initial.");
        Object.assign(S().players.find((p) => p.id === id), patch); write();
      },
      async deletePlayer(id) {
        const s = S(); s.players = s.players.filter((p) => p.id !== id);
        s.ingredients.forEach((i) => { if (i.claimed_by === id) i.claimed_by = null; }); write();
      },
      async setClaim(ingId, playerId) { S().ingredients.find((i) => i.id === ingId).claimed_by = playerId || null; write(); },
      async addIngredient(row) { S().ingredients.push({ claimed_by: null, is_active: true, ...row }); write(); },
      async updateIngredient(id, patch) { Object.assign(S().ingredients.find((i) => i.id === id), patch); write(); },
      async deleteIngredient(id) { const s = S(); s.ingredients = s.ingredients.filter((i) => i.id !== id); write(); },
      async renameCategory(from, to) { S().ingredients.forEach((i) => { if (i.category === from) i.category = to; }); write(); },
      async setCategoryActive(cat, on) { S().ingredients.forEach((i) => { if (i.category === cat) i.is_active = on; }); write(); },
      async deleteCategory(cat) { const s = S(); s.ingredients = s.ingredients.filter((i) => i.category !== cat); write(); },
      async updatePage(n, patch) {
        const s = S(); let p = s.pages.find((x) => x.page_number === n);
        if (!p) { p = { page_number: n }; s.pages.push(p); }
        Object.assign(p, patch); write();
      },
      async uploadIllustration(n, file) {
        return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
      },
      async updateEvent(patch) { Object.assign(S().event, patch); write(); },
      async resetAll() { const s = S(); s.players = []; s.ingredients.forEach((i) => (i.claimed_by = null)); write(); },
      async restoreSample() { mem = seed(); write(); },
    };
  }

  root.StoneData = wantsDemo || !root.supabase ? demoBackend() : liveBackend();
  root.StoneData.friendly = friendly;
  root.StoneData.norm = norm;
})(window);
