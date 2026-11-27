// Lumi Keys Studio - widget toolkit drawn on one 480x320 canvas, the same size and shape
// as the instrument's screen turned sideways. Every widget knows how to draw itself and
// how to take a pointer, so a panel is just a list of them.
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var W = 480, H = 320;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var LABEL = '"Barlow Semi Condensed", "Arial Narrow", sans-serif';
  var MONO = '"IBM Plex Mono", ui-monospace, monospace';

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function label(g, s, x, y, size, color, align, mono, spacing) {
    g.font = (mono ? '500 ' : '600 ') + size + 'px ' + (mono ? MONO : LABEL);
    g.fillStyle = color;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    try { g.letterSpacing = (spacing == null ? 0.4 : spacing) + 'px'; } catch (e) { }
    g.fillText(s, x, y);
    try { g.letterSpacing = '0px'; } catch (e) { }
  }

  function glow(g, x, y, r, color, alpha) {
    var grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, hexa(color, alpha));
    grd.addColorStop(1, hexa(color, 0));
    g.fillStyle = grd;
    g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill();
  }

  function hexa(hex, a) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function mix(a, b, t) {
    var pa = parseInt(a.replace('#', ''), 16), pb = parseInt(b.replace('#', ''), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - t) + ((pb >> 16) & 255) * t);
    var gg = Math.round(((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t);
    var bl = Math.round((pa & 255) * (1 - t) + (pb & 255) * t);
    return 'rgb(' + r + ',' + gg + ',' + bl + ')';
  }

  // --------------------------------------------------------------- knob
  function Knob(o) {
    return {
      type: 'knob', x: o.x, y: o.y, r: o.r || 13, name: o.label, obj: o.obj, key: o.key,
      color: o.color || '#ffb020', fmt: o.fmt, def: o.def == null ? 0.5 : o.def, lastTap: 0,
      hit: function (px, py) {
        var dx = px - this.x, dy = py - (this.y - 2);
        return Math.sqrt(dx * dx + dy * dy) <= this.r + 8;
      },
      down: function (px, py) {
        var self = this, ly = py, lx = px, v = self.obj[self.key], t = performance.now();
        if (t - self.lastTap < 320) { self.obj[self.key] = self.def; if (o.onchange) o.onchange(self.def); }
        self.lastTap = t;
        LK.ui.active = self;
        return {
          move: function (mx, my) {
            v = clamp(v + (ly - my) / 150 + (mx - lx) / 340, 0, 1);
            ly = my; lx = mx;
            self.obj[self.key] = v;
            if (o.onchange) o.onchange(v);
          },
          up: function () { if (LK.ui.active === self) LK.ui.active = null; }
        };
      },
      draw: function (g) {
        var v = this.obj[this.key], cx = this.x, cy = this.y - 2, r = this.r;
        var a0 = Math.PI * 0.75, a1 = Math.PI * 2.25, a = a0 + (a1 - a0) * v;
        g.lineCap = 'round';
        g.strokeStyle = 'rgba(255,255,255,0.09)'; g.lineWidth = 2.6;
        g.beginPath(); g.arc(cx, cy, r + 3.4, a0, a1); g.stroke();
        g.strokeStyle = this.color; g.lineWidth = 2.6;
        g.beginPath(); g.arc(cx, cy, r + 3.4, a0, a); g.stroke();
        var grd = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        grd.addColorStop(0, '#4a4f5a'); grd.addColorStop(0.45, '#22252c'); grd.addColorStop(1, '#14161b');
        g.fillStyle = grd;
        g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 0.8;
        g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.stroke();
        g.strokeStyle = this.color; g.lineWidth = 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * (r * 0.32), cy + Math.sin(a) * (r * 0.32));
        g.lineTo(cx + Math.cos(a) * (r * 0.86), cy + Math.sin(a) * (r * 0.86));
        g.stroke();
        if (this.name) label(g, this.name, cx, cy + r + 10, 7.5, LK.ui.active === this ? '#ffffff' : 'rgba(232,230,223,0.72)');
        if (LK.ui.active === this && this.fmt) label(g, this.fmt(v), cx, cy - r - 9, 8, this.color, 'center', true);
      }
    };
  }

  // --------------------------------------------------------------- slider
  function Slider(o) {
    return {
      type: 'slider', x: o.x, y: o.y, w: o.w || 14, h: o.h || 60, name: o.label,
      obj: o.obj, key: o.key, color: o.color || '#ffb020', def: o.def == null ? 0.5 : o.def, lastTap: 0,
      hit: function (px, py) { return px >= this.x - 6 && px <= this.x + this.w + 6 && py >= this.y - 4 && py <= this.y + this.h + 4; },
      down: function (px, py) {
        var self = this, t = performance.now();
        if (t - self.lastTap < 320) self.obj[self.key] = self.def;
        self.lastTap = t;
        LK.ui.active = self;
        function set(my) { self.obj[self.key] = clamp(1 - (my - self.y) / self.h, 0, 1); if (o.onchange) o.onchange(self.obj[self.key]); }
        set(py);
        return { move: function (mx, my) { set(my); }, up: function () { if (LK.ui.active === self) LK.ui.active = null; } };
      },
      draw: function (g) {
        var v = this.obj[this.key], cx = this.x + this.w / 2;
        g.fillStyle = 'rgba(0,0,0,0.55)';
        rr(g, cx - 2.2, this.y, 4.4, this.h, 2.2); g.fill();
        var fy = this.y + (1 - v) * this.h;
        g.fillStyle = hexa(this.color, 0.75);
        rr(g, cx - 2.2, fy, 4.4, this.y + this.h - fy, 2.2); g.fill();
        var capH = 11, cyy = clamp(fy, this.y, this.y + this.h);
        var grd = g.createLinearGradient(0, cyy - capH / 2, 0, cyy + capH / 2);
        grd.addColorStop(0, '#f2f0ea'); grd.addColorStop(0.5, '#c9c6bd'); grd.addColorStop(1, '#8e8b84');
        g.fillStyle = grd;
        rr(g, this.x, cyy - capH / 2, this.w, capH, 2.5); g.fill();
        g.fillStyle = this.color;
        g.fillRect(this.x + 1, cyy - 0.9, this.w - 2, 1.8);
        if (this.name) label(g, this.name, cx, this.y + this.h + 9, 7, 'rgba(232,230,223,0.7)');
      }
    };
  }

  // --------------------------------------------------------------- button
  function Button(o) {
    return {
      type: 'button', x: o.x, y: o.y, w: o.w, h: o.h, name: o.label, color: o.color || '#ffb020',
      lit: o.lit || function () { return false; }, onTap: o.onTap, sub: o.sub, radius: o.radius == null ? 3 : o.radius,
      pressed: 0,
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function () {
        var self = this;
        self.pressed = 1;
        if (o.onTap) o.onTap();
        return {
          move: function () { }, up: function () { self.pressed = 0; if (o.onRelease) o.onRelease(); }
        };
      },
      draw: function (g) {
        var on = this.lit(), c = this.color;
        var grd = g.createLinearGradient(0, this.y, 0, this.y + this.h);
        if (on) { grd.addColorStop(0, mix(c, '#ffffff', 0.35)); grd.addColorStop(1, c); }
        else { grd.addColorStop(0, this.pressed ? '#333842' : '#2a2e37'); grd.addColorStop(1, this.pressed ? '#20242b' : '#171a20'); }
        if (on) { g.save(); g.shadowColor = hexa(c, 0.8); g.shadowBlur = 9; }
        g.fillStyle = grd;
        rr(g, this.x, this.y, this.w, this.h, this.radius); g.fill();
        if (on) g.restore();
        g.strokeStyle = on ? hexa(c, 0.9) : 'rgba(255,255,255,0.1)'; g.lineWidth = 0.8;
        rr(g, this.x + 0.4, this.y + 0.4, this.w - 0.8, this.h - 0.8, this.radius); g.stroke();
        if (this.name) label(g, this.name, this.x + this.w / 2, this.y + this.h / 2 + (this.sub ? -3 : 0),
          o.size || 8, on ? '#0c0d10' : 'rgba(232,230,223,0.85)');
        if (this.sub) label(g, this.sub(), this.x + this.w / 2, this.y + this.h / 2 + 6, 6.5, on ? 'rgba(0,0,0,0.6)' : 'rgba(232,230,223,0.5)', 'center', true);
      }
    };
  }

  // --------------------------------------------------------------- segmented selector
  function Selector(o) {
    return {
      type: 'selector', x: o.x, y: o.y, w: o.w, h: o.h, items: o.items, obj: o.obj, key: o.key,
      color: o.color || '#ffb020', name: o.label,
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px) {
        var i = clamp(Math.floor((px - this.x) / (this.w / this.items.length)), 0, this.items.length - 1);
        this.obj[this.key] = i;
        if (o.onchange) o.onchange(i);
        return { move: function () { }, up: function () { } };
      },
      draw: function (g) {
        var n = this.items.length, cw = this.w / n, sel = this.obj[this.key];
        g.fillStyle = 'rgba(0,0,0,0.45)';
        rr(g, this.x, this.y, this.w, this.h, 3); g.fill();
        for (var i = 0; i < n; i++) {
          var on = i === sel, cx = this.x + cw * i;
          if (on) {
            g.fillStyle = hexa(this.color, 0.92);
            rr(g, cx + 1, this.y + 1, cw - 2, this.h - 2, 2.4); g.fill();
          }
          label(g, this.items[i], cx + cw / 2, this.y + this.h / 2, 7.5, on ? '#0c0d10' : 'rgba(232,230,223,0.7)');
        }
        g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.8;
        rr(g, this.x + 0.4, this.y + 0.4, this.w - 0.8, this.h - 0.8, 3); g.stroke();
        if (this.name) label(g, this.name, this.x + this.w / 2, this.y - 6, 7, 'rgba(232,230,223,0.6)');
      }
    };
  }

  // --------------------------------------------------------------- step grid
  function StepGrid(o) {
    return {
      type: 'grid', x: o.x, y: o.y, w: o.w, h: o.h, rows: o.rows, cols: o.cols,
      labelW: o.labelW || 46, get: o.get, set: o.set, rowLabel: o.rowLabel, rowColor: o.rowColor,
      playhead: o.playhead, onRow: o.onRow, sel: o.sel,
      cellBox: function (r, c) {
        var gw = (this.w - this.labelW) / this.cols, gh = this.h / this.rows;
        return { x: this.x + this.labelW + c * gw, y: this.y + r * gh, w: gw - 1.5, h: gh - 1.5 };
      },
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px, py) {
        var gh = this.h / this.rows, r = clamp(Math.floor((py - this.y) / gh), 0, this.rows - 1);
        if (px < this.x + this.labelW) { if (this.onRow) this.onRow(r); return { move: function () { }, up: function () { } }; }
        var gw = (this.w - this.labelW) / this.cols;
        var c = clamp(Math.floor((px - this.x - this.labelW) / gw), 0, this.cols - 1);
        if (this.onRow) this.onRow(r, true);
        var self = this, last = c, mode = null;
        function paint(cc) {
          var v = self.get(r, cc);
          if (mode === null) mode = v === 0 ? 1 : v === 1 ? 2 : 0;
          self.set(r, cc, mode);
        }
        paint(c);
        return {
          move: function (mx) {
            var cc = clamp(Math.floor((mx - self.x - self.labelW) / gw), 0, self.cols - 1);
            if (cc !== last) { last = cc; var v = self.get(r, cc); self.set(r, cc, mode === 0 ? 0 : mode); }
          },
          up: function () { }
        };
      },
      draw: function (g) {
        var ph = this.playhead ? this.playhead() : -1, sel = this.sel ? this.sel() : -1;
        for (var r = 0; r < this.rows; r++) {
          var col = this.rowColor(r);
          var box0 = this.cellBox(r, 0);
          if (r === sel) {
            g.fillStyle = 'rgba(255,255,255,0.05)';
            rr(g, this.x, box0.y - 0.5, this.w, box0.h + 1, 2); g.fill();
          }
          label(g, this.rowLabel(r), this.x + 4, box0.y + box0.h / 2, 8, r === sel ? '#ffffff' : 'rgba(232,230,223,0.75)', 'left');
          for (var c = 0; c < this.cols; c++) {
            var b = this.cellBox(r, c), v = this.get(r, c);
            var beat = Math.floor(c / 4) % 2 === 0;
            g.fillStyle = v === 2 ? col : v === 1 ? hexa(col, 0.62) : beat ? 'rgba(255,255,255,0.075)' : 'rgba(255,255,255,0.035)';
            if (v) { g.save(); g.shadowColor = hexa(col, 0.7); g.shadowBlur = v === 2 ? 8 : 4; }
            rr(g, b.x, b.y, b.w, b.h, 1.6); g.fill();
            if (v) g.restore();
            if (c === ph) {
              g.fillStyle = 'rgba(255,255,255,0.16)';
              rr(g, b.x, b.y, b.w, b.h, 1.6); g.fill();
            }
          }
        }
      }
    };
  }

  // --------------------------------------------------------------- keyboard
  var WHITE = [0, 2, 4, 5, 7, 9, 11], BLACK = [1, 3, 6, 8, 10];
  function Keyboard(o) {
    return {
      type: 'keys', x: o.x, y: o.y, w: o.w, h: o.h, start: o.start, octaves: o.octaves || 2,
      color: o.color || '#ffb020', onNoteOn: o.onNoteOn, onNoteOff: o.onNoteOff, held: o.held,
      whiteW: function () { return this.w / (7 * this.octaves); },
      keyAt: function (px, py) {
        var ww = this.whiteW(), bw = ww * 0.62, bh = this.h * 0.6;
        if (py - this.y < bh) {
          for (var o2 = 0; o2 < this.octaves; o2++) {
            for (var i = 0; i < BLACK.length; i++) {
              var wi = o2 * 7 + [0, 1, 3, 4, 5][i];
              var bx = this.x + (wi + 1) * ww - bw / 2;
              if (px >= bx && px <= bx + bw) return this.start + o2 * 12 + BLACK[i];
            }
          }
        }
        var w = clamp(Math.floor((px - this.x) / ww), 0, 7 * this.octaves - 1);
        return this.start + Math.floor(w / 7) * 12 + WHITE[w % 7];
      },
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px, py, id) {
        var self = this, midi = this.keyAt(px, py);
        var vel = clamp(0.45 + (py - this.y) / this.h * 0.55, 0.3, 1);
        self.onNoteOn(midi, vel, id);
        return {
          move: function (mx, my) {
            var m2 = self.keyAt(mx, my);
            if (m2 !== midi) { self.onNoteOff(midi, id); midi = m2; self.onNoteOn(midi, vel, id, true); }
          },
          up: function () { self.onNoteOff(midi, id); }
        };
      },
      draw: function (g) {
        var ww = this.whiteW(), bw = ww * 0.62, bh = this.h * 0.6, held = this.held ? this.held() : {};
        for (var i = 0; i < 7 * this.octaves; i++) {
          var m = this.start + Math.floor(i / 7) * 12 + WHITE[i % 7];
          var x = this.x + i * ww, on = held[m];
          var grd = g.createLinearGradient(0, this.y, 0, this.y + this.h);
          if (on) { grd.addColorStop(0, mix(this.color, '#ffffff', 0.55)); grd.addColorStop(1, this.color); }
          else { grd.addColorStop(0, '#f4f2ec'); grd.addColorStop(0.82, '#dedbd2'); grd.addColorStop(1, '#bdb9ae'); }
          g.fillStyle = grd;
          rr(g, x + 0.6, this.y, ww - 1.2, this.h, 2.4); g.fill();
          if (WHITE[i % 7] === 0) label(g, 'C' + (Math.floor(m / 12) - 1), x + ww / 2, this.y + this.h - 8, 7, 'rgba(20,22,28,0.55)');
        }
        for (var o2 = 0; o2 < this.octaves; o2++) {
          for (var k = 0; k < BLACK.length; k++) {
            var wi = o2 * 7 + [0, 1, 3, 4, 5][k];
            var bx = this.x + (wi + 1) * ww - bw / 2, m2 = this.start + o2 * 12 + BLACK[k], on2 = held[m2];
            var bg = g.createLinearGradient(0, this.y, 0, this.y + bh);
            if (on2) { bg.addColorStop(0, mix(this.color, '#ffffff', 0.3)); bg.addColorStop(1, this.color); }
            else { bg.addColorStop(0, '#2b2f38'); bg.addColorStop(1, '#0e1014'); }
            g.fillStyle = bg;
            rr(g, bx, this.y, bw, bh, 2); g.fill();
          }
        }
      }
    };
  }

  // --------------------------------------------------------------- pads
  function PadGrid(o) {
    return {
      type: 'pads', x: o.x, y: o.y, w: o.w, h: o.h, cols: o.cols || 4, rows: o.rows || 4,
      color: o.color || '#ff5d8f', onDown: o.onDown, sel: o.sel, name: o.name, hitLevel: o.hitLevel,
      box: function (i) {
        var cw = this.w / this.cols, ch = this.h / this.rows;
        return { x: this.x + (i % this.cols) * cw, y: this.y + Math.floor(i / this.cols) * ch, w: cw - 3, h: ch - 3 };
      },
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px, py) {
        var cw = this.w / this.cols, ch = this.h / this.rows;
        var c = clamp(Math.floor((px - this.x) / cw), 0, this.cols - 1);
        var r = clamp(Math.floor((py - this.y) / ch), 0, this.rows - 1);
        this.onDown(r * this.cols + c);
        return { move: function () { }, up: function () { } };
      },
      draw: function (g) {
        for (var i = 0; i < this.cols * this.rows; i++) {
          var b = this.box(i), on = this.hitLevel ? this.hitLevel(i) : 0, sel = this.sel && this.sel() === i;
          var grd = g.createLinearGradient(0, b.y, 0, b.y + b.h);
          grd.addColorStop(0, '#2b2f38'); grd.addColorStop(1, '#171a20');
          g.fillStyle = grd;
          rr(g, b.x, b.y, b.w, b.h, 4); g.fill();
          if (on > 0.01) {
            g.save(); g.globalAlpha = Math.min(1, on);
            g.fillStyle = hexa(this.color, 0.85);
            rr(g, b.x, b.y, b.w, b.h, 4); g.fill();
            g.restore();
          }
          g.strokeStyle = sel ? '#ffffff' : 'rgba(255,255,255,0.12)';
          g.lineWidth = sel ? 1.4 : 0.8;
          rr(g, b.x + 0.5, b.y + 0.5, b.w - 1, b.h - 1, 4); g.stroke();
          label(g, this.name(i), b.x + b.w / 2, b.y + b.h - 8, 7, on > 0.3 ? '#12141a' : 'rgba(232,230,223,0.8)');
          label(g, String(i + 1), b.x + 5, b.y + 7, 6, 'rgba(232,230,223,0.35)', 'left', true);
        }
      }
    };
  }

  // --------------------------------------------------------------- mixer fader
  function Fader(o) {
    return {
      type: 'fader', x: o.x, y: o.y, w: o.w, h: o.h, obj: o.obj, key: o.key, color: o.color,
      name: o.label, meter: o.meter,
      hit: function (px, py) { return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px, py) {
        var self = this;
        function set(my) { self.obj[self.key] = clamp(1 - (my - self.y) / self.h, 0, 1); if (o.onchange) o.onchange(); }
        set(py);
        LK.ui.active = self;
        return { move: function (mx, my) { set(my); }, up: function () { if (LK.ui.active === self) LK.ui.active = null; } };
      },
      draw: function (g) {
        var v = this.obj[this.key], cx = this.x + this.w / 2;
        g.fillStyle = 'rgba(0,0,0,0.5)';
        rr(g, cx - 2, this.y, 4, this.h, 2); g.fill();
        var m = this.meter ? this.meter() : 0;
        g.fillStyle = hexa(this.color, 0.85);
        var mh = m * this.h;
        rr(g, cx + 5, this.y + this.h - mh, 3, mh, 1.5); g.fill();
        var fy = this.y + (1 - v) * this.h;
        var grd = g.createLinearGradient(0, fy - 6, 0, fy + 6);
        grd.addColorStop(0, '#e9e6de'); grd.addColorStop(0.5, '#b6b2a8'); grd.addColorStop(1, '#7c7972');
        g.fillStyle = grd;
        rr(g, cx - 7, fy - 5.5, 14, 11, 2.4); g.fill();
        g.fillStyle = this.color; g.fillRect(cx - 6, fy - 0.8, 12, 1.6);
      }
    };
  }

  function Custom(o) {
    return {
      type: 'custom', x: o.x, y: o.y, w: o.w || 0, h: o.h || 0, draw: o.draw,
      hit: function (px, py) { return o.onDown && px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h; },
      down: function (px, py) { var h = o.onDown(px, py); return h || { move: function () { }, up: function () { } }; }
    };
  }

  LK.ui = {
    W: W, H: H, rr: rr, label: label, glow: glow, hexa: hexa, mix: mix, clamp: clamp,
    LABEL: LABEL, MONO: MONO, active: null,
    Knob: Knob, Slider: Slider, Button: Button, Selector: Selector, StepGrid: StepGrid,
    Keyboard: Keyboard, PadGrid: PadGrid, Fader: Fader, Custom: Custom
  };
})(window.LK);
