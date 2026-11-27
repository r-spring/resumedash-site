// Lumi Keys Studio - the page around the instrument: the light strip legend, the octave
// ruler under the strip, and the two controls that are about the page rather than the
// instrument (light format and speaker preview).
window.LK = window.LK || {};
(function (LK) {
  'use strict';

  var el = {};
  var lastRead = 0;
  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  function build() {
    el.fmtRow = document.getElementById('fmt-row');
    el.fmtName = document.getElementById('fmt-name');
    el.fmtBlurb = document.getElementById('fmt-blurb');
    el.dims = document.getElementById('dims');
    el.ruler = document.getElementById('ruler');
    el.draw = document.getElementById('draw-readout');
    el.speaker = document.getElementById('speaker-btn');

    LK.leds.FORMATS.forEach(function (f, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.id = 'fmt-' + f.id;
      b.textContent = f.name;
      b.addEventListener('click', function () {
        LK.leds.state.format = i;
        syncFormat();
      });
      el.fmtRow.appendChild(b);
    });

    el.speaker.addEventListener('click', function () {
      var p = LK.audio.params.master;
      p.speakerSim = !p.speakerSim;
      LK.audio.applyMixer();
      syncSpeaker();
    });

    syncFormat();
    syncSpeaker();
    ruler();
  }

  function syncFormat() {
    var st = LK.leds.state, f = LK.leds.FORMATS[st.format];
    el.fmtName.textContent = f.name;
    el.fmtBlurb.textContent = f.blurb;
    el.dims.innerHTML = '';
    f.dims.forEach(function (d) {
      var row = document.createElement('div');
      row.className = 'dim';
      var a = document.createElement('span');
      a.className = 'dim-sound';
      a.textContent = d[0];
      var arrow = document.createElement('span');
      arrow.className = 'dim-arrow';
      arrow.textContent = '';
      var b = document.createElement('span');
      b.className = 'dim-light';
      b.textContent = d[1];
      row.appendChild(a); row.appendChild(arrow); row.appendChild(b);
      el.dims.appendChild(row);
    });
    LK.leds.FORMATS.forEach(function (ff, i) {
      var btn = document.getElementById('fmt-' + ff.id);
      if (btn) btn.classList.toggle('on', i === st.format);
    });
    ruler();
  }

  function syncSpeaker() {
    var on = LK.audio.params.master.speakerSim;
    el.speaker.classList.toggle('on', on);
    el.speaker.textContent = on ? '40 mm speaker preview: ON' : '40 mm speaker preview: off';
  }

  // The ruler under the strip names each section. In SPECTRUM the sections are frequency
  // bands, not octaves, so it says so.
  function ruler() {
    var st = LK.leds.state, f = LK.leds.FORMATS[st.format];
    el.ruler.innerHTML = '';
    var names = [];
    if (f.id === 'spectrum') {
      names = ['40 Hz', '160 Hz', '640 Hz', '2.5 kHz'];
      if (st.sections !== 4) names = new Array(st.sections).fill('band');
    } else if (f.id === 'clock') {
      names = [];
      for (var k = 0; k < st.sections; k++) names.push('beat ' + (k + 1));
    } else {
      for (var i = 0; i < st.sections; i++) {
        var m = st.startMidi + i * 12;
        names.push(NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1));
      }
    }
    el.ruler.style.gridTemplateColumns = 'repeat(' + names.length + ', 1fr)';
    names.forEach(function (n) {
      var s = document.createElement('span');
      s.textContent = n;
      el.ruler.appendChild(s);
    });
  }

  var lastCount = 0, lastFormat = -1, lastSections = 0, lastStart = 0;
  function tick() {
    var now = performance.now();
    var st = LK.leds.state;
    if (st.format !== lastFormat) { lastFormat = st.format; syncFormat(); }
    if (st.sections !== lastSections || st.startMidi !== lastStart) {
      lastSections = st.sections; lastStart = st.startMidi; ruler();
    }
    if (now - lastRead < 180) return;
    lastRead = now;
    var ma = LK.leds.milliamps();
    el.draw.textContent = st.count + ' pixels, ' + st.sections + ' sections, about ' +
      (ma / 1000).toFixed(2) + ' A at 5 V';
    lastCount = st.count;
  }

  LK.dom = { build: build, tick: tick, syncFormat: syncFormat, syncSpeaker: syncSpeaker };
})(window.LK);
