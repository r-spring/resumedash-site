/* The helm desk photo and its layers on a canvas: a port of
   multi_console/programs/helm_desk/layers.py (LayerSet, itself the engine bay's rules). The frames
   come from WebP atlases built from starships/helm/layers (long sequences thinned), described in
   hd-assets.js. The Pygame version's ring of pre-turned wheel images is a speed measure for the
   Pi; here the canvas turns each part directly.

   Rules kept from the Pygame version: layers drawn in z order over the base photo; a frames
   layer at pose t shows frame t*(n-1), two neighbours mixed as a premultiplied lerp (or the
   nearest one with blend "nearest"); a frames layer at rest adds nothing unless a clean plate
   (X_bg) was cut for it; group members show one at a time and can crossfade; rotate layers
   turn in their own plane, M = A R(deg) A^-1 about the pivot; glows tint a mask with a colour
   and blend it (screen, plus-lighter, color-dodge, soft-light) at min(1.5, level) * gain,
   riding the part they follow. */
(function () {
  "use strict";
  var A = window.HD_ASSETS;
  var GLOW_MAX = 1.5;
  var MODES = { screen: "screen", "plus-lighter": "lighter", "color-dodge": "color-dodge", "soft-light": "soft-light" };

  function clamp(v, lo, hi) { lo = lo === undefined ? 0 : lo; hi = hi === undefined ? 1 : hi; return Math.max(lo, Math.min(hi, v)); }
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
    return [[a[1][1] / det, -a[0][1] / det], [-a[1][0] / det, a[0][0] / det]];
  }
  function canvas(w, h) {
    var c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function Hit(spec) {
    if (spec.circle) {
      var c = spec.circle;
      this.round = true; this.cx = c[0]; this.cy = c[1]; this.r = c[2];
      this.x = c[0] - c[2]; this.y = c[1] - c[2]; this.w = this.h = 2 * c[2];
    } else {
      var r = spec.rect;
      this.round = false; this.x = r[0]; this.y = r[1]; this.w = r[2]; this.h = r[3];
      this.cx = r[0] + r[2] / 2; this.cy = r[1] + r[3] / 2; this.r = Math.min(r[2], r[3]) / 2;
    }
    this.mask = null;
  }
  Hit.prototype.contains = function (x, y) {
    if (this.round) {
      if ((x - this.cx) * (x - this.cx) + (y - this.cy) * (y - this.cy) > this.r * this.r) return false;
    } else if (!(this.x <= x && x < this.x + this.w && this.y <= y && y < this.y + this.h)) return false;
    if (!this.mask) return true;
    var m = this.mask, i = Math.floor(x * m.w / A.plate.w), j = Math.floor(y * m.h / A.plate.h);
    if (i < 0 || j < 0 || i >= m.w || j >= m.h) return false;
    var bit = j * m.w + i;
    return (m.bytes[bit >> 3] >> (7 - (bit & 7)) & 1) === 1;
  };

  function decodeMask(m) {
    var bin = atob(m.bits), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { w: m.w, h: m.h, bytes: bytes };
  }

  function LayerSet(onReady) {
    var self = this;
    this.pw = A.plate.w; this.ph = A.plate.h;
    this.layers = []; this.byId = {}; this.groups = {}; this.want = {}; this.fading = {};
    this.controls = {};
    Object.keys(A.controls).forEach(function (k) { self.controls[k] = new Hit(A.controls[k]); });
    var entries = A.layers.map(function (d, i) { return [d, i]; });
    entries.sort(function (a, b) { return (a[0].z || 0) - (b[0].z || 0) || a[1] - b[1]; });
    entries.forEach(function (e) {
      var d = e[0], bg = /^(.+)_bg$/.exec(d.id);
      var lay = {
        id: d.id, kind: d.kind, d: d, rect: d.rect, group: d.group || null, fg: bg ? bg[1] : null,
        t: 0, deg: 0, level: 0, color: [255, 255, 255], restDraw: false,
        nearest: d.kind === "frames" && d.blend === "nearest",
        blend: d.kind === "glow" ? (MODES[d.blend] ? d.blend : "screen") : null,
        gain: d.kind === "glow" ? Math.min(4, Math.max(0, d.gain == null ? 1 : d.gain)) : 1,
        follow: d.follows && d.kind === "glow" ? [d.follows.layer, d.follows.offset_at_pressed[0], d.follows.offset_at_pressed[1]] : null,
        M: null, scratch: null, tint: null, tintKey: ""
      };
      lay.pivot = d.pivot || [d.rect[0] + d.rect[2] / 2, d.rect[1] + d.rect[3] / 2];
      lay.pivotSet = !!d.pivot;
      lay.minDeg = d.min_deg == null ? -120 : d.min_deg;
      lay.maxDeg = d.max_deg == null ? 120 : d.max_deg;
      lay.restDeg = d.rest_deg == null ? 0 : d.rest_deg;
      lay.drawDeg = d.affine && d.plane_min_deg != null && d.plane_max_deg != null ? [d.plane_min_deg, d.plane_max_deg] : [lay.minDeg, lay.maxDeg];
      lay.travel = d.travel_px || null;
      lay.loopS = d.loop_s >= 0.1 ? d.loop_s : null;
      lay.agitS = d.agit_s >= 0.1 ? d.agit_s : null;
      lay.bell = Array.isArray(d.bell) ? d.bell.map(function (v) { return clamp(v); }) : [];
      lay.stripU = typeof d.strip_u === "number" ? clamp(d.strip_u) : null;
      lay.spec = d;
      if (d.kind === "rotate") {
        if (d.ellipse && d.ellipse.ratio >= 0.2 && d.ellipse.ratio < 0.999) {
          var ax = d.ellipse.major_axis_deg || 0;
          lay.A = mul(mul(rot(ax), [[1, 0], [0, d.ellipse.ratio]]), rot(-ax));
        } else if (d.affine) lay.A = d.affine;
        else lay.A = [[1, 0], [0, 1]];
        lay.Ainv = inverse(lay.A);
      }
      self.layers.push(lay);
      self.byId[lay.id] = lay;
      if (lay.group) (self.groups[lay.group] = self.groups[lay.group] || []).push(lay.id);
    });
    Object.keys(this.groups).forEach(function (name) {
      self.groups[name].sort(function (a, b) { return (a.slice(-2) === "_n" ? 0 : 1) - (b.slice(-2) === "_n" ? 0 : 1); });
      self.want[name] = null;
      self.fading[name] = null;
    });
    this.layers.forEach(function (lay) {
      if (!lay.fg) return;
      if (self.byId[lay.fg]) self.byId[lay.fg].restDraw = true;
      (self.groups[lay.fg] || []).forEach(function (m) { self.byId[m].restDraw = true; });
    });
    // Images: the base photo and the atlases. Drawing waits for all of them.
    var pending = 1 + A.atlases.length;
    function done() { if (--pending === 0) { self.ready = true; if (onReady) onReady(); } }
    this.ready = false;
    this.base = new Image();
    this.base.onload = done;
    this.base.src = A.base;
    this.atlases = A.atlases.map(function (src) {
      var img = new Image();
      img.onload = done;
      img.src = src;
      return img;
    });
  }

  LayerSet.prototype.info = function (id) { return this.byId[id] || null; };
  LayerSet.prototype.shownMember = function (name) {
    var w = this.want[name];
    if (w && this.byId[w]) return w;
    return (this.groups[name] || [])[0] || null;
  };
  LayerSet.prototype.visible = function (lay) {
    if (lay.kind === "glow" && !(Math.min(GLOW_MAX, lay.level) * lay.gain > 0.002)) return false;
    if (lay.group && this.groups[lay.group] && this.shownMember(lay.group) !== lay.id) return false;
    return true;
  };
  LayerSet.prototype.effectiveT = function (lay) {
    if (lay.group && this.groups[lay.group] && this.want[lay.group] !== lay.id) return 0;
    return lay.t;
  };
  LayerSet.prototype.setT = function (id, t) {
    var lay = this.byId[id];
    if (lay && lay.kind === "frames") lay.t = !(t > 0) ? 0 : t > 1 ? 1 : t;
  };
  LayerSet.prototype.setAngle = function (id, deg) {
    var lay = this.byId[id];
    if (lay && lay.kind === "rotate") lay.deg = isFinite(deg) ? deg : 0;
  };
  LayerSet.prototype.setGlow = function (id, color, level) {
    var lay = this.byId[id];
    if (lay && lay.kind === "glow") {
      lay.color = color;
      lay.level = !(level > 0) ? 0 : level > GLOW_MAX ? GLOW_MAX : level;
    }
  };
  LayerSet.prototype.show = function (group, id) { if (group in this.want) this.want[group] = id; };
  LayerSet.prototype.fade = function (group, id, t, u) {
    if (!(group in this.want)) return;
    u = u === undefined ? 1 : u;
    this.fading[group] = id && u < 1 ? [id, clamp(t || 0), clamp(u)] : null;
  };

  // Draw in plate coordinates: the caller has set the plate transform and the clip.
  LayerSet.prototype.draw = function (ctx) {
    if (!this.ready) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.base, 0, 0, this.pw, this.ph);
    for (var i = 0; i < this.layers.length; i++) {
      var lay = this.layers[i];
      if (!this.visible(lay)) continue;
      if (lay.kind === "frames") this.drawFrames(ctx, lay);
      else if (lay.kind === "rotate") this.drawRotate(ctx, lay);
      else if (lay.kind === "glow") this.drawGlow(ctx, lay);
      else this.blit(ctx, lay.d.sprite, lay.rect[0], lay.rect[1], lay.rect[2], lay.rect[3]);
    }
  };
  LayerSet.prototype.blit = function (ctx, s, x, y, w, h) {
    ctx.drawImage(this.atlases[s[0]], s[1], s[2], s[3], s[4], x, y, w, h);
  };
  LayerSet.prototype.frameParts = function (lay, t, weight) {
    var n = lay.d.frames.length, x = t * (n - 1);
    weight = weight === undefined ? 1 : weight;
    if (lay.nearest) return [[lay, Math.min(n - 1, Math.floor(x + 0.5)), weight]];
    var i = Math.floor(x), f = x - i;
    if (i >= n - 1) return [[lay, n - 1, weight]];
    if (f <= 0.001) return [[lay, i, weight]];
    if (f >= 0.999) return [[lay, i + 1, weight]];
    return [[lay, i, weight * (1 - f)], [lay, i + 1, weight * f]];
  };
  LayerSet.prototype.drawFrames = function (ctx, lay) {
    var t = this.effectiveT(lay);
    var fade = lay.group ? this.fading[lay.group] : null;
    var old = fade ? this.byId[fade[0]] : null;
    if (!old || old === lay || old.kind !== "frames") {
      if (t < 1e-4 && !lay.restDraw) return;
      this.composite(ctx, lay, this.frameParts(lay, t));
      return;
    }
    var u = fade[2];
    this.composite(ctx, lay, this.frameParts(lay, t, u).concat(this.frameParts(old, fade[1], 1 - u)));
  };
  LayerSet.prototype.composite = function (ctx, lay, parts) {
    parts = parts.filter(function (p) { return p[2] > 0.002; });
    if (!parts.length) return;
    var r = lay.rect;
    if (parts.length === 1) {
      this.part(ctx, parts[0][0], parts[0][1], r[0], r[1]);
      return;
    }
    // Premultiplied lerp: the weighted parts added on a clear canvas, then laid on the photo.
    if (!lay.scratch) {
      lay.scratch = canvas(r[2] * 2, r[3] * 2);
      lay.sctx = lay.scratch.getContext("2d");
    }
    var c = lay.sctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.clearRect(0, 0, lay.scratch.width, lay.scratch.height);
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.imageSmoothingQuality = "high";
    for (var i = 0; i < parts.length; i++) {
      c.globalCompositeOperation = i ? "lighter" : "source-over";
      c.globalAlpha = parts[i][2];
      this.part(c, parts[i][0], parts[i][1], 0, 0);
    }
    ctx.drawImage(lay.scratch, r[0], r[1], r[2], r[3]);
  };
  LayerSet.prototype.part = function (ctx, lay, i, x, y) {
    var s = lay.d.frames[i], c = lay.d.crop;
    this.blit(ctx, s, x + c[0], y + c[1], c[2], c[3]);
  };
  LayerSet.prototype.drawRotate = function (ctx, lay) {
    var r = lay.rect, deg = lay.deg;
    var q = Math.round((deg % 360) * 10) / 10;
    if (q === 0) {
      this.blit(ctx, lay.d.sprite, r[0], r[1], r[2], r[3]);
      return;
    }
    var M = mul(mul(lay.A, rot(q)), lay.Ainv), p = lay.pivot;
    ctx.save();
    ctx.translate(p[0], p[1]);
    ctx.transform(M[0][0], M[1][0], M[0][1], M[1][1], 0, 0);
    ctx.translate(-p[0], -p[1]);
    this.blit(ctx, lay.d.sprite, r[0], r[1], r[2], r[3]);
    ctx.restore();
  };
  LayerSet.prototype.drawGlow = function (ctx, lay) {
    var r = lay.rect, key = lay.color.join(",");
    if (!lay.tint || lay.tintKey !== key) {
      if (!lay.tint) { lay.tint = canvas(r[2], r[3]); }
      var c = lay.tint.getContext("2d");
      c.globalCompositeOperation = "source-over";
      c.clearRect(0, 0, lay.tint.width, lay.tint.height);
      this.blit(c, lay.d.sprite, 0, 0, lay.tint.width, lay.tint.height);
      c.globalCompositeOperation = "source-in";
      c.fillStyle = "rgb(" + key + ")";
      c.fillRect(0, 0, lay.tint.width, lay.tint.height);
      lay.tintKey = key;
    }
    var ox = 0, oy = 0;
    if (lay.follow) {
      var part = this.byId[lay.follow[0]];
      var t = part && part.kind === "frames" ? this.effectiveT(part) : 0;
      ox = lay.follow[1] * t; oy = lay.follow[2] * t;
    }
    var k = Math.min(GLOW_MAX, lay.level) * lay.gain;
    ctx.save();
    ctx.globalCompositeOperation = MODES[lay.blend];
    // The strength k is min(1, mask * k) per pixel; past 1 a second pass fills the glow out.
    ctx.globalAlpha = Math.min(1, k);
    ctx.drawImage(lay.tint, r[0] + ox, r[1] + oy, r[2], r[3]);
    if (k > 1) {
      ctx.globalAlpha = Math.min(1, k - 1);
      ctx.drawImage(lay.tint, r[0] + ox, r[1] + oy, r[2], r[3]);
    }
    ctx.restore();
  };

  window.HD_LAYERS = { LayerSet: LayerSet, Hit: Hit, clamp: clamp, mul: mul, rot: rot, inverse: inverse };
})();
