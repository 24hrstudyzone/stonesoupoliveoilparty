// Painted illustrations bundled with the site, and where the hand-lettered
// sound words sit on each one.
// x / y: centre of the word, in % of the picture's width / height.
// s: size in % of the picture's width.  r: tilt in degrees.
// c: colour (honey, terra, sky, rose, grass, plum).  hand: handwriting font.
// bubble: draw it as a speech bubble.
// Pages not listed here use the built-in drawings from js/art.js.
// An image uploaded in the admin page replaces both.
window.STONE_SOUP_PLATES = {
  0: { src: "illustrations/pages/cover.webp", w: 1456, h: 816, words: [] },
  1: {
    src: "illustrations/pages/page-1.webp", w: 1456, h: 583,
    words: [
      { t: "CLANG-A-LANG!", x: 15, y: 38, s: 4.8, r: -10, c: "terra" },
      { t: "TAP TAP TAP", x: 50, y: 88, s: 4.2, r: -4, c: "honey" },
    ],
  },
  2: {
    src: "illustrations/pages/page-2.webp", w: 2000, h: 1120,
    words: [
      { t: "CREEEAK", x: 17, y: 9, s: 6, r: -8, c: "honey" },
      { t: "psst psst", x: 30, y: 21, s: 4.2, r: 6, c: "rose", hand: true },
      { t: "psst!", x: 84, y: 43, s: 4, r: -6, c: "rose", hand: true },
      { t: "CRACKLE", x: 60, y: 73, s: 5.2, r: -6, c: "honey" },
      { t: "POP!", x: 66, y: 83, s: 6.2, r: 8, c: "terra" },
    ],
  },
  3: {
    src: "illustrations/pages/page-3.webp", w: 2000, h: 1436,
    words: [
      { t: "SPLOOSH!", x: 24, y: 64, s: 7, r: -10, c: "sky" },
      { t: "PLOP!", x: 70, y: 29, s: 7.5, r: 8, c: "terra" },
      { t: "Soup? From a STONE?!", x: 80, y: 40, s: 3.4, r: 0, c: "ink", hand: true, bubble: true },
    ],
  },
  4: {
    src: "illustrations/pages/page-4.webp", w: 2000, h: 1114,
    words: [
      { t: "blub", x: 63, y: 62, s: 4.6, r: -10, c: "sky" },
      { t: "blub", x: 70, y: 71, s: 4.2, r: 6, c: "sky" },
      { t: "blub", x: 64, y: 80, s: 3.8, r: -4, c: "sky" },
      { t: "slurp!", x: 51, y: 27, s: 6, r: 10, c: "terra" },
    ],
  },
  5: {
    src: "illustrations/pages/page-5.webp", w: 2000, h: 1114,
    words: [
      { t: "KNOCK KNOCK", x: 22, y: 8, s: 5.4, r: -6, c: "terra" },
      { t: "THUMP!", x: 46, y: 50, s: 6.4, r: 8, c: "honey" },
      { t: "sniff sniff", x: 51, y: 13, s: 4.2, r: -4, c: "sky", hand: true },
    ],
  },
  6: {
    src: "illustrations/pages/page-6.webp", w: 2000, h: 1114,
    words: [
      { t: "SLURRRP!", x: 31, y: 24, s: 6.5, r: -8, c: "terra" },
      { t: "Mmmmm!", x: 73, y: 33, s: 5.2, r: 8, c: "rose" },
    ],
  },
  7: {
    src: "illustrations/pages/page-7.webp", w: 2000, h: 1114,
    words: [
      { t: "drip, drip", x: 47, y: 74, s: 4, r: -6, c: "sky", hand: true },
      { t: "wink!", x: 87, y: 10, s: 4, r: -8, c: "rose", hand: true },
      { t: "TAP TAP TAP", x: 87, y: 40, s: 3.6, r: -6, c: "honey" },
    ],
  },
};
