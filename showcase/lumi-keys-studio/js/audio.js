// Lumi Keys Studio - audio engine.
// Six tracks (drums, acid, poly, lead, fm, pads) into a shared bus with a tempo synced
// delay, a generated plate reverb, a soft limiter, and a "40 mm speaker" preview filter
// that shows what the instrument's own driver can and cannot reproduce.
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var TRACKS = [
    { id: 'drums', name: 'DRUMS', color: '#ff7a3d' },
    { id: 'acid', name: 'ACID', color: '#ffd23f' },
    { id: 'poly', name: 'POLY', color: '#37c8f0' },
    { id: 'lead', name: 'LEAD', color: '#b388ff' },
    { id: 'fm', name: 'FM', color: '#57e39b' },
    { id: 'pads', name: 'PADS', color: '#ff5d8f' }
  ];

  // Eight drum voices. midi is where the hit sits on the light strip: the kick pins to the
  // low end, the hats to the top, the rest at their real pitch.
  var DRUMS = [
    { id: 'BD', name: 'BASS DRUM', midi: 24 },
    { id: 'SD', name: 'SNARE', midi: 50 },
    { id: 'CP', name: 'CLAP', midi: 60 },
    { id: 'LT', name: 'LOW TOM', midi: 43 },
    { id: 'HT', name: 'HI TOM', midi: 55 },
    { id: 'CH', name: 'CLOSED HAT', midi: 92 },
    { id: 'OH', name: 'OPEN HAT', midi: 89 },
    { id: 'CB', name: 'COWBELL', midi: 77 }
  ];

  var mtof = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  var ctx = null;
  var bus = {};
  var masterBus, dryPath, simPath, comp, masterGain, analyser, noiseBuf;
  var delayNode, delayIn, delayRet, revIn;
  var lfo, lfoGain;

  // ---- parameters every panel edits. All 0..1 unless noted. ----
  var P = {
    master: { level: 0.85, speakerSim: false },
    drums: { kit: 0, inst: {} },
    acid: { wave: 0, tune: 0.5, cutoff: 0.32, reso: 0.72, envmod: 0.62, decay: 0.38, accent: 0.6, drive: 0.3, glide: 0.25, oct: 0 },
    poly: { pwm: 0.35, sub: 0.35, noise: 0.05, hpf: 0.1, cutoff: 0.52, reso: 0.28, envamt: 0.45, lforate: 0.3, lfodepth: 0.08, a: 0.06, d: 0.45, s: 0.6, r: 0.35, chorus: 1, chord: 0, oct: 0 },
    lead: { detune2: 0.18, detune3: 0.32, mix: 0.6, cutoff: 0.48, emph: 0.45, contour: 0.55, a: 0.02, d: 0.4, s: 0.5, glide: 0.12, wheel: 0, bend: 0.5, oct: 0 },
    fm: { preset: 0, ratio: 0.5, index: 0.5, moddecay: 0.4, decay: 0.5, detune: 0.12, trem: 0.15, oct: 0 },
    pads: { sel: 0, pad: [] }
  };
  DRUMS.forEach(function (d) { P.drums.inst[d.id] = { level: 0.85, tune: 0.5, decay: 0.5, tone: 0.5 }; });

  // Starting balance: the drum voices are the loudest synthesis here, so they sit lower.
  var LEVELS = { drums: 0.62, acid: 0.8, poly: 0.95, lead: 0.8, fm: 0.85, pads: 0.8 };
  var mixer = {};
  TRACKS.forEach(function (t) { mixer[t.id] = { level: LEVELS[t.id], mute: false, solo: false, dly: 0.0, rev: 0.1 }; });

  // ---------------------------------------------------------------- setup
  function makeNoise(sec) {
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  function makeIR(sec, decay) {
    var n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c);
      for (var i = 0; i < n; i++) {
        var t = i / n;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < 200 ? i / 200 : 1);
      }
    }
    return b;
  }

  function driveCurve(amount) {
    var n = 1024, c = new Float32Array(n), k = 1 + amount * 40;
    for (var i = 0; i < n; i++) {
      var x = (i / (n - 1)) * 2 - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    return c;
  }

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = makeNoise(2);

    masterGain = ctx.createGain(); masterGain.gain.value = P.master.level;
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -10; comp.knee.value = 24; comp.ratio.value = 4;
    comp.attack.value = 0.004; comp.release.value = 0.15;
    analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.55;
    masterBus = ctx.createGain();

    dryPath = ctx.createGain(); dryPath.gain.value = 1;
    masterBus.connect(dryPath); dryPath.connect(comp);

    // The 40 mm driver in the instrument: nothing usable below about 180 Hz, a peaky
    // midrange, and no top above 7 kHz.
    simPath = ctx.createGain(); simPath.gain.value = 0;
    var hp1 = ctx.createBiquadFilter(); hp1.type = 'highpass'; hp1.frequency.value = 190; hp1.Q.value = 0.8;
    var hp2 = ctx.createBiquadFilter(); hp2.type = 'highpass'; hp2.frequency.value = 190; hp2.Q.value = 0.6;
    var pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2400; pk.Q.value = 1.1; pk.gain.value = 6;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7200; lp.Q.value = 0.7;
    masterBus.connect(simPath); simPath.connect(hp1); hp1.connect(hp2); hp2.connect(pk); pk.connect(lp); lp.connect(comp);

    comp.connect(masterGain); masterGain.connect(analyser); analyser.connect(ctx.destination);

    // effects
    var conv = ctx.createConvolver(); conv.buffer = makeIR(2.4, 2.4);
    revIn = ctx.createGain(); revIn.gain.value = 1;
    var revRet = ctx.createGain(); revRet.gain.value = 0.9;
    revIn.connect(conv); conv.connect(revRet); revRet.connect(masterBus);

    delayIn = ctx.createGain();
    delayNode = ctx.createDelay(2);
    delayNode.delayTime.value = 0.375;
    var dFilt = ctx.createBiquadFilter(); dFilt.type = 'lowpass'; dFilt.frequency.value = 2600;
    var dFb = ctx.createGain(); dFb.gain.value = 0.34;
    delayRet = ctx.createGain(); delayRet.gain.value = 0.8;
    delayIn.connect(delayNode); delayNode.connect(dFilt); dFilt.connect(dFb); dFb.connect(delayNode);
    dFilt.connect(delayRet); delayRet.connect(masterBus);

    TRACKS.forEach(function (t) {
      var g = ctx.createGain(); g.gain.value = mixer[t.id].level;
      var meter = ctx.createAnalyser(); meter.fftSize = 256;
      var dly = ctx.createGain(); dly.gain.value = mixer[t.id].dly;
      var rev = ctx.createGain(); rev.gain.value = mixer[t.id].rev;
      g.connect(masterBus); g.connect(meter);
      g.connect(dly); dly.connect(delayIn);
      g.connect(rev); rev.connect(revIn);
      bus[t.id] = { gain: g, meter, dly, rev, data: new Uint8Array(meter.fftSize), rms: 0 };
    });

    // one global LFO feeds the poly pulse width and the lead vibrato
    lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 4;
    lfoGain = ctx.createGain(); lfoGain.gain.value = 1;
    lfo.connect(lfoGain); lfo.start();

    buildChorus();
    renderPads();
    return ctx;
  }

  // Juno style chorus: two short modulated delays panned hard, mixed under the dry poly.
  var chorusIn, chorusMix;
  function buildChorus() {
    chorusIn = ctx.createGain();
    chorusMix = ctx.createGain(); chorusMix.gain.value = 1;
    [[0.0068, 0.55, -1], [0.0111, 0.83, 1]].forEach(function (spec) {
      var d = ctx.createDelay(0.05); d.delayTime.value = spec[0];
      var l = ctx.createOscillator(); l.type = 'sine'; l.frequency.value = spec[1];
      var lg = ctx.createGain(); lg.gain.value = 0.0022;
      l.connect(lg); lg.connect(d.delayTime); l.start();
      var pan = ctx.createStereoPanner(); pan.pan.value = spec[2] * 0.7;
      chorusIn.connect(d); d.connect(pan); pan.connect(chorusMix);
    });
    chorusMix.connect(bus.poly.gain);
  }

  // ---------------------------------------------------------------- helpers
  function at(when) { return Math.max(when || 0, ctx.currentTime); }
  function osc(type, freq, when) {
    var o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, when); return o;
  }
  function noise(when) {
    var s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    s.playbackRate.value = 0.9 + Math.random() * 0.2; return s;
  }
  function ampEnv(when, peak, a, d) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(peak, when + a);
    g.gain.exponentialRampToValueAtTime(0.0001, when + a + d);
    return g;
  }

  // ---------------------------------------------------------------- drums
  function drumHit(id, vel, when, accent) {
    if (!ctx) return;
    when = at(when);
    var p = P.drums.inst[id], kit = P.drums.kit;
    var out = bus.drums.gain;
    var v = (vel == null ? 1 : vel) * p.level * (accent ? 1.35 : 1);
    var tune = 0.5 + (p.tune - 0.5);           // 0..1 around centre
    var dec = 0.15 + p.decay * 1.4;
    var tone = p.tone;

    if (id === 'BD') {
      var f0 = (kit ? 210 : 150) * (0.6 + tune * 0.9), f1 = (kit ? 46 : 42) * (0.6 + tune * 0.9);
      var o = osc('sine', f0, when);
      o.frequency.exponentialRampToValueAtTime(f1, when + (kit ? 0.05 : 0.09));
      var g = ampEnv(when, 0.95 * v, 0.002, dec * (kit ? 0.7 : 1));
      o.connect(g); g.connect(out); o.start(when); o.stop(when + dec + 0.1);
      var cl = osc('triangle', 1400, when);                       // beater click
      var cg = ampEnv(when, 0.28 * v * (0.3 + tone), 0.001, 0.02);
      cl.connect(cg); cg.connect(out); cl.start(when); cl.stop(when + 0.05);
    } else if (id === 'SD') {
      [[185, 0.5], [331, 0.3]].forEach(function (s) {
        var o = osc('triangle', s[0] * (0.7 + tune * 0.6), when);
        var g = ampEnv(when, s[1] * v, 0.001, dec * 0.35);
        o.connect(g); g.connect(out); o.start(when); o.stop(when + dec);
      });
      var n = noise(when), nf = ctx.createBiquadFilter();
      nf.type = 'highpass'; nf.frequency.value = 1100 + tone * 2600;
      var ng = ampEnv(when, (kit ? 0.7 : 0.5) * v, 0.001, dec * (kit ? 0.7 : 0.45));
      n.connect(nf); nf.connect(ng); ng.connect(out); n.start(when); n.stop(when + dec + 0.1);
    } else if (id === 'CP') {
      [0, 0.011, 0.022, 0.034].forEach(function (off, i) {
        var n = noise(when), bp = ctx.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = 900 + tone * 1200; bp.Q.value = 1.6;
        var g = ampEnv(when + off, (i === 3 ? 0.55 : 0.4) * v, 0.001, i === 3 ? 0.18 + p.decay * 0.3 : 0.016);
        n.connect(bp); bp.connect(g); g.connect(out); n.start(when + off); n.stop(when + off + 0.4);
      });
    } else if (id === 'LT' || id === 'HT') {
      var base = (id === 'LT' ? 105 : 190) * (0.6 + tune * 0.9);
      var o2 = osc('sine', base * 1.6, when);
      o2.frequency.exponentialRampToValueAtTime(base, when + 0.08);
      var g2 = ampEnv(when, 0.8 * v, 0.002, dec * 0.6);
      o2.connect(g2); g2.connect(out); o2.start(when); o2.stop(when + dec);
      var n2 = noise(when), nf2 = ctx.createBiquadFilter();
      nf2.type = 'bandpass'; nf2.frequency.value = base * 3; nf2.Q.value = 1.2;
      var ng2 = ampEnv(when, 0.18 * v * tone, 0.001, 0.05);
      n2.connect(nf2); nf2.connect(ng2); ng2.connect(out); n2.start(when); n2.stop(when + 0.1);
    } else if (id === 'CH' || id === 'OH') {
      var hd = id === 'CH' ? 0.02 + p.decay * 0.09 : 0.14 + p.decay * 0.6;
      if (kit) {                                   // 909 hats: filtered noise
        var hn = noise(when), hf = ctx.createBiquadFilter();
        hf.type = 'highpass'; hf.frequency.value = 6500 + tone * 3000;
        var hg = ampEnv(when, 0.5 * v, 0.001, hd);
        hn.connect(hf); hf.connect(hg); hg.connect(out); hn.start(when); hn.stop(when + hd + 0.1);
      } else {                                     // 808 hats: six squares through a band
        var sum = ctx.createGain(); sum.gain.value = 0.16;
        [263, 400, 421, 474, 587, 845].forEach(function (f) {
          var o3 = osc('square', f * (0.8 + tune * 0.5), when);
          o3.connect(sum); o3.start(when); o3.stop(when + hd + 0.05);
        });
        var bp3 = ctx.createBiquadFilter(); bp3.type = 'bandpass';
        bp3.frequency.value = 8000 + tone * 4000; bp3.Q.value = 0.9;
        var hp3 = ctx.createBiquadFilter(); hp3.type = 'highpass'; hp3.frequency.value = 6500;
        var g3 = ampEnv(when, 0.6 * v, 0.001, hd);
        sum.connect(bp3); bp3.connect(hp3); hp3.connect(g3); g3.connect(out);
        if (id === 'OH') openHat = g3;
      }
      if (id === 'OH' && kit) openHat = null;
    } else if (id === 'CB') {
      var sumc = ctx.createGain(); sumc.gain.value = 0.3;
      [540, 800].forEach(function (f) {
        var o4 = osc('square', f * (0.7 + tune * 0.7), when);
        o4.connect(sumc); o4.start(when); o4.stop(when + dec * 0.5 + 0.05);
      });
      var bpc = ctx.createBiquadFilter(); bpc.type = 'bandpass'; bpc.frequency.value = 2600; bpc.Q.value = 2;
      var gc = ampEnv(when, 0.5 * v, 0.001, 0.1 + p.decay * 0.25);
      sumc.connect(bpc); bpc.connect(gc); gc.connect(out);
    }
    // One hat channel, as on the original: a closed hat cuts an open one short.
    if (id === 'CH' && openHat) {
      try { openHat.gain.cancelScheduledValues(when); openHat.gain.setTargetAtTime(0.0001, when, 0.008); } catch (e) { }
      openHat = null;
    }
  }
  var openHat = null;

  // ---------------------------------------------------------------- acid (303 style)
  var acid = { osc: null, sq: null, filt: null, filt2: null, vca: null, shaper: null, held: 0, lastFreq: 0 };
  function acidInit() {
    acid.vca = ctx.createGain(); acid.vca.gain.value = 0.0001;
    acid.filt = ctx.createBiquadFilter(); acid.filt.type = 'lowpass';
    acid.filt2 = ctx.createBiquadFilter(); acid.filt2.type = 'lowpass'; acid.filt2.Q.value = 0.5;
    acid.shaper = ctx.createWaveShaper(); acid.shaper.curve = driveCurve(P.acid.drive);
    var post = ctx.createGain(); post.gain.value = 0.7;
    acid.osc = osc('sawtooth', 110, ctx.currentTime); acid.osc.start();
    acid.osc.connect(acid.filt); acid.filt.connect(acid.filt2); acid.filt2.connect(acid.vca);
    acid.vca.connect(acid.shaper); acid.shaper.connect(post); post.connect(bus.acid.gain);
  }
  function acidNoteOn(midi, vel, when, accent, slide) {
    when = at(when);
    if (!acid.osc) acidInit();
    var p = P.acid;
    acid.osc.type = p.wave ? 'square' : 'sawtooth';
    acid.shaper.curve = driveCurve(p.drive);
    var f = mtof(midi + 12 * p.oct) * Math.pow(2, (p.tune - 0.5) * 0.08);
    var glide = 0.005 + p.glide * 0.11;
    if (slide && acid.held > 0) acid.osc.frequency.setTargetAtTime(f, when, glide);
    else acid.osc.frequency.setValueAtTime(f, when);

    var base = 90 + Math.pow(p.cutoff, 2.2) * 5200;
    var peak = clamp(base + p.envmod * (accent ? 7000 : 4200) * (0.4 + vel), 90, 13000);
    var q = 1 + p.reso * 22 * (accent ? 1.2 : 1);
    var dec = 0.04 + Math.pow(p.decay, 1.6) * 1.1;
    acid.filt.Q.setTargetAtTime(q, when, 0.01);
    acid.filt.frequency.cancelScheduledValues(when);
    acid.filt.frequency.setValueAtTime(peak, when);
    acid.filt.frequency.setTargetAtTime(base, when + 0.002, dec * 0.45);
    acid.filt2.frequency.setValueAtTime(clamp(peak * 1.6, 200, 16000), when);
    acid.filt2.frequency.setTargetAtTime(clamp(base * 1.8, 200, 16000), when + 0.002, dec * 0.45);

    var lvl = (0.5 + vel * 0.5) * (accent ? 0.95 : 0.7);
    acid.vca.gain.cancelScheduledValues(when);
    if (!slide || acid.held === 0) {
      acid.vca.gain.setValueAtTime(0.0001, when);
      acid.vca.gain.linearRampToValueAtTime(lvl, when + 0.004);
    } else acid.vca.gain.setTargetAtTime(lvl, when, 0.01);
    acid.held++;
    acid.lastFreq = f;
  }
  function acidNoteOff(when) {
    if (!acid.vca) return;
    when = at(when);
    acid.held = Math.max(0, acid.held - 1);
    if (acid.held === 0) acid.vca.gain.setTargetAtTime(0.0001, when, 0.02);
  }

  // ---------------------------------------------------------------- poly (Juno style)
  var polyVoices = {}, polyOrder = [];
  function polyNoteOn(midi, vel, when) {
    when = at(when);
    var p = P.poly;
    var f = mtof(midi + 12 * p.oct);
    if (polyVoices[midi]) polyNoteOff(midi, when);
    while (polyOrder.length >= 8) polyNoteOff(polyOrder[0], when);

    lfo.frequency.setTargetAtTime(0.4 + p.lforate * 9, ctx.currentTime, 0.05);
    var mix = ctx.createGain(); mix.gain.value = 0.22;
    var saw = osc('sawtooth', f, when); saw.connect(mix); saw.start(when);
    var vib = ctx.createGain(); vib.gain.value = p.lfodepth * 55;   // cents of vibrato
    lfoGain.connect(vib); vib.connect(saw.detune);

    // pulse from a saw minus a delayed copy of itself; the LFO moves the delay for PWM
    var pSrc = osc('sawtooth', f, when);
    var pDly = ctx.createDelay(0.05); pDly.delayTime.value = (0.5 - p.pwm * 0.3) / f;
    var pInv = ctx.createGain(); pInv.gain.value = -1;
    var pwmDepth = ctx.createGain(); pwmDepth.gain.value = (p.pwm * 0.28) / f;
    lfoGain.connect(pwmDepth); pwmDepth.connect(pDly.delayTime);
    pSrc.connect(pDly); pDly.connect(pInv); pSrc.connect(mix); pInv.connect(mix);
    vib.connect(pSrc.detune);
    pSrc.start(when);

    var sub = osc('square', f / 2, when);
    var subG = ctx.createGain(); subG.gain.value = p.sub * 0.5;
    sub.connect(subG); subG.connect(mix); sub.start(when);

    var nz = noise(when), nzG = ctx.createGain(); nzG.gain.value = p.noise * 0.16;
    nz.connect(nzG); nzG.connect(mix); nz.start(when);

    var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 20 + p.hpf * 700;
    var f1 = ctx.createBiquadFilter(); f1.type = 'lowpass'; f1.Q.value = 0.6 + p.reso * 10;
    var f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.Q.value = 0.5;
    var vca = ctx.createGain(); vca.gain.value = 0.0001;
    mix.connect(hp); hp.connect(f1); f1.connect(f2); f2.connect(vca);
    vca.connect(bus.poly.gain);
    if (p.chorus > 0) { vca.connect(chorusIn); chorusMix.gain.value = p.chorus === 1 ? 0.5 : 0.85; }

    var base = 120 + Math.pow(p.cutoff, 2) * 7000;
    var peak = clamp(base + p.envamt * 8000, 120, 15000);
    var a = 0.004 + p.a * 1.2, d = 0.03 + p.d * 1.6, s = p.s;
    f1.frequency.setValueAtTime(base + 40, when);
    f1.frequency.linearRampToValueAtTime(peak, when + a);
    f1.frequency.setTargetAtTime(base + (peak - base) * s * 0.5, when + a, d * 0.5);
    f2.frequency.setValueAtTime(clamp(peak * 1.3, 200, 16000), when);
    f2.frequency.setTargetAtTime(clamp(base * 1.6, 200, 16000), when + a, d * 0.6);

    var lvl = 0.3 * (0.4 + vel * 0.6);
    vca.gain.setValueAtTime(0.0001, when);
    vca.gain.linearRampToValueAtTime(lvl, when + a);
    vca.gain.setTargetAtTime(lvl * (0.25 + s * 0.75), when + a, d * 0.6);

    var v = { nodes: [saw, pSrc, sub, nz], vca: vca, pwm: pwmDepth, vib: vib, midi: midi };
    polyVoices[midi] = v; polyOrder.push(midi);
    return v;
  }
  function polyNoteOff(midi, when) {
    var v = polyVoices[midi]; if (!v) return;
    when = at(when);
    var r = 0.02 + P.poly.r * 1.8;
    v.vca.gain.cancelScheduledValues(when);
    v.vca.gain.setTargetAtTime(0.0001, when, r * 0.35);
    var stopAt = when + r + 0.3;
    v.nodes.forEach(function (n) { try { n.stop(stopAt); } catch (e) { } });
    try { lfoGain.disconnect(v.pwm); } catch (e) { }
    try { lfoGain.disconnect(v.vib); } catch (e) { }
    delete polyVoices[midi];
    var i = polyOrder.indexOf(midi); if (i >= 0) polyOrder.splice(i, 1);
  }

  // ---------------------------------------------------------------- lead (mono, 3 osc)
  var lead = { oscs: null, filt: null, filt2: null, vca: null, held: [], on: false };
  function leadInit() {
    lead.filt = ctx.createBiquadFilter(); lead.filt.type = 'lowpass';
    lead.filt2 = ctx.createBiquadFilter(); lead.filt2.type = 'lowpass'; lead.filt2.Q.value = 0.5;
    lead.vca = ctx.createGain(); lead.vca.gain.value = 0.0001;
    lead.mix = ctx.createGain(); lead.mix.gain.value = 0.2;
    lead.oscs = [osc('sawtooth', 110, ctx.currentTime), osc('sawtooth', 110, ctx.currentTime), osc('square', 110, ctx.currentTime)];
    lead.gains = lead.oscs.map(function (o, i) {
      var g = ctx.createGain(); g.gain.value = i === 0 ? 1 : 0.6;
      o.connect(g); g.connect(lead.mix); o.start(); return g;
    });
    lead.vib = ctx.createGain(); lead.vib.gain.value = 0;
    lfoGain.connect(lead.vib);
    lead.oscs.forEach(function (o) { lead.vib.connect(o.detune); });
    lead.mix.connect(lead.filt); lead.filt.connect(lead.filt2); lead.filt2.connect(lead.vca);
    lead.vca.connect(bus.lead.gain);
  }
  function leadNoteOn(midi, vel, when) {
    when = at(when);
    if (!lead.oscs) leadInit();
    var p = P.lead;
    var f = mtof(midi + 12 * p.oct) * Math.pow(2, (p.bend - 0.5) * 2 / 12);
    var legato = lead.held.length > 0;
    lead.held.push(midi);
    var gl = legato ? 0.005 + p.glide * 0.25 : 0.001;
    lead.oscs[0].frequency.setTargetAtTime(f, when, gl);
    lead.oscs[1].frequency.setTargetAtTime(f * Math.pow(2, (p.detune2 - 0.15) * 0.12), when, gl);
    lead.oscs[2].frequency.setTargetAtTime(f * 0.5 * Math.pow(2, (p.detune3 - 0.3) * 0.12), when, gl);
    lead.gains[1].gain.setTargetAtTime(0.2 + p.mix * 0.8, when, 0.01);
    lead.gains[2].gain.setTargetAtTime(0.15 + (1 - p.mix) * 0.7, when, 0.01);
    lead.vib.gain.setTargetAtTime(p.wheel * 45, when, 0.05);

    var base = 120 + Math.pow(p.cutoff, 2) * 6500;
    var peak = clamp(base + p.contour * 8500, 120, 15000);
    lead.filt.Q.setTargetAtTime(0.6 + p.emph * 14, when, 0.01);
    var a = 0.003 + p.a * 0.9, d = 0.05 + p.d * 1.6, s = p.s;
    if (!legato) {
      lead.filt.frequency.cancelScheduledValues(when);
      lead.filt.frequency.setValueAtTime(base, when);
      lead.filt.frequency.linearRampToValueAtTime(peak, when + a);
      lead.filt.frequency.setTargetAtTime(base + (peak - base) * s * 0.6, when + a, d * 0.5);
      lead.filt2.frequency.setValueAtTime(clamp(peak * 1.4, 200, 16000), when);
      lead.filt2.frequency.setTargetAtTime(clamp(base * 1.8, 200, 16000), when + a, d * 0.6);
      var lvl = 0.3 * (0.4 + vel * 0.6);
      lead.vca.gain.cancelScheduledValues(when);
      lead.vca.gain.setValueAtTime(0.0001, when);
      lead.vca.gain.linearRampToValueAtTime(lvl, when + a);
      lead.vca.gain.setTargetAtTime(lvl * (0.3 + s * 0.7), when + a, d * 0.5);
    }
  }
  function leadNoteOff(midi, when) {
    if (!lead.oscs) return;
    when = at(when);
    var i = lead.held.lastIndexOf(midi); if (i >= 0) lead.held.splice(i, 1);
    if (lead.held.length === 0) lead.vca.gain.setTargetAtTime(0.0001, when, 0.05 + P.lead.d * 0.2);
    else leadNoteOn(lead.held[lead.held.length - 1], 0.8, when);
  }

  // ---------------------------------------------------------------- fm keys
  var FM_PRESETS = [
    { name: 'E.PIANO', ratio: 1, index: 3.2, moddec: 0.35, dec: 1.6, tine: 1 },
    { name: 'BELLS', ratio: 3.5, index: 5.5, moddec: 1.2, dec: 2.6, tine: 0 },
    { name: 'MARIMBA', ratio: 4, index: 2.4, moddec: 0.12, dec: 0.7, tine: 0 },
    { name: 'BRASS', ratio: 1, index: 4.5, moddec: 1.6, dec: 1.2, tine: 0 },
    { name: 'FM BASS', ratio: 2, index: 6, moddec: 0.18, dec: 0.8, tine: 0 }
  ];
  var fmVoices = {}, fmOrder = [];
  function fmNoteOn(midi, vel, when) {
    when = at(when);
    var p = P.fm, pr = FM_PRESETS[p.preset];
    var f = mtof(midi + 12 * p.oct);
    if (fmVoices[midi]) fmNoteOff(midi, when);
    while (fmOrder.length >= 6) fmNoteOff(fmOrder[0], when);

    var ratio = pr.ratio * (0.25 + p.ratio * 3.5) / 2;
    var index = pr.index * (0.2 + p.index * 1.8);
    var mdec = pr.moddec * (0.2 + p.moddecay * 2);
    var adec = pr.dec * (0.2 + p.decay * 2);

    var car = osc('sine', f, when);
    var mod = osc('sine', f * ratio, when);
    var modG = ctx.createGain();
    modG.gain.setValueAtTime(f * index * (0.4 + vel * 0.6), when);
    modG.gain.setTargetAtTime(f * index * 0.06, when + 0.005, mdec * 0.4);
    mod.connect(modG); modG.connect(car.frequency);

    var vca = ctx.createGain(); vca.gain.value = 0.0001;
    var lvl = 0.3 * (0.35 + vel * 0.65);
    vca.gain.setValueAtTime(0.0001, when);
    vca.gain.linearRampToValueAtTime(lvl, when + 0.004);
    vca.gain.setTargetAtTime(lvl * 0.25, when + 0.02, adec * 0.5);
    car.connect(vca);

    var nodes = [car, mod];
    if (pr.tine) {                                  // the metal tine that gives it the bite
      var t1 = osc('sine', f * 14, when);
      var tg = ampEnv(when, 0.05 * (0.3 + vel), 0.001, 0.35);
      t1.connect(tg); tg.connect(vca); t1.start(when); nodes.push(t1);
    }
    var pan = ctx.createStereoPanner(); pan.pan.value = (p.detune - 0.5) * 0.6;
    vca.connect(pan); pan.connect(bus.fm.gain);
    car.start(when); mod.start(when);
    fmVoices[midi] = { nodes: nodes, vca: vca }; fmOrder.push(midi);
  }
  function fmNoteOff(midi, when) {
    var v = fmVoices[midi]; if (!v) return;
    when = at(when);
    v.vca.gain.cancelScheduledValues(when);
    v.vca.gain.setTargetAtTime(0.0001, when, 0.12);
    v.nodes.forEach(function (n) { try { n.stop(when + 1.2); } catch (e) { } });
    delete fmVoices[midi];
    var i = fmOrder.indexOf(midi); if (i >= 0) fmOrder.splice(i, 1);
  }

  // ---------------------------------------------------------------- sampler pads
  // Every pad is rendered once at start up from a small recipe, so the page ships with
  // sixteen real one-shots and no downloads.
  var PAD_RECIPES = [
    { name: 'SUB DROP', dur: 1.5, layers: [{ t: 'osc', wave: 'sine', f0: 180, f1: 34, gl: 1.1, a: 0.004, d: 1.3, g: 1 }] },
    { name: 'ORCH HIT', dur: 1.0, layers: [{ t: 'chord', wave: 'sawtooth', f: [130.8, 164.8, 196, 261.6, 329.6, 392], a: 0.004, d: 0.55, g: 0.5, lp0: 4200, lp1: 700 }, { t: 'noise', a: 0.001, d: 0.09, g: 0.5, hp: 700 }] },
    { name: 'VOX AAH', dur: 1.6, layers: [{ t: 'formant', f: 220, F: [730, 1090, 2440], a: 0.09, d: 1.4, g: 0.9 }] },
    { name: 'VOX HEY', dur: 0.7, layers: [{ t: 'formant', f: 300, f1: 250, F: [660, 1720, 2410], a: 0.02, d: 0.45, g: 0.9 }, { t: 'noise', a: 0.005, d: 0.05, g: 0.25, hp: 2500 }] },
    { name: 'SCRATCH', dur: 0.35, layers: [{ t: 'osc', wave: 'sawtooth', f0: 520, f1: 130, gl: 0.16, a: 0.002, d: 0.16, g: 0.5, lp0: 2600, lp1: 900 }, { t: 'noise', a: 0.002, d: 0.16, g: 0.35, hp: 900 }] },
    { name: 'AIR HORN', dur: 1.1, layers: [{ t: 'chord', wave: 'square', f: [233, 349.2, 466.2], a: 0.02, d: 0.9, g: 0.35, lp0: 2600, lp1: 2000 }] },
    { name: 'LASER', dur: 0.5, layers: [{ t: 'osc', wave: 'square', f0: 2400, f1: 170, gl: 0.34, a: 0.001, d: 0.35, g: 0.4 }] },
    { name: 'RISER', dur: 1.8, layers: [{ t: 'noise', a: 1.5, d: 0.25, g: 0.6, bp0: 320, bp1: 7000, q: 3 }, { t: 'osc', wave: 'sawtooth', f0: 200, f1: 1500, gl: 1.6, a: 1.4, d: 0.3, g: 0.2 }] },
    { name: 'IMPACT', dur: 1.3, layers: [{ t: 'osc', wave: 'sine', f0: 95, f1: 30, gl: 0.6, a: 0.002, d: 1.1, g: 0.9 }, { t: 'noise', a: 0.002, d: 0.7, g: 0.4, lp: 500 }] },
    { name: 'SNAP', dur: 0.2, layers: [{ t: 'noise', a: 0.001, d: 0.11, g: 0.8, bp0: 2300, bp1: 2000, q: 4 }] },
    { name: 'BONGO', dur: 0.4, layers: [{ t: 'osc', wave: 'sine', f0: 330, f1: 262, gl: 0.06, a: 0.002, d: 0.26, g: 0.8 }, { t: 'noise', a: 0.001, d: 0.03, g: 0.3, bp0: 900, bp1: 900, q: 2 }] },
    { name: 'SHAKER', dur: 0.25, layers: [{ t: 'noise', a: 0.012, d: 0.12, g: 0.5, hp: 6500 }] },
    { name: 'GLASS', dur: 2.0, layers: [{ t: 'chord', wave: 'sine', f: [1046.5, 1568, 2093, 2637], a: 0.002, d: 1.8, g: 0.3 }] },
    { name: 'STAB', dur: 0.7, layers: [{ t: 'chord', wave: 'sawtooth', f: [220, 261.6, 329.6, 440], a: 0.003, d: 0.4, g: 0.35, lp0: 2600, lp1: 800, q: 6 }] },
    { name: 'WHOOSH', dur: 1.4, layers: [{ t: 'noise', a: 0.6, d: 0.7, g: 0.5, bp0: 400, bp1: 2600, q: 1.4 }] },
    { name: 'REV CYM', dur: 1.6, layers: [{ t: 'noise', a: 1.45, d: 0.12, g: 0.5, hp: 3800 }] }
  ];
  var padBuffers = [], padRev = [];

  function renderLayer(oc, L, dur) {
    var t0 = 0, out = oc.destination;
    var g = oc.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(L.g, t0 + L.a);
    g.gain.exponentialRampToValueAtTime(0.0001, Math.min(dur, t0 + L.a + L.d));
    var tail = g;
    if (L.lp0 || L.lp || L.bp0 || L.hp) {
      var f = oc.createBiquadFilter();
      if (L.hp) { f.type = 'highpass'; f.frequency.value = L.hp; }
      else if (L.bp0) {
        f.type = 'bandpass'; f.Q.value = L.q || 1;
        f.frequency.setValueAtTime(L.bp0, t0);
        f.frequency.exponentialRampToValueAtTime(L.bp1 || L.bp0, t0 + dur * 0.9);
      } else {
        f.type = 'lowpass'; f.Q.value = L.q || 0.7;
        f.frequency.setValueAtTime(L.lp0 || L.lp, t0);
        f.frequency.exponentialRampToValueAtTime(L.lp1 || L.lp0 || L.lp, t0 + dur * 0.9);
      }
      g.connect(f); f.connect(out); tail = f;
    } else g.connect(out);

    if (L.t === 'osc') {
      var o = oc.createOscillator(); o.type = L.wave;
      o.frequency.setValueAtTime(L.f0, t0);
      if (L.f1) o.frequency.exponentialRampToValueAtTime(L.f1, t0 + (L.gl || 0.2));
      o.connect(g); o.start(t0); o.stop(dur);
    } else if (L.t === 'chord') {
      L.f.forEach(function (fr) {
        var o2 = oc.createOscillator(); o2.type = L.wave; o2.frequency.value = fr;
        var og = oc.createGain(); og.gain.value = 1 / L.f.length;
        o2.connect(og); og.connect(g); o2.start(t0); o2.stop(dur);
      });
    } else if (L.t === 'noise') {
      var n = oc.createBufferSource();
      var nb = oc.createBuffer(1, Math.ceil(oc.sampleRate * dur), oc.sampleRate), nd = nb.getChannelData(0);
      for (var i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      n.buffer = nb; n.connect(g); n.start(t0);
    } else if (L.t === 'formant') {
      var src = oc.createOscillator(); src.type = 'sawtooth';
      src.frequency.setValueAtTime(L.f, t0);
      if (L.f1) src.frequency.exponentialRampToValueAtTime(L.f1, t0 + dur * 0.5);
      src.start(t0); src.stop(dur);
      L.F.forEach(function (ff, i) {
        var bp = oc.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = 7;
        var bg = oc.createGain(); bg.gain.value = [1, 0.5, 0.25][i];
        src.connect(bp); bp.connect(bg); bg.connect(g);
      });
    }
  }

  function renderPads() {
    PAD_RECIPES.forEach(function (rec, i) {
      var rate = 44100, oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, Math.ceil(rate * rec.dur), rate);
      rec.layers.forEach(function (L) { renderLayer(oc, L, rec.dur); });
      oc.startRendering().then(function (buf) {
        padBuffers[i] = buf;
        var rb = ctx.createBuffer(1, buf.length, buf.sampleRate);
        var src = buf.getChannelData(0), dst = rb.getChannelData(0);
        for (var k = 0; k < src.length; k++) dst[k] = src[src.length - 1 - k];
        padRev[i] = rb;
      });
      if (!P.pads.pad[i]) P.pads.pad[i] = { level: 0.85, pitch: 0.5, gate: 1, rev: false, cutoff: 1 };
    });
  }

  function padTrigger(i, vel, when) {
    when = at(when);
    var pp = P.pads.pad[i]; if (!pp) return;
    var buf = pp.rev ? padRev[i] : padBuffers[i];
    if (!buf) return;
    var s = ctx.createBufferSource(); s.buffer = buf;
    s.playbackRate.value = Math.pow(2, (pp.pitch - 0.5) * 2);
    var f = ctx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.value = 300 + Math.pow(pp.cutoff, 2) * 15000;
    var g = ctx.createGain();
    var lvl = pp.level * (0.4 + (vel == null ? 1 : vel) * 0.6);
    var dur = Math.min(buf.duration / s.playbackRate.value, 0.05 + pp.gate * buf.duration / s.playbackRate.value);
    g.gain.setValueAtTime(lvl, when);
    g.gain.setTargetAtTime(0.0001, when + dur * 0.8, Math.max(0.01, dur * 0.12));
    s.connect(f); f.connect(g); g.connect(bus.pads.gain);
    s.start(when); s.stop(when + dur + 0.2);
    return dur;
  }

  // Record the master output straight back into a pad. No microphone, no permission.
  var recording = null;
  function resampleInto(padIndex, durSec, onDone) {
    if (recording) return;
    var sp = ctx.createScriptProcessor(4096, 2, 2);
    var need = Math.ceil(durSec * ctx.sampleRate), got = 0, chunks = [];
    var sink = ctx.createGain(); sink.gain.value = 0;
    masterGain.connect(sp); sp.connect(sink); sink.connect(ctx.destination);
    recording = { sp: sp, sink: sink };
    sp.onaudioprocess = function (e) {
      var inp = e.inputBuffer.getChannelData(0);
      var take = Math.min(inp.length, need - got);
      chunks.push(inp.slice(0, take)); got += take;
      if (got >= need) {
        var buf = ctx.createBuffer(1, need, ctx.sampleRate), d = buf.getChannelData(0), off = 0;
        chunks.forEach(function (c) { d.set(c, off); off += c.length; });
        padBuffers[padIndex] = buf;
        var rb = ctx.createBuffer(1, need, ctx.sampleRate), rd = rb.getChannelData(0);
        for (var k = 0; k < need; k++) rd[k] = d[need - 1 - k];
        padRev[padIndex] = rb;
        PAD_RECIPES[padIndex] = { name: 'RESAMP ' + (padIndex + 1), dur: durSec, layers: [] };
        try { masterGain.disconnect(sp); } catch (er) { }
        sp.disconnect(); sink.disconnect(); sp.onaudioprocess = null;
        recording = null;
        if (onDone) onDone();
      }
    };
  }

  // Peak envelope of a pad, for the waveform display. Cached until the pad is resampled.
  var peakCache = {};
  function padPeaks(i, n) {
    var b = padBuffers[i];
    if (!b) return null;
    var key = i + ':' + n + ':' + b.length;
    if (peakCache[key]) return peakCache[key];
    var d = b.getChannelData(0), out = new Float32Array(n), step = Math.max(1, Math.floor(d.length / n));
    for (var k = 0; k < n; k++) {
      var m = 0, end = Math.min(d.length, (k + 1) * step);
      for (var j = k * step; j < end; j++) { var a = Math.abs(d[j]); if (a > m) m = a; }
      out[k] = m;
    }
    peakCache = {};
    peakCache[key] = out;
    return out;
  }

  function metroClick(when, strong) {
    if (!ctx) return;
    when = at(when);
    var o = osc('square', strong ? 1800 : 1200, when);
    var g = ampEnv(when, strong ? 0.18 : 0.1, 0.001, 0.03);
    o.connect(g); g.connect(masterBus); o.start(when); o.stop(when + 0.06);
  }

  // ---------------------------------------------------------------- dispatch
  function noteOn(track, midi, vel, when, opts) {
    if (!ctx) return;
    opts = opts || {};
    if (track === 'acid') acidNoteOn(midi, vel == null ? 1 : vel, when, opts.accent, opts.slide);
    else if (track === 'poly') polyNoteOn(midi, vel == null ? 1 : vel, when);
    else if (track === 'lead') leadNoteOn(midi, vel == null ? 1 : vel, when);
    else if (track === 'fm') fmNoteOn(midi, vel == null ? 1 : vel, when);
    else if (track === 'pads') padTrigger(midi, vel, when);
    else if (track === 'drums') drumHit(DRUMS[midi] ? DRUMS[midi].id : midi, vel, when, opts.accent);
  }
  function noteOff(track, midi, when) {
    if (!ctx) return;
    if (track === 'acid') acidNoteOff(when);
    else if (track === 'poly') polyNoteOff(midi, when);
    else if (track === 'lead') leadNoteOff(midi, when);
    else if (track === 'fm') fmNoteOff(midi, when);
  }
  function allOff() {
    if (!ctx) return;
    Object.keys(polyVoices).forEach(function (m) { polyNoteOff(+m); });
    Object.keys(fmVoices).forEach(function (m) { fmNoteOff(+m); });
    if (lead.vca) { lead.held.length = 0; lead.vca.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05); }
    if (acid.vca) { acid.held = 0; acid.vca.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02); }
  }

  // What the lights need to know about a track's current sound: how open the filter is,
  // how resonant, and the shape of its envelope.
  function lightParams(track) {
    var p = P[track];
    if (track === 'acid') return { cutoff: p.cutoff, reso: p.reso, a: 0.004, d: 0.05 + p.decay * 0.8, s: 0.6, r: 0.05 };
    if (track === 'poly') return { cutoff: p.cutoff, reso: p.reso, a: 0.004 + p.a * 1.2, d: 0.03 + p.d * 1.6, s: p.s, r: 0.02 + p.r * 1.8 };
    if (track === 'lead') return { cutoff: p.cutoff, reso: p.emph, a: 0.003 + p.a * 0.9, d: 0.05 + p.d * 1.6, s: p.s, r: 0.05 + p.d * 0.2 };
    if (track === 'fm') return { cutoff: 0.35 + p.index * 0.6, reso: p.moddecay * 0.5, a: 0.004, d: 0.2 + p.decay * 2, s: 0.25, r: 0.12 };
    if (track === 'pads') return { cutoff: 0.6, reso: 0.2, a: 0.005, d: 0.5, s: 0.2, r: 0.1 };
    return { cutoff: 0.5, reso: 0.2, a: 0.002, d: 0.3, s: 0, r: 0.05 };
  }

  function applyMixer() {
    if (!ctx) return;
    var anySolo = TRACKS.some(function (t) { return mixer[t.id].solo; });
    TRACKS.forEach(function (t) {
      var m = mixer[t.id], on = !m.mute && (!anySolo || m.solo);
      bus[t.id].gain.gain.setTargetAtTime(on ? m.level : 0.0001, ctx.currentTime, 0.02);
      bus[t.id].dly.gain.setTargetAtTime(m.dly, ctx.currentTime, 0.05);
      bus[t.id].rev.gain.setTargetAtTime(m.rev, ctx.currentTime, 0.05);
    });
    masterGain.gain.setTargetAtTime(P.master.level, ctx.currentTime, 0.02);
    dryPath.gain.setTargetAtTime(P.master.speakerSim ? 0 : 1, ctx.currentTime, 0.02);
    simPath.gain.setTargetAtTime(P.master.speakerSim ? 1 : 0, ctx.currentTime, 0.02);
  }

  function setTempo(bpm) {
    if (!ctx) return;
    delayNode.delayTime.setTargetAtTime((60 / bpm) * 0.75, ctx.currentTime, 0.05);
  }

  function meters() {
    var out = {};
    TRACKS.forEach(function (t) {
      var b = bus[t.id];
      if (!b) { out[t.id] = 0; return; }
      b.meter.getByteTimeDomainData(b.data);
      var sum = 0;
      for (var i = 0; i < b.data.length; i += 4) { var v = (b.data[i] - 128) / 128; sum += v * v; }
      var rms = Math.sqrt(sum / (b.data.length / 4));
      b.rms = Math.max(rms, b.rms * 0.86);
      out[t.id] = Math.min(1, b.rms * 2.4);
    });
    return out;
  }

  var specData = null;
  function spectrum() {
    if (!analyser) return null;
    if (!specData) specData = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(specData);
    return specData;
  }

  LK.audio = {
    TRACKS: TRACKS, DRUMS: DRUMS, FM_PRESETS: FM_PRESETS, PAD_RECIPES: PAD_RECIPES,
    params: P, mixer: mixer, mtof: mtof,
    init: init, ready: function () { return !!ctx; }, ctx: function () { return ctx; },
    now: function () { return ctx ? ctx.currentTime : 0; },
    noteOn: noteOn, noteOff: noteOff, allOff: allOff, drumHit: drumHit,
    padTrigger: padTrigger, resampleInto: resampleInto, padName: function (i) { return PAD_RECIPES[i].name; },
    padPeaks: padPeaks,
    metroClick: metroClick, applyMixer: applyMixer, setTempo: setTempo,
    meters: meters, spectrum: spectrum, lightParams: lightParams,
    acidFreq: function () { return acid.lastFreq; }
  };
})(window.LK);
