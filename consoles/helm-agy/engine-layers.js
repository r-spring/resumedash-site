/* Engine bay layer compositor. Loaded by engine-bay.html before the page script.

   One base photo plus independent layers described by engine-bay/layers/manifest.json.
   Every layer rect is [x, y, w, h] in plate pixels (960 by 720 unless plate says otherwise).
   Each layer becomes one element inside #layers, placed in percent of the plate so it scales
   with the stage, stacked in z order (DOM order, no z-index, so glows can blend onto the photo).
   #layers clips to the plate, so a rect that runs past the plate edge is cut at the edge.
   EB/render_bay.py is the offline reference for every rule below.

   Kinds:
     frames  <dir>/f00.png onward, RGBA. Position t in 0..1 is x = t * (count - 1). Frames
             floor(x) and floor(x)+1 are mixed in premultiplied space, lerp(a, b, frac), so a
             silhouette that moves between frames never leaves a doubled edge: both img elements
             sit in a container with isolation: isolate, frame a at opacity 1 - frac, frame b at
             opacity frac with mix-blend-mode: plus-lighter. "blend": "nearest" shows only frame
             round(x), never a mix. All frames are fetched and decoded before the layer shows; if
             any frame fails (frame 0 first) the layer stays hidden.
     static  one png. "scale": s (integer) means the png is rect times s; it is drawn at rect size
             through the same area downsampling as a rotate layer at 0 degrees.
     rotate  one png turned about pivot (plate pixels), drawn into a canvas. The angle theta is
             clockwise degrees (y down) from the photo pose. A part photographed at a slant turns
             in its own plane: M = A R(theta) A^-1 about the pivot, where A is
             Rot(axis) diag(1, ratio) Rot(-axis) for "ellipse": {ratio, major_axis_deg}, or the
             "affine" [[a, b], [c, d]] matrix (ellipse wins if both are given); without either
             M = R(theta). "scale": s (integer, default 1) means the png is rect times s: it is
             turned at that resolution (bilinear) and then area downsampled to plate pixels (each
             halving is an exact 2 by 2 box). 0 degrees goes through the same path as any other
             angle, so a part is equally sharp at rest and in motion.
     glow    a mask (white with alpha) tinted with a color and blended onto what lies below.
             "blend": screen (default), plus-lighter, color-dodge or soft-light, the CSS formulas.
             Intensity k = min(1.5, level) * gain (gain defaults to 1). The drawn alpha is
             min(1, mask alpha * k) and the color is the tint itself, so a level above 1 widens
             and fills the glow but never tints past the pigment (render_bay.py clips the same).
             "follows": {layer, offset_at_pressed: [dx, dy]} translates the glow by the offset
             times that layer's t (while that layer is live), so a stone glow rides its cap.

   Rules:
     A layer whose files fail stays hidden. Calls on unknown ids are no-ops, so the page runs
     the same with an empty layer list.
     Layers sharing a group sit in one isolated container and show one member at a time. If the
     wanted member is not live, the first live member (an id ending in _n first) shows at t = 0,
     which equals the photo. show(group, id, from, u) crossfades: member from at weight 1 - u
     and member id at weight u, mixed in premultiplied space like two frames.
     A layer named X_bg (a clean plate with the part removed) shows only while X is live, where
     X is a layer id or a group name, and every other moving layer named X_<something> (frames
     or rotate, such as wheel_rim, but not a member of group X) is live too, so a failed part
     never leaves a hole in the photo. */
