// Regenerates supabase/seed.sql from js/defaults.js.
// Usage: node tools/build-seed.mjs
import { createRequire } from "module";
import { writeFileSync } from "fs";
const require = createRequire(import.meta.url);
const D = require("../js/defaults.js");
const q = (v) => (v === null || v === undefined || v === "" ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
let out = `-- Starting content for Stone Soup. Generated from js/defaults.js by
-- tools/build-seed.mjs. Run after schema.sql. Re-running it does NOT overwrite
-- edits you made in the admin page (it only inserts rows that are missing).

`;
out += "insert into public.event_settings (id, title, subtitle, date, time, location, notes, host_stone) values\n";
const e = D.event;
out += `  (1, ${q(e.title)}, ${q(e.subtitle)}, ${q(e.date)}, ${q(e.time)}, ${q(e.location)}, ${q(e.notes)}, ${q(e.host_stone)})\non conflict (id) do nothing;\n\n`;
out += "insert into public.story_pages (page_number, text, illustration_url, illustration_notes) values\n";
out += D.pages.map((p) => `  (${p.page_number}, ${q(p.text)}, null, ${q(p.illustration_notes)})`).join(",\n");
out += "\non conflict (page_number) do nothing;\n\n";
out += "insert into public.ingredients (id, name, category, icon, sort_order, is_active) values\n";
out += D.ingredients.map((i) => `  (${q(i.id)}, ${q(i.name)}, ${q(i.category)}, ${q(i.icon)}, ${i.sort_order}, true)`).join(",\n");
out += "\non conflict (id) do nothing;\n";
writeFileSync(new URL("../supabase/seed.sql", import.meta.url), out);
console.log("wrote supabase/seed.sql");
