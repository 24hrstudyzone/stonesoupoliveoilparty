# Stone Soup: Hot Pot Night & Olive Oil Bottling Party

An interactive picture book that is also the invitation and RSVP. Guests read
the story, pick what they'll bring, leave a note, and see everyone on the
Village Wall. The host manages everything at `/admin`.

It is a plain static website (HTML, CSS, JavaScript; no build step) backed by
a free [Supabase](https://supabase.com) project for the shared database and
the host login.

## What's in the folder

| Path | What it is |
|---|---|
| `index.html` | The storybook guests open |
| `admin/index.html` | The host desk, at `/admin` |
| `character-sheet.html` | The character sheet (every character, every pose) |
| `illustrations/pages/` | The painted illustrations (cover and pages 1 to 7) |
| `js/plates.js` | Which painted picture goes on which page, and where its sound words sit |
| `js/art.js` | Built-in drawings (used for pages without a painted picture) and the ingredient pictures |
| `js/book.js` | Page turns, the choice page, neighbors list, Village Wall |
| `js/stones.js` | The procedurally drawn stones (seeded per guest) |
| `js/data.js` | Database access (Supabase, or the in-browser preview) |
| `js/defaults.js` | Starting story text, 26 ingredients, event details |
| `js/config.js` | **You fill this in:** your Supabase URL and public key |
| `supabase/schema.sql` | Tables, security rules, the atomic claim function |
| `supabase/seed.sql` | Starting content (generated from `js/defaults.js`) |
| `supabase/storage.sql` | Bucket for replacement illustrations |
| `illustrations/*.svg` | The built-in drawings exported as SVG files |
| `tools/` | Seed generator, SVG exporter, local database tests |

## Preview mode (no setup)

While `js/config.js` is empty, the site runs in **preview mode**: a "Preview"
badge shows, two sample guests appear, and every change stays in your own
browser. The admin page has no login in preview mode. Use it to click through
the story. Nothing in preview mode reaches real guests.

To preview on your computer, serve the folder with any static server, for
example:

```bash
cd stone-soup
```

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000> and <http://localhost:8000/admin/>.
Add `?demo` to the address to force preview mode on a configured site.

## Setup (about 20 minutes)

Supabase's dashboard changes from time to time, so menu names below may be
slightly different from what you see.

1. **Create a Supabase project** at <https://supabase.com> (the free plan is
   enough for 10 to 12 guests).
2. **Create the database.** In the dashboard open *SQL Editor*, then run each
   file's contents, in this order:
   1. `supabase/schema.sql`
   2. `supabase/seed.sql`
   3. `supabase/storage.sql` (only needed if you want to upload replacement
      pictures; if it errors, follow the note at the top of the file)
3. **Create your host account.** *Authentication > Users > Add user*. Enter
   your email and a password, and tick the option to auto-confirm the user.
4. **Turn off public sign-ups** so nobody else can create an account:
   *Authentication > Sign In / Providers*, switch off "Allow new users to sign
   up". (Even if someone did sign up, they still could not edit anything: only
   emails in the `admins` table can.)
5. **Make that account the host.** In the SQL Editor run, with your email:

   ```sql
   insert into public.admins (email) values ('you@example.com');
   ```

6. **Connect the site.** *Project Settings > API*. Copy the **Project URL**
   and the **anon public** key (newer dashboards may call it the
   "publishable" key) into `js/config.js`. This key is meant to be public:
   the database rules decide what it can do. Never put the `service_role`
   (secret) key in any file of this site.
7. **Put the site online.** Any static host works. The simplest:
   - **Netlify Drop**: drag the `stone-soup` folder onto
     <https://app.netlify.com/drop>. You get a link right away.
   - Or GitHub Pages, Cloudflare Pages, Vercel.

   `/admin` works on all of them because it is the `admin/` folder.
8. Do the **before launch** checks below, then send the link.

## Using the host desk (`/admin`)

**Log in:** open `your-site/admin/`, sign in with the email and password from
step 3. If you sign in with another account you'll see "This account is not
the host".

**Guests tab:** every guest with what they're bringing and their message.
- Rename a guest: edit the name, press *Save name*.
- Edit or clear a message: *Save message* or *Clear*.
- Take an ingredient away: the &times; on its chip (it becomes free again).
- Give an ingredient to a guest: the *Give another ingredient* menu.
- Add a guest by hand (someone who texted you instead): *Add a guest* form.
- Delete a guest: *Delete*, then *Yes*. Their ingredients become free.

**Ingredients tab:**
- Change an ingredient's name, category, picture, order, owner (*Claimed by*,
  which is how you reassign it), or hide it (untick *Shown*), then *Save*.
- Add an ingredient. Typing a new category name creates a new group.
- Rename, hide, show or delete a whole category from its header row.

