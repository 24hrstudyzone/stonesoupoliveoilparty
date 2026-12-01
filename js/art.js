// Stone Soup illustrations.
// Everything is drawn in SVG by code so each character is defined exactly once
// (the CHARACTER SHEET below) and reused identically on every page.
// Style: loose pen-and-ink lines (a wobble filter), transparent watercolor
// washes that wander past the lines (a displacement + mottling filter), paper
// showing through as highlights, light cross-hatching for shadows.
//
// Each scene is returned as two SVG strings with the same 400x300 viewBox:
//   art      self-contained (own filters), drawn as an <img> so it rasterizes once
//   letters  the hand-lettered sound words, drawn inline so web fonts work
(function (root) {
  const INK = "#3b2a1f";
  const C = {
    paper: "#fdf8ec",
    grass: "#a9c77b", grassDk: "#7ea25a", meadow: "#c4d88f",
    honey: "#f2c25a", ochre: "#d7a04a", terra: "#c9683f", rose: "#eaa19b",
    sky: "#a8cfe6", skyDk: "#7fa9cf", dusk: "#e9a98f", duskHi: "#f6d7a0",
    brown: "#9b6a43", brownDk: "#6d4a30", bark: "#8a6a4c",
    wall: "#e3cfa6", wall2: "#d8bd8f", wall3: "#ead9b8", roof: "#c76a44", roof2: "#b85d3d",
    shutterG: "#7fa070", shutterB: "#7f9fb8", glow: "#ffd97a",
    cloak: "#c65f50", patch: "#dc8d64", tunic: "#ecd7a4", skin: "#f5d4b6", hair: "#241d1c",
    iron: "#5e5d66", ironHi: "#86858f", boot: "#7b5236",
    apronW: "#fffdf6", bakerShirt: "#d9a56a", loaf: "#d9a252",
    shawl: "#8aa4bf", grDress: "#9c7a64", grHair: "#f3f0ea",
    mustard: "#d8a62c", trousers: "#7f93a8", net: "#c9b48a", bucket: "#9aa3a8",
    bApron: "#8b5c3b", bShirt: "#f3ece0", sausage: "#c56a5a",
    purple: "#927aaa", purpleDk: "#7a6293",
    vest: "#6f9b4d", f1Shirt: "#efe3c7", f1Pants: "#8b6b4f", straw: "#e8cf6b",
    kerchief: "#8e9440", f2Dress: "#c98e5a", goat: "#f1ebdf", goatDk: "#cdbfa8",
    kid1: "#86b5d8", kid2: "#e79c9c", kid3: "#efc65e",
    olive: "#97a66b", oliveDk: "#6f7f4c", water: "#a9d3e8", soup: "#d99a52",
    fire: "#f2a03d", fire2: "#f7d35c", table: "#b98a5c", cloth: "#f4ece0",
    stone: "#a9a6a0", bottle: "#c6c96e", night: "#6d7aa6",
  };

  // ------------------------------------------------------------ filters
  // ids are suffixed per SVG so that several scenes can coexist safely.
  function defs(id) {
    return `<defs>
<filter id="ink${id}" x="-10%" y="-10%" width="120%" height="120%">
  <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="4" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G"/>
</filter>
<filter id="wash${id}" x="-15%" y="-15%" width="130%" height="130%">
  <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="7" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="9" xChannelSelector="R" yChannelSelector="B" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.11" numOctaves="2" seed="11" result="m"/>
  <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.6 1.45" result="ma"/>
  <feComposite in="d" in2="ma" operator="in"/>
</filter>
<filter id="bigwash${id}" x="-5%" y="-5%" width="110%" height="110%">
  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="5" result="t"/>
  <feDisplacementMap in="SourceGraphic" in2="t" scale="14" xChannelSelector="R" yChannelSelector="B" result="d"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="9" result="m"/>
  <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.7 1.25" result="ma"/>
  <feComposite in="d" in2="ma" operator="in"/>
</filter>
<filter id="soft${id}"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="grain${id}" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="2"/>
  <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.36  0 0 0 0 0.25  0 0 0 0.10 0"/>
</filter>
<pattern id="hatch${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
  <line x1="0" y1="0" x2="0" y2="5" stroke="${INK}" stroke-width="0.7" opacity="0.55"/>
</pattern>
<pattern id="xhatch${id}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">
  <line x1="0" y1="0" x2="0" y2="5" stroke="${INK}" stroke-width="0.6" opacity="0.45"/>
</pattern>
</defs>`;
  }

  // ------------------------------------------------------------ figure builder
  // A Fig collects shapes in z-ordered layers. Each layer paints:
  //   1. an opaque paper underpaint (so it hides what is behind it),
  //   2. a watercolor wash of the fills (filtered, nudged so it spills),
  //   3. wobbly ink outlines,
  //   4. crisp details (dot eyes, cheeks).
  let FID = "";
  class Fig {
    constructor() { this.layers = []; this.next(); }
    next() { this.cur = { under: [], wash: [], ink: [], top: [] }; this.layers.push(this.cur); return this; }
    // filled shape with outline
    s(d, color, o = {}) {
      if (o.under !== false) this.cur.under.push(`<path d="${d}"/>`);
      this.cur.wash.push(`<path d="${d}" fill="${color}"${o.op ? ` opacity="${o.op}"` : ""}/>`);
      if (o.hatch) this.cur.wash.push(`<path d="${d}" fill="url(#${o.hatch}${FID})"/>`);
      this.cur.ink.push(`<path d="${d}"${o.w ? ` stroke-width="${o.w}"` : ""}/>`);
      return this;
    }
    // wash only (no outline), e.g. shadows, cheeks, highlights
    f(d, color, op = 1) { this.cur.wash.push(`<path d="${d}" fill="${color}" opacity="${op}"/>`); return this; }
    // ink line only
    l(d, w) { this.cur.ink.push(`<path d="${d}"${w ? ` stroke-width="${w}"` : ""}/>`); return this; }
    // hatch-only patch
    h(d, which = "hatch") { this.cur.wash.push(`<path d="${d}" fill="url(#${which}${FID})"/>`); return this; }
    dot(x, y, r = 1.15) { this.cur.top.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`); return this; }
    cheek(x, y, r = 2.4) { this.cur.top.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${C.rose}" opacity="0.65"/>`); return this; }
    raw(svg) { this.cur.top.push(svg); return this; }
    render(x = 0, y = 0, s = 1, flip = false, extra = "") {
      const sw = (1.5 / s).toFixed(2);
      const body = this.layers.map((L) =>
        `<g fill="${C.paper}">${L.under.join("")}</g>` +
        `<g filter="url(#wash${FID})" transform="translate(0.8 0.6)" opacity="0.92">${L.wash.join("")}</g>` +
        `<g filter="url(#ink${FID})" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${L.ink.join("")}</g>` +
        `<g>${L.top.join("")}</g>`).join("");
      return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"${extra}>${body}</g>`;
    }
  }
  const fig = () => new Fig();

  // ------------------------------------------------------------ CHARACTER SHEET
  // Every character: origin at the feet, facing right, unscaled height noted.

  // THE STRANGER (~100 tall). Long wavy loose black hair, always visible.
  // Faded red patched cloak, plain tunic, brown boots, big dented iron pot.
  // pose: walk | stand | wave | taste | kneel | wink
  function stranger(o = {}) {
    const pose = o.pose || "stand";
    const potOnBack = o.pot !== undefined ? o.pot : (pose === "walk" || pose === "wave");
    const k = pose === "kneel" ? 16 : 0; // body drop when kneeling
    const F = fig();
    const wind = o.wind ?? 1; // how far the hair blows back
    // pot on her back
    if (potOnBack) {
      F.s(`M-30,${-70 + k} C-38,${-62 + k} -38,${-42 + k} -26,${-36 + k} C-16,${-32 + k} -6,${-38 + k} -5,${-48 + k} L-6,${-70 + k} Z`, C.iron);
      F.s(`M-32,${-70 + k} Q-18,${-76 + k} -4,${-70 + k} Q-18,${-66 + k} -32,${-70 + k}Z`, C.ironHi);
      F.l(`M-29,${-55 + k} q4,3 8,0`).l(`M-24,${-45 + k} q3,-3 6,1`); // dents
      F.f(`M-34,${-52 + k} q4,12 14,15 l-2,-8z`, INK, 0.25);
      F.next();
    }
    // hair, back part: long, wavy, flowing behind her
    const hw = 10 * wind;
    F.s(`M-6,${-92 + k} C-14,${-90 + k} ${-18 - hw},${-84 + k} ${-16 - hw},${-74 + k} C${-14 - hw},${-66 + k} ${-24 - hw},${-62 + k} ${-20 - hw},${-54 + k} C${-17 - hw},${-48 + k} ${-24 - hw * 1.2},${-44 + k} ${-20 - hw * 1.1},${-38 + k} C${-12 - hw},${-40 + k} -10,${-48 + k} -6,${-56 + k} C-2,${-62 + k} 2,${-70 + k} 4,${-74 + k} Z`, C.hair);
    F.l(`M${-12 - hw * 0.6},${-80 + k} c-3,6 2,10 -2,16`, 0.8).l(`M${-8 - hw * 0.5},${-74 + k} c-2,6 3,9 -1,14`, 0.8);
    F.next();
    // legs and boots
    if (pose === "kneel") {
      F.s(`M-8,-14 L12,-14 L14,-4 L-10,-4 Z`, C.boot);
      F.s(`M-14,-6 q0,-6 6,-6 l2,6z`, C.boot);
    } else if (pose === "walk") {
      F.s("M-4,-31 L-11,-6 L-6,-5 L1,-30 Z", C.brownDk);
      F.s("M3,-31 L10,-6 L15,-7 L8,-31 Z", C.brownDk);
      F.s("M-15,-1 q-1,-7 4,-8 l5,1 l0,7 z", C.boot);
      F.s("M9,-1 l0,-8 l6,0 q6,2 6,8 z", C.boot);
    } else {
      F.s("M-5,-31 L-6,-6 L-1,-6 L0,-31 Z", C.brownDk);
      F.s("M2,-31 L3,-6 L8,-6 L7,-31 Z", C.brownDk);
      F.s("M-9,-1 l0,-7 l8,0 l1,7 z", C.boot);
      F.s("M2,-1 l0,-7 l8,0 q4,2 4,7 z", C.boot);
    }
    F.next();
    // tunic
    F.s(`M-8,${-70 + k} Q0,${-74 + k} 9,${-70 + k} L12,${-29 + k} Q1,${-26 + k} -10,${-29 + k} Z`, C.tunic);
    // cloak, faded red, patched, swinging behind
    F.s(`M-9,${-73 + k} Q0,${-78 + k} 8,${-72 + k} L6,${-60 + k} Q-2,${-52 + k} -4,${-28 + k} L${-20 - 3 * wind},${-24 + k} Q${-17 - 2 * wind},${-50 + k} -9,${-73 + k} Z`, C.cloak);
    F.s(`M-15,${-44 + k} l7,-1 l1,7 l-7,1 z`, C.patch, { w: 0.8 });
    F.l(`M-15,${-44 + k} l7,-1 l1,7 l-7,1 z`, 0.5);
    F.s(`M-3,${-60 + k} l5,0 l0,5 l-5,0 z`, C.patch, { w: 0.8 });
    F.h(`M${-20 - 3 * wind},${-24 + k} Q-14,${-40 + k} -12,${-30 + k} L-4,${-28 + k} Z`);
    F.next();
    // arms
    if (pose === "wave") {
      F.s(`M5,${-68 + k} Q14,${-80 + k} 18,${-96 + k} L23,${-94 + k} Q19,${-76 + k} 10,${-63 + k} Z`, C.tunic);
      F.s(`M18,${-96 + k} a4,4 0 1 1 6,2 z`, C.skin);
    } else if (pose === "taste" || pose === "wink") {
      F.s(`M5,${-66 + k} Q16,${-62 + k} 15,${-76 + k} L20,${-78 + k} Q22,${-58 + k} 6,${-58 + k} Z`, C.tunic);
      F.s(`M15,${-77 + k} a3.5,3.5 0 1 1 6,0 z`, C.skin);
      if (pose === "taste") { // wooden spoon to her lips
        F.s(`M19,${-79 + k} L30,${-60 + k} L32,${-61 + k} L21,${-80 + k} Z`, C.ochre);
        F.s(`M11,${-83 + k} q4,-4 9,0 q-4,4 -9,0z`, C.ochre);
      }
    } else if (pose === "kneel") {
      F.s(`M6,${-66 + k} Q18,${-56 + k} 24,${-48 + k} L21,${-44 + k} Q12,${-50 + k} 3,${-58 + k} Z`, C.tunic);
      F.s(`M22,${-48 + k} a3.5,3.5 0 1 1 4,4 z`, C.skin);
    } else if (pose === "walk") {
      F.s(`M5,${-68 + k} Q14,${-56 + k} 17,${-44 + k} L12,${-43 + k} Q8,${-54 + k} 1,${-62 + k} Z`, C.tunic);
      F.s(`M12,${-44 + k} a3.5,3.5 0 1 0 5,-1 z`, C.skin);
      F.l(`M0,${-70 + k} L-20,${-44 + k}`, 1.6); // pot strap
    } else {
      F.s(`M5,${-68 + k} Q11,${-52 + k} 10,${-42 + k} L6,${-42 + k} Q5,${-52 + k} 1,${-62 + k} Z`, C.tunic);
      F.s(`M6,${-43 + k} a3,3 0 1 0 5,0 z`, C.skin);
    }
    F.next();
    // head and neck
    F.s(`M-2,${-75 + k} l4,0 l0,4 l-4,0z`, C.skin, { w: 0.8 }); F.next();
    F.s(`M2,${-92 + k} a9.5,10 0 1 1 -0.1,0 z`, C.skin);
    // hair on top: fringe and the front locks that fall past her shoulder
    F.s(`M-7,${-86 + k} C-6,${-96 + k} 6,${-98 + k} 11,${-89 + k} C7,${-91 + k} 3,${-90 + k} 1,${-87 + k} C-2,${-90 + k} -4,${-88 + k} -7,${-86 + k} Z`, C.hair);
    F.s(`M-7,${-86 + k} C-11,${-80 + k} -8,${-74 + k} -11,${-66 + k} C-8,${-64 + k} -5,${-70 + k} -5,${-76 + k} Z`, C.hair);
    // face: dot eyes, tiny smile, rosy cheek
    if (pose === "taste" || pose === "wink") {
      F.l(`M5,${-84 + k} q2,1.5 4,0`, 1); // closed eye
      F.dot(-0.5, -84 + k);
    } else {
      F.dot(6, -84 + k).dot(0.5, -84 + k);
    }
    F.l(pose === "taste" ? `M3,${-79.5 + k} a1.4,1.4 0 1 0 0.1,0` : `M1.5,${-79.5 + k} q2.5,2.4 5.5,0`, 1);
    F.cheek(8.5, -80.5 + k, 2.2);
    return F;
  }

  // BAKER (~72 tall). Short and round, flour-dusted white apron, crossed arms.
  // mood: grumpy | happy. loaf: carries a long loaf under his arm.
  function baker(o = {}) {
    const F = fig();
    const happy = o.mood === "happy";
    F.s("M-12,-2 l0,-12 l9,0 l0,12z", C.brownDk).s("M3,-2 l0,-12 l9,0 l0,12z", C.brownDk);
    F.s("M-15,0 q0,-5 6,-5 l6,0 l0,5z", C.boot).s("M3,0 l0,-5 l6,0 q6,0 6,5z", C.boot);
    F.next();
    F.s("M-22,-42 C-26,-28 -24,-14 -14,-12 L14,-12 C24,-14 26,-28 22,-42 C14,-52 -14,-52 -22,-42 Z", C.bakerShirt);
    F.s("M-14,-44 L14,-44 L18,-13 L-18,-13 Z", C.apronW);
    F.f("M-8,-30 a1.2,1.2 0 1 0 0.1,0 M6,-24 a1,1 0 1 0 0.1,0 M-2,-20 a1.3,1.3 0 1 0 0.1,0 M9,-36 a1,1 0 1 0 0.1,0", "#e8e0cc", 1);
    F.next();
    if (o.loaf) {
      F.s("M-30,-30 C-28,-36 26,-40 30,-34 C32,-30 -26,-24 -30,-30 Z", C.loaf);
      F.l("M-18,-32 l4,-3 M-6,-33 l4,-3 M6,-34 l4,-3 M17,-35 l4,-3", 0.9);
      F.s("M10,-42 Q22,-38 20,-28 L14,-28 Q14,-36 6,-38 Z", C.bakerShirt);
    } else {
      // crossed arms
      F.s("M-21,-40 Q-6,-30 14,-34 L15,-28 Q-6,-22 -20,-30 Z", C.bakerShirt);
      F.s("M21,-40 Q6,-30 -14,-34 L-15,-28 Q6,-22 20,-30 Z", C.bakerShirt);
      F.s("M-17,-34 a3,3 0 1 0 1,5z", C.skin).s("M17,-34 a3,3 0 1 1 -1,5z", C.skin);
    }
    F.next();
    F.s("M0,-66 a12,11 0 1 1 -0.1,0 z", C.skin);
    F.s("M-6,-63 q-3,-6 2,-8 q1,3 -2,8z", C.brownDk, { w: 0.8 });
    F.s("M-4,-49 q4,2 8,0 q-1,3 -4,3 q-3,0 -4,-3z", C.brownDk, { w: 0.6 }); // mustache
    F.dot(-4, -56).dot(5, -56);
    if (happy) F.l("M-3,-47 q3,3 7,0", 1);
    else { F.l("M-7,-60 l5,2 M8,-60 l-5,2", 1).l("M-2,-46 q2,-1.5 4,0", 1); }
    F.cheek(-8, -51).cheek(9, -51);
    return F;
  }

  // GRANDMA (~58 tall). Tiny and bent, dusty blue shawl, squinting, walking stick.
  function grandma(o = {}) {
    const F = fig();
    F.s("M18,-1 L24,-46 L27,-46 L21,-1 Z", C.bark);
    F.s("M22,-48 q4,-5 7,0", C.bark);
    F.next();
    F.s("M-12,-1 C-14,-14 -12,-26 -6,-34 L10,-30 C14,-20 14,-10 12,-1 Z", C.grDress);
    F.s("M-6,0 q0,-4 5,-4 l3,4z", C.boot).s("M4,0 l0,-4 l4,0 q4,1 4,4z", C.boot);
    F.next();
    F.s("M-12,-38 C-6,-46 10,-44 16,-34 C14,-24 6,-18 -8,-20 C-14,-26 -15,-32 -12,-38 Z", C.shawl);
    F.l("M-4,-22 l-2,6 M0,-21 l-1,6 M4,-21 l0,6", 0.8);
    F.s("M14,-30 Q20,-34 22,-40 L25,-38 Q22,-30 16,-25 Z", C.shawl);
    F.s("M21,-41 a3,3 0 1 1 4,3z", C.skin);
    F.next();
    F.s("M8,-48 a9,9 0 1 1 -0.1,0 z", C.skin);
    F.s("M-2,-50 C-2,-58 10,-62 15,-55 C10,-57 2,-56 -2,-50 Z", C.grHair);
    F.s("M-4,-54 a4,4 0 1 1 1,6 z", C.grHair); // bun
    F.l("M7,-50 l3,0 M12,-50 l3,0", 1); // squint
    F.l("M9,-44 q2,1 4,0", 1);
    F.cheek(15, -46, 2);
    return F;
  }

  // FISHERMAN (~96 tall). Wiry and weathered, mustard shirt, rolled-up trousers,
  // fishing net over the shoulder and a bucket.
  function fisherman(o = {}) {
    const F = fig();
    const tip = o.pose === "tip";
    // net behind
    F.s("M-6,-74 C-22,-70 -26,-46 -20,-28 L-10,-30 C-14,-46 -10,-62 -2,-70 Z", C.net, { hatch: "xhatch" });
    F.next();
    F.s("M-6,-40 L-7,-14 L-2,-14 L0,-40 Z", C.trousers).s("M2,-40 L4,-14 L9,-14 L7,-40 Z", C.trousers);
    F.s("M-8,-16 l7,0 l0,3 l-7,0z", C.trousers).s("M3,-16 l7,0 l0,3 l-7,0z", C.trousers); // rolled cuffs
    F.s("M-6,-13 L-6,-3 L-3,-3 L-3,-13 Z", C.skin).s("M5,-13 L5,-3 L8,-3 L8,-13 Z", C.skin);
    F.s("M-10,0 q0,-4 5,-4 l3,0 0,4z", C.skin).s("M4,0 l0,-4 l4,0 q5,1 5,4z", C.skin); // bare feet
    F.next();
    F.s("M-8,-72 Q0,-76 9,-72 L10,-40 L-8,-40 Z", C.mustard);
    F.h("M-8,-48 L10,-48 L10,-40 L-8,-40 Z");
    F.next();
    if (tip) {
      F.s("M6,-68 Q18,-66 24,-60 L22,-56 Q16,-60 5,-60 Z", C.mustard);
      F.s("M20,-66 L40,-58 L36,-44 L18,-52 Z", C.bucket);
      F.s("M36,-50 q8,0 12,8 q-6,0 -12,-4z", C.water, { w: 0.8 });
      F.s("M44,-40 q4,-3 8,0 q-4,3 -8,0z M46,-40 l-2,-2 l0,4z", C.ochre, { w: 0.8 }); // a little fish
    } else {
      F.s("M7,-70 Q13,-58 13,-46 L9,-46 Q9,-56 4,-64 Z", C.mustard);
      F.s("M9,-47 a3,3 0 1 0 4,0z", C.skin);
      F.s("M4,-40 L20,-40 L18,-24 L6,-24 Z", C.bucket);
      F.l("M4,-40 Q12,-50 20,-40", 1);
    }
    F.next();
    F.s("M-1,-78 l4,0 l0,4 l-4,0z", C.skin, { w: 0.8 }); F.next();
    F.s("M2,-96 a8,10 0 1 1 -0.1,0 z", C.skin);
    F.s("M-6,-90 q8,-12 16,-2 q-8,-4 -16,2z", "#8a8277", { w: 0.8 });
    F.f("M-2,-80 q5,4 10,0 l-1,4 q-4,2 -8,0z", "#9a9187", 0.8); // stubble
    F.dot(0, -88).dot(5.5, -88);
    F.l("M-4,-91 l3,-1 M4,-92 l3,1", 0.8).l("M1,-83 q2,1.5 4,0", 0.9);
    F.cheek(8, -84, 1.8);
    return F;
  }

  // BUTCHER (~116 tall). Tall and burly, brown apron, big friendly grin,
  // a string of sausages over his shoulder.
  function butcher(o = {}) {
    const F = fig();
    const swing = o.pose === "swing";
    F.s("M-14,-44 L-14,-6 L-4,-6 L-2,-44 Z", C.brownDk).s("M3,-44 L5,-6 L15,-6 L14,-44 Z", C.brownDk);
    F.s("M-18,0 q0,-6 6,-6 l8,0 0,6z", C.boot).s("M4,0 l0,-6 l9,0 q7,1 7,6z", C.boot);
    F.next();
    F.s("M-22,-90 Q0,-98 22,-90 L22,-44 L-22,-44 Z", C.bShirt);
    F.s("M-15,-80 L15,-80 L18,-38 L-18,-38 Z", C.bApron);
    F.l("M-15,-80 L-20,-90 M15,-80 L20,-90", 1);
    F.next();
    if (swing) {
      F.s("M18,-88 Q34,-90 42,-104 L46,-100 Q38,-82 20,-78 Z", C.bShirt);
      const ss = [[44, -100], [52, -96], [58, -88], [62, -78], [64, -68]];
      ss.forEach(([x, y], i) => F.s(`M${x - 5},${y} a5,4 ${20 + i * 15} 1 1 10,0 a5,4 ${20 + i * 15} 1 1 -10,0z`, C.sausage, { w: 0.9 }));
    } else {
      // sausages over the shoulder
      const ss = [[-12, -94], [-4, -97], [4, -98], [12, -96], [20, -92], [26, -84], [28, -75]];
      ss.forEach(([x, y]) => F.s(`M${x - 5},${y} a5,3.6 0 1 1 10,0 a5,3.6 0 1 1 -10,0z`, C.sausage, { w: 0.9 }));
      F.s("M20,-88 Q28,-70 26,-56 L20,-56 Q20,-70 14,-82 Z", C.bShirt);
      F.s("M20,-58 a3.5,3.5 0 1 0 6,0z", C.skin);
    }
    F.s("M-20,-88 Q-28,-70 -26,-56 L-20,-56 Q-20,-70 -14,-82 Z", C.bShirt);
    F.s("M-26,-58 a3.5,3.5 0 1 0 6,0z", C.skin);
    F.next();
    F.s("M-4,-98 l8,0 l0,6 l-8,0z", C.skin, { w: 0.8 }); F.next();
    F.s("M0,-118 a12,12 0 1 1 -0.1,0 z", C.skin);
    F.s("M-11,-110 q4,-12 14,-10 q8,2 9,9 q-6,-6 -12,-5 q-6,0 -11,6z", C.brownDk, { w: 0.8 });
    F.dot(-4, -107).dot(5, -107);
    F.s("M-6,-100 q6,7 12,0 z", "#fff", { w: 1 }); // big grin
    F.cheek(-9, -101).cheek(10, -101);
    return F;
  }

  // MAGICIAN (~112 tall incl. hat). Lanky, slightly bent pointy hat, faded
  // purple cape. pose: stand | pull (pulls a mushroom from his hat) | squint.
  // hat: "on" | "off" (tipped off in shock; draw tippedHat() separately)
  function magician(o = {}) {
    const F = fig();
    const pose = o.pose || "stand";
    F.s("M-3,-46 L-5,-6 L-1,-6 L1,-46 Z", C.purpleDk).s("M3,-46 L5,-6 L9,-6 L7,-46 Z", C.purpleDk);
    F.s("M-9,0 q0,-6 5,-6 l3,0 0,6z", C.boot).s("M4,0 l0,-6 l4,0 q6,1 6,6z", C.boot);
    F.next();
    F.s("M-7,-80 Q0,-84 8,-80 L18,-30 Q2,-26 -14,-30 Z", C.purple);
    F.l("M2,-78 L3,-30", 0.7);
    F.next();
    if (pose === "pull") {
      // hat held out in front, upside down, with a mushroom popping out
      F.s("M10,-74 Q20,-70 24,-62 L21,-59 Q16,-66 7,-68 Z", C.purple);
      F.s("M22,-62 L38,-62 L34,-44 L26,-44 Z", C.purpleDk);
      F.s("M20,-62 q10,-4 20,0 q-10,3 -20,0z", C.purple);
      F.s("M27,-72 q3,-1 6,0 l0,8 l-6,0z", "#f1e6cf", { w: 0.8 });
      F.s("M22,-72 q8,-12 16,0 z", C.terra, { w: 0.9 });
      F.raw(`<g fill="${C.paper}"><circle cx="27" cy="-75" r="1.4"/><circle cx="32" cy="-77" r="1.2"/></g>`);
      F.l("M40,-76 l5,-4 M42,-70 l6,-1 M38,-82 l2,-6", 0.8); // flourish
    } else {
      F.s("M7,-78 Q14,-62 12,-48 L8,-48 Q9,-62 3,-72 Z", C.purple);
      F.s("M8,-49 a3,3 0 1 0 4,0z", C.skin);
    }
    F.next();
    F.s("M-1,-88 l4,0 l0,5 l-4,0z", C.skin, { w: 0.8 }); F.next();
    F.s("M1,-100 a7.5,9 0 1 1 -0.1,0 z", C.skin);
    F.f("M-5,-84 q6,8 12,0 l-1,4 q-5,5 -10,0z", "#d8d2c4", 0.9);
    F.l("M-4,-84 q6,8 12,0", 0.8); // small pointed beard line
    if (pose === "squint") { F.l("M-2,-93 l3,0 M4,-93 l3,0", 1); F.l("M-3,-97 l4,1 M4,-96 l4,-1", 0.8); }
    else F.dot(-1, -93).dot(5, -93);
    F.l(pose === "squint" ? "M1,-88 l4,-0.5" : "M0.5,-88.5 q2.5,2 5,0", 0.9);
    F.cheek(7.5, -89, 1.8);
    if (o.hat !== "off" && pose !== "pull") F.next(), hatShape(F, 0, -97, 0);
    return F;
  }
  function hatShape(F, x, y, rot) {
    // a pointy hat whose tip bends over
    const d = `M${x - 13},${y} Q${x},${y - 4} ${x + 13},${y} L${x + 4},${y - 24} Q${x + 6},${y - 34} ${x + 16},${y - 30} Q${x + 4},${y - 40} ${x - 2},${y - 26} Z`;
    F.s(rot ? d : d, C.purple);
    F.s(`M${x - 16},${y + 1} Q${x},${y - 5} ${x + 16},${y + 1} Q${x},${y + 4} ${x - 16},${y + 1}Z`, C.purpleDk);
  }
  function tippedHat(x, y, rot, s = 1) {
    const F = fig(); hatShape(F, 0, 0, 0);
    return `<g transform="translate(${x} ${y}) rotate(${rot})">${F.render(0, 0, s)}</g>`;
  }

  // FARMER 1 (~106 tall). Tall and thin, green vest, straw in mouth,
  // basket of vegetables.
  function farmer1(o = {}) {
    const F = fig();
    F.s("M-4,-50 L-6,-6 L-1,-6 L0,-50 Z", C.f1Pants).s("M2,-50 L4,-6 L9,-6 L6,-50 Z", C.f1Pants);
    F.s("M-11,0 q0,-6 6,-6 l4,0 0,6z", C.boot).s("M3,0 l0,-6 l5,0 q6,1 6,6z", C.boot);
    F.next();
    F.s("M-7,-84 Q0,-88 8,-84 L9,-48 L-7,-48 Z", C.f1Shirt);
    F.s("M-7,-82 L-2,-82 L1,-50 L-7,-50 Z M8,-82 L4,-82 L3,-50 L9,-50 Z", C.vest);
    F.next();
    F.s("M7,-82 Q14,-70 14,-58 L10,-58 Q10,-68 4,-76 Z", C.f1Shirt);
    F.s("M10,-59 a3,3 0 1 0 4,0z", C.skin);
    // basket of vegetables
    F.s("M2,-60 q2,-12 10,-12 q8,0 10,12", C.f2Dress, { under: false });
    F.s("M0,-60 L24,-60 L21,-46 L3,-46 Z", C.ochre, { hatch: "hatch" });
    F.next();
    F.s("M3,-62 a4,4 0 1 1 8,0z", C.terra, { w: 0.8 });
    F.s("M11,-63 a4,5 0 1 1 7,0z", C.grassDk, { w: 0.8 });
    F.s("M16,-61 l6,-8 l2,1 l-5,8z", C.ochre, { w: 0.8 });
    F.next();
    F.s("M-1,-90 l4,0 l0,6 l-4,0z", C.skin, { w: 0.8 }); F.next();
    F.s("M1,-104 a8,10 0 1 1 -0.1,0 z", C.skin);
    F.s("M-7,-98 q4,-12 12,-8 q6,2 5,8 q-4,-5 -9,-4 q-4,0 -8,4z", C.ochre, { w: 0.8 });
    F.dot(-1, -96).dot(5, -96);
    F.l("M1,-91 q2,1 4,0", 0.9);
    F.s("M5,-91 L17,-95 L17.5,-94 L5.5,-90 Z", C.straw, { w: 0.7 });
    F.cheek(7.5, -92, 1.8);
    return F;
  }

  // FARMER 2 (~76 tall). Short and sturdy, olive green kerchief, goat on a rope.
  function farmer2(o = {}) {
    const F = fig();
    F.s("M-6,-24 L-6,-6 L-1,-6 L0,-24 Z", C.brownDk).s("M3,-24 L4,-6 L9,-6 L8,-24 Z", C.brownDk);
    F.s("M-10,0 q0,-6 5,-6 l4,0 0,6z", C.boot).s("M3,0 l0,-6 l5,0 q6,1 6,6z", C.boot);
    F.next();
    F.s("M-12,-52 Q0,-58 14,-52 L17,-20 Q2,-16 -15,-20 Z", C.f2Dress);
    F.next();
    F.s("M12,-50 Q22,-42 24,-34 L20,-32 Q16,-40 8,-44 Z", C.f2Dress);
    F.s("M20,-35 a3,3 0 1 0 5,1z", C.skin);
    F.l(o.rope === false ? "" : "M24,-33 Q36,-20 48,-24", 1);
    F.s("M-12,-50 Q-18,-40 -16,-30 L-12,-30 Q-12,-40 -8,-46 Z", C.f2Dress);
    F.next();
    F.s("M-2,-60 l5,0 l0,6 l-5,0z", C.skin, { w: 0.8 }); F.next();
    F.s("M1,-74 a10,10 0 1 1 -0.1,0 z", C.skin);
    F.s("M-10,-70 Q-8,-86 2,-86 Q12,-86 12,-70 Q2,-76 -10,-70 Z", C.kerchief);
    F.s("M-10,-70 l-6,4 l4,-8z", C.kerchief, { w: 0.8 });
    F.dot(-1, -66).dot(5, -66);
    F.l("M0,-61 q2.5,2 5,0", 0.9);
    F.cheek(-4, -62).cheek(8, -62);
    return F;
  }

  // GOAT (~34 tall). Farmer 2's goat. pose: stand | sneak (head down to a bowl)
  function goat(o = {}) {
    const F = fig();
    const sneak = o.pose === "sneak";
    F.s("M-14,-2 l0,-12 l3,0 l0,12z M-6,-2 l0,-12 l3,0 l0,12z M8,-2 l0,-12 l3,0 l0,12z M14,-2 l0,-12 l3,0 l0,12z", C.goatDk);
    F.next();
    F.s("M-18,-24 Q0,-32 18,-24 Q22,-14 16,-11 L-16,-11 Q-22,-14 -18,-24 Z", C.goat);
    F.l("M-19,-22 q-6,-2 -6,-8", 1); // tail
    F.next();
    const hx = sneak ? 26 : 20, hy = sneak ? -10 : -32;
    F.s(`M14,-22 L${hx},${hy + 4} L${hx + 4},${hy + 8} L18,-16 Z`, C.goat);
    F.s(`M${hx - 2},${hy} q8,-4 12,4 q2,6 -4,8 q-8,0 -8,-12z`, C.goat);
    F.l(`M${hx},${hy} q-2,-6 -6,-7 M${hx + 4},${hy - 1} q0,-6 -3,-8`, 1.1); // horns
    F.s(`M${hx + 6},${hy + 10} l2,5 l-3,0z`, C.goatDk, { w: 0.6 }); // beard
    F.dot(hx + 5, hy + 3, 1);
    return F;
  }

  // VILLAGE KIDS (~50 tall). Barefoot, simple coloured shirts, peek and point.
  function kid(o = {}) {
    const F = fig();
    const shirt = o.color || C.kid1;
    F.s("M-5,-20 L-6,-4 L-2,-4 L-1,-20 Z", C.brownDk).s("M1,-20 L3,-4 L7,-4 L5,-20 Z", C.brownDk);
    F.s("M-9,0 q0,-4 4,-4 l3,0 0,4z", C.skin).s("M3,0 l0,-4 l3,0 q4,1 4,4z", C.skin);
    F.next();
    F.s("M-7,-38 Q0,-41 8,-38 L9,-19 L-8,-19 Z", shirt);
    F.next();
    if (o.pose === "point") {
      F.s("M6,-36 L22,-44 L23,-40 L8,-31 Z", shirt);
      F.s("M22,-44 l6,-2 l0,2 l-5,2z", C.skin, { w: 0.8 });
    } else {
      F.s("M6,-36 Q11,-28 10,-22 L7,-22 Q7,-28 3,-32 Z", shirt);
    }
    F.next();
    F.s("M1,-52 a8,8 0 1 1 -0.1,0 z", C.skin);
    F.s(o.hair === "tuft" ? "M-6,-48 q2,-8 8,-8 q6,0 7,6 q-4,-3 -8,-2 l1,-3 q-3,2 -8,7z" : "M-7,-46 q0,-10 8,-10 q8,0 8,9 q-3,-4 -8,-4 q-4,0 -8,5z", o.hairColor || C.brownDk, { w: 0.8 });
    F.dot(-1, -45).dot(4, -45);
    F.l("M0,-40.5 q2,1.5 4,0", 0.9);
    F.cheek(6.5, -41.5, 1.7);
    return F;
  }

  const CAST = { stranger, baker, grandma, fisherman, butcher, magician, farmer1, farmer2, goat, kid };

  // ------------------------------------------------------------ props & setting
  function oliveTree(x, y, s = 1) {
    const F = fig();
    F.s("M-6,0 C-4,-14 -10,-22 -4,-34 L2,-34 C0,-24 6,-14 6,0 Z", C.bark, { hatch: "hatch" });
    F.l("M-2,-30 C-8,-36 -12,-38 -16,-44 M1,-30 C6,-38 12,-40 14,-46", 1.2);
    F.next();
    F.s("M-30,-44 C-34,-58 -20,-70 -6,-64 C2,-76 22,-72 24,-58 C36,-56 34,-40 22,-38 C16,-30 -2,-32 -8,-36 C-20,-30 -34,-34 -30,-44 Z", C.olive);
    F.f("M-20,-52 a6,4 0 1 0 12,0 a6,4 0 1 0 -12,0 M6,-58 a6,4 0 1 0 12,0 a6,4 0 1 0 -12,0", C.paper, 0.5);
    F.f("M-24,-42 C-10,-36 10,-36 26,-42 L22,-38 C10,-32 -10,-32 -24,-40Z", C.oliveDk, 0.7);
    return F.render(x, y, s);
  }
  // crooked stone house. win: array of {x,y,w,h,open,glow,shutter}
  function house(x, y, w, h, o = {}) {
    const F = fig();
    const lean = o.lean || 0;
    const wall = o.wall || C.wall;
    if (o.chimney !== false) {
      const cx = o.chimneyX ?? w * 0.68;
      F.s(`M${cx},${-h - 6} L${cx},${-h - 26} L${cx + 10},${-h - 26} L${cx + 10},${-h - 2} Z`, C.wall2);
    }
    F.next();
    F.s(`M0,0 L${lean},${-h} L${w + lean},${-h + (o.tilt || 0)} L${w},0 Z`, wall);
    // stones in the wall
    for (let i = 0; i < (o.stones ?? 5); i++) {
      const sx = (i * 37 + 11) % Math.max(10, w - 14) + 4, sy = -((i * 23 + 9) % Math.max(10, h - 14)) - 6;
      F.l(`M${sx},${sy} q4,-3 9,0 q-4,3 -9,0`, 0.7);
    }
    F.h(`M${w - 10},0 L${w - 10 + lean * 0.3},${-h} L${w + lean},${-h} L${w},0 Z`);
    F.next();
    // roof
    const ov = 6;
    F.s(`M${-ov + lean},${-h + 2} L${w / 2 + lean},${-h - (o.roofH || h * 0.4)} L${w + ov + lean},${-h + 2 + (o.tilt || 0)} Z`, o.roof || C.roof);
    F.l(`M${w * 0.2 + lean},${-h - 4} l8,-5 M${w * 0.55 + lean},${-h - 10} l8,6 M${w * 0.75 + lean},${-h - 4} l6,-4`, 0.7);
    // door
    if (o.door) {
      const d = o.door;
      F.s(`M${d.x},0 L${d.x},${-d.h + 6} Q${d.x + d.w / 2},${-d.h - 3} ${d.x + d.w},${-d.h + 6} L${d.x + d.w},0 Z`, d.open ? "#4a3a33" : C.brown, d.open ? {} : { hatch: "hatch" });
    }
    (o.win || []).forEach((wn) => {
      F.s(`M${wn.x},${wn.y} l${wn.w},0 l0,${wn.h} l${-wn.w},0 z`, wn.glow ? C.glow : "#5b4e4a");
      if (wn.shutter !== false) {
        const sc = wn.shutterColor || C.shutterG;
        if (wn.open) {
          F.s(`M${wn.x},${wn.y} l-7,-2 l0,${wn.h + 3} l7,-1 z`, sc).s(`M${wn.x + wn.w},${wn.y} l7,-2 l0,${wn.h + 3} l-7,-1 z`, sc);
        } else if (wn.ajar) {
          F.s(`M${wn.x},${wn.y} l${wn.w * 0.5},0 l0,${wn.h} l${-wn.w * 0.5},0 z`, sc).s(`M${wn.x + wn.w},${wn.y} l-3,1 l0,${wn.h - 2} l3,1 z`, sc);
        }
      }
    });
    return F.render(x, y, 1);
  }
  function smoke(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${INK}" stroke-width="1" opacity="0.55" stroke-linecap="round">
<path d="M0,0 c-6,-6 6,-10 0,-16 c-6,-6 6,-10 0,-16 c-4,-4 2,-8 6,-8"/><path d="M3,-30 c4,-2 8,0 10,-4" /></g>`;
  }
  function steam(x, y, s = 1) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="#9a8a7a" stroke-width="2" opacity="0.7" stroke-linecap="round">
<path d="M0,0 c-10,-10 10,-16 0,-28 c-8,-10 8,-16 2,-26 c-4,-6 4,-12 10,-10 c6,2 4,10 -2,8"/>
<path d="M16,-4 c8,-10 -8,-16 2,-26 c6,-8 -6,-14 2,-22 c4,-4 10,-2 8,4"/>
<path d="M-16,-4 c-6,-8 8,-14 -2,-22 c-6,-6 4,-12 -4,-18 c-4,-2 -8,2 -5,5"/></g>`;
  }
  // big iron pot. fill: water|soup|empty; for scenes at the fire
  function pot(x, y, s = 1, o = {}) {
    const F = fig();
    F.s("M-34,-30 C-40,-6 -26,8 0,8 C26,8 40,-6 34,-30 Z", C.iron, { hatch: "hatch" });
    F.s("M-38,-24 q-8,0 -8,6 q0,4 6,4 M38,-24 q8,0 8,6 q0,4 -6,4", C.iron, { under: false });
    F.l("M-22,-16 l5,3 M18,-6 l2,5", 0.9); // dents
    F.f("M-26,-24 q-4,16 6,26 l4,-2 q-8,-10 -4,-24z", C.ironHi, 0.6);
    F.next();
    const inside = o.fill === "soup" ? C.soup : o.fill === "empty" ? "#3e3c42" : C.water;
    F.s("M-36,-30 Q0,-42 36,-30 Q0,-20 -36,-30 Z", inside);
    F.s("M-38,-30 Q0,-44 38,-30 Q0,-40 -38,-30Z", C.ironHi, { w: 1 });
    if (o.fill === "soup") {
      F.f("M-18,-31 a4,2 0 1 0 8,0 a4,2 0 1 0 -8,0 M8,-29 a4,2 0 1 0 8,0 a4,2 0 1 0 -8,0", C.grassDk, 0.9);
      F.f("M-4,-33 a3,2 0 1 0 6,0 a3,2 0 1 0 -6,0", C.terra, 0.9);
    }
    if (o.bubbles) {
      F.raw(`<g fill="none" stroke="${INK}" stroke-width="0.8"><circle cx="-12" cy="-33" r="2.4"/><circle cx="6" cy="-31" r="1.8"/><circle cx="18" cy="-33" r="2.6"/><circle cx="-2" cy="-36" r="1.4"/></g>`);
    }
    return F.render(x, y, s);
  }
  function fire(x, y, s = 1) {
    const F = fig();
    F.s("M-26,2 L20,-6 L22,-1 L-24,7 Z", C.brown, { hatch: "hatch" });
    F.s("M-20,-6 L24,3 L22,8 L-22,-1 Z", C.bark, { hatch: "hatch" });
    F.next();
    F.s("M-18,-2 C-22,-16 -10,-24 -8,-36 C-2,-28 2,-34 4,-44 C10,-32 18,-26 18,-2 Z", C.fire);
    F.f("M-8,-2 C-10,-12 -2,-18 0,-26 C4,-18 10,-14 8,-2 Z", C.fire2, 1);
    return F.render(x, y, s);
  }
  function stoneProp(x, y, s = 1) {
    const F = fig();
    F.s("M-12,0 C-15,-7 -9,-13 -1,-13 C8,-14 14,-8 12,-2 C10,2 -9,3 -12,0 Z", C.stone);
    F.f("M-7,-9 q4,-3 8,-1 q-4,1 -8,1z", C.paper, 0.8);
    F.h("M2,-1 C8,-2 11,-4 12,-2 C10,2 0,2 2,-1Z");
    return F.render(x, y, s);
  }
  function bowl(x, y, s = 1, color = C.terra) {
    const F = fig();
    F.s("M-10,-6 Q0,6 10,-6 Z", color);
    F.s("M-10,-6 Q0,-9 10,-6 Q0,-3 -10,-6Z", C.soup, { w: 0.8 });
    return F.render(x, y, s);
  }
  function bottle(x, y, s = 1) {
    const F = fig();
    F.s("M-7,0 L-7,-26 Q-7,-32 -3,-34 L-3,-44 L3,-44 L3,-34 Q7,-32 7,-26 L7,0 Z", C.bottle);
    F.f("M-5,-28 L-5,-4 L-3,-4 L-3,-28Z", C.paper, 0.8);
    F.s("M-3.5,-48 l7,0 l0,4 l-7,0z", C.brown, { w: 0.8 });
    F.s("M-6,-20 l12,0 l0,9 l-12,0z", C.cloth, { w: 0.8 });
    return F.render(x, y, s);
  }
  function oliveSprig(x, y, s = 1, rot = 0) {
    const F = fig();
    F.l("M0,0 C10,-4 22,-6 34,-4", 1.1);
    [[6, -2, -30], [12, -4, 30], [18, -5, -30], [24, -5, 30], [30, -4, -20]].forEach(([lx, ly, r]) =>
      F.s(`M${lx},${ly} q5,${r > 0 ? 6 : -6} 11,${r > 0 ? 4 : -4} q-6,${r > 0 ? -1 : 1} -11,${r > 0 ? -4 : 4}z`, C.olive, { w: 0.7 }));
    F.s("M14,1 a3,4 0 1 0 0.1,0z M24,0 a3,4 0 1 0 0.1,0z", C.oliveDk, { w: 0.7 });
    return `<g transform="translate(${x} ${y}) rotate(${rot})">${F.render(0, 0, s)}</g>`;
  }
  function cobbles(points) {
    return `<g fill="none" stroke="${INK}" stroke-width="0.7" opacity="0.55">${points
      .map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}"/>`).join("")}</g>`;
  }
  function eyes(x, y) { // curious eyes peeking through a shutter gap
    return `<g fill="${INK}"><ellipse cx="${x}" cy="${y}" rx="1.3" ry="1.7"/><ellipse cx="${x + 4}" cy="${y}" rx="1.3" ry="1.7"/></g>`;
  }
  // put a figure behind a window/door opening: clip it to a rect
  let CLIP = 0;
  function peek(figSvg, x, y, w, h) {
    const id = `c${FID}_${CLIP++}`;
    return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">${figSvg}</g>`;
  }
  function paperGrain() {
    return `<rect x="0" y="0" width="400" height="300" filter="url(#grain${FID})" opacity="0.9"/>`;
  }
  function wrap(inner, bg = C.paper) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600">${defs(FID)}<rect width="400" height="300" fill="${bg}"/>${inner}${paperGrain()}</svg>`;
  }
  // washes for big areas (sky, hills) drawn loosely without outline
  function washArea(d, color, op = 0.85) {
    return `<path d="${d}" fill="${color}" opacity="${op}" filter="url(#bigwash${FID})"/>`;
  }
  function inkLine(d, w = 1.2, op = 1) {
    return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" opacity="${op}" stroke-linecap="round" filter="url(#ink${FID})"/>`;
  }

  // ------------------------------------------------------------ lettering
  // Sound words drawn into the art. colour + slight tilt, bouncy font.
  function L(text, x, y, o = {}) {
    const size = o.size || 22, rot = o.rot || 0, col = o.color || C.terra;
    const fam = o.hand ? "'Gochi Hand', 'Comic Sans MS', cursive" : "'Chewy', 'Comic Sans MS', cursive";
    const t = String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<text x="${x}" y="${y}" transform="rotate(${rot} ${x} ${y})" font-family="${fam}" font-size="${size}" fill="${col}" stroke="${INK}" stroke-width="${o.hand ? 0 : 1.1}" paint-order="stroke" text-anchor="${o.anchor || "middle"}" letter-spacing="${o.ls || 0.5}">${t}</text>`;
  }
  function bubble(x, y, w, h, tailX, tailY, text, o = {}) {
    const mx = x + w * 0.3;
    const ty = tailY < y ? y : y + h;
    return `<g><path d="M${mx - 8},${ty} L${tailX},${tailY} L${mx + 8},${ty} Z" fill="#fffdf6" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>` +
      `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fffdf6" stroke="${INK}" stroke-width="1.3"/>` +
      `<path d="M${mx - 7},${ty} L${mx + 7},${ty}" stroke="#fffdf6" stroke-width="2.4"/>` +
      L(text, x + w / 2, y + h / 2 + (o.size || 15) * 0.35, { size: o.size || 15, color: INK, hand: true }) + `</g>`;
  }

  const lettersSvg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" aria-hidden="true">${inner}</svg>`;

  // ------------------------------------------------------------ scenes
  function hillVillage(dusk = true) {
    // far hilltop village silhouette with glowing windows
    let s = "";
    s += washArea("M0,170 C60,120 140,96 220,92 C300,88 360,110 400,130 L400,300 L0,300 Z", dusk ? "#a7b98a" : C.grass, 0.9);
    return s;
  }

  const SCENES = {};

  SCENES.cover = () => {
    FID = "cv"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,190 L0,190 Z", "#8fa4c8", 0.85);
    a += washArea("M0,80 C120,60 280,70 400,90 L400,200 L0,200 Z", C.dusk, 0.8);
    a += washArea("M0,140 C120,120 280,122 400,140 L400,210 L0,210 Z", C.duskHi, 0.9);
    a += `<circle cx="330" cy="58" r="13" fill="#fff4d2" opacity="0.95"/>`;
    a += washArea("M150,150 C200,92 280,74 400,88 L400,300 L120,300 Z", "#9fb67f", 0.95);
    // village on the hilltop
    a += house(250, 98, 34, 30, { roofH: 14, win: [{ x: 8, y: -22, w: 8, h: 9, glow: true, shutter: false }], stones: 2, chimneyX: 22 });
    a += house(282, 92, 28, 36, { roofH: 12, lean: 2, wall: C.wall3, win: [{ x: 9, y: -26, w: 8, h: 9, glow: true, shutter: false }], stones: 2, chimneyX: 6 });
    a += house(308, 98, 40, 26, { roofH: 12, wall: C.wall2, win: [{ x: 6, y: -18, w: 8, h: 8, glow: true, shutter: false }, { x: 24, y: -18, w: 8, h: 8, glow: true, shutter: false }], stones: 2, chimneyX: 30 });
    a += smoke(275, 50, 0.7) + smoke(343, 58, 0.6);
    a += oliveTree(220, 124, 0.7) + oliveTree(372, 116, 0.6);
    a += washArea("M0,215 C80,180 200,160 400,170 L400,300 L0,300 Z", C.grass, 0.95);
    // road up the hill
    a += washArea("M60,300 C120,250 190,200 262,128 L270,130 C220,200 170,250 140,300 Z", C.wall3, 0.95);
    a += inkLine("M60,300 C120,250 190,200 262,128", 1) + inkLine("M140,300 C170,250 220,200 270,130", 1);
    a += cobbles([[100, 284, 5], [118, 288, 4], [126, 270, 4], [140, 262, 4], [150, 246, 3.5], [166, 236, 3.5], [178, 222, 3], [190, 214, 3], [206, 198, 3], [216, 186, 2.6], [230, 170, 2.4]]);
    a += oliveTree(40, 236, 1.1);
    a += `<g opacity="0.7">${washArea("M120,288 q30,-6 52,-2 q-24,8 -52,2z", INK, 0.25)}</g>`;
    a += stranger({ pose: "walk", wind: 1.6 }).render(150, 282, 1.25);
    const letters = lettersSvg("");
    return { art: wrap(a), letters };
  };

  SCENES[1] = () => {
    FID = "p1"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,170 L0,170 Z", "#93a6c9", 0.85);
    a += washArea("M0,90 C120,70 280,80 400,96 L400,190 L0,190 Z", C.dusk, 0.75);
    a += `<circle cx="70" cy="40" r="10" fill="#fff4d2" opacity="0.95"/>`;
    a += washArea("M0,190 C100,150 300,140 400,160 L400,300 L0,300 Z", "#a9bf86", 0.95);
    a += oliveTree(30, 178, 0.8);
    a += house(70, 196, 70, 70, { roofH: 26, lean: 3, win: [{ x: 10, y: -54, w: 14, h: 14, glow: true, ajar: true }, { x: 42, y: -54, w: 14, h: 14, glow: true, open: true, shutterColor: C.shutterB }], door: { x: 24, w: 18, h: 30 }, chimneyX: 48 });
    a += eyes(19, 145 + 2);
    a += house(150, 190, 58, 84, { roofH: 22, lean: -2, wall: C.wall3, tilt: 3, win: [{ x: 8, y: -70, w: 13, h: 14, glow: true, ajar: true }, { x: 34, y: -42, w: 13, h: 14, glow: true, ajar: true, shutterColor: C.shutterB }], chimneyX: 8 });
    a += eyes(161, 129) + eyes(187, 157);
    a += house(312, 188, 72, 62, { roofH: 22, wall: C.wall2, win: [{ x: 12, y: -46, w: 14, h: 14, glow: true, open: true }, { x: 44, y: -46, w: 14, h: 14, glow: true, ajar: true }], door: { x: 28, w: 16, h: 26 }, chimneyX: 50 });
    a += eyes(359, 152);
    a += smoke(124, 80, 0.8) + smoke(162, 80, 0.7) + smoke(367, 98, 0.7);
    a += oliveTree(268, 178, 0.75);
    // cobblestone road
    a += washArea("M120,300 C150,262 200,232 300,200 L330,204 C260,236 230,264 230,300 Z", C.wall3, 0.95);
    a += inkLine("M120,300 C150,262 200,232 300,200", 1) + inkLine("M230,300 C230,264 260,236 330,204", 1);
    a += cobbles([[150, 290, 5], [172, 292, 5], [196, 290, 5], [160, 272, 4.5], [184, 274, 4.5], [208, 272, 4.5], [176, 256, 4], [198, 256, 4], [220, 254, 4], [196, 240, 3.6], [216, 240, 3.6], [236, 238, 3.6], [230, 226, 3.2], [250, 224, 3.2], [266, 214, 3], [286, 210, 2.8]]);
    a += stranger({ pose: "walk", wind: 1.2 }).render(205, 282, 1.15);
    const letters = lettersSvg(
      L("TAP", 168, 296, { size: 15, rot: -10, color: C.honey }) + L("TAP", 196, 300, { size: 13, rot: 6, color: C.honey }) + L("TAP", 226, 297, { size: 15, rot: -4, color: C.honey }) +
      L("CLANG-A-LANG!", 128, 214, { size: 20, rot: -10, color: C.terra })
    );
    return { art: wrap(a), letters };
  };

  SCENES[2] = () => {
    FID = "p2"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,150 L0,150 Z", "#8d9fc4", 0.85);
    a += washArea("M0,60 C140,50 260,60 400,70 L400,160 L0,160 Z", C.dusk, 0.6);
    a += washArea("M0,210 L400,200 L400,300 L0,300Z", C.wall3, 0.95);
    a += cobbles([[30, 280, 6], [60, 286, 6], [96, 282, 6], [130, 288, 6], [300, 286, 6], [340, 282, 6], [372, 288, 6], [50, 256, 5], [86, 260, 5], [330, 258, 5], [366, 262, 5], [20, 232, 4], [380, 236, 4]]);
    // left house with baker in the doorway and grandma at the window
    const bx = 8;
    a += house(bx, 214, 120, 150, { roofH: 30, lean: 2, win: [{ x: 70, y: -128, w: 26, h: 28, glow: true, open: true }, { x: 14, y: -128, w: 24, h: 26, glow: true, ajar: true, shutterColor: C.shutterB }], door: { x: 34, w: 30, h: 64, open: true }, chimneyX: 86 });
    a += peek(baker({ mood: "grumpy" }).render(bx + 50, 216, 0.95), bx + 34, 150, 30, 64);
    a += peek(grandma().render(bx + 76, 132, 0.9, true), bx + 70, 86, 26, 28);
    a += peek(kid({ color: C.kid2 }).render(bx + 18, 130, 0.7), bx + 14, 86, 12, 26);
    // middle house: magician's hat pokes out of a high window, fisherman
    a += house(140, 206, 96, 170, { roofH: 26, lean: -2, wall: C.wall3, tilt: 4, win: [{ x: 34, y: -150, w: 26, h: 26, glow: true, open: true, shutterColor: C.shutterB }, { x: 10, y: -86, w: 28, h: 30, glow: true, open: true }], chimneyX: 12 });
    a += peek(magician().render(140 + 48, 112, 0.7, true), 140 + 34, 0, 26, 82);
    a += peek(fisherman().render(140 + 22, 200, 0.75), 140 + 10, 120, 28, 30);
    // right: butcher filling a whole doorway
    a += house(250, 210, 140, 150, { roofH: 30, wall: C.wall2, win: [{ x: 88, y: -132, w: 26, h: 26, glow: true, ajar: true }], door: { x: 18, w: 40, h: 96, open: true }, chimneyX: 100 });
    a += peek(butcher().render(250 + 38, 212, 0.95), 250 + 18, 110, 40, 100);
    a += peek(farmer2().render(250 + 102, 142, 0.85), 250 + 88, 78, 26, 26);
    a += smoke(352, 26, 0.7) + smoke(158, 2, 0.5);
    // kids peeking from under a cart
    const cart = fig().s("M240,262 L320,262 L316,248 L244,248 Z", C.brown, { hatch: "hatch" }).s("M246,262 a10,10 0 1 0 0.1,0 z", C.bark).s("M300,262 a10,10 0 1 0 0.1,0 z", C.bark);
    a += kid({ color: C.kid1 }).render(262, 296, 0.62) + kid({ color: C.kid3, hair: "tuft", hairColor: C.ochre }).render(292, 296, 0.62, true);
    a += cart.render(0, 0, 1);
    // the stranger kneels by a small fire
    a += fire(214, 286, 0.75);
    a += pot(168, 290, 0.55, { fill: "empty" });
    a += stranger({ pose: "kneel" }).render(130, 292, 0.95);
    const letters = lettersSvg(
      L("CREEEAK", 116, 70, { size: 18, rot: -12, color: C.honey }) +
      L("psst psst", 206, 96, { size: 15, rot: 6, color: C.rose, hand: true }) +
      L("psst!", 330, 60, { size: 14, rot: -6, color: C.rose, hand: true }) +
      L("CRACKLE", 226, 232, { size: 17, rot: -6, color: C.fire }) + L("POP!", 250, 252, { size: 20, rot: 8, color: C.terra })
    );
    return { art: wrap(a), letters };
  };

  SCENES[3] = () => {
    FID = "p3"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,300 L0,300Z", "#e4d3b0", 0.6);
    // window frames around the top with surprised villagers
    const frames = [
      { x: 8, y: 8, w: 76, h: 70, who: baker({ mood: "grumpy" }).render(46, 108, 1.1) },
      { x: 96, y: 4, w: 64, h: 62, who: grandma().render(126, 98, 1.25, true) },
      { x: 172, y: 8, w: 62, h: 66, who: magician({ hat: "off" }).render(204, 146, 1.15) },
      { x: 246, y: 4, w: 66, h: 64, who: butcher().render(280, 146, 0.95) },
      { x: 322, y: 8, w: 70, h: 68, who: fisherman().render(356, 146, 1.15, true) },
    ];
    frames.forEach((fr) => {
      a += `<rect x="${fr.x}" y="${fr.y}" width="${fr.w}" height="${fr.h}" fill="#f3d58c"/>`;
      a += peek(fr.who, fr.x, fr.y, fr.w, fr.h);
      a += house(fr.x - 4, fr.y + fr.h + 4, fr.w + 8, 0, { chimney: false, stones: 0, roofH: 0 }).slice(0, 0);
      a += `<rect x="${fr.x}" y="${fr.y}" width="${fr.w}" height="${fr.h}" fill="none" stroke="${INK}" stroke-width="2.2" filter="url(#ink${FID})"/>`;
      a += `<path d="M${fr.x - 4},${fr.y + fr.h} l${fr.w + 8},0 l0,6 l${-fr.w - 8},0z" fill="${C.wall2}" stroke="${INK}" stroke-width="1.2" filter="url(#ink${FID})"/>`;
    });
    // magician's hat tipped off in shock
    a += tippedHat(222, 102, 28, 1.1);
    // close-up pot, stone dropping, water splashing
    a += washArea("M40,300 C80,240 320,240 360,300 Z", C.fire, 0.35);
    a += pot(200, 290, 2.5, { fill: "water" });
    const splash = fig()
      .s("M170,178 q-14,-20 -6,-34 q6,14 14,30z", C.water, { w: 1 })
      .s("M232,178 q16,-22 8,-36 q-8,14 -14,32z", C.water, { w: 1 })
      .s("M196,170 q-2,-24 6,-30 q4,14 0,30z", C.water, { w: 1 });
    a += splash.render(0, 0, 1);
    a += `<g fill="${C.water}" stroke="${INK}" stroke-width="0.9"><circle cx="150" cy="150" r="3"/><circle cx="254" cy="142" r="3.5"/><circle cx="214" cy="128" r="2.5"/><circle cx="178" cy="132" r="2"/></g>`;
    a += stoneProp(204, 138, 1.6);
    a += inkLine("M204,96 l0,10 M196,100 l3,8 M212,100 l-3,8", 1.1, 0.8);
    const letters = lettersSvg(
      L("SPLOOSH!", 96, 190, { size: 26, rot: -10, color: C.skyDk }) +
      L("PLOP!", 300, 186, { size: 28, rot: 8, color: C.terra }) +
      bubble(252, 96, 142, 38, 286, 78, "Soup? From a STONE?!", { size: 15 })
    );
    return { art: wrap(a), letters };
  };

  SCENES[4] = () => {
    FID = "p4"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,200 L0,200Z", "#9cb0d0", 0.7);
    a += washArea("M0,90 C120,70 280,80 400,96 L400,210 L0,210 Z", C.dusk, 0.55);
    a += house(10, 190, 90, 110, { roofH: 30, win: [{ x: 20, y: -86, w: 20, h: 20, glow: true, open: true }], door: { x: 52, w: 24, h: 44, open: true }, chimneyX: 66 });
    a += house(316, 196, 80, 90, { roofH: 24, wall: C.wall2, win: [{ x: 18, y: -70, w: 18, h: 18, glow: true, open: true, shutterColor: C.shutterB }], chimneyX: 12 });
    a += peek(kid({ color: C.kid3, hair: "tuft", hairColor: C.ochre }).render(343, 160, 0.8), 334, 126, 18, 18);
    a += washArea("M0,214 L400,206 L400,300 L0,300Z", C.wall3, 0.95);
    a += cobbles([[40, 280, 6], [80, 286, 6], [330, 282, 6], [370, 288, 6], [60, 254, 5], [350, 256, 5]]);
    a += fire(196, 290, 1.4);
    a += pot(196, 260, 1.5, { fill: "water", bubbles: true });
    a += steam(196, 196, 0.8);
    a += stranger({ pose: "taste" }).render(282, 296, 1.7, true);
    const letters = lettersSvg(
      L("blub", 118, 186, { size: 18, rot: -12, color: C.skyDk }) + L("blub", 146, 166, { size: 16, rot: 6, color: C.skyDk }) + L("blub", 112, 150, { size: 14, rot: -4, color: C.skyDk }) +
      L("slurp!", 330, 96, { size: 24, rot: 10, color: C.terra }) +
      L("wink!", 214, 104, { size: 15, rot: -8, color: C.rose, hand: true })
    );
    return { art: wrap(a), letters };
  };

  SCENES[5] = () => {
    FID = "p5"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,200 L0,200Z", C.sky, 0.75);
    a += washArea("M0,150 C100,120 300,120 400,140 L400,300 L0,300 Z", C.meadow, 0.9);
    a += house(4, 176, 70, 100, { roofH: 26, win: [{ x: 12, y: -76, w: 16, h: 16, glow: true, open: true }], chimneyX: 46 });
    a += house(330, 170, 66, 90, { roofH: 22, wall: C.wall3, win: [{ x: 26, y: -66, w: 16, h: 16, glow: true, open: true, shutterColor: C.shutterB }], chimneyX: 8 });
    a += washArea("M0,230 L400,222 L400,300 L0,300Z", C.wall3, 0.95);
    a += steam(200, 160, 1.35);
    // the line of neighbours, back to front
    a += farmer1().render(70, 248, 0.82);
    a += magician({ pose: "pull" }).render(112, 252, 0.86);
    a += butcher({ pose: "swing" }).render(272, 254, 0.86, true);
    a += farmer2({ rope: false }).render(326, 256, 0.85, true);
    a += goat().render(366, 262, 0.8, true);
    a += fire(200, 292, 1.3);
    a += pot(200, 264, 1.55, { fill: "soup" });
    a += fisherman({ pose: "tip" }).render(118, 292, 0.95);
    a += baker({ mood: "happy", loaf: true }).render(298, 294, 0.95, true);
    a += kid({ color: C.kid2, pose: "point" }).render(30, 296, 0.75);
    a += grandma().render(372, 298, 0.9, true);
    const letters = lettersSvg(
      L("KNOCK KNOCK", 92, 70, { size: 20, rot: -8, color: C.terra }) +
      L("THUMP!", 300, 120, { size: 26, rot: 10, color: C.ochre }) +
      L("sniff sniff", 206, 30, { size: 17, rot: -4, color: C.skyDk, hand: true })
    );
    return { art: wrap(a), letters };
  };

  SCENES[6] = () => {
    FID = "p6"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,300 L0,300Z", "#7d8cb5", 0.75);
    a += washArea("M0,140 C120,120 280,124 400,140 L400,300 L0,300Z", "#9cae82", 0.8);
    a += oliveTree(30, 150, 0.8) + oliveTree(372, 146, 0.75);
    // string lights
    const bulbs = [];
    for (let i = 0; i <= 14; i++) {
      const x = 10 + i * 27, y = 40 + Math.sin((i / 14) * Math.PI) * 22 + (i % 2) * 3;
      bulbs.push(`<circle cx="${x}" cy="${y + 6}" r="7" fill="#fff0a8" opacity="0.6" filter="url(#soft${FID})"/><circle cx="${x}" cy="${y + 5}" r="3" fill="${C.glow}" stroke="${INK}" stroke-width="0.8"/>`);
    }
    a += inkLine("M0,36 Q200,82 400,36", 1.1) + bulbs.join("");
    // diners behind the table
    a += fisherman().render(74, 236, 0.9);
    a += grandma().render(120, 222, 1.05);
    a += magician().render(168, 236, 0.9);
    a += butcher().render(222, 240, 0.88);
    a += farmer1().render(270, 238, 0.86, true);
    a += farmer2({ rope: false }).render(314, 230, 0.95, true);
    a += baker({ mood: "happy" }).render(362, 232, 0.95, true);
    a += kid({ color: C.kid1, pose: "point" }).render(28, 236, 0.9);
    // long table with cloth
    const T = fig().s("M6,214 L394,214 L398,232 L2,232 Z", C.cloth).l("M40,232 l-3,24 M360,232 l3,24", 2.2);
    T.next().f("M2,226 L398,226 L398,232 L2,232Z", C.table, 0.6);
    a += T.render(0, 0, 1);
    [44, 96, 146, 196, 246, 296, 340].forEach((x, i) => { a += bowl(x, 218, 1.3, [C.terra, C.sky, C.honey, C.rose][i % 4]); });
    a += inkLine("M92,204 l-6,-14 M190,200 l4,-16 M296,206 l6,-14", 1.4); // spoons in the air
    a += goat({ pose: "sneak" }).render(352, 280, 1, true);
    a += bowl(330, 276, 1.2, C.honey);
    a += stranger({ pose: "stand", pot: false }).render(30, 298, 0.9, true);
    const letters = lettersSvg(
      L("SLURRRP!", 120, 130, { size: 22, rot: -8, color: C.terra }) +
      L("Mmmmm!", 300, 136, { size: 20, rot: 8, color: C.rose })
    );
    return { art: wrap(a), letters };
  };

  SCENES[7] = () => {
    FID = "p7"; CLIP = 0;
    let a = "";
    a += washArea("M0,0 L400,0 L400,150 L0,150Z", "#cfe3ee", 0.8);
    a += washArea("M180,110 C240,70 320,70 400,96 L400,150 L180,150Z", C.duskHi, 0.9);
    a += `<circle cx="360" cy="80" r="16" fill="#ffe6a0" opacity="0.95"/>`;
    a += washArea("M180,150 C240,100 330,96 400,104 L400,160 L180,160Z", C.grass, 0.9);
    a += inkLine("M230,150 C270,130 320,116 380,110", 0.9, 0.7);
    a += stranger({ pose: "wave", wind: 1.4 }).render(318, 124, 0.32);
    // villagers leaning in over the table
    a += baker({ mood: "grumpy" }).render(30, 196, 1.05);
    a += grandma().render(80, 186, 1.2);
    a += magician({ pose: "squint", hat: "on" }).render(150, 208, 1.0);
    a += butcher().render(256, 218, 0.92, true);
    a += kid({ color: C.kid3, hair: "tuft", hairColor: C.ochre, pose: "point" }).render(360, 196, 1.05, true);
    const T = fig().s("M0,186 L400,186 L400,300 L0,300 Z", C.table, { hatch: "hatch" });
    T.l("M0,196 L400,196", 0.9);
    a += T.render(0, 0, 1);
    a += washArea("M110,262 q90,-10 180,0 q-90,12 -180,0z", INK, 0.18);
    a += stoneProp(200, 258, 3.2);
    a += bottle(288, 262, 1.8);
    a += oliveSprig(90, 250, 1.6, -8);
    a += `<g fill="${C.water}" stroke="${INK}" stroke-width="0.8"><path d="M214,216 q-3,6 0,8 q3,-2 0,-8z"/><path d="M226,226 q-3,6 0,8 q3,-2 0,-8z"/></g>`;
    const letters = lettersSvg(
      L("drip", 238, 206, { size: 14, rot: 8, color: C.skyDk, hand: true }) + L("drip", 250, 224, { size: 13, rot: -6, color: C.skyDk, hand: true }) +
      L("wink!", 330, 72, { size: 15, rot: -8, color: C.rose, hand: true }) +
      L("TAP TAP TAP", 300, 150, { size: 12, rot: -10, color: C.honey })
    );
    return { art: wrap(a), letters };
  };

  // ------------------------------------------------------------ character sheet
  function characterSheet() {
    FID = "cs"; CLIP = 0;
    const W = 900, H = 520;
    let a = "";
    const row = (items, y) => items.map(([svg, x, label]) => svg + `<text x="${x}" y="${y + 26}" text-anchor="middle" font-family="Georgia, serif" font-size="13" fill="${INK}">${label}</text>`).join("");
    a += row([
      [stranger({ pose: "walk", wind: 1.2 }).render(70, 220, 1.6), 70, "The stranger (walk)"],
      [stranger({ pose: "stand", pot: false }).render(190, 220, 1.6), 190, "stand"],
      [stranger({ pose: "taste" }).render(300, 220, 1.6), 300, "taste"],
      [stranger({ pose: "wave" }).render(410, 220, 1.6), 410, "wave"],
      [stranger({ pose: "kneel" }).render(520, 220, 1.6), 520, "kneel"],
      [baker({ mood: "grumpy" }).render(630, 220, 1.6), 630, "Baker"],
      [baker({ mood: "happy", loaf: true }).render(740, 220, 1.6), 740, "Baker (happy, loaf)"],
      [grandma().render(840, 220, 1.6), 840, "Grandma"],
    ], 220);
    a += row([
      [fisherman().render(60, 470, 1.45), 60, "Fisherman"],
      [fisherman({ pose: "tip" }).render(150, 470, 1.45), 160, "tipping bucket"],
      [butcher().render(270, 470, 1.35), 270, "Butcher"],
      [magician().render(370, 470, 1.45), 370, "Magician"],
      [magician({ pose: "pull" }).render(450, 470, 1.45), 470, "pulling from hat"],
      [farmer1().render(570, 470, 1.4), 570, "Farmer 1"],
      [farmer2().render(660, 470, 1.5), 660, "Farmer 2"],
      [goat().render(745, 470, 1.5), 745, "Goat"],
      [kid({ color: C.kid1 }).render(800, 470, 1.5) + kid({ color: C.kid2, pose: "point" }).render(838, 470, 1.5) + kid({ color: C.kid3, hair: "tuft", hairColor: C.ochre }).render(882, 470, 1.5), 840, "Village kids"],
    ], 470);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}">${defs(FID)}<rect width="${W}" height="${H}" fill="${C.paper}"/>${a}</svg>`;
  }

  // ------------------------------------------------------------ ingredient icons
  // Small market-table items, 48x48, same ink and wash style.
  function icon(key) {
    FID = "ic";
    const F = fig();
    const R = (d, c, o) => F.s(d, c, o);
    switch (key) {
      case "chicken": R("M8,30 Q24,14 40,22 Q34,36 12,38Z", "#f1d2c2"); F.l("M14,32 q10,-10 22,-8 M18,36 q8,-6 16,-6", 0.8); break;
      case "beef": R("M6,28 Q22,12 42,20 Q38,36 10,38Z", "#c96b62"); F.f("M14,26 q10,-6 20,-2", "#fff", 0.7); F.l("M12,30 q12,-8 24,-4", 0.8); break;
      case "lamb": R("M6,28 Q22,14 42,22 Q38,36 10,38Z", "#d98a7c"); F.f("M10,30 q14,-10 28,-6 l0,3 q-14,-3 -28,6z", "#fff6ea", 0.9); break;
      case "meatballs": R("M8,30 a8,8 0 1 1 16,0 a8,8 0 1 1 -16,0z", C.brown); R("M22,30 a8,8 0 1 1 16,0 a8,8 0 1 1 -16,0z", C.brown); R("M15,18 a8,8 0 1 1 16,0 a8,8 0 1 1 -16,0z", "#a87650"); break;
      case "sausage": R("M6,28 C10,14 24,14 26,24 C28,34 40,32 42,24 L44,28 C40,40 22,40 20,28 C18,20 12,22 10,30Z", C.sausage); break;
      case "tofu": R("M8,20 L28,14 L40,20 L40,34 L20,40 L8,34Z", "#f6f0dc"); F.l("M8,20 L20,26 L40,20 M20,26 L20,40", 0.9); break;
      case "squid": R("M16,8 Q24,0 32,8 L32,26 L16,26Z", "#f2c8c0"); F.l("M18,26 q-2,8 2,14 M22,26 q0,8 -2,14 M26,26 q2,8 0,14 M30,26 q2,8 4,12", 1); F.dot(21, 18, 1.2).dot(27, 18, 1.2); break;
      case "mussels": R("M6,30 Q12,12 24,16 Q22,30 6,30Z", "#3f4a5c"); R("M22,34 Q30,16 42,22 Q38,36 22,34Z", "#4a566b"); F.f("M10,26 q6,-8 12,-6", "#ffb08a", 0.9); break;
      case "crab": R("M10,30 Q24,14 38,30 Q24,38 10,30Z", "#e0674a"); F.l("M12,30 l-6,6 M14,33 l-4,7 M36,30 l6,6 M34,33 l4,7", 1); R("M8,20 a4,4 0 1 1 6,4z", "#e0674a"); R("M34,24 a4,4 0 1 1 6,-4z", "#e0674a"); F.dot(21, 24, 1).dot(27, 24, 1); break;
      case "mushroom-a": F.l("M10,40 L12,14 M14,40 L16,12 M18,40 L18,14", 1); F.raw(`<g fill="#f6efd9" stroke="${INK}" stroke-width="0.8"><circle cx="12" cy="13" r="2"/><circle cx="16" cy="11" r="2"/><circle cx="18" cy="13" r="2"/></g>`); R("M24,26 Q32,12 42,26Z", "#8a5a3a"); R("M31,26 L31,40 L35,40 L35,26Z", "#f1e6cf"); break;
      case "mushroom-b": R("M6,22 Q16,10 26,20 Q18,26 6,22Z", "#c9bfae"); R("M14,22 L16,38 L20,38 L18,22Z", "#efe6d2"); R("M26,16 Q34,8 42,16 Q34,20 26,16Z", "#b5a68c"); R("M30,16 L28,40 L38,40 L36,16Z", "#f4ecd8"); break;
      case "corn": R("M16,40 Q10,22 24,6 Q38,22 32,40Z", C.honey); F.l("M18,30 l12,0 M17,24 l14,0 M19,18 l10,0 M24,8 L24,38", 0.7); R("M14,40 Q12,24 20,14 Q18,30 24,40Z", C.grass); break;
      case "potato": R("M8,26 Q10,12 26,14 Q42,16 40,30 Q36,40 20,38 Q8,36 8,26Z", "#c9a06a"); F.dot(18, 22, 0.9).dot(30, 30, 0.9).dot(24, 26, 0.7); break;
      case "tomato": R("M8,28 a16,14 0 1 1 32,0 a16,14 0 1 1 -32,0z", "#d9533c"); R("M18,16 l6,-6 l6,6 l-6,-2z", C.grassDk); F.f("M14,22 q4,-4 8,-3", "#fff", 0.7); break;
      case "eggplant": R("M14,14 Q6,30 16,40 Q28,44 38,34 Q42,22 26,16Z", "#6a4a7e"); R("M12,16 l4,-8 l8,4 l-4,6z", C.grassDk); break;
      case "fava": R("M6,30 Q20,10 42,18 Q36,30 6,30Z", "#9ac46a"); F.raw(`<g fill="#c6e39a" stroke="${INK}" stroke-width="0.7"><ellipse cx="16" cy="25" rx="4" ry="3"/><ellipse cx="25" cy="22" rx="4" ry="3"/><ellipse cx="34" cy="21" rx="4" ry="3"/></g>`); break;
      case "broccolini": F.l("M16,42 L20,18 M24,42 L26,16 M32,42 L32,18", 1.4); R("M12,18 a5,5 0 1 1 10,0 a5,5 0 1 1 -10,0z M22,14 a5,5 0 1 1 10,0 a5,5 0 1 1 -10,0z M28,18 a5,5 0 1 1 10,0 a5,5 0 1 1 -10,0z", "#5f8f45"); break;
      case "cabbage": R("M6,28 a18,15 0 1 1 36,0 a18,15 0 1 1 -36,0z", "#b6d48c"); F.l("M24,14 Q18,28 24,42 M14,18 Q20,28 14,38 M34,18 Q28,28 34,38", 0.8); break;
      case "pasta": [[10, 18], [24, 14], [18, 28], [32, 26], [12, 34], [28, 36]].forEach(([x, y]) => R(`M${x},${y} l8,-3 l2,6 l-8,3z`, "#efcf7d", { w: 0.8 })); break;
      case "noodles": R("M8,10 L40,10 L40,38 L8,38Z", "#efd38a"); F.l("M10,16 q4,-4 8,0 q4,4 8,0 q4,-4 8,0 q4,4 6,0 M10,24 q4,-4 8,0 q4,4 8,0 q4,-4 8,0 q4,4 6,0 M10,32 q4,-4 8,0 q4,4 8,0 q4,-4 8,0 q4,4 6,0", 0.8); break;
      case "bread": R("M4,30 Q6,20 24,16 Q42,12 44,20 Q44,28 24,32 Q8,36 4,30Z", C.loaf); F.l("M14,26 l4,-5 M22,24 l4,-5 M30,22 l4,-5", 0.9); break;
      case "garlic": R("M14,38 Q6,26 20,18 Q24,10 24,6 Q26,12 30,18 Q42,26 34,38Z", "#f5efe2"); F.l("M24,38 Q22,26 24,16 M18,36 q-2,-8 2,-14 M30,36 q2,-8 -2,-14", 0.8); break;
      case "spring-onion": F.l("M18,40 L22,8 M24,40 L26,6 M30,40 L30,8", 2.6); F.raw(`<path d="M18,40 L22,8 M24,40 L26,6 M30,40 L30,8" stroke="#7fb05a" stroke-width="1.8" fill="none"/>`); R("M14,40 a4,3 0 1 1 8,0z M20,40 a4,3 0 1 1 8,0z M26,40 a4,3 0 1 1 8,0z", "#f5f1e6"); break;
      case "parmigiano": R("M6,34 L40,16 L42,34Z", "#f2d27a"); R("M6,34 L42,34 L42,38 L6,38Z", "#d8a94a"); F.dot(26, 28, 0.9).dot(34, 26, 0.8); break;
      case "balsamic": R("M18,42 L18,22 Q18,16 22,14 L22,6 L26,6 L26,14 Q30,16 30,22 L30,42Z", "#4b2b2b"); R("M18,26 L30,26 L30,34 L18,34Z", C.cloth, { w: 0.7 }); break;
      case "chili": R("M10,34 Q20,30 30,18 Q34,12 38,14 Q36,26 24,36 Q16,42 10,34Z", "#d4402c"); R("M36,14 l4,-6 l2,2 l-4,6z", C.grassDk); F.raw(`<g fill="#c0392b"><circle cx="12" cy="42" r="1.2"/><circle cx="18" cy="44" r="1"/><circle cx="8" cy="40" r="1"/></g>`); break;
      default: R("M8,24 L40,24 L36,40 L12,40Z", C.ochre, { hatch: "hatch" }); F.l("M10,24 Q24,6 38,24", 1.2); R("M14,24 a5,5 0 1 1 10,0z M24,24 a5,5 0 1 1 10,0z", C.grassDk);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" aria-hidden="true">${defs("ic")}${F.render(0, 0, 1)}</svg>`;
  }

  // ------------------------------------------------------------ exports
  const cache = {};
  function scene(key) {
    if (!cache[key]) {
      const r = SCENES[key]();
      r.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(r.art);
      cache[key] = r;
    }
    return cache[key];
  }
  const iconCache = {};
  function iconSvg(key) { return iconCache[key] || (iconCache[key] = icon(key)); }

  root.StoneArt = { scene, iconSvg, characterSheet, CAST, C, SCENES, sceneKeys: ["cover", 1, 2, 3, 4, 5, 6, 7] };
  if (typeof module !== "undefined") module.exports = root.StoneArt;
})(typeof window !== "undefined" ? window : globalThis);
