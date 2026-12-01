// Default content for Stone Soup.
// This file is the single source for the starting story text, ingredients and
// event details. tools/build-seed.mjs turns it into supabase/seed.sql, and the
// demo mode uses it directly. Once the database is seeded, the admin page is
// where you edit everything; this file is not read again in live mode except
// as a fallback when a table is empty.
//
// Story text markup (also used in the admin editor):
//   *WORDS*        a bold, bouncy sound word
//   one line       one paragraph
//   [[CHOICE]]     page 4 only: where the name / ingredient / message form goes
//   [[NEIGHBORS]]  page 5 only: where the list of real guests goes
//   [[INVITATION]] page 7 only: where the invitation card goes

(function (root) {
  const pages = [
    {
      page_number: 0,
      text: "Stone Soup\nHot Pot Night & Olive Oil Bottling Party",
      illustration_notes:
        "Cover. The stranger walks up a hill toward the village at dusk, pot on her back, wavy black hair blowing.",
    },
    {
      page_number: 1,
      text: [
        "Once upon a chilly evening, in a teeny tiny village on a hill, everybody was tucked inside for supper.",
        "Then, down the road came a sound...",
        "*TAP. TAP. TAP.*",
        "*CLANG-a-lang-a-LANG!*",
        "Who could it be?",
      ].join("\n"),
      illustration_notes:
        "Dusk over the hilltop village, olive trees, glowing windows. The stranger walks up the cobblestone road, the big empty pot clanging on her back. Lettered: TAP TAP TAP, CLANG-A-LANG! Curious eyes peek through shutters.",
    },
    {
      page_number: 2,
      text: [
        "*CREEEAK* went the shutters. *Psst! Psst!* went the whispers.",
        "“Who is she?” “What’s in that pot?” “Nothing, I bet!”",
        "Nobody came out. Nobody offered a crumb.",
        "But the stranger just smiled, set down her pot, and lit a fire.",
        "*CRACKLE. CRACKLE. POP!*",
      ].join("\n"),
      illustration_notes:
        "Villagers half hidden behind doors and windows, whispering. The stranger kneels by a small fire. Lettered: CREEEAK, psst psst, CRACKLE POP!",
    },
    {
      page_number: 3,
      text: [
        "*SPLOOSH!* She filled the pot with water.",
        "Then from her pocket she pulled out... a stone.",
        "A plain, gray, ordinary-looking stone.",
        "*PLOP!*",
        "“Excuse me,” said the baker, poking his head out. “What on earth are you making?”",
        "“Stone soup!” said the stranger. “The most delicious soup in the whole wide world. And I’ll share it with everyone.”",
        "“Soup? From a STONE?” The whole village gasped.",
        "What do YOU think? Can a stone make soup?",
      ].join("\n"),
      illustration_notes:
        "Close-up of the stone dropping into the pot, water splashing. Villagers leaning out of windows with surprised faces; the magician's hat tipped off in shock. Lettered: SPLOOSH! PLOP! and a speech bubble.",
    },
    {
      page_number: 4,
      text: [
        "*Blub. Blub. Blub.* The pot began to bubble.",
        "The stranger took a tiny sip. *Slurp.*",
        "“Mmm, wonderful!” she said. “Although... it would be even better with just a little something.”",
        "Now it’s YOUR turn, neighbor!",
        "[[CHOICE]]",
      ].join("\n"),
      illustration_notes:
        "The stranger tasting from a wooden spoon, one eye closed, a wink. Lettered: blub blub blub, slurp!",
    },
    {
      page_number: 5,
      text: [
        "Well! Once one neighbor came, everyone came!",
        "[[NEIGHBORS]]",
        "The pot got fuller. The steam got higher.",
        "*Sniff, sniff...* can you smell it?",
      ].join("\n"),
      illustration_notes:
        "Villagers lining up with baskets and bundles, dropping things into the big pot. Steam swirling into curly shapes. Lettered: KNOCK KNOCK, THUMP!, sniff sniff.",
    },
    {
      page_number: 6,
      text: [
        "At last, the soup was ready.",
        "Everyone grabbed a bowl. *SLURRRRP!*",
        "“It’s the best soup I’ve ever had!” cried the baker.",
        "“That must be one magic stone!” said the grandma.",
        "The stranger just smiled.",
      ].join("\n"),
      illustration_notes:
        "A long table under string lights, the whole village eating together, the goat sneaking a bite, the stranger at the end of the table. Lettered: SLURRRP! Mmmmm!",
    },
    {
      page_number: 7,
      text: [
        "When the bowls were scraped clean, the stranger fished out her stone. *Drip, drip, drip.*",
        "She wiped it on her sleeve and set it on the table.",
        "Everyone leaned in close to see the magic...",
        "It was just a plain, gray, ordinary stone.",
        "The stranger tossed back her wavy black hair, gave a little wink, and off she went. *TAP. TAP. TAP.*",
        "Hmm. Was it a magic stone after all?",
        "There’s only one way to find out, little villager.",
        "The pot is waiting for YOU!",
        "[[INVITATION]]",
      ].join("\n"),
      illustration_notes:
        "The plain stone on the table next to an olive oil bottle and a sprig of olives, villagers leaning in, the magician squinting. In the background the stranger walks down the hill at sunrise, waving.",
    },
    {
      page_number: 8,
      text: "Look who’s coming to the pot!",
      illustration_notes: "The Village Wall: one stone per guest.",
    },
  ];

  // [id, name, category, icon]
  const ingredientRows = [
    ["chicken", "thinly sliced chicken", "Proteins"],
    ["beef", "sliced beef", "Proteins"],
    ["lamb", "sliced lamb", "Proteins"],
    ["meatballs", "Italian meatballs", "Proteins"],
    ["sausage", "Italian sausage", "Proteins"],
    ["tofu", "firm tofu", "Proteins"],
    ["squid", "squid/calamari", "Seafood"],
    ["mussels", "mussels", "Seafood"],
    ["crab", "crab", "Seafood"],
    ["mushroom-a", "mushroom mix A (enoki + shiitake)", "Vegetables"],
    ["mushroom-b", "mushroom mix B (oyster + king oyster)", "Vegetables"],
    ["corn", "corn", "Vegetables"],
    ["potato", "potato", "Vegetables"],
    ["tomato", "tomato", "Vegetables"],
    ["eggplant", "eggplant", "Vegetables"],
    ["fava", "fava beans", "Vegetables"],
    ["broccolini", "broccolini", "Vegetables"],
    ["cabbage", "cabbage", "Vegetables"],
    ["pasta", "short pasta", "Carbs"],
    ["noodles", "instant noodles", "Carbs"],
    ["bread", "baguette or sliced bread (not toast)", "Carbs"],
    ["garlic", "minced garlic", "Toppings"],
    ["spring-onion", "chopped spring onion", "Toppings"],
    ["parmigiano", "grated Parmigiano Reggiano", "Toppings"],
    ["balsamic", "balsamic vinegar", "Toppings"],
    ["chili", "dried chili flakes", "Toppings"],
  ];
  const ingredients = ingredientRows.map(([id, name, category], i) => ({
    id,
    name,
    category,
    icon: id,
    sort_order: (i + 1) * 10,
    claimed_by: null,
    is_active: true,
  }));

  const event = {
    id: 1,
    title: "Stone Soup",
    subtitle: "Hot Pot Night & Olive Oil Bottling Party",
    date: "2026-12-05",
    time: "16:30",
    location: "",
    notes:
      "Just bring your ingredient!\nBroth, olive oil, and everything else is on the host.\nWe’ll bottle olive oil together.",
    host_stone: "Host: broths, olive oil, and all the essentials.",
  };

  root.STONE_SOUP_DEFAULTS = { pages, ingredients, event };
  if (typeof module !== "undefined") module.exports = root.STONE_SOUP_DEFAULTS;
})(typeof window !== "undefined" ? window : globalThis);
