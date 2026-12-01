// Procedurally drawn stones for the Village Wall.
// Each stone is seeded from the player's id, so it looks the same every time.
(function (root) {
  function hash(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return (h >>> 0) || 1;
  }
  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // grays, warm browns, pale sandstone
  const BASES = [
    [146, 143, 137], [128, 126, 124], [160, 150, 136], [143, 120, 98],
    [126, 104, 86], [196, 178, 146], [182, 164, 132], [112, 116, 120], [170, 160, 146],
  ];
  const rgb = (c, k = 0) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v + k)))).join(",")})`;

  // Returns the outline points of a lumpy stone inside w x h.
  function outline(r, w, h) {
    const n = 11 + Math.floor(r() * 6);
    const cx = w / 2, cy = h / 2, rx = w / 2 - 6, ry = h / 2 - 8;
    const phase = r() * Math.PI * 2;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = phase + (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25;
      const k = 0.86 + r() * 0.14;
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return pts;
  }
  function tracePath(ctx, pts) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    ctx.beginPath();
    let m = mid(pts[pts.length - 1], pts[0]);
    ctx.moveTo(m[0], m[1]);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], mm = mid(p, q);
      ctx.quadraticCurveTo(p[0], p[1], mm[0], mm[1]);
    }
    ctx.closePath();
  }

  function draw(canvas, seedStr, opts = {}) {
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(hash(String(seedStr)));
    const base = opts.host ? [120, 116, 108] : BASES[Math.floor(r() * BASES.length)].map((v) => v + (r() - 0.5) * 16);
    const pts = outline(r, w, h);

    // cast shadow on the wall
    ctx.save();
    ctx.translate(3, 5);
    tracePath(ctx, pts);
    ctx.fillStyle = "rgba(40,28,18,0.35)";
    ctx.filter = "blur(4px)";
    ctx.fill();
    ctx.restore();
    ctx.filter = "none";

    // body with light from the top left
    tracePath(ctx, pts);
    const g = ctx.createRadialGradient(w * 0.32, h * 0.26, 4, w * 0.5, h * 0.55, Math.max(w, h) * 0.75);
    g.addColorStop(0, rgb(base, 34));
    g.addColorStop(0.55, rgb(base, 0));
    g.addColorStop(1, rgb(base, -48));
    ctx.fillStyle = g;
    ctx.fill();

    ctx.save();
    tracePath(ctx, pts);
    ctx.clip();
    // bumps and hollows
    const bumps = 10 + Math.floor(r() * 10);
    for (let i = 0; i < bumps; i++) {
      const x = r() * w, y = r() * h, rad = 8 + r() * Math.min(w, h) * 0.22;
      const light = r() > 0.45;
      const bg = ctx.createRadialGradient(x - rad * 0.25, y - rad * 0.25, 1, x, y, rad);
      bg.addColorStop(0, light ? "rgba(255,250,240,0.16)" : "rgba(30,20,10,0.14)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // grain
    const dots = Math.floor((w * h) / 18);
    for (let i = 0; i < dots; i++) {
      const x = r() * w, y = r() * h, s = r() * 1.3 + 0.3;
      ctx.fillStyle = r() > 0.5 ? `rgba(255,255,250,${0.05 + r() * 0.12})` : `rgba(20,14,8,${0.06 + r() * 0.14})`;
      ctx.fillRect(x, y, s, s);
    }
    // a few hairline cracks
    ctx.strokeStyle = "rgba(30,20,12,0.25)";
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 2; i++) {
      let x = r() * w, y = r() * h;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += (r() - 0.5) * 26; y += (r() - 0.3) * 14; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // darker rim
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(25,16,8,0.18)";
    tracePath(ctx, pts);
    ctx.stroke();
    ctx.restore();
    // outline
    tracePath(ctx, pts);
    ctx.lineWidth = opts.me ? 3 : 1.4;
    ctx.strokeStyle = opts.me ? "#f2c25a" : "rgba(40,28,18,0.55)";
    ctx.stroke();
  }

  root.StoneWall = { draw, hash };
})(window);