**Story pages tab:**
- Edit any page's text and press *Save page*. One line is one paragraph.
  `*WORDS*` between stars become bold, bouncy sound words.
- The **Cover** text is what the book's cover shows: the first line is the
  big title, every other line sits underneath it.
- Keep the special lines in place: `[[CHOICE]]` (page 4), `[[NEIGHBORS]]`
  (page 5), `[[INVITATION]]` (page 7).
- Replace a page's picture by uploading an image (under 5 MB) or pasting an
  `https://` image link. *Back to built-in drawing* undoes it. Uploaded
  pictures replace the hand-lettered sound words too, since those are part of
  the built-in drawing.

**Event details tab:** the title and subtitle on the invitation card (page 7), the date, time, an optional location,
the notes on the invitation card, and the host stone's text.

**Reset tab:** type `RESET` and press *Reset everything* to delete all guests,
messages and claims. Story, ingredients and event details stay.

Changes show on the story and the Village Wall the next time a guest turns
to that page. Pages 4, 5 and the Village Wall also refresh themselves every
20 seconds while open.

## How the rules are enforced

- Guests can **read** everything and can **write only one way**: the
  `claim_ingredients` database function. It creates the guest and claims all
  their ingredients in a single transaction. If any item was taken a moment
  earlier, nothing is saved and the guest sees which item went to whom.
- Claims run one at a time inside the database, so two guests tapping the
  same item in the same second cannot both get it.
- Names are unique ignoring capitals and spaces ("Ana" and " ana " clash).
  Names: 1 to 30 characters. Messages: up to 140.
- Only signed-in emails listed in `public.admins` can insert, update or
  delete anything (row level security).
- Every piece of guest text is escaped before it is shown.

## Before launch

1. **Seed test guests.** Open the site on two or three devices (or private
   windows) and sign up with names like "Test A", "Test B".
2. **Test the same item at the same time.** On two phones, pick the same
   ingredient, fill in different names, and press *Yes, add them!* together.
   One should land on page 5; the other should see "Oh no! Someone just
   grabbed ..." with the item now marked as taken.
3. **Reset** from the admin Reset tab. Then on each test device, open the link
   again: it should treat them as new visitors.
4. **Phones:** check on an iPhone and an Android phone (both portrait and
   landscape). Pages stack the picture above the text on phones.
5. Fill in the **location** in Event details if you want it on the card. It is
   empty now because the original brief did not include an address.

What was already tested while building this (preview mode and a local
Postgres 16 copy of the schema): the full guest flow at a 1280px desktop
width and an iPhone 13 size, the duplicate-name message, the "taken in the
meantime" message (both before and during the confirm step), every admin
action showing up in the book, reset, and the database rules (guests can't
write directly, a non-host account can't edit or reset, and the simultaneous
claim test). It has **not** been tested against a real Supabase project or on
physical phones; please do the checks above.

## Illustrations

Each page shows the first of these that exists:

1. a picture uploaded (or linked) in the admin page,
2. a painted picture listed in `js/plates.js` (files in `illustrations/pages/`),
3. the built-in drawing from `js/art.js`.

Painted pictures keep their own shape (nothing is cropped). The sound words
are lettered on top in the book's fonts, so the pictures themselves should
have no text. Tap or click a picture to see it bigger.

**To add or swap a painted picture:** put the file in `illustrations/pages/`
(WebP, JPEG or PNG), then add or edit its entry in `js/plates.js` with the
file name, its width and height in pixels, and the sound words. Each word has
a position `x`/`y` (its centre, in % of the picture's width and height), a
size `s` (in % of the picture's width), a tilt `r` in degrees and a colour.

Pictures uploaded through the admin page replace the painted one *and* its
sound words, so upload pictures that already have their lettering, or add
them to `js/plates.js` instead.

## Good to know

- "The device remembers you" uses the browser's local storage. If a guest
  clears their browser data or switches phones, they'll see the start again;
  they can't sign up a second time under the same name, and you can fix
  anything from the admin page.
- The link is not secret: anyone who has it can RSVP. The database caps the
  guest list at 200 as a safety net.
- Supabase may pause free projects after a period of inactivity. Check your
  project dashboard a day or two before the party. I'm not certain of their
  current policy, so verify it on Supabase's pricing or docs pages.
- Page-turn sound is off by default; the speaker button turns it on and the
  choice is remembered on that device.

## For developers

- Regenerate `supabase/seed.sql` after editing `js/defaults.js`:
  `node tools/build-seed.mjs`
- Re-export the SVG illustrations: `node tools/export-art.mjs`
- Run the database tests against a local Postgres (socket dir and port):
  `tools/dbtest/run.sh /path/to/socket 5432`
- The page loads `@supabase/supabase-js@2.45.4` from jsDelivr and fonts from
  Google Fonts.
