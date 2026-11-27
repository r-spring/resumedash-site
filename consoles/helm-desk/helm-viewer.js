/* The look from the helm desk up into the viewport, and the jump that plays there.
   The page twin of multi_console/programs/helm_desk/viewer.py. Same times, same glass, same lamp wash.
   Tap the forward windows, or press V. The viewport rests. E or J, or a tap on that glass, spins
   the heart-chamber engine. That spin is the frame sequence in helm/engine-spin, the same way
   the desk controls play f00 onward. It goes white on the last frame and cuts to lightspeed.
   The sill (or V) looks down. */
(function () {
  "use strict";
  var DESK = "desk", RISING = "rising", VIEWER = "viewer", JUMPING = "jumping", FALLING = "falling";
  var SPINNING = "spinning";
  var RISE_S = 1.15, JUMP_S = 20, SPIN_S = 5;
  var CHARGE_AT = 6, FLASH_AT = 8.5, STREAK_AT = 9.05;
  var CRUISE = [46 / 255, 62 / 255, 150 / 255];
  var CHARGE = [190 / 255, 220 / 255, 255 / 255];
  var COOL = [28 / 255, 44 / 255, 120 / 255];
  var HOT = [236 / 255, 246 / 255, 255 / 255];

  function ease(u) {
    if (u < 0) u = 0;
    if (u > 1) u = 1;
    return u * u * (3 - 2 * u);
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function bind(el) {
    var rig = el.rig, plate = el.plate, hits = el.hits, still = el.still, hyper = el.hyper;
    var streak = el.streak, flash = el.flash, look = el.look, down = el.down, again = el.again;
    var probe = el.probe, engineEl = el.engine;
    var mode = DESK, u = 0, age = 0, jumpAge = 0, frozen = false, hyperBad = false;
    var heldWhite = false, spinFromDesk = false, cutHold = false, cutTime = 0, cutGen = 0;
    var ctx = streak.getContext("2d");
    var q = location.search || "";
    // Portfolio build: the coded fallback engine is left out; the spin stills below are bundled.
    var engine = null;
    // Sixty stills from the generated chamber clip. Same crossfade as a frames layer:
    // t in 0..1 lands between f00 and the last frame.
    var SPIN_N = 30, spinImg = [], spinCtx = null;
    function frameName(i) {
      var s = String(i);
      while (s.length < 2) s = "0" + s;
      var k = "helm/engine-spin/f" + s + ".jpg";
      return (window.RDA && window.RDA[k]) || k;
    }
    for (var si = 0; si < SPIN_N; si++) {
      spinImg[si] = new Image();
      spinImg[si].decoding = "async";
      // A frozen shot paints once. Later stills have to paint themselves as they arrive.
      spinImg[si].onload = function () { if (mode === SPINNING) paint(); };
      spinImg[si].src = frameName(si);
    }
    function paintSpin(age) {
      if (!engineEl) return false;
      var x = age / SPIN_S * (SPIN_N - 1);
      if (!(x > 0)) x = 0;
      if (x > SPIN_N - 1) x = SPIN_N - 1;
      var i = Math.floor(x), frac = x - i, guard;
      if (i >= SPIN_N - 1) { i = SPIN_N - 1; frac = 0; }
      var im = spinImg[i];
      if (!im || !im.complete || !im.naturalWidth) {
        for (guard = i; guard >= 0; guard--) {
          if (spinImg[guard] && spinImg[guard].complete && spinImg[guard].naturalWidth) {
            i = guard; frac = 0; im = spinImg[guard];
            break;
          }
        }
      }
      if (!im || !im.complete || !im.naturalWidth) return false;
      if (!spinCtx) spinCtx = engineEl.getContext("2d", { alpha: false });
      if (!spinCtx) return false;
      spinCtx.globalAlpha = 1;
      spinCtx.drawImage(im, 0, 0, engineEl.width, engineEl.height);
      if (frac > 0.001 && spinImg[i + 1] && spinImg[i + 1].complete && spinImg[i + 1].naturalWidth) {
        spinCtx.globalAlpha = frac;
        spinCtx.drawImage(spinImg[i + 1], 0, 0, engineEl.width, engineEl.height);
        spinCtx.globalAlpha = 1;
      }
      return true;
    }
    hyper.muted = true;
    hyper.playsInline = true;
    // python -m http.server ignores Range, so Chrome reports the clip as not seekable and a
    // currentTime write sticks at 0. A blob of the same file seeks, which the hard cut needs.
    var clipSrc = hyper.getAttribute("src");
    var blobReady = false;
    var onBlob = function () {};
    function mediaEnd(v) {
      var end = 0, i;
      try {
        if (v.seekable) for (i = 0; i < v.seekable.length; i++) end = Math.max(end, v.seekable.end(i));
        if (v.buffered) for (i = 0; i < v.buffered.length; i++) end = Math.max(end, v.buffered.end(i));
      } catch (err) {}
      return end;
    }
    // Portfolio build: no fetch from file://. A local video file is seekable directly.
    function clipReady() {
      if (blobReady) return;
      blobReady = true;
      parking = false;
      onBlob();
      park();
    }
    if (hyper.readyState >= 1) setTimeout(clipReady, 0);
    else hyper.addEventListener("loadedmetadata", clipReady);

    function paint() {
      var e = ease(u);
      rig.style.transform = e > 0 ? "translateY(" + (e * 100).toFixed(4) + "%)" : "";
      var moving = (mode === RISING || mode === FALLING) && u > 0.02 && u < 0.98;
      var blur = moving ? Math.sin(u * Math.PI) * 14 : 0;
      rig.style.filter = blur > 0.6 ? "blur(" + blur.toFixed(2) + "px)" : "";
      rig.classList.toggle("moving", moving);
      plate.classList.toggle("feather", moving);
      var f = 0;
      if (mode === RISING) {
        var x = (u - 0.55) / 0.10;
        if (x > -1 && x < 1) f = (1 - x * x) * 0.78;
      }
      var spun = false;
      if (engineEl) {
        engineEl.style.visibility = mode === SPINNING ? "visible" : "hidden";
        if (mode === SPINNING) spun = paintSpin(age);
        if (mode === SPINNING && !spun && engine) engine.paint(age);
      }
      // The stills already blow out to white. The coded wash only covers a missing sequence.
      if (mode === SPINNING && !spun && window.helmEngine) f = window.helmEngine.pose(age).white;
      if (cutHold) f = 1;
      flash.style.background = (mode === SPINNING || cutHold) ? "#fff" : "#f4f8ff";
      flash.style.opacity = f ? String(f) : "0";
      look.hidden = mode !== DESK;
      down.hidden = mode !== VIEWER && mode !== JUMPING && mode !== SPINNING;
      again.hidden = mode !== VIEWER && mode !== JUMPING;
      hits.style.pointerEvents = mode === DESK ? "" : "none";
      // The cut stays white until the clip is actually on the streak frame. Showing it earlier
      // is the nebula, which is the wrong picture.
      var onStreak = hyper.currentTime >= STREAK_AT - 0.25;
      var showClip = mode === JUMPING && !cutHold && !hyperBad && hyper.readyState >= 2 && !hyper.error
        && (frozen || onStreak);
      hyper.style.opacity = showClip ? "1" : "0";
      if (mode === JUMPING && !cutHold && !showClip && (hyperBad || jumpAge > STREAK_AT + 0.4 || (jumpAge > 0.45 && (hyper.paused || hyper.readyState < 2)))) drawStreaks();
      else streak.style.visibility = "hidden";
      document.documentElement.dataset.helmView = mode;
      var clock = mode === SPINNING ? age : jumpAge;
      if (probe) probe.textContent = mode + " " + u.toFixed(3) + " " + clock.toFixed(2);
    }

    function drawStreaks() {
      var w = streak.width, h = streak.height, p = clamp(jumpAge / 8, 0, 1), n = 70, i, a, len;
      streak.style.visibility = "visible";
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(w / 2, h / 2, w * 0.42, h * 0.36, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "rgba(18, 16, 48, " + (0.25 + 0.55 * p) + ")";
      ctx.fillRect(0, 0, w, h);
      ctx.lineWidth = 2;
      for (i = 0; i < n; i++) {
        a = (i / n) * Math.PI * 2 + jumpAge * 0.35;
        len = (0.12 + 0.88 * p) * w * (0.25 + (i % 5) * 0.06);
        ctx.strokeStyle = "rgba(220, 236, 255, " + (0.25 + 0.7 * p) + ")";
        ctx.beginPath();
        ctx.moveTo(w / 2, h / 2);
        ctx.lineTo(w / 2 + Math.cos(a) * len, h / 2 + Math.sin(a) * len * 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }

    function beginSpin() {
      if (frozen || mode === FALLING) return false;
      spinFromDesk = mode === DESK;
      mode = SPINNING;
      age = 0;
      heldWhite = false;
      cutHold = false;
      if (!spinFromDesk) u = 1;
      // Leave the clip paused on the streak frame. play() here would abort the park seek,
      // and the engine covers the glass until the cut.
      paint();
      return true;
    }

    // The file is seekable once it is a blob. Park on the lightspeed frame during the desk
    // and the spin, so the cut only has to reveal a frame that is already decoded.
    var parking = false;
    function park() {
      if (!blobReady) return;
      if (frozen && mode === JUMPING) return;
      if (cutHold) { seekCut(); return; }
      if (mode === SPINNING || mode === JUMPING || mode === FALLING) return;
      if (Math.abs(hyper.currentTime - STREAK_AT) <= 0.35) return;
      if (parking) return;
      if (mediaEnd(hyper) + 0.05 < STREAK_AT) return;
      parking = true;
      try { hyper.currentTime = STREAK_AT; }
      catch (err) { parking = false; return; }
      // A non-seekable element accepts the assignment and then ignores it. Retry once that shows.
      setTimeout(function () {
        if (!parking) return;
        if (Math.abs(hyper.currentTime - STREAK_AT) > 0.35) parking = false;
      }, 400);
    }

    var seekCut = function () {};
    function beginCut() {
      var gen = ++cutGen;
      mode = JUMPING;
      u = 1;
      jumpAge = STREAK_AT;
      cutTime = STREAK_AT;
      cutHold = true;
      hyperBad = false;
      heldWhite = false;
      var seeking = false;
      seekCut = function () {
        if (gen !== cutGen || mode !== JUMPING || !cutHold) return;
        var close = Math.abs(hyper.currentTime - cutTime) <= 0.35;
        // Assigning currentTime again aborts the seek, so a time that is already there only waits.
        if (close && hyper.readyState >= 2) { releaseCut(); return; }
        if (close || seeking) return;
        if (mediaEnd(hyper) + 0.05 < cutTime) return;
        seeking = true;
        try { hyper.currentTime = cutTime; }
        catch (err) { seeking = false; hyperBad = true; cutHold = false; paint(); }
      };
      hyper.addEventListener("seeked", function () { seeking = false; });
      seekCut();
      var poll = setInterval(function () {
        if (gen !== cutGen || !cutHold) { clearInterval(poll); return; }
        seekCut();
      }, 80);
      setTimeout(function () {
        if (gen !== cutGen || !cutHold || mode !== JUMPING) return;
        cutHold = false;
        if (!(hyper.currentTime >= STREAK_AT - 0.25)) hyperBad = true;
        paint();
      }, 4000);
      paint();
    }

    function releaseCut() {
      if (!cutHold || mode !== JUMPING) return;
      if (hyper.readyState < 2) return;
      if (Math.abs(hyper.currentTime - cutTime) > 0.35) return;
      cutHold = false;
      if (hyper.paused) {
        var play = hyper.play();
        if (play && play.catch) play.catch(function () {
          if (hyper.paused) { hyperBad = true; paint(); }
        });
      }
      paint();
    }

    function api() {}
    var view = {
      mode: function () { return mode; },
      u: function () { return u; },
      blocks: function () { return mode !== DESK; },
      look: function () {
        if (mode !== DESK || frozen) return false;
        mode = RISING;
        age = 0;
        u = 0;
        paint();
        return true;
      },
      down: function () {
        if (frozen) return false;
        if (mode === SPINNING && spinFromDesk) {
          mode = DESK; u = 0; age = 0; heldWhite = false; cutHold = false;
          paint();
          return true;
        }
        if (mode !== VIEWER && mode !== JUMPING && mode !== SPINNING) return false;
        try { hyper.pause(); } catch (err) {}
        mode = FALLING;
        age = 0;
        u = 1;
        heldWhite = false;
        cutHold = false;
        paint();
        return true;
      },
      jump: function () {
        return beginSpin();
      },
      toggle: function () {
        if (mode === DESK) return view.look();
        return view.down();
      },
      tick: function (dt) {
        if (frozen) return;
        if (!(dt > 0)) dt = 0;
        if (mode === RISING) {
          age += dt;
          u = Math.min(1, age / RISE_S);
          if (u >= 1) { mode = VIEWER; u = 1; age = 0; }
        } else if (mode === FALLING) {
          age += dt;
          u = Math.max(0, 1 - age / RISE_S);
          if (u <= 0) { mode = DESK; u = 0; age = 0; }
        } else if (mode === SPINNING) {
          age += dt;
          u = 1;
          if (age >= SPIN_S) {
            age = SPIN_S;
            // One white frame, then the cut. The same tick must not skip the white.
            if (heldWhite) beginCut();
            else heldWhite = true;
          }
        } else if (mode === JUMPING) {
          jumpAge += dt;
          var dur = hyper.duration && isFinite(hyper.duration) ? hyper.duration : JUMP_S;
          if (hyper.ended || jumpAge >= dur) {
            mode = VIEWER; u = 1; cutHold = false;
            try { hyper.pause(); } catch (err) {}
          }
        }
        paint();
      },
      // The strip, 0..1 RGB packed, in place. Desk mode leaves the helm effect untouched.
      tint: function (pix) {
        var n = pix.length / 3, i, o, k, s, d, span, phase, width;
        if (mode === DESK) return;
        if (mode === RISING || mode === FALLING) {
          k = ease(u);
          for (i = 0; i < n; i++) {
            o = i * 3;
            pix[o] = pix[o] * (1 - 0.62 * k) + CHARGE[0] * k;
            pix[o + 1] = pix[o + 1] * (1 - 0.62 * k) + CHARGE[1] * k;
            pix[o + 2] = pix[o + 2] * (1 - 0.62 * k) + CHARGE[2] * k;
          }
          return;
        }
        if (mode === VIEWER) {
          for (i = 0; i < n; i++) {
            o = i * 3;
            pix[o] = pix[o] * 0.22 + CRUISE[0];
            pix[o + 1] = pix[o + 1] * 0.22 + CRUISE[1];
            pix[o + 2] = pix[o + 2] * 0.22 + CRUISE[2];
          }
          return;
        }
        if (mode === SPINNING) {
          var su = age >= SPIN_S ? 1 : age / SPIN_S;
          var sw = window.helmEngine ? window.helmEngine.pose(age).white : (su * su);
          var energy = 0.35 + 0.65 * ease(su);
          var keep = (1 - energy) * 0.25;
          var heart = [1, 150 / 255, 60 / 255];
          for (i = 0; i < n; i++) {
            o = i * 3;
            for (k = 0; k < 3; k++) pix[o + k] = pix[o + k] * keep + (heart[k] * (1 - sw) + sw) * energy;
          }
          return;
        }
        if (jumpAge < CHARGE_AT) {
          k = jumpAge / CHARGE_AT;
          for (i = 0; i < n; i++) {
            o = i * 3;
            pix[o] = pix[o] * (0.30 + 0.15 * k) + CRUISE[0] * (0.65 + 0.35 * k);
            pix[o + 1] = pix[o + 1] * (0.30 + 0.15 * k) + CRUISE[1] * (0.65 + 0.35 * k);
            pix[o + 2] = pix[o + 2] * (0.30 + 0.15 * k) + CRUISE[2] * (0.65 + 0.35 * k);
          }
          return;
        }
        if (jumpAge < FLASH_AT) {
          k = (jumpAge - CHARGE_AT) / (FLASH_AT - CHARGE_AT);
          for (i = 0; i < n; i++) {
            o = i * 3;
            pix[o] = pix[o] * (1 - k) + CHARGE[0] * (0.45 + 0.55 * k);
            pix[o + 1] = pix[o + 1] * (1 - k) + CHARGE[1] * (0.45 + 0.55 * k);
            pix[o + 2] = pix[o + 2] * (1 - k) + CHARGE[2] * (0.45 + 0.55 * k);
          }
          return;
        }
        if (jumpAge < STREAK_AT) {
          for (i = 0; i < pix.length; i++) pix[i] = 1;
          return;
        }
        phase = jumpAge * (1.2 + (jumpAge - STREAK_AT) * 0.08);
        width = 0.055;
        for (i = 0; i < n; i++) {
          s = band(i / (n - 1), phase, width);
          d = band(i / (n - 1), phase + 0.41, 0.04);
          if (d > s) s = d;
          o = i * 3;
          for (k = 0; k < 3; k++) {
            span = HOT[k] - COOL[k];
            pix[o + k] = COOL[k] + span * s;
          }
        }
      }
    };

    function band(x, phase, width) {
      var f = x - phase;
      f = f - Math.floor(f);
      var dist = f < 0.5 ? f : 1 - f;
      var e = 1 - dist / width;
      if (e < 0) e = 0;
      return e * e;
    }

    function press(fn) {
      return function (e) {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        fn();
      };
    }
    look.addEventListener("pointerdown", press(view.look));
    down.addEventListener("pointerdown", press(view.down));
    again.addEventListener("pointerdown", press(view.jump));
    window.addEventListener("keydown", function (e) {
      if (e.repeat) return;
      if (e.key === "v" || e.key === "V") { e.preventDefault(); view.toggle(); }
      else if (e.key === "j" || e.key === "J" || e.key === "e" || e.key === "E") { e.preventDefault(); view.jump(); }
    });
    hyper.addEventListener("error", function () { hyperBad = true; if (cutHold) cutHold = false; paint(); });
    hyper.addEventListener("seeked", function () { parking = false; });
    hyper.addEventListener("seeked", releaseCut);
    ["loadedmetadata", "loadeddata", "progress", "canplay", "canplaythrough"].forEach(function (name) {
      hyper.addEventListener(name, function () {
        if (cutHold) seekCut();
        else park();
      });
    });

    if (/[?&]view=mid(?:&|#|$)/.test(q)) { frozen = true; mode = RISING; u = 0.5; age = RISE_S * 0.5; }
    else if (/[?&]view=out(?:&|#|$)/.test(q)) { frozen = true; mode = VIEWER; u = 1; }
    else if (/[?&]view=spin(?:&|#|$)/.test(q)) {
      frozen = true; mode = SPINNING; u = 1;
      var sm = /[?&]t=([0-9.]+)/.exec(q);
      age = sm ? parseFloat(sm[1]) : 2.4;
      if (!(age >= 0)) age = 0;
    }
    else if (/[?&]view=jump(?:&|#|$)/.test(q)) {
      frozen = true; mode = JUMPING; u = 1;
      var tm = /[?&]t=([0-9.]+)/.exec(q);
      jumpAge = tm ? parseFloat(tm[1]) : 12;
      // Duration can be known before any byte is seekable. Setting currentTime then clamps
      // to 0, so wait until the seekable range covers the shot and only seek once.
      var seeking = false;
      function seek() {
        if (mode !== JUMPING) return;
        var close = Math.abs(hyper.currentTime - jumpAge) <= 0.35;
        if (close && hyper.readyState >= 2) return;
        if (close || seeking) return;
        if (mediaEnd(hyper) + 0.25 < jumpAge) return;
        seeking = true;
        try { hyper.currentTime = jumpAge; }
        catch (err) { seeking = false; hyperBad = true; }
        paint();
      }
      hyper.addEventListener("seeked", function () { seeking = false; });
      onBlob = function () { seeking = false; seek(); };
      hyper.addEventListener("seeked", paint);
      hyper.addEventListener("loadedmetadata", seek);
      hyper.addEventListener("loadeddata", seek);
      hyper.addEventListener("progress", seek);
      hyper.addEventListener("canplay", seek);
      hyper.addEventListener("canplaythrough", seek);
      if (hyper.readyState >= 1) seek();
    } else if (/[?&]demo=1(?:&|#|$)/.test(q)) view.look();

    paint();
    return view;
  }

  window.helmViewer = { bind: bind, RISE_S: RISE_S, JUMP_S: JUMP_S, SPIN_S: SPIN_S };
})();
