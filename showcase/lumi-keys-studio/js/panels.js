// Lumi Keys Studio - the eight panels. Each one is a list of widgets plus its own skin,
// drawn into the 480x320 screen. Swipe or use the arrows in the header to change panel.
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var U, A, S, P;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var list = [], headerWidgets = [];

  function pct(v) { return Math.round(v * 100) + '%'; }
  function hz(v) { return Math.round(90 + Math.pow(v, 2.2) * 5200) + ' Hz'; }
  function ms(v) { return Math.round(40 + Math.pow(v, 1.6) * 1100) + ' ms'; }
  function semis(v) { return ((v - 0.5) * 24).toFixed(1) + ' st'; }

  // ---------------------------------------------------------------- skins
  function plate(g, x, y, w, h, c0, c1, r) {
    var grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, c0); grd.addColorStop(1, c1);
    g.fillStyle = grd;
    U.rr(g, x, y, w, h, r == null ? 4 : r); g.fill();
  }
  function hairlines(g, x, y, w, h, alpha) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = 'rgba(255,255,255,' + alpha + ')'; g.lineWidth = 0.4;
    for (var i = 0; i < h; i += 3) { g.beginPath(); g.moveTo(x, y + i); g.lineTo(x + w, y + i); g.stroke(); }
    g.restore();
  }
  function screw(g, x, y) {
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.beginPath(); g.arc(x, y, 2.6, 0, 6.2832); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x - 1.6, y - 1.6); g.lineTo(x + 1.6, y + 1.6); g.stroke();
  }

  // ---------------------------------------------------------------- header
  function buildHeader() {
    headerWidgets = [
      U.Button({
        x: 3, y: 4, w: 21, h: 22, label: '<', color: '#8892a4', size: 12,
        lit: function () { return false; }, onTap: function () { LK.app.gotoPanel(S.panel - 1); }
      }),
      U.Button({
        x: 456, y: 4, w: 21, h: 22, label: '>', color: '#8892a4', size: 12,
        lit: function () { return false; }, onTap: function () { LK.app.gotoPanel(S.panel + 1); }
      }),
      U.Custom({                                   // panel dots
        x: 196, y: 6, w: 96, h: 18,
        onDown: function (px) {
          var i = clamp(Math.floor((px - 198) / 12), 0, list.length - 1);
          LK.app.gotoPanel(i);
          return null;
        },
        draw: function (g) {
          for (var i = 0; i < list.length; i++) {
            var on = i === S.panel;
            g.fillStyle = on ? list[i].accent : 'rgba(255,255,255,0.22)';
            g.beginPath(); g.arc(204 + i * 12, 15, on ? 3.4 : 2.2, 0, 6.2832); g.fill();
          }
        }
      }),
      U.Button({
        x: 296, y: 5, w: 34, h: 20, label: 'PLAY', color: '#57e39b', size: 9,
        lit: function () { return S.playing; },
        onTap: function () { S.playing ? LK.app.stop() : LK.app.play(); }
      }),
      U.Button({
        x: 333, y: 5, w: 30, h: 20, label: 'REC', color: '#ff4d5e', size: 8,
        lit: function () { return S.rec; }, onTap: function () { LK.app.toggleRec(); }
      }),
      U.Custom({                                   // tempo: drag to change
        x: 367, y: 5, w: 50, h: 20,
        onDown: function (px, py) {
          var start = S.bpm, ly = py;
          return {
            move: function (mx, my) { LK.app.setBpm(start + (ly - my) * 0.6); },
            up: function () { }
          };
        },
        draw: function (g) {
          plate(g, 367, 5, 50, 20, '#1a1d24', '#0f1116', 3);
          U.label(g, String(S.bpm), 388, 13, 11, '#ffb020', 'center', true);
          U.label(g, 'BPM', 388, 21, 6, 'rgba(232,230,223,0.45)');
        }
      }),
      U.Custom({                                   // bar and beat readout
        x: 420, y: 5, w: 32, h: 20,
        draw: function (g) {
          var b = S.playing ? LK.app.beatNow() : 0;
          var lb = LK.app.loopBeats();
          var inLoop = ((b % lb) + lb) % lb;
          var bar = Math.floor(inLoop / 4) + 1, beat = Math.floor(inLoop % 4) + 1;
          plate(g, 420, 5, 32, 20, '#1a1d24', '#0f1116', 3);
          U.label(g, bar + '.' + beat, 436, 15, 9, S.playing ? '#57e39b' : 'rgba(232,230,223,0.4)', 'center', true);
        }
      })
    ];
  }

  function drawShell(g) {
    g.fillStyle = '#0b0d11';
    g.fillRect(0, 0, U.W, U.H);
  }

  function drawHeader(g, t) {
    var pan = list[S.panel];
    var grd = g.createLinearGradient(0, 0, 0, 30);
    grd.addColorStop(0, '#191d24'); grd.addColorStop(1, '#0e1116');
    g.fillStyle = grd; g.fillRect(0, 0, U.W, 30);
    g.fillStyle = U.hexa(pan.accent, 0.9);
    g.fillRect(0, 29.2, U.W, 0.8);
    U.label(g, pan.name, 30, 11, 12, '#f2f0ea', 'left', false, 0.8);
    U.label(g, pan.sub, 30, 21, 7.5, U.hexa(pan.accent, 0.85), 'left');
    headerWidgets.forEach(function (w) { w.draw(g); });
    if (S.message && performance.now() - S.messageT < 1800) {
      var a = clamp(1 - (performance.now() - S.messageT - 1200) / 600, 0, 1);
      g.globalAlpha = a;
      plate(g, 150, 34, 180, 16, 'rgba(20,23,29,0.95)', 'rgba(12,14,18,0.95)', 3);
      U.label(g, S.message, 240, 42, 8, '#ffb020');
      g.globalAlpha = 1;
    }
  }

  function drawSplash(g, t) {
    g.fillStyle = 'rgba(6,8,11,0.86)';
    g.fillRect(0, 0, U.W, U.H);
    var pulse = 0.65 + 0.35 * Math.sin(t * 2.2);
    U.label(g, 'LUMI KEYS STUDIO', 240, 138, 22, '#f2f0ea', 'center', false, 3);
    U.label(g, 'eight instruments, one loop, four octaves of light', 240, 160, 9, 'rgba(232,230,223,0.6)');
    g.globalAlpha = pulse;
    U.label(g, 'TAP ANYWHERE TO START', 240, 196, 11, '#ffb020', 'center', false, 2);
    g.globalAlpha = 1;
  }

  // ---------------------------------------------------------------- panel 0: rhythm
  function buildRhythm() {
    var accent = '#ff7a3d';
    var sel = function () { return S.drumRow; };
    var instP = function () { return A.params.drums.inst[LK.app.DRUM_IDS[S.drumRow]]; };
    var w = [];
    w.push(U.StepGrid({
      x: 6, y: 38, w: 468, h: 172, rows: 8, cols: 16, labelW: 44,
      get: function (r, c) { return S.pattern[S.patSel][r][c]; },
      set: function (r, c, v) { S.pattern[S.patSel][r][c] = v; if (v) LK.app.hitDrum(r, v === 2); },
      rowLabel: function (r) { return LK.app.DRUM_IDS[r]; },
      rowColor: function (r) { return ['#ff5a2d', '#fff0d0', '#ffb3cc', '#ff8a3d', '#ffc45a', '#9fe8ff', '#6fd8ff', '#ffe45e'][r]; },
      playhead: function () { return S.playing ? S.step : -1; },
      sel: sel,
      onRow: function (r, quiet) { S.drumRow = r; if (!quiet) LK.app.hitDrum(r); }
    }));
    var drumProxy = {
      get level() { return instP().level; }, set level(v) { instP().level = v; },
      get tune() { return instP().tune; }, set tune(v) { instP().tune = v; },
      get decay() { return instP().decay; }, set decay(v) { instP().decay = v; },
      get tone() { return instP().tone; }, set tone(v) { instP().tone = v; }
    };
    ['level', 'tune', 'decay', 'tone'].forEach(function (k, i) {
      w.push(U.Knob({
        x: 34 + i * 58, y: 250, r: 14, label: k.toUpperCase(), color: accent,
        def: k === 'level' ? 0.85 : 0.5, obj: drumProxy, key: k, fmt: pct
      }));
    });
    w.push(U.Selector({ x: 262, y: 236, w: 74, h: 16, items: ['808', '909'], obj: A.params.drums, key: 'kit', color: accent, label: 'KIT' }));
    w.push(U.Selector({ x: 262, y: 266, w: 74, h: 16, items: ['A', 'B', 'C', 'D'], obj: S, key: 'patSel', color: accent, label: 'PATTERN' }));
    w.push(U.Knob({ x: 364, y: 258, r: 14, label: 'SWING', color: accent, obj: S, key: 'swing', def: 0.14, fmt: pct }));
    w.push(U.Button({
      x: 400, y: 236, w: 72, h: 18, label: 'CLEAR', color: '#ff4d5e',
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('drums'); }
    }));
    w.push(U.Button({
      x: 400, y: 260, w: 72, h: 18, label: 'FILL 8THS', color: accent, size: 7,
      lit: function () { return false; },
      onTap: function () {
        var row = S.pattern[S.patSel][S.drumRow];
        for (var i = 0; i < 16; i++) if (i % 2 === 0) row[i] = 1;
      }
    }));
    return {
      id: 'rhythm', name: 'RHYTHM', sub: 'RHYTHM COMPOSER / 808 STYLE', track: 'drums', accent: accent, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#1b1712', '#0d0c0f', 0);
        plate(g, 4, 36, 472, 176, '#23201b', '#17151a', 5);
        plate(g, 4, 224, 472, 90, '#23201b', '#17151a', 5);
        hairlines(g, 4, 224, 472, 90, 0.012);
        screw(g, 12, 230); screw(g, 468, 230); screw(g, 12, 308); screw(g, 468, 308);
        U.label(g, 'VOICE', 34, 230, 7, 'rgba(232,230,223,0.45)', 'left');
      },
      draw: function (g) {
        U.label(g, LK.audio.DRUMS[S.drumRow].name, 150, 230, 8, '#ff7a3d', 'left');
      }
    };
  }

  // ---------------------------------------------------------------- keyboard helper
  function keysFor(track, start, accent, y, x, w) {
    return U.Keyboard({
      x: x == null ? 4 : x, y: y || 196, w: w == null ? 472 : w, h: 118, start: start, octaves: 2, color: accent,
      held: function () { return S.held[track]; },
      onNoteOn: function (m, v) { LK.app.liveNoteOn(track, m, v, { accent: v > 0.85, slide: Object.keys(S.held[track]).length > 0 }); },
      onNoteOff: function (m) { LK.app.liveNoteOff(track, m); }
    });
  }

  function octButtons(w, params, x, y, accent) {
    w.push(U.Button({
      x: x, y: y, w: 24, h: 16, label: 'OCT-', color: accent, size: 7,
      lit: function () { return false; }, onTap: function () { params.oct = clamp(params.oct - 1, -2, 2); }
    }));
    w.push(U.Button({
      x: x + 26, y: y, w: 24, h: 16, label: 'OCT+', color: accent, size: 7,
      lit: function () { return false; }, onTap: function () { params.oct = clamp(params.oct + 1, -2, 2); }
    }));
  }

  // ---------------------------------------------------------------- panel 1: acid
  function buildAcid() {
    var accent = '#ffd23f', p = A.params.acid, w = [];
    w.push(U.Selector({ x: 6, y: 40, w: 60, h: 16, items: ['SAW', 'SQR'], obj: p, key: 'wave', color: accent }));
    octButtons(w, p, 72, 40, accent);
    w.push(U.Button({
      x: 126, y: 40, w: 56, h: 16, label: 'GENERATE', color: accent, size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.generateAcid(); }
    }));
    w.push(U.Button({
      x: 188, y: 40, w: 46, h: 16, label: 'CLEAR', color: '#ff4d5e', size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('acid'); }
    }));
    var ks = [['tune', 'TUNE', semis], ['cutoff', 'CUT OFF', hz], ['reso', 'RESONANCE', pct],
    ['envmod', 'ENV MOD', pct], ['decay', 'DECAY', ms], ['accent', 'ACCENT', pct],
    ['drive', 'DRIVE', pct], ['glide', 'SLIDE', pct]];
    ks.forEach(function (k, i) {
      w.push(U.Knob({ x: 40 + i * 57, y: 112, r: 15, label: k[1], color: accent, obj: p, key: k[0], fmt: k[2], def: 0.5 }));
    });
    w.push(U.Custom({
      x: 244, y: 34, w: 230, h: 24,
      draw: function (g) {
        plate(g, 244, 34, 230, 24, '#0e1a14', '#081009', 3);
        g.strokeStyle = U.hexa('#57e39b', 0.85); g.lineWidth = 1;
        g.beginPath();
        var fc = 0.08 + Math.pow(p.cutoff, 0.6) * 0.78;
        for (var i = 0; i <= 60; i++) {
          var x = i / 60, mag, d = x - fc;
          if (x < fc) mag = 1 + p.reso * 0.9 * Math.exp(-Math.pow(d * 14, 2));
          else mag = Math.exp(-d * 11) * (1 + p.reso * 0.9 * Math.exp(-Math.pow(d * 14, 2)));
          var yy = 55 - clamp(mag, 0, 2) * 9;
          if (i === 0) g.moveTo(244 + x * 230, yy); else g.lineTo(244 + x * 230, yy);
        }
        g.stroke();
        U.label(g, 'FILTER', 470, 40, 6.5, 'rgba(87,227,155,0.6)', 'right');
      }
    }));
    w.push(keysFor('acid', 36, accent));
    return {
      id: 'acid', name: 'ACID', sub: 'BASS LINE / 303 STYLE', track: 'acid', accent: accent,
      keyboard: { start: 36 }, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#262a30', '#15171c', 0);
        plate(g, 4, 34, 472, 158, '#b9bcc0', '#8e9296', 5);
        hairlines(g, 4, 34, 472, 158, 0.16);
        plate(g, 8, 62, 464, 70, '#2a2d33', '#1b1e24', 4);
        screw(g, 12, 40); screw(g, 468, 40); screw(g, 12, 186); screw(g, 468, 186);
        U.label(g, 'BASS LINE', 240, 146, 9, 'rgba(30,33,38,0.55)', 'center', false, 4);
        U.label(g, 'COMPUTER CONTROLLED', 240, 158, 6.5, 'rgba(30,33,38,0.4)', 'center', false, 2);
      },
      draw: function (g) {
        var n = S.loops.acid.length;
        U.label(g, n ? n + ' NOTES IN LOOP' : 'LOOP EMPTY, HIT REC AND PLAY', 240, 176, 7,
          n ? 'rgba(30,33,38,0.6)' : 'rgba(30,33,38,0.45)');
      }
    };
  }

  // ---------------------------------------------------------------- panel 2: poly
  function buildPoly() {
    var accent = '#37c8f0', p = A.params.poly, w = [];
    var sl = [['lforate', 'RATE', '#ff7a3d'], ['lfodepth', 'VIBR', '#ff7a3d'],
    ['pwm', 'PWM', '#ffd23f'], ['sub', 'SUB', '#ffd23f'], ['noise', 'NOISE', '#ffd23f'],
    ['hpf', 'HPF', '#57e39b'], ['cutoff', 'FREQ', '#37c8f0'], ['reso', 'RES', '#37c8f0'], ['envamt', 'ENV', '#37c8f0'],
    ['a', 'A', '#b388ff'], ['d', 'D', '#b388ff'], ['s', 'S', '#b388ff'], ['r', 'R', '#b388ff']];
    sl.forEach(function (k, i) {
      w.push(U.Slider({ x: 14 + i * 31, y: 48, w: 13, h: 76, label: k[1], color: k[2], obj: p, key: k[0] }));
    });
    w.push(U.Selector({ x: 420, y: 48, w: 54, h: 16, items: ['OFF', 'I', 'II'], obj: p, key: 'chorus', color: accent, label: 'CHORUS' }));
    w.push(U.Selector({ x: 420, y: 78, w: 54, h: 16, items: ['OFF', '5', 'm', 'M'], obj: p, key: 'chord', color: '#b388ff', label: 'CHORD' }));
    octButtons(w, p, 420, 106, accent);
    w.push(U.Custom({
      x: 6, y: 140, w: 300, h: 48,
      draw: function (g) {
        plate(g, 6, 140, 300, 48, '#0d1117', '#080a0e', 3);
        var d = A.spectrum();
        U.label(g, 'VOICES', 300, 146, 6.5, 'rgba(55,200,240,0.55)', 'right');
        if (!d) return;
        g.fillStyle = U.hexa(accent, 0.75);
        for (var i = 0; i < 74; i++) {
          var v = d[Math.floor(Math.pow(i / 74, 1.7) * 300) + 1] / 255;
          var h = Math.pow(v, 1.5) * 40;
          g.fillRect(9 + i * 4, 184 - h, 2.6, h);
        }
      }
    }));
    w.push(U.Button({
      x: 312, y: 140, w: 74, h: 20, label: 'CLEAR', color: '#ff4d5e', size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('poly'); }
    }));
    w.push(U.Button({
      x: 392, y: 140, w: 82, h: 20, label: 'CHORD PAD', color: accent, size: 7,
      lit: function () { return false; },
      onTap: function () {
        [48, 51, 55, 58].forEach(function (m) { LK.app.liveNoteOn('poly', m, 0.6); });
        setTimeout(function () { [48, 51, 55, 58].forEach(function (m) { LK.app.liveNoteOff('poly', m); }); }, 2400);
      }
    }));
    w.push(keysFor('poly', 48, accent));
    return {
      id: 'poly', name: 'POLY', sub: 'POLY SYNTHESIZER / JUNO STYLE', track: 'poly', accent: accent,
      keyboard: { start: 48 }, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#16181d', '#0c0e12', 0);
        plate(g, 4, 34, 472, 158, '#1e2127', '#131519', 5);
        ['LFO', 'DCO', 'VCF', 'ENV'].forEach(function (name, i) {
          var x = [14, 76, 196, 292][i], wdt = [56, 114, 90, 118][i];
          g.fillStyle = 'rgba(255,255,255,0.045)';
          U.rr(g, x - 4, 44, wdt, 92, 3); g.fill();
          U.label(g, name, x - 4 + wdt / 2, 40, 6.5, 'rgba(232,230,223,0.5)');
        });
        screw(g, 12, 186); screw(g, 468, 186);
      },
      draw: function (g) {
        var n = S.loops.poly.length;
        U.label(g, n ? n + ' NOTES IN LOOP' : 'LOOP EMPTY', 240, 178, 7, 'rgba(232,230,223,0.4)');
      }
    };
  }

  // ---------------------------------------------------------------- panel 3: lead
  function buildLead() {
    var accent = '#b388ff', p = A.params.lead, w = [];
    var row1 = [['detune2', 'OSC 2'], ['detune3', 'OSC 3'], ['mix', 'MIX'], ['glide', 'GLIDE'], ['cutoff', 'CUT OFF']];
    var row2 = [['emph', 'EMPHASIS'], ['contour', 'CONTOUR'], ['a', 'ATTACK'], ['d', 'DECAY'], ['s', 'SUSTAIN']];
    row1.forEach(function (k, i) { w.push(U.Knob({ x: 84 + i * 76, y: 68, r: 15, label: k[1], color: accent, obj: p, key: k[0], fmt: pct })); });
    row2.forEach(function (k, i) { w.push(U.Knob({ x: 84 + i * 76, y: 134, r: 15, label: k[1], color: accent, obj: p, key: k[0], fmt: pct })); });
    w.push(U.Slider({ x: 8, y: 204, w: 14, h: 92, label: 'PITCH', color: '#ffd23f', obj: p, key: 'bend', def: 0.5 }));
    w.push(U.Slider({ x: 30, y: 204, w: 14, h: 92, label: 'MOD', color: '#ff7a3d', obj: p, key: 'wheel', def: 0 }));
    octButtons(w, p, 396, 170, accent);
    w.push(U.Button({
      x: 296, y: 170, w: 90, h: 16, label: 'CLEAR LOOP', color: '#ff4d5e', size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('lead'); }
    }));
    w.push(keysFor('lead', 48, accent, 196, 52, 422));
    return {
      id: 'lead', name: 'LEAD', sub: 'MONO LEAD / MINI STYLE', track: 'lead', accent: accent,
      keyboard: { start: 48 }, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#101216', '#0a0b0e', 0);
        plate(g, 0, 30, 46, 290, '#5c3a20', '#39240f', 0);
        plate(g, 434, 30, 46, 290, '#5c3a20', '#39240f', 0);
        hairlines(g, 0, 30, 46, 290, 0.05);
        hairlines(g, 434, 30, 46, 290, 0.05);
        plate(g, 46, 34, 388, 156, '#24262c', '#15171b', 4);
        g.fillStyle = 'rgba(255,255,255,0.04)';
        g.fillRect(50, 102, 380, 1);
        U.label(g, 'OSCILLATOR BANK', 150, 44, 6.5, 'rgba(232,230,223,0.45)');
        U.label(g, 'FILTER AND LOUDNESS CONTOUR', 320, 112, 6.5, 'rgba(232,230,223,0.45)');
        screw(g, 52, 40); screw(g, 428, 40);
      },
      draw: function (g) {
        U.label(g, 'WHEELS', 26, 196, 6.5, 'rgba(232,230,223,0.45)');
      }
    };
  }

  // ---------------------------------------------------------------- panel 4: fm keys
  function buildFm() {
    var accent = '#57e39b', p = A.params.fm, w = [];
    A.FM_PRESETS.forEach(function (pr, i) {
      w.push(U.Button({
        x: 8 + i * 93, y: 40, w: 87, h: 20, label: pr.name, color: accent, size: 7.5,
        lit: function () { return p.preset === i; }, onTap: function () { p.preset = i; }
      }));
    });
    var ks = [['ratio', 'RATIO'], ['index', 'INDEX'], ['moddecay', 'MOD DECAY'], ['decay', 'DECAY'], ['detune', 'PAN']];
    ks.forEach(function (k, i) {
      w.push(U.Knob({ x: 286 + (i % 3) * 68, y: 92 + Math.floor(i / 3) * 60, r: 14, label: k[1], color: accent, obj: p, key: k[0], fmt: pct }));
    });
    octButtons(w, p, 8, 170, accent);
    w.push(U.Button({
      x: 62, y: 170, w: 74, h: 16, label: 'CLEAR LOOP', color: '#ff4d5e', size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('fm'); }
    }));
    w.push(U.Custom({
      x: 8, y: 68, w: 240, h: 92,
      draw: function (g) {
        plate(g, 8, 68, 240, 92, '#0c2a1c', '#05160e', 3);
        g.strokeStyle = 'rgba(87,227,155,0.25)'; g.lineWidth = 0.6;
        U.rr(g, 10, 70, 236, 88, 3); g.stroke();
        var pr = A.FM_PRESETS[p.preset];
        U.label(g, pr.name, 20, 84, 14, '#7cffc0', 'left', true, 1.4);
        U.label(g, 'ALGORITHM  MOD to CAR' + (pr.tine ? ' + TINE' : ''), 20, 100, 7, 'rgba(124,255,192,0.6)', 'left', true);
        var bx = 24, by = 112;
        ['MOD', 'CAR'].forEach(function (op, i) {
          g.strokeStyle = 'rgba(124,255,192,0.8)';
          U.rr(g, bx + i * 54, by, 40, 26, 2); g.stroke();
          U.label(g, op, bx + i * 54 + 20, by + 13, 7, '#7cffc0', 'center', true);
        });
        g.beginPath(); g.moveTo(bx + 40, by + 13); g.lineTo(bx + 54, by + 13); g.stroke();
        U.label(g, 'INDEX ' + ((0.2 + p.index * 1.8) * pr.index).toFixed(1), 150, 120, 8, 'rgba(124,255,192,0.75)', 'left', true);
        U.label(g, 'RATIO ' + ((0.25 + p.ratio * 3.5) / 2 * pr.ratio).toFixed(2), 150, 134, 8, 'rgba(124,255,192,0.75)', 'left', true);
      }
    }));
    w.push(keysFor('fm', 60, accent));
    return {
      id: 'fm', name: 'FM KEYS', sub: 'FM KEYBOARD / DX STYLE', track: 'fm', accent: accent,
      keyboard: { start: 60 }, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#2a2520', '#16130f', 0);
        plate(g, 4, 34, 472, 158, '#332c25', '#1d1915', 5);
        hairlines(g, 4, 34, 472, 158, 0.02);
        screw(g, 12, 40); screw(g, 468, 40); screw(g, 12, 186); screw(g, 468, 186);
        U.label(g, 'DIGITAL PROGRAMMABLE ALGORITHM SYNTHESIZER', 240, 182, 6.5, 'rgba(232,230,223,0.32)', 'center', false, 1.6);
      },
      draw: function () { }
    };
  }

  // ---------------------------------------------------------------- panel 5: sampler
  function buildSampler() {
    var accent = '#ff5d8f', p = A.params.pads, w = [];
    w.push(U.PadGrid({
      x: 8, y: 40, w: 244, h: 244, cols: 4, rows: 4, color: accent,
      onDown: function (i) { p.sel = i; LK.app.hitPad(i); },
      sel: function () { return p.sel; },
      hitLevel: function (i) { return S.padHit[i]; },
      name: function (i) { return A.padName(i); }
    }));
    var padObj = {
      get pitch() { return p.pad[p.sel] ? p.pad[p.sel].pitch : 0.5; }, set pitch(v) { if (p.pad[p.sel]) p.pad[p.sel].pitch = v; },
      get gate() { return p.pad[p.sel] ? p.pad[p.sel].gate : 1; }, set gate(v) { if (p.pad[p.sel]) p.pad[p.sel].gate = v; },
      get cutoff() { return p.pad[p.sel] ? p.pad[p.sel].cutoff : 1; }, set cutoff(v) { if (p.pad[p.sel]) p.pad[p.sel].cutoff = v; },
      get level() { return p.pad[p.sel] ? p.pad[p.sel].level : 0.85; }, set level(v) { if (p.pad[p.sel]) p.pad[p.sel].level = v; }
    };
    [['pitch', 'PITCH', semis], ['gate', 'LENGTH', pct], ['cutoff', 'TONE', pct], ['level', 'LEVEL', pct]]
      .forEach(function (k, i) {
        w.push(U.Knob({
          x: 292 + (i % 2) * 92, y: 158 + Math.floor(i / 2) * 58, r: 15, label: k[1], color: accent,
          obj: padObj, key: k[0], fmt: k[2], def: k[0] === 'pitch' ? 0.5 : 1
        }));
      });
    w.push(U.Button({
      x: 262, y: 252, w: 96, h: 20, label: 'REVERSE', color: accent, size: 7.5,
      lit: function () { return !!(p.pad[p.sel] && p.pad[p.sel].rev); },
      onTap: function () { if (p.pad[p.sel]) p.pad[p.sel].rev = !p.pad[p.sel].rev; }
    }));
    w.push(U.Button({
      x: 366, y: 252, w: 106, h: 20, label: 'RESAMPLE', color: '#ffd23f', size: 7.5,
      lit: function () { return false; },
      onTap: function () {
        var dur = 4 * 60 / S.bpm;
        LK.app.note('RESAMPLING ' + dur.toFixed(1) + 's INTO PAD ' + (p.sel + 1));
        A.resampleInto(p.sel, dur, function () { LK.app.note('PAD ' + (p.sel + 1) + ' CAPTURED'); });
      }
    }));
    w.push(U.Button({
      x: 262, y: 278, w: 210, h: 18, label: 'CLEAR PAD LOOP', color: '#ff4d5e', size: 7,
      lit: function () { return false; }, onTap: function () { LK.app.clearTrack('pads'); }
    }));
    w.push(U.Custom({
      x: 262, y: 40, w: 212, h: 96,
      draw: function (g) {
        plate(g, 262, 40, 212, 96, '#1a1216', '#0d090b', 3);
        U.label(g, A.padName(p.sel), 272, 54, 11, accent, 'left', true, 1);
        U.label(g, 'PAD ' + (p.sel + 1), 464, 54, 7, 'rgba(232,230,223,0.45)', 'right', true);
        var peaks = A.padPeaks(p.sel, 96);
        if (peaks) {
          g.fillStyle = U.hexa(accent, 0.8);
          for (var i = 0; i < peaks.length; i++) {
            var h = Math.pow(peaks[i], 0.65) * 26;
            g.fillRect(272 + i * 2.05, 98 - h, 1.5, h * 2);
          }
        }
        g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 0.5;
        g.beginPath(); g.moveTo(270, 98); g.lineTo(468, 98); g.stroke();
        U.label(g, 'RESAMPLE CAPTURES ONE BAR OF THE MIX', 368, 126, 6.5, 'rgba(232,230,223,0.4)');
      }
    }));
    return {
      id: 'sampler', name: 'SAMPLER', sub: 'PAD SAMPLER / SP STYLE', track: 'pads', accent: accent, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#1a1c21', '#0c0d11', 0);
        plate(g, 4, 34, 252, 256, '#22252b', '#15171b', 5);
        plate(g, 258, 142, 220, 156, '#22252b', '#15171b', 5);
        screw(g, 10, 40); screw(g, 250, 40); screw(g, 10, 284); screw(g, 250, 284);
      },
      draw: function () { }
    };
  }

  // ---------------------------------------------------------------- panel 6: mixer
  var meterCache = {}, meterT = 0;
  function meterOf(id) {
    var now = performance.now();
    if (now - meterT > 40) { meterCache = A.meters(); meterT = now; }
    if (id === 'master') {
      var m = 0;
      A.TRACKS.forEach(function (t) { m = Math.max(m, meterCache[t.id] || 0); });
      return m;
    }
    return meterCache[id] || 0;
  }
  function countSteps() {
    var n = 0;
    for (var r = 0; r < 8; r++) for (var c = 0; c < 16; c++) if (S.pattern[S.patSel][r][c]) n++;
    return n;
  }

  function buildMixer() {
    var accent = '#8ab4ff', w = [];
    A.TRACKS.forEach(function (t, i) {
      var m = A.mixer[t.id], x = 8 + i * 66;
      w.push(U.Fader({
        x: x + 8, y: 52, w: 16, h: 100, obj: m, key: 'level', color: t.color,
        meter: function () { return meterOf(t.id); }, onchange: A.applyMixer
      }));
      w.push(U.Button({
        x: x, y: 162, w: 27, h: 15, label: 'M', color: '#ff4d5e', size: 7,
        lit: function () { return m.mute; }, onTap: function () { m.mute = !m.mute; A.applyMixer(); }
      }));
      w.push(U.Button({
        x: x + 30, y: 162, w: 27, h: 15, label: 'S', color: '#ffd23f', size: 7,
        lit: function () { return m.solo; }, onTap: function () { m.solo = !m.solo; A.applyMixer(); }
      }));
      w.push(U.Knob({ x: x + 14, y: 196, r: 10, label: 'DLY', color: t.color, obj: m, key: 'dly', def: 0, fmt: pct, onchange: A.applyMixer }));
      w.push(U.Knob({ x: x + 44, y: 196, r: 10, label: 'REV', color: t.color, obj: m, key: 'rev', def: 0.1, fmt: pct, onchange: A.applyMixer }));
      w.push(U.Button({
        x: x, y: 222, w: 57, h: 15, label: 'CLEAR', color: '#ff4d5e', size: 6.5,
        lit: function () { return false; }, onTap: function () { LK.app.clearTrack(t.id); }
      }));
      w.push(U.Button({
        x: x, y: 240, w: 57, h: 15, label: 'UNDO', color: '#8892a4', size: 6.5,
        lit: function () { return false; }, onTap: function () { LK.app.undoTrack(t.id); }
      }));
    });
    w.push(U.Fader({
      x: 420, y: 52, w: 18, h: 100, obj: A.params.master, key: 'level', color: '#f2f0ea',
      meter: function () { return meterOf('master'); }, onchange: A.applyMixer
    }));
    w.push(U.Selector({
      x: 400, y: 168, w: 74, h: 16, items: ['1', '2', '4'], color: accent, label: 'LOOP BARS',
      obj: { get v() { return [1, 2, 4].indexOf(S.bars); }, set v(i) { S.bars = [1, 2, 4][i]; } }, key: 'v'
    }));
    w.push(U.Selector({ x: 400, y: 196, w: 74, h: 16, items: ['OFF', '1/16', '1/8'], obj: S, key: 'quant', color: accent, label: 'QUANTIZE' }));
    w.push(U.Button({
      x: 400, y: 222, w: 74, h: 15, label: 'METRONOME', color: accent, size: 6.5,
      lit: function () { return S.metro; }, onTap: function () { S.metro = !S.metro; }
    }));
    w.push(U.Button({
      x: 400, y: 240, w: 74, h: 15, label: '40 MM SPEAKER', color: '#ff7a3d', size: 6.5,
      lit: function () { return A.params.master.speakerSim; },
      onTap: function () { A.params.master.speakerSim = !A.params.master.speakerSim; A.applyMixer(); LK.dom.syncSpeaker(); }
    }));
    return {
      id: 'mixer', name: 'MIXER', sub: 'LOOPER / SIX TRACKS', track: null, accent: accent, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#15171c', '#0b0c10', 0);
        A.TRACKS.forEach(function (t, i) { plate(g, 6 + i * 66, 36, 60, 224, '#1e2127', '#131519', 4); });
        plate(g, 398, 36, 78, 224, '#1e2127', '#131519', 4);
      },
      draw: function (g) {
        A.TRACKS.forEach(function (t, i) {
          var x = 8 + i * 66;
          U.label(g, t.name, x + 28, 44, 8, t.color);
          var n = t.id === 'drums' ? countSteps() : S.loops[t.id].length;
          U.label(g, n ? n + (t.id === 'drums' ? ' HITS' : ' NOTES') : 'EMPTY', x + 28, 260, 6.5,
            n ? 'rgba(232,230,223,0.55)' : 'rgba(232,230,223,0.25)');
          if (S.armed === t.id && S.rec) {
            g.fillStyle = '#ff4d5e';
            g.beginPath(); g.arc(x + 52, 44, 3, 0, 6.2832); g.fill();
          }
        });
        U.label(g, 'MASTER', 437, 44, 8, '#f2f0ea');
        U.label(g, 'ARMED: ' + S.armed.toUpperCase(), 240, 284, 8, '#ffb020');
        U.label(g, 'The looper stores notes, not audio: a two bar take is about 200 bytes.', 240, 300, 7.5, 'rgba(232,230,223,0.45)');
      }
    };
  }

  // ---------------------------------------------------------------- panel 7: lights
  function buildLights() {
    var accent = '#ffb020', L = LK.leds, w = [];
    L.FORMATS.forEach(function (f, i) {
      w.push(U.Button({
        x: 6 + i * 94, y: 40, w: 90, h: 22, label: f.name, color: accent, size: 8,
        lit: function () { return L.state.format === i; },
        onTap: function () { L.state.format = i; LK.dom.syncFormat(); }
      }));
    });
    w.push(U.Knob({
      x: 42, y: 104, r: 16, label: 'LED COUNT', color: accent, key: 'v',
      obj: { get v() { return (L.state.count - 60) / 540; }, set v(x) { L.setCount(60 + x * 540); } },
      fmt: function () { return L.state.count + ' px'; }, def: (400 - 60) / 540
    }));
    w.push(U.Knob({ x: 124, y: 104, r: 16, label: 'BRIGHTNESS', color: accent, obj: L.state, key: 'brightness', fmt: pct, def: 0.85 }));
    w.push(U.Selector({
      x: 186, y: 98, w: 120, h: 18, items: ['C1', 'C2', 'C3', 'C4'], color: accent, label: 'LOWEST SECTION', key: 'v',
      obj: { get v() { return (L.state.startMidi - 24) / 12; }, set v(i) { L.state.startMidi = 24 + i * 12; } }
    }));
    w.push(U.Selector({
      x: 316, y: 98, w: 74, h: 18, items: ['2', '4', '8'], color: accent, label: 'SECTIONS', key: 'v',
      obj: { get v() { return [2, 4, 8].indexOf(L.state.sections); }, set v(i) { L.state.sections = [2, 4, 8][i]; } }
    }));
    return {
      id: 'lights', name: 'LIGHTS', sub: 'SOUND TO LIGHT MAPPING', track: null, accent: accent, widgets: w,
      bg: function (g) {
        plate(g, 0, 30, U.W, U.H - 30, '#101319', '#08090c', 0);
        plate(g, 4, 34, 472, 100, '#171a21', '#0e1015', 4);
        plate(g, 4, 140, 472, 174, '#171a21', '#0e1015', 4);
      },
      draw: function (g) {
        var f = L.FORMATS[L.state.format];
        U.label(g, f.blurb, 240, 152, 8, 'rgba(232,230,223,0.75)');
        f.dims.forEach(function (d, i) {
          var x = i < 3 ? 18 : 250, y = 176 + (i % 3) * 32;
          U.label(g, d[0], x, y, 8.5, accent, 'left');
          U.label(g, d[1], x + 8, y + 13, 8, 'rgba(232,230,223,0.7)', 'left');
        });
        var ma = L.milliamps();
        U.label(g, 'EST. DRAW ' + (ma / 1000).toFixed(2) + ' A AT 5 V, ' + L.state.count + ' PIXELS, ' +
          L.state.sections + ' SECTIONS', 240, 300, 7.5, 'rgba(232,230,223,0.45)');
        var buf = L.state.buf, n = L.state.count;
        for (var i = 0; i < 118; i++) {
          var k = Math.floor(i / 118 * n) * 3;
          g.fillStyle = 'rgb(' + Math.round(clamp(buf[k], 0, 1) * 255) + ',' +
            Math.round(clamp(buf[k + 1], 0, 1) * 255) + ',' + Math.round(clamp(buf[k + 2], 0, 1) * 255) + ')';
          g.fillRect(8 + i * 4, 124, 3, 5);
        }
      }
    };
  }

  // ---------------------------------------------------------------- assembly
  function build() {
    U = LK.ui; A = LK.audio; S = LK.app.S; P = A.params;
    list = [buildRhythm(), buildAcid(), buildPoly(), buildLead(), buildFm(), buildSampler(), buildMixer(), buildLights()];
    buildHeader();
    LK.panels.list = list;
  }

  function drawPanel(g, pan, t) {
    pan.bg(g);
    pan.widgets.forEach(function (w) { w.draw(g, t); });
    if (pan.draw) pan.draw(g, t);
  }

  LK.panels = {
    build: build, list: list, header: function () { return headerWidgets; },
    drawPanel: drawPanel, drawHeader: drawHeader, drawShell: drawShell, drawSplash: drawSplash
  };
})(window.LK);
