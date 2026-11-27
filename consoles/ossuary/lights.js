/* Shared light math for the ossuary console studies. */
(function () {
  const PALETTES = {
    marrow: ["#2a2118", "#c4a574", "#f3e6cf", "#fff8ee"],
    bruise: ["#14081c", "#5c2d6e", "#3f8f6b", "#d7c4a3"],
    embergut: ["#140404", "#8e1c18", "#e4572e", "#ffb25a"],
    moss: ["#07140c", "#1d4a32", "#7dcea0", "#e4f2d0"],
    moonmilk: ["#0c1424", "#6e8cae", "#d5e4f5", "#f7fbff"],
    ichor: ["#1a1204", "#8a6a12", "#e0b15a", "#fff1c2"]
  };
  const HUE = { marrow: 0.08, bruise: 0.78, embergut: 0.02, moss: 0.32, moonmilk: 0.58, ichor: 0.12 };
  const LINES = {
    still: "Still. One steady color.",
    drift: "Drift. Color breathes along the bones.",
    prism: "Prism. The spectrum walks the length.",
    sweep: "Sweep. A bright band runs the length.",
    spark: "Spark. Bones catch light and let it go.",
    comet: "Comet. One light streaks and fades.",
    pyre: "Pyre. Heat climbs and gutters.",
    veil: "Veil. Slow color, like fog."
  };
  const NAMES = {
    still: "Still", drift: "Drift", prism: "Prism", sweep: "Sweep",
    spark: "Spark", comet: "Comet", pyre: "Pyre", veil: "Veil",
    marrow: "Marrow", bruise: "Bruise", embergut: "Embergut",
    moss: "Moss", moonmilk: "Moonmilk", ichor: "Ichor"
  };
  const SCENES = {
    wake:  { effect: "pyre",  palette: "embergut", brightness: 82, bpm: 90,  label: "Wake" },
    dirge: { effect: "sweep", palette: "ichor",    brightness: 50, bpm: 60,  label: "Dirge" },
    wisp:  { effect: "spark", palette: "moonmilk", brightness: 64, bpm: 150, label: "Wisp" },
    rites: { effect: "drift", palette: "marrow",   brightness: 74, bpm: 72,  label: "Rites" },
    vault: { effect: "veil",  palette: "bruise",   brightness: 40, bpm: 48,  label: "Vault" }
  };

  function hexRgb(hex) {
    return [0, 2, 4].map(i => parseInt(hex.slice(1 + i, 3 + i), 16));
  }
  function mix(a, b, t) {
    return a.map((v, i) => Math.round(v + (b[i] - v) * t));
  }
  function sample(pal, u) {
    const rgb = pal.map(hexRgb);
    u = Math.min(0.999, Math.max(0, u));
    const x = u * (rgb.length - 1);
    const i = Math.floor(x);
    return mix(rgb[i], rgb[Math.min(rgb.length - 1, i + 1)], x - i);
  }
  function hsl(h, s, l) {
    const a = s * Math.min(l, 1 - l);
    const f = n => {
      const k = (n + h * 12) % 12;
      return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
    };
    return [f(0), f(8), f(4)].map(v => Math.round(v * 255));
  }
  function colorAt(state, i, n) {
    const pal = PALETTES[state.palette];
    const u0 = n <= 1 ? 0 : i / (n - 1);
    // shift parks the pattern on the bone you touched. 0 leaves it where it was.
    const u = (u0 + (state.shift || 0)) % 1;
    const speed = (state.bpm || 72) / 90;
    let rgb;
    if (state.effect === "still") rgb = sample(pal, 0.8);
    else if (state.effect === "drift") rgb = sample(pal, (u * 0.84 + 0.08 * Math.sin(state.t * speed) + 1) % 1);
    else if (state.effect === "prism") rgb = mix(hsl((u + state.t * 0.07 * speed + HUE[state.palette]) % 1, 0.72, 0.56), sample(pal, u), 0.3);
    else if (state.effect === "sweep") {
      const head = (state.t * 0.18 * speed) % 1;
      const d = Math.min(Math.abs(u - head), 1 - Math.abs(u - head));
      rgb = mix(sample(pal, 0.06), sample(pal, 0.96), Math.max(0, 1 - d * 7));
    } else if (state.effect === "spark") {
      const cell = (i + (state.shift || 0) * n) * 12.9 + Math.floor(state.t * speed * 6) * 78.1;
      const on = ((Math.sin(cell) * 43758.5) % 1 + 1) % 1 > 0.8;
      rgb = on ? sample(pal, 0.94) : sample(pal, 0.1);
    } else if (state.effect === "comet") {
      let d = ((state.t * 0.22 * speed) % 1) - u;
      if (d < 0) d += 1;
      rgb = mix(sample(pal, 0.05), sample(pal, 1), d < 0.16 ? Math.pow(1 - d / 0.16, 1.5) : 0);
    } else if (state.effect === "pyre") {
      const flick = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(state.t * 7 * speed + i * 0.8));
      rgb = sample(pal, Math.min(1, 0.18 + 0.82 * Math.pow(0.3 + 0.7 * Math.sin(u * Math.PI), 0.65) * flick));
    } else {
      const a = 0.5 + 0.5 * Math.sin(u * 7 + state.t * speed);
      const b = 0.5 + 0.5 * Math.sin(u * 3 - state.t * 0.5 * speed + 1.3);
      rgb = sample(pal, a * 0.55 + b * 0.45);
    }
    const k = state.power ? Math.max(0.08, state.brightness / 100) : 0.04;
    return rgb.map(v => Math.round(v * k));
  }

  window.BoneLights = { PALETTES, LINES, NAMES, SCENES, colorAt };
})();