(function () {
  "use strict";
  var root = "engine-bay/layers/";
  var PW = 960, PH = 720;
  var KINDS = { frames: 1, "static": 1, rotate: 1, glow: 1 };
  var BLENDS = { screen: 1, "plus-lighter": 1, "color-dodge": 1, "soft-light": 1 };
  var L = {};
  var G = {};
  var BOX = {};
  var FOLLOWERS = {};
  var host = null;
  var generation = 0;

  function num(v, d) { return typeof v === "number" && isFinite(v) ? v : d; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function nums(a, n) {
    return Array.isArray(a) && a.length === n && a.every(function (v) { return typeof v === "number" && isFinite(v); });
  }
  function r3(v) { return Math.round(v * 1000) / 1000; }

  function mul(a, b) {
    return [[a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1]],
      [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1]]];
  }
  function rot(deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return [[c, -s], [s, c]];
  }
  function inverse(a) {
    var det = a[0][0] * a[1][1] - a[0][1] * a[1][0];
    if (!(Math.abs(det) > 1e-9)) return null;
    return [[a[1][1] / det, -a[0][1] / det], [-a[1][0] / det, a[0][0] / det]];
  }
  // Largest stretch of a 2 by 2 matrix (its spectral norm).
  function norm2(a) {
    var t = a[0][0] * a[0][0] + a[0][1] * a[0][1] + a[1][0] * a[1][0] + a[1][1] * a[1][1];
    var d = a[0][0] * a[1][1] - a[0][1] * a[1][0];
    return Math.sqrt((t + Math.sqrt(Math.max(0, t * t - 4 * d * d))) / 2);
  }
  // The plane a rotate layer turns in: A maps the part's own round plane to the photo.
  // Null when the layer turns flat in the photo plane (or the fields are unusable).
  function plane(d) {
    if (!d) return null;
    var A = null, e = d.ellipse;
    if (e && typeof e === "object" && num(e.ratio, 0) > 0) {
      var ax = num(e.major_axis_deg, 0);
      A = mul(mul(rot(ax), [[1, 0], [0, e.ratio]]), rot(-ax));
    } else if (Array.isArray(d.affine) && d.affine.length === 2 && nums(d.affine[0], 2) && nums(d.affine[1], 2)) {
      A = [d.affine[0].slice(), d.affine[1].slice()];
    }
    var inv = A && inverse(A);
    return inv ? { A: A, inv: inv } : null;
  }

  function path(rel) {
    if (/^([a-z][a-z0-9+.-]*:|\/)/i.test(rel)) return rel;
    var out = [];
    (root + rel).split("/").forEach(function (p) {
      if (p === "..") {
        if (out.length && out[out.length - 1] !== "..") out.pop();
        else out.push(p);
      } else if (p && p !== ".") out.push(p);
    });
    // Portfolio build: assets are bundled as data URIs (window.RDA) so the page runs from file://.
    var key = out.join("/");
    return (window.RDA && window.RDA[key]) || key;
  }

  function decoded(img) {
    if (typeof img.decode === "function") return img.decode().then(function () { return img; });
    return new Promise(function (ok, bad) {
      img.onload = function () { ok(img); };
      img.onerror = bad;
    });
  }
  function fetchImage(src) {
    var img = new Image();
    img.decoding = "async";
    img.src = src;
    return decoded(img);
  }

  function place(el, r) {
    var s = el.style;
    s.position = "absolute";
    s.left = (r[0] / PW * 100) + "%";
    s.top = (r[1] / PH * 100) + "%";
    s.width = (r[2] / PW * 100) + "%";
    s.height = (r[3] / PH * 100) + "%";
    s.margin = "0";
    s.maxWidth = "none";
    s.pointerEvents = "none";
    s.visibility = "hidden";
  }
  function canvas(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function valid(d) {
    if (!d || typeof d.id !== "string" || !d.id || !KINDS[d.kind]) return false;
    if (!nums(d.rect, 4) || d.rect[2] <= 0 || d.rect[3] <= 0) return false;
    if (d.kind === "frames") return num(d.count, 0) >= 1;
    if (d.kind === "glow") return typeof d.mask === "string" && !!d.mask;
    return typeof d.src === "string" && !!d.src;
  }

  // Integer plate box that holds the rotated sprite at every angle: a square around the pivot,
  // its half side the farthest rect corner times the plane's largest stretch, cut at the plate.
  function rotateBox(d, pv, P) {
    var r = d.rect, far = 0;
    [[r[0], r[1]], [r[0] + r[2], r[1]], [r[0], r[1] + r[3]], [r[0] + r[2], r[1] + r[3]]].forEach(function (c) {
      far = Math.max(far, Math.hypot(c[0] - pv[0], c[1] - pv[1]));
    });
    var R = far * (P ? norm2(P.A) * norm2(P.inv) : 1) + 2;
    var x0 = Math.max(0, Math.floor(pv[0] - R)), y0 = Math.max(0, Math.floor(pv[1] - R));
    var x1 = Math.min(PW, Math.ceil(pv[0] + R)), y1 = Math.min(PH, Math.ceil(pv[1] + R));
    return [x0, y0, Math.max(1, x1 - x0), Math.max(1, y1 - y0)];
  }
  // Canvases for a rotate layer (or a scaled static one): the work canvas at scale s, then one
  // canvas per downsampling step; the last one (plate resolution) is the element on the page.
  function rotateRig(d, lay) {
    var r = d.rect, pv = nums(d.pivot, 2) ? d.pivot : [r[0] + r[2] / 2, r[1] + r[3] / 2];
    return rig(d, rotateBox(d, pv, lay.plane), pv);
  }
  function rig(d, box, pv) {
    var s = Math.max(1, Math.round(num(d.scale, 1))), steps = [], cs = s;
    while (cs > 1) {
      // An even scale halves (bilinear at exactly half is a 2 by 2 box); an odd one first
      // resamples to the power of two below it.
      var ns = cs % 2 === 0 ? cs / 2 : Math.pow(2, Math.floor(Math.log(cs - 1) / Math.LN2));
      steps.push({ s: ns, canvas: canvas(box[2] * ns, box[3] * ns), quality: cs % 2 === 0 ? "low" : "high" });
      cs = ns;
    }
    var work = s > 1 ? canvas(box[2] * s, box[3] * s) : canvas(box[2], box[3]);
    return { s: s, box: box, pivot: pv, work: work, steps: steps, el: steps.length ? steps[steps.length - 1].canvas : work };
  }

  function make(d) {
    var r = d.rect;
    var bg = /^(.+)_bg$/.exec(d.id);
    var lay = {
      id: d.id, kind: d.kind, def: d, el: null, status: "loading", vis: null,
      group: typeof d.group === "string" && d.group ? d.group : null, fg: bg ? bg[1] : null, parts: [],
      t: 0, frames: null, imgs: null, shownA: -1, shownB: -1, shownFrac: NaN,
      nearest: d.kind === "frames" && d.blend === "nearest",
      deg: 0, shownDeg: NaN, plane: d.kind === "rotate" ? plane(d) : null, rig: null, sprite: null, matrix: null,
      color: "#ffffff", level: 0, shownColor: "", shownLevel: NaN, maskImg: null,
      blend: d.kind === "glow" ? (BLENDS[d.blend] ? d.blend : "screen") : null,
      gain: Math.max(0, num(d.gain, 1)), follow: null, shownShift: "", shownOp: "", shownMode: ""
    };
    var fo = d.follows;
    if (d.kind === "glow" && fo && typeof fo === "object" && typeof fo.layer === "string" && fo.layer &&
        nums(fo.offset_at_pressed, 2)) {
      lay.follow = { id: fo.layer, dx: fo.offset_at_pressed[0], dy: fo.offset_at_pressed[1] };
    }
    var el, ready, at = r;
    if (d.kind === "frames") {
      el = document.createElement("div");
      el.style.isolation = "isolate";
      lay.imgs = [new Image(), new Image()];
      lay.imgs.forEach(function (im) {
        var st = im.style;
        im.alt = "";
        im.draggable = false;
        st.position = "absolute"; st.left = "0"; st.top = "0"; st.width = "100%"; st.height = "100%";
        st.margin = "0"; st.maxWidth = "none"; st.pointerEvents = "none";
        el.appendChild(im);
      });
      lay.imgs[1].style.visibility = "hidden";
      lay.imgs[1].style.opacity = "0";
      lay.imgs[1].style.mixBlendMode = "plus-lighter";
      var dir = typeof d.dir === "string" && d.dir ? d.dir : d.id;
      var n = Math.floor(d.count);
      // Probe frame 0 first so a missing folder costs one request.
      ready = fetchImage(path(dir + "/f00.png")).then(function (first) {
        var all = [first];
        for (var i = 1; i < n; i++) all.push(fetchImage(path(dir + "/f" + pad(i) + ".png")));
        return Promise.all(all);
      }).then(function (frames) { lay.frames = frames; });
    } else if (d.kind === "glow") {
      el = canvas(r[2], r[3]);
      el.style.mixBlendMode = lay.blend;
      ready = fetchImage(path(d.mask)).then(function (img) {
        lay.maskImg = img;
        el.width = Math.max(1, img.naturalWidth || Math.round(r[2]));
        el.height = Math.max(1, img.naturalHeight || Math.round(r[3]));
      });
    } else if (d.kind === "rotate" || Math.round(num(d.scale, 1)) >= 2) {
      // A scaled static takes the same path at 0 degrees: drawn at s, area downsampled once.
      var x0 = Math.floor(r[0]), y0 = Math.floor(r[1]);
      lay.rig = d.kind === "rotate" ? rotateRig(d, lay)
        : rig(d, [x0, y0, Math.ceil(r[0] + r[2]) - x0, Math.ceil(r[1] + r[3]) - y0], [r[0] + r[2] / 2, r[1] + r[3] / 2]);
      el = lay.rig.el;
      at = lay.rig.box;
      ready = fetchImage(path(d.src)).then(function (img) { lay.sprite = img; });
    } else {
      el = new Image();
      el.alt = "";
      el.draggable = false;
      el.decoding = "async";
      el.src = path(d.src);
      ready = decoded(el);
    }
    place(el, at);
    el.className = "layer";
    if (el.dataset) el.dataset.layer = d.id;
    lay.el = el;
    L[d.id] = lay;
    (lay.group ? groupBox(lay.group) : host).appendChild(el);
    var gen = generation;
    ready.then(function () { if (gen === generation) settle(lay, "live"); },
      function () { if (gen === generation) settle(lay, "dead"); });
  }
  // One isolated, plate sized container per group, where its members mix with each other only.
  function groupBox(name) {
    var box = BOX[name];
    if (box) return box;
    box = document.createElement("div");
    var s = box.style;
    s.position = "absolute"; s.left = "0"; s.top = "0"; s.width = "100%"; s.height = "100%";
    s.pointerEvents = "none"; s.isolation = "isolate";
    box.className = "layer-group";
    if (box.dataset) box.dataset.group = name;
    host.appendChild(box);
    return (BOX[name] = box);
  }

  function settle(lay, status) {
    lay.status = status;
    if (status !== "live") lay.frames = null;
    else if (lay.kind === "rotate") turn(lay);
    else if (lay.rig) { lay.matrix = [1, 0, 0, 1]; paintRotate(lay); }
    else if (lay.kind === "glow") tint(lay);
    var fl = FOLLOWERS[lay.id];
    if (fl) for (var i = 0; i < fl.length; i++) shift(fl[i]);
    refreshAll();
  }

  function live(id) { return !!L[id] && L[id].status === "live"; }
  function shownMember(name) {
    var g = G[name];
    if (g.want && live(g.want)) return g.want;
    for (var i = 0; i < g.ids.length; i++) if (live(g.ids[i])) return g.ids[i];
    return null;
  }
  // A crossfade runs only while both its members are live.
  function fading(g) { return !!g.from && live(g.from) && !!g.want && live(g.want); }
  function fgLive(lay) {
    var name = lay.fg, g = G[name], ok = false, i;
    if (L[name]) ok = L[name].status === "live";
    else if (g) for (i = 0; i < g.ids.length && !ok; i++) ok = live(g.ids[i]);
    for (i = 0; ok && i < lay.parts.length; i++) ok = live(lay.parts[i]);
    return ok;
  }
  function visible(lay) {
    if (lay.status !== "live") return false;
    if (lay.kind === "glow" && !(intensity(lay) > 0.002)) return false;
    var g = lay.group && G[lay.group];
    if (g && shownMember(lay.group) !== lay.id && !(fading(g) && g.from === lay.id)) return false;
    return !lay.fg || fgLive(lay);
  }
  // Weights of a group crossfade: the member earlier in the container draws normally, the later
  // one adds with plus-lighter, so the pair is lerp(from, want, mix) in premultiplied space.
  function mixStyle(lay, v) {
    var g = G[lay.group], w = 1, mode = "";
    if (v && g && fading(g) && (lay.id === g.want || lay.id === g.from)) {
      var other = L[lay.id === g.want ? g.from : g.want], kids = lay.el.parentNode ? lay.el.parentNode.children : [];
      w = lay.id === g.want ? g.mix : 1 - g.mix;
      if (Array.prototype.indexOf.call(kids, lay.el) > Array.prototype.indexOf.call(kids, other.el)) mode = "plus-lighter";
    }
    var op = w >= 1 ? "" : String(r3(w));
    if (op !== lay.shownOp) { lay.el.style.opacity = op; lay.shownOp = op; }
    if (mode !== lay.shownMode) { lay.el.style.mixBlendMode = mode; lay.shownMode = mode; }
  }
  function apply(lay) {
    var v = visible(lay);
    if (lay.group) mixStyle(lay, v);
    if (v === lay.vis) return;
    lay.vis = v;
    lay.el.style.visibility = v ? "visible" : "hidden";
    if (v && lay.kind === "frames") drawFrames(lay);
  }
  function refreshAll() {
    for (var id in L) apply(L[id]);
  }

  // A group member that stands in for a missing wanted member shows the photo pose; the member
  // a crossfade comes from keeps its own pose.
  function effectiveT(lay) {
    var g = lay.group && G[lay.group];
    if (!g || g.want === lay.id) return lay.t;
    return fading(g) && g.from === lay.id ? lay.t : 0;
  }
  function drawFrames(lay) {
    if (lay.kind !== "frames" || !lay.frames) return;
    var t = effectiveT(lay), f = lay.frames, n = f.length, x = t * (n - 1), i, frac;
    if (lay.nearest) { i = Math.min(n - 1, Math.round(x)); frac = 0; }
    else {
      i = Math.floor(x); frac = r3(x - i);
      if (i >= n - 1) { i = n - 1; frac = 0; }
      else if (frac >= 1) { i += 1; frac = 0; }
    }
    if (i === lay.shownA && frac === lay.shownFrac) return;
    // Every src below is an already decoded image, so a swap paints on the next frame.
    var a = lay.imgs[0], b = lay.imgs[1];
    if (lay.shownA !== i) { a.src = f[i].src; lay.shownA = i; }
    if (frac > 0) {
      if (lay.shownB !== i + 1) { b.src = f[i + 1].src; lay.shownB = i + 1; }
      if (frac !== lay.shownFrac) { a.style.opacity = String(r3(1 - frac)); b.style.opacity = String(frac); }
      if (!(lay.shownFrac > 0)) b.style.visibility = "inherit";
    } else if (lay.shownFrac !== 0) {
      a.style.opacity = "1";
      b.style.visibility = "hidden";
    }
    lay.shownFrac = frac;
  }
  function fix(v) { return Math.round(v * 1e6) / 1e6 || 0; }
  function turn(lay) {
    var d = lay.deg % 360;
    d = Math.round(d * 100) / 100;
    if (d === lay.shownDeg) return;
    lay.shownDeg = d;
    var P = lay.plane, m = P ? mul(mul(P.A, rot(d)), P.inv) : rot(d);
    lay.matrix = [fix(m[0][0]), fix(m[1][0]), fix(m[0][1]), fix(m[1][1])];
    paintRotate(lay);
  }
  // The sprite turned about the pivot at scale s, then area downsampled to plate pixels.
  function paintRotate(lay) {
    var R = lay.rig, s = R.s, b = R.box, r = lay.def.rect, m = lay.matrix;
    if (!lay.sprite || !m) return;
    var px = (R.pivot[0] - b[0]) * s, py = (R.pivot[1] - b[1]) * s, c = R.work.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, R.work.width, R.work.height);
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "low";
    // Canvas setTransform(a, b, c, d, e, f) maps x' = a x + c y + e, y' = b x + d y + f.
    c.setTransform(m[0], m[1], m[2], m[3], px - (m[0] * px + m[2] * py), py - (m[1] * px + m[3] * py));
    c.drawImage(lay.sprite, (r[0] - b[0]) * s, (r[1] - b[1]) * s, r[2] * s, r[3] * s);
    c.setTransform(1, 0, 0, 1, 0, 0);
    var src = R.work;
    for (var k = 0; k < R.steps.length; k++) {
      var dst = R.steps[k].canvas, dc = dst.getContext("2d");
      dc.setTransform(1, 0, 0, 1, 0, 0);
      dc.clearRect(0, 0, dst.width, dst.height);
      dc.imageSmoothingEnabled = true;
      dc.imageSmoothingQuality = R.steps[k].quality;
      dc.drawImage(src, 0, 0, src.width, src.height, 0, 0, dst.width, dst.height);
      src = dst;
    }
  }
  // Glow intensity as render_bay.py computes it: min(1.5, level) * gain.
  function intensity(lay) {
    return r3((lay.level < 1.5 ? lay.level : 1.5) * lay.gain);
  }
  // Alpha passes that build min(1, mask alpha * k): whole units, then the remainder, added.
  function passes(k) {
    var out = [];
    for (var left = r3(k); left > 1e-6; left = r3(left - 1)) out.push(left < 1 ? left : 1);
    return out;
  }
  function paintGlow(lay) {
    var el = lay.el, c = el.getContext("2d"), w = el.width, h = el.height, p = passes(intensity(lay));
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, w, h);
    for (var i = 0; i < p.length; i++) {
      c.globalCompositeOperation = i ? "lighter" : "source-over";
      c.globalAlpha = p[i];
      c.drawImage(lay.maskImg, 0, 0, w, h);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-in";
    c.fillStyle = lay.color;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = "source-over";
  }
  function tint(lay) {
    var k = intensity(lay);
    if ((lay.color !== lay.shownColor || k !== lay.shownLevel) && lay.maskImg) {
      if (k > 0.002) paintGlow(lay);
      lay.shownColor = lay.color;
      lay.shownLevel = k;
    }
    shift(lay);
    apply(lay);
  }
  // A following glow moves by offset_at_pressed times the followed layer's t (0 unless it is live).
  function shift(lay) {
    var f = lay.follow;
    if (!f) return;
    var src = L[f.id], t = src && src.kind === "frames" && src.status === "live" ? src.t : 0, r = lay.def.rect;
    var x = Math.round(f.dx * t / r[2] * 1e5) / 1e3, y = Math.round(f.dy * t / r[3] * 1e5) / 1e3;
    var css = x === 0 && y === 0 ? "" : "translate(" + x + "%, " + y + "%)";
    if (css !== lay.shownShift) { lay.el.style.transform = css; lay.shownShift = css; }
  }

  function setT(id, t) {
    var lay = L[id];
    if (!lay || lay.kind !== "frames") return;
    lay.t = t > 0 ? (t < 1 ? t : 1) : 0;
    if (lay.vis) drawFrames(lay);
    var fl = FOLLOWERS[id];
    if (fl) for (var i = 0; i < fl.length; i++) shift(fl[i]);
  }
  function setAngle(id, deg) {
    var lay = L[id];
    if (!lay || lay.kind !== "rotate") return;
    lay.deg = typeof deg === "number" && isFinite(deg) ? deg : 0;
    if (lay.status === "live") turn(lay);
  }
  function setGlow(id, color, level) {
    var lay = L[id];
    if (!lay || lay.kind !== "glow") return;
    if (typeof color === "string" && color) lay.color = color;
    lay.level = level > 0 ? (level < 1.5 ? level : 1.5) : 0;
    if (lay.status === "live") tint(lay);
  }
  // Show member id of a group; with from and u < 1, crossfade from member from (weight 1 - u).
  function show(group, id, from, u) {
    var g = G[group];
    if (!g) return;
    var mix = typeof u === "number" && u < 1 && typeof from === "string" && from !== id && L[from] ? r3(Math.max(0, u)) : 1;
    var f = mix < 1 ? from : null;
    if (g.want === id && g.from === f && g.mix === mix) return;
    g.want = id; g.from = f; g.mix = mix;
    for (var i = 0; i < g.ids.length; i++) {
      var lay = L[g.ids[i]];
      apply(lay);
      if (lay.vis) drawFrames(lay);
    }
  }

  function boot(manifest, stage, before) {
    generation++;
    if (host && host.parentNode) host.parentNode.removeChild(host);
    L = {};
    G = {};
    BOX = {};
    FOLLOWERS = {};
    var plate = (manifest && manifest.plate) || {};
    PW = num(plate.w, 960);
    PH = num(plate.h, 720);
    host = document.createElement("div");
    host.id = "layers";
    var s = host.style;
    s.position = "absolute"; s.left = "0"; s.top = "0"; s.width = "100%"; s.height = "100%";
    s.overflow = "hidden"; s.pointerEvents = "none";
    stage.insertBefore(host, before || null);
    var list = manifest && Array.isArray(manifest.layers) ? manifest.layers : [];
    list.map(function (d, i) { return { d: d, i: i }; })
      .filter(function (e) { return valid(e.d); })
      .sort(function (a, b) { return (num(a.d.z, 0) - num(b.d.z, 0)) || (a.i - b.i); })
      .forEach(function (e) { if (!L[e.d.id]) make(e.d); });
    Object.keys(L).forEach(function (id) {
      var name = L[id].group;
      if (name) (G[name] || (G[name] = { ids: [], want: null, from: null, mix: 1 })).ids.push(id);
    });
    Object.keys(G).forEach(function (name) {
      G[name].ids.sort(function (a, b) { return (/_n$/.test(b) ? 1 : 0) - (/_n$/.test(a) ? 1 : 0); });
    });
    Object.keys(L).forEach(function (id) {
      var lay = L[id];
      if (lay.follow) (FOLLOWERS[lay.follow.id] || (FOLLOWERS[lay.follow.id] = [])).push(lay);
      if (!lay.fg) return;
      // The other moving parts this clean plate was cut for (wheel_rim beside wheel).
      lay.parts = Object.keys(L).filter(function (o) {
        var q = L[o];
        return o !== id && o.indexOf(lay.fg + "_") === 0 && (q.kind === "frames" || q.kind === "rotate") && q.group !== lay.fg;
      });
    });
    refreshAll();
    return Object.keys(L);
  }

  function fetchManifest(url) {
    url = url || root + "manifest.json";
    root = url.replace(/[^\/]*$/, "");
    // Portfolio build: manifests are inlined (window.RDM) instead of fetched.
    var m = window.RDM && window.RDM[url];
    if (!m) return Promise.reject(new Error("manifest missing"));
    return Promise.resolve(JSON.parse(JSON.stringify(m)));
  }

  window.bayLayers = {
    fetchManifest: fetchManifest,
    boot: boot,
    setT: setT,
    setAngle: setAngle,
    setGlow: setGlow,
    show: show,
    root: function () { return root; },
    // {A, inv} for a rotate layer that turns in a slanted plane, else null.
    plane: function (id) { return L[id] && L[id].plane ? { A: L[id].plane.A, inv: L[id].plane.inv } : null; },
    // [M00, M10, M01, M11] last drawn for a rotate layer (the CSS matrix() order), else null.
    matrix: function (id) { return L[id] && L[id].matrix ? L[id].matrix.slice() : null; },
    ids: function () { return Object.keys(L); },
    status: function (id) { return L[id] ? L[id].status : "none"; },
    info: function (id) { return L[id] ? L[id].def : null; },
    layer: function (id) { return L[id] || null; },
    glowPasses: passes,
    path: path
  };
})();
