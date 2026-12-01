-- Starting content for Stone Soup. Generated from js/defaults.js by
-- tools/build-seed.mjs. Run after schema.sql. Re-running it does NOT overwrite
-- edits you made in the admin page (it only inserts rows that are missing).

insert into public.event_settings (id, title, subtitle, date, time, location, notes, host_stone) values
  (1, 'Stone Soup', 'Hot Pot Night & Olive Oil Bottling Party', '2026-12-05', '16:30', null, 'Just bring your ingredient!
Broth, olive oil, and everything else is on the host.
We’ll bottle olive oil together.', 'Host: broths, olive oil, and all the essentials.')
on conflict (id) do nothing;

insert into public.story_pages (page_number, text, illustration_url, illustration_notes) values
  (0, 'Stone Soup
Hot Pot Night & Olive Oil Bottling Party', null, 'Cover. The stranger walks up a hill toward the village at dusk, pot on her back, wavy black hair blowing.'),
  (1, 'Once upon a chilly evening, in a teeny tiny village on a hill, everybody was tucked inside for supper.
Then, down the road came a sound...
*TAP. TAP. TAP.*
*CLANG-a-lang-a-LANG!*
Who could it be?', null, 'Dusk over the hilltop village, olive trees, glowing windows. The stranger walks up the cobblestone road, the big empty pot clanging on her back. Lettered: TAP TAP TAP, CLANG-A-LANG! Curious eyes peek through shutters.'),
  (2, '*CREEEAK* went the shutters. *Psst! Psst!* went the whispers.
“Who is she?” “What’s in that pot?” “Nothing, I bet!”
Nobody came out. Nobody offered a crumb.
But the stranger just smiled, set down her pot, and lit a fire.
*CRACKLE. CRACKLE. POP!*', null, 'Villagers half hidden behind doors and windows, whispering. The stranger kneels by a small fire. Lettered: CREEEAK, psst psst, CRACKLE POP!'),
  (3, '*SPLOOSH!* She filled the pot with water.
Then from her pocket she pulled out... a stone.
A plain, gray, ordinary-looking stone.
*PLOP!*
“Excuse me,” said the baker, poking his head out. “What on earth are you making?”
“Stone soup!” said the stranger. “The most delicious soup in the whole wide world. And I’ll share it with everyone.”
“Soup? From a STONE?” The whole village gasped.
What do YOU think? Can a stone make soup?', null, 'Close-up of the stone dropping into the pot, water splashing. Villagers leaning out of windows with surprised faces; the magician''s hat tipped off in shock. Lettered: SPLOOSH! PLOP! and a speech bubble.'),
  (4, '*Blub. Blub. Blub.* The pot began to bubble.
The stranger took a tiny sip. *Slurp.*
“Mmm, wonderful!” she said. “Although... it would be even better with just a little something.”
Now it’s YOUR turn, neighbor!
[[CHOICE]]', null, 'The stranger tasting from a wooden spoon, one eye closed, a wink. Lettered: blub blub blub, slurp!'),
  (5, 'Well! Once one neighbor came, everyone came!
[[NEIGHBORS]]
The pot got fuller. The steam got higher.
*Sniff, sniff...* can you smell it?', null, 'Villagers lining up with baskets and bundles, dropping things into the big pot. Steam swirling into curly shapes. Lettered: KNOCK KNOCK, THUMP!, sniff sniff.'),
  (6, 'At last, the soup was ready.
Everyone grabbed a bowl. *SLURRRRP!*
“It’s the best soup I’ve ever had!” cried the baker.
“That must be one magic stone!” said the grandma.
The stranger just smiled.', null, 'A long table under string lights, the whole village eating together, the goat sneaking a bite, the stranger at the end of the table. Lettered: SLURRRP! Mmmmm!'),
  (7, 'When the bowls were scraped clean, the stranger fished out her stone. *Drip, drip, drip.*
She wiped it on her sleeve and set it on the table.
Everyone leaned in close to see the magic...
It was just a plain, gray, ordinary stone.
The stranger tossed back her wavy black hair, gave a little wink, and off she went. *TAP. TAP. TAP.*
Hmm. Was it a magic stone after all?
There’s only one way to find out, little villager.
The pot is waiting for YOU!
[[INVITATION]]', null, 'The plain stone on the table next to an olive oil bottle and a sprig of olives, villagers leaning in, the magician squinting. In the background the stranger walks down the hill at sunrise, waving.'),
  (8, 'Look who’s coming to the pot!', null, 'The Village Wall: one stone per guest.')
on conflict (page_number) do nothing;

insert into public.ingredients (id, name, category, icon, sort_order, is_active) values
  ('chicken', 'thinly sliced chicken', 'Proteins', 'chicken', 10, true),
  ('beef', 'sliced beef', 'Proteins', 'beef', 20, true),
  ('lamb', 'sliced lamb', 'Proteins', 'lamb', 30, true),
  ('meatballs', 'Italian meatballs', 'Proteins', 'meatballs', 40, true),
  ('sausage', 'Italian sausage', 'Proteins', 'sausage', 50, true),
  ('tofu', 'firm tofu', 'Proteins', 'tofu', 60, true),
  ('squid', 'squid/calamari', 'Seafood', 'squid', 70, true),
  ('mussels', 'mussels', 'Seafood', 'mussels', 80, true),
  ('crab', 'crab', 'Seafood', 'crab', 90, true),
  ('mushroom-a', 'mushroom mix A (enoki + shiitake)', 'Vegetables', 'mushroom-a', 100, true),
  ('mushroom-b', 'mushroom mix B (oyster + king oyster)', 'Vegetables', 'mushroom-b', 110, true),
  ('corn', 'corn', 'Vegetables', 'corn', 120, true),
  ('potato', 'potato', 'Vegetables', 'potato', 130, true),
  ('tomato', 'tomato', 'Vegetables', 'tomato', 140, true),
  ('eggplant', 'eggplant', 'Vegetables', 'eggplant', 150, true),
  ('fava', 'fava beans', 'Vegetables', 'fava', 160, true),
  ('broccolini', 'broccolini', 'Vegetables', 'broccolini', 170, true),
  ('cabbage', 'cabbage', 'Vegetables', 'cabbage', 180, true),
  ('pasta', 'short pasta', 'Carbs', 'pasta', 190, true),
  ('noodles', 'instant noodles', 'Carbs', 'noodles', 200, true),
  ('bread', 'baguette or sliced bread (not toast)', 'Carbs', 'bread', 210, true),
  ('garlic', 'minced garlic', 'Toppings', 'garlic', 220, true),
  ('spring-onion', 'chopped spring onion', 'Toppings', 'spring-onion', 230, true),
  ('parmigiano', 'grated Parmigiano Reggiano', 'Toppings', 'parmigiano', 240, true),
  ('balsamic', 'balsamic vinegar', 'Toppings', 'balsamic', 250, true),
  ('chili', 'dried chili flakes', 'Toppings', 'chili', 260, true)
on conflict (id) do nothing;
