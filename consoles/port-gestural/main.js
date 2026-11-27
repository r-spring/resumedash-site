/* programs/gestural/main.py, ported: the frame band (tabs, toolbar, CONSOLES), toast, view switching,
   scenes (Last Session kept in this browser), and the strip output after the LED worker's governor. */
(function () {
  "use strict";
  const G = window.GEST;
  const { Rect, draw } = PG;

  const NAV = {
    btn_bg: [22, 29, 41], btn_border: [43, 54, 72], btn_text: [230, 237, 246], tab_on_bg: [15, 52, 64], tab_on_border: [39, 213, 238], tab_on_text: [234, 252, 255],
    switch_bg: [27, 24, 48], switch_border: [125, 108, 255], switch_text: [228, 224, 255], text_idle: [140, 152, 170], text_accent: [0, 240, 255],
    c_looper: [0, 240, 255], c_sculptor: [0, 255, 136], c_mixer: [255, 165, 0], c_cockpit: [212, 172, 82],
    badge_run: [0, 255, 136], badge_pause: [255, 170, 30], badge_rec: [255, 45, 45], power_bg: [58, 16, 20],
  };
  const FRAME_BAND_H = 64, FRAME_BUTTON_Y = 8, FRAME_BUTTON_H = 50, FRAME_MARGIN = 16, FRAME_GAP = 10, FRAME_PAD_X = 13, FRAME_BORDER = 2, FRAME_RADIUS = 9, FRAME_UNDERLINE_H = 4;
  const FRAME_FONT_FILE = "ChakraPetch-Bold.ttf", FRAME_FONT_SIZE = 30;
  const TOOLBAR_LABELS = ["SAVE", "LOAD", "PRESET", "SETUP"];
  const PRESET_NAMES = ["Cosmic Nebula", "Aurora Borealis", "Staccato Fireflies", "Cyberpunk Pulse"];
  const SESSION_NAME = "Last Session", FALLBACK_SCENE = "Cosmic Nebula";
  const PERSIST_QUIET_S = 0.5, PERSIST_DEADLINE_S = 5.0;
  const frame_font = () => PG.Font(FRAME_FONT_FILE, FRAME_FONT_SIZE);

  class MasterNavigationBar {
    constructor(w, h) {
      this.screen_w = w; this.font = frame_font(); this.labels = new Map();
      this.TAB_DEFINITIONS = [["1 LOOPER", NAV.c_looper], ["2 SCULPTOR", NAV.c_sculptor], ["3 MIXER", NAV.c_mixer], ["4 COCKPIT", NAV.c_cockpit]];
      this.tab_rects = []; let x = FRAME_MARGIN;
      for (const [label] of this.TAB_DEFINITIONS) { const r = this._button_rect(x, label); this.tab_rects.push(r); x = r.right + FRAME_GAP; }
      this.switch_rect = this._button_rect(0, MULTI.SWITCH_LABEL); this.switch_rect.right = w - FRAME_MARGIN;
      const tb = []; let right = this.switch_rect.left - FRAME_GAP;
      for (const label of TOOLBAR_LABELS.slice().reverse()) { const r = this._button_rect(0, label); r.right = right; tb.push([label, r]); right = r.left - FRAME_GAP; }
      this.toolbar = tb.reverse();
      this.button_rects = [this.switch_rect].concat(this.tab_rects, this.toolbar.map((t) => t[1]));
      this.power_rect = this._button_rect(0, "LEDS ON"); this.power_rect.right = this.toolbar[0][1].left - 6;
      const left_end = this.tab_rects[3].right + FRAME_GAP, right_start = this.toolbar[0][1].left - FRAME_GAP;
      this.group_spans = [new Rect(0, 0, left_end, FRAME_BAND_H), new Rect(right_start, 0, w - right_start, FRAME_BAND_H)];
    }
    _button_rect(x, label) { return new Rect(x, FRAME_BUTTON_Y, this.font.size(label)[0] + 2 * FRAME_PAD_X + 2 * FRAME_BORDER, FRAME_BUTTON_H); }
    hit(p) { return this.button_rects.some((r) => r.collidepoint(p)); }
    tab_at(p) { const i = this.tab_rects.findIndex((r) => r.collidepoint(p)); return i < 0 ? null : i; }
    toolbar_at(p) { const t = this.toolbar.find((t) => t[1].collidepoint(p)); return t ? t[0] : null; }
    _label(text, col) { const k = text + col; let s = this.labels.get(k); if (!s) { s = this.font.render(text, true, col); this.labels.set(k, s); } return s; }
    _draw_button(s, r, text, bg, border, tc) {
      draw.rect(s, bg, r, 0, FRAME_RADIUS); draw.rect(s, border, r, FRAME_BORDER, FRAME_RADIUS);
      const l = this._label(text, tc); s.blit(l, l.get_rect({ center: r.center }));
    }
    draw(s, active) {
      this.tab_rects.forEach((r, i) => {
        const label = this.TAB_DEFINITIONS[i][0];
        if (i === active) {
          this._draw_button(s, r, label, NAV.tab_on_bg, NAV.tab_on_border, NAV.tab_on_text);
          const inner = r.inflate(-2 * FRAME_BORDER, -2 * FRAME_BORDER), old = s.get_clip();
          s.set_clip(new Rect(inner.left, inner.bottom - FRAME_UNDERLINE_H, inner.width, FRAME_UNDERLINE_H).clip(old));
          draw.rect(s, NAV.tab_on_border, inner, 0, FRAME_RADIUS - FRAME_BORDER);
          s.set_clip(null);
        } else this._draw_button(s, r, label, NAV.btn_bg, NAV.btn_border, NAV.btn_text);
      });
      for (const [label, r] of this.toolbar) this._draw_button(s, r, label, NAV.btn_bg, NAV.btn_border, NAV.btn_text);
    }
    draw_power(s) { this._draw_button(s, this.power_rect, "LEDS ON", NAV.power_bg, NAV.badge_rec, NAV.btn_text); }
  }

  class ToastNotification {
    constructor() { this.message = ""; this.color = [0, 240, 255]; this.start_t = 0; this.duration = 1.4; this.font = PG.SysFont("Lucida Console", 14, true); }
    post(m, c) { this.message = m; this.color = c || [0, 240, 255]; this.start_t = PG.time.monotonic(); }
    draw(surface, sw, sh) {
      if (!this.message) return;
      const el = PG.time.monotonic() - this.start_t;
      if (el >= this.duration) { this.message = ""; return; }
      const alpha = Math.trunc(PG.clamp(1 - el / this.duration, 0, 1) * 230);
      const ts = this.font.render(this.message, true, this.color);
      const tw = ts.get_width() + 32, th = ts.get_height() + 16;
      const box = new PG.Surface([tw, th], true);
      box.fill([14, 18, 24, alpha]);
      draw.rect(box, [this.color[0], this.color[1], this.color[2], alpha], new Rect(0, 0, tw, th), 1, 6);
      const t2 = ts.copy(); t2.set_alpha(alpha); box.blit(t2, [16, 8]);
      surface.blit(box, [Math.floor((sw - tw) / 2), sh - th - 36]);
    }
  }

  class GesturalConsoleApp {
    constructor(screen) {
      this.w = 1920; this.h = 720; this.screen = screen;
      this.corner = new MULTI.CornerCode([this.w, this.h]);
      this.flip = new MULTI.Flip([this.w, this.h]);
      this.output_on = true; this.submitted = null;
      this._last_input_t = -1e9; this._session_dirty = false; this._dirty_since = 0; this._retry_after = 0; this._written = null; this._mouse_down = false;
      this.hardware_configured = true;   // a desktop run (--no-hardware) counts as configured
      const saved = loadSettings();
      this.governor = new G.PowerGovernor(saved.led_count || 300, saved.psu_ma || 7500);
      this.color_order = saved.color_order || "GRB";
      this.compositor = new G.Compositor(this.governor.led_count, 120);
      const [bpm, brightness] = this._load_startup_scene();
      this.compositor.clock.bpm = bpm;
      this.settings = G.SettingsDialog ? new G.SettingsDialog([this.w / 2, this.h / 2], (d) => this.apply_settings(d), this) : { is_open: false, open() { }, close() { }, draw() { }, handle_event() { } };
      this._touch_routes = new Map(); this._pointer_finger = null; this._preset_index = 0; this._frame_press = false;
      this.nav_bar = new MasterNavigationBar(this.w, this.h); this.toolbar = this.nav_bar.toolbar; this._band_bg = {};
      this.switch_button = new MULTI.SwitchButton("gestural", this.nav_bar.switch_rect, { font_size: FRAME_FONT_SIZE, font_file: FRAME_FONT_FILE, fill: NAV.switch_bg, edge: NAV.switch_border, text_color: NAV.switch_text, radius: FRAME_RADIUS });
      this.toast = new ToastNotification();
      this.is_playing = true; this.is_recording = false; this.active_track_idx = 0;
      this.views = this._init_interfaces();
      for (const v of this.views) v.bpm = bpm;
      this.views[3].knob_bpm.set_actual_value(bpm);
      this.resync_views(brightness);
      this.active_view_idx = 0;
    }
    _load_startup_scene() {
      const tracks = this.compositor.tracks;
      try { return G.scene_store.apply_scene_to_tracks(G.scene_store.load_scene(SESSION_NAME), tracks); }
      catch (e) { if (!e.notFound) console.warn("gestural last session unreadable, using " + FALLBACK_SCENE); }
      return G.scene_store.apply_scene_to_tracks(G.scene_store.load_scene(FALLBACK_SCENE), tracks);
    }
    resync_views(mb) {
      const [, sculptor, mixer, cockpit] = this.views;
      sculptor.nodes = sculptor.track.spline.points.map((p) => G.SculptNode.from_gesture_point(p));
      sculptor._recompute_spline(); sculptor.sync_from_track();
      mixer.sync_from_tracks(); cockpit.sync_from_tracks(mb);
    }
    _init_interfaces() {
      const n = this.governor.led_count;
      const looper = new G.GesturalLooperDeck(this.w, this.h, this.governor);
      for (let i = 0; i < 4; i++) { looper.track_rows[i].track = this.compositor.tracks[i]; looper.track_rows[i].waveform_ribbon.track = this.compositor.tracks[i]; }
      const sculptor = new G.SplineSculptorLab([this.w, this.h], n, this.compositor.tracks[0]);
      const mixer = new G.PerformanceMixer(n, this.compositor.tracks, this.w, this.h); mixer.governor = this.governor;
      const cockpit = new G.CockpitLooperConsole([this.w, this.h], n, this.governor, this.compositor); cockpit.tracks = this.compositor.tracks;
      return [looper, sculptor, mixer, cockpit];
    }
    request_switch() { this.leaving = true; MULTI.openPicker("gestural"); }
    switch_view(idx) {
      idx = PG.clamp(Math.trunc(idx), 0, 3);
      if (idx === this.active_view_idx) return;
      const old = this.views[this.active_view_idx], nw = this.views[idx];
      for (const name of ["master_t", "playback_t"]) if (name in old) this.compositor.clock.master_t = old[name];
      this.compositor.clock.bpm = old.bpm;
      this.active_view_idx = idx;
      nw.bpm = this.compositor.clock.bpm;
      for (const name of ["master_t", "playback_t"]) if (name in nw) nw[name] = this.compositor.clock.master_t;
      for (const name of ["is_playing", "playing", "clock_running"]) if (name in nw) nw[name] = this.is_playing;
      if (idx === 1) { nw.nodes = nw.track.spline.points.map((p) => G.SculptNode.from_gesture_point(p)); nw._recompute_spline(); nw.sync_from_track(); }
      if (idx === 3) { nw.knob_bpm.set_actual_value(nw.bpm); nw.sync_from_tracks(); }
      if (idx === 2) nw.sync_from_tracks();
      const names = ["LOOPER DECK", "SPLINE SCULPTOR", "PERFORMANCE MIXER", "COCKPIT CONSOLE"];
      const cols = [NAV.c_looper, NAV.c_sculptor, NAV.c_mixer, NAV.c_cockpit];
      this.toast.post("VIEW " + (idx + 1) + " : " + names[idx], cols[idx]);
    }
    _view_playing(view) { return !!("is_playing" in view ? view.is_playing : "playing" in view ? view.playing : "clock_running" in view ? view.clock_running : true); }
    toggle_play_pause() {
      this.is_playing = !this.is_playing;
      this.toast.post("TRANSPORT : " + (this.is_playing ? "PLAYING" : "PAUSED"), this.is_playing ? NAV.badge_run : NAV.badge_pause);
      const v = this.views[this.active_view_idx];
      for (const name of ["is_playing", "playing", "clock_running"]) if (name in v) v[name] = this.is_playing;
    }
    toggle_record() {
      this.is_recording = !this.is_recording;
      this.toast.post("GESTURE : " + (this.is_recording ? "RECORDING ARMED" : "RECORDING STOPPED"), this.is_recording ? NAV.badge_rec : NAV.text_idle);
      const v = this.views[this.active_view_idx];
      try {
        if (this.active_view_idx === 0) { const row = v.track_rows[v.active_track_idx]; if (this.is_recording) row.track.start_recording(v.master_t); else row.track.finish_recording(); }
        else if (this.active_view_idx === 3) v._on_rec_click();
        else { const t = this.compositor.tracks[0]; if (this.is_recording) t.start_recording(this.compositor.clock.master_t); else t.finish_recording(); }
      } catch (e) { /* as the console: ignored */ }
    }
    note_input() { const now = PG.time.perf_counter(); this._last_input_t = now; if (!this._session_dirty) { this._session_dirty = true; this._dirty_since = now; } }
    frame_hit(p) { return this.nav_bar.hit(p) || (!this.output_on && this.nav_bar.power_rect.collidepoint(p)); }
    handle_event(event) {
      if ([PG.FINGERDOWN, PG.FINGERUP, PG.FINGERMOTION, PG.MOUSEBUTTONDOWN, PG.MOUSEBUTTONUP, PG.MOUSEWHEEL, PG.KEYDOWN].includes(event.type)) this.note_input();
      event = this.flip.event(event);
      if (event.touch && (event.type === PG.MOUSEBUTTONDOWN || event.type === PG.MOUSEBUTTONUP || event.type === PG.MOUSEMOTION)) return;
      if (event.type === PG.FINGERDOWN || event.type === PG.FINGERMOTION || event.type === PG.FINGERUP) {
        const pos = [Math.trunc(event.x * this.w), Math.trunc(event.y * this.h)], f = event.finger_id;
        if (event.type === PG.FINGERDOWN) {
          if (this.corner.tap(pos, PG.time.monotonic())) { this.toast.post("SYSTEM MENU IS NOT PART OF THE BROWSER PORT", NAV.text_idle); return; }
          let route;
          if (this.switch_button.press(f, pos)) route = "switch";
          else if (this.active_view_idx === 0 && !this.settings.is_open && !this.frame_hit(pos)) route = "deck";
          else route = "pointer";
          this._touch_routes.set(f, route);
          if (route === "pointer" && this._pointer_finger === null) this._pointer_finger = f;
        }
        const route = this._touch_routes.get(f);
        if (route === "switch") { if (event.type === PG.FINGERUP && this.switch_button.release(f, pos)) this.request_switch(); }
        else if (route === "deck") this.views[0].handle_event(event);
        else if (f === this._pointer_finger) {
          const kind = { FINGERDOWN: PG.MOUSEBUTTONDOWN, FINGERMOTION: PG.MOUSEMOTION, FINGERUP: PG.MOUSEBUTTONUP }[event.type];
          this._dispatch({ type: kind, pos: pos, button: 1, buttons: [1, 0, 0], rel: [0, 0] });
        }
        if (event.type === PG.FINGERUP) { this._touch_routes.delete(f); if (this._pointer_finger === f) this._pointer_finger = null; }
        return;
      }
      if (event.type === PG.MOUSEBUTTONDOWN && event.button === 1) {
        if (this.corner.tap(event.pos, PG.time.monotonic())) { this.toast.post("SYSTEM MENU IS NOT PART OF THE BROWSER PORT", NAV.text_idle); return; }
        this._mouse_down = true;
      } else if (event.type === PG.MOUSEBUTTONUP && event.button === 1) this._mouse_down = false;
      this._dispatch(event);
    }
    _dispatch(event) {
      if (event.type === PG.MOUSEBUTTONDOWN && event.button === 1 && this.switch_button.press("mouse", event.pos)) return;
      if (this.switch_button.owns("mouse")) {
        if (event.type === PG.MOUSEBUTTONUP && event.button === 1) { if (this.switch_button.release("mouse", event.pos)) this.request_switch(); return; }
        if (event.type === PG.MOUSEMOTION) return;
      }
      if (event.type === PG.MOUSEBUTTONDOWN && event.button === 1) this._frame_press = false;
      if (this._frame_press && (event.type === PG.MOUSEMOTION || event.type === PG.MOUSEBUTTONUP)) { if (event.type === PG.MOUSEBUTTONUP && event.button === 1) this._frame_press = false; return; }
      if (this.settings.is_open) { this.settings.handle_event(event); return; }
      if (event.type === PG.MOUSEBUTTONDOWN && event.button === 1 && this.frame_hit(event.pos)) {
        this._frame_press = true;
        const label = this.nav_bar.toolbar_at(event.pos);
        if (!this.output_on && this.nav_bar.power_rect.collidepoint(event.pos)) this.set_output(true);
        else if (label !== null) this.toolbar_action(label);
        else { const v = this.nav_bar.tab_at(event.pos); if (v !== null) this.switch_view(v); }
        return;
      }
      if (event.type === PG.KEYDOWN) {
        const k = event.key;
        if (k === "K_1") return this.switch_view(0); if (k === "K_2") return this.switch_view(1);
        if (k === "K_3") return this.switch_view(2); if (k === "K_4") return this.switch_view(3);
        if (k === "K_SPACE") return this.toggle_play_pause();
        if (k === "K_r") return this.toggle_record();
        if (k === "K_ESCAPE") return;
      }
      const view = this.views[this.active_view_idx];
      if (view && view.handle_event) view.handle_event(event);
    }
    update(dt) {
      const view = this.views[this.active_view_idx];
      view.update(dt);
      this.is_playing = this._view_playing(view);
      this.is_recording = this.compositor.tracks.some((t) => t.state === "RECORDING" || t.state === "OVERDUBBING");
      this.compositor.clock.master_t = "master_t" in view ? view.master_t : "playback_t" in view ? view.playback_t : 0;
      this.compositor.clock.bpm = view.bpm;
      let frame;
      if (this.active_view_idx === 0) frame = view.get_composite_frame();
      else if (this.active_view_idx === 1) {
        const b = view._led_buffer, n = b.length / 4; frame = new Uint8Array(n * 3);
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) frame[i * 3 + k] = PG.clamp(Math.trunc(b[i * 4 + k] * b[i * 4 + 3] * 255), 0, 255);
      } else if (this.active_view_idx === 2) {
        const b = view.master_buffer, n = b.length / 3; frame = new Uint8Array(n * 3);
        for (let i = 0; i < b.length; i++) frame[i] = PG.clamp(Math.trunc(b[i] * 255), 0, 255);
      } else frame = view.frame_rgb;
      if (frame) {
        if (!(this.hardware_configured && this.output_on)) frame = new Uint8Array(frame.length);
        this.submitted = frame;
        // the LED worker governs once more before the strip
        const [gov, amps] = this.governor.govern_frame(frame);
        this.strip_rgb = gov; this.strip_amps = amps;
      }
    }
    set_output(on) { if (on === this.output_on) return; this.output_on = on; this.toast.post(on ? "LEDS ON" : "LEDS OFF BY REMOTE", on ? NAV.badge_run : NAV.badge_rec); }
    render() {
      const s = this.screen, view = this.views[this.active_view_idx];
      if (view.render) view.render(s); else view.draw(s);
      let bg = this._band_bg[this.active_view_idx];
      if (!bg) bg = this._band_bg[this.active_view_idx] = s.get_at([2, 2]).slice(0, 3);
      for (const span of this.nav_bar.group_spans) s.fill(bg, span);
      this.nav_bar.draw(s, this.active_view_idx);
      if (!this.output_on) this.nav_bar.draw_power(s);
      this.toast.draw(s, this.w, this.h);
      this.settings.draw(s);
      this.switch_button.draw(s);
      this.flip.present(s);
    }
    toolbar_action(label) {
      try {
        if (label === "SETUP") this.settings.open();
        else if (label === "SAVE") { this.save_session(); this.toast.post("SESSION SAVED"); }
        else {
          let name = SESSION_NAME;
          if (label === "PRESET") { name = PRESET_NAMES[this._preset_index % PRESET_NAMES.length]; this._preset_index++; }
          this.load_scene(name); this.toast.post(name.toUpperCase());
        }
      } catch (e) { this.toast.post("SCENE ERROR: " + e.message, [255, 120, 120]); }
    }
    load_scene(name) {
      const data = G.scene_store.load_scene(name);
      const [bpm, mb] = G.scene_store.apply_scene_to_tracks(data, this.compositor.tracks);
      for (const v of this.views) v.bpm = bpm;
      this.views[3].knob_bpm.set_actual_value(bpm);
      this.resync_views(mb); this.note_input();
    }
    _session_scene() {
      const v = this.views[this.active_view_idx];
      return G.scene_store.extract_scene_from_tracks(SESSION_NAME, this.compositor.tracks, v.bpm, this.views[3].master_brightness);
    }
    save_session() {
      const data = this._session_scene(), text = JSON.stringify(data);
      if (text !== this._written) { G.scene_store.save_scene(data); this._written = text; }
      this._session_dirty = false;
    }
    maybe_persist(now) {
      if (!this._session_dirty || now < this._retry_after) return false;
      const held = this._touch_routes.size > 0 || this._mouse_down;
      const quiet = !held && now - this._last_input_t > PERSIST_QUIET_S;
      if (!(quiet || now - this._dirty_since > PERSIST_DEADLINE_S)) return false;
      try { this.save_session(); } catch (e) { this._dirty_since = now; this._retry_after = now + PERSIST_DEADLINE_S; this._session_dirty = false; return false; }
      this._retry_after = 0; return true;
    }
    apply_settings(d) {
      this.governor.set_led_count(d.led_count); this.governor.set_psu_ma(d.psu_ma); this.color_order = d.color_order;
      this.compositor.set_num_leds(this.governor.led_count);
      const keep = this.active_view_idx;
      this.views = this._init_interfaces();
      for (const v of this.views) v.bpm = this.compositor.clock.bpm;
      this.resync_views();
      this.active_view_idx = keep;
      this.settings.close();
      try { window.localStorage.setItem("gestural.settings", JSON.stringify(d)); } catch (e) { /* kept for this visit only */ }
      this.toast.post("HARDWARE SETTINGS APPLIED");
    }
    step(dt) {
      for (const e of PG.event.get()) this.handle_event(e);
      if (this.leaving) return;
      this.update(dt);
      this.render();
      this.maybe_persist(PG.time.perf_counter());
    }
  }
  function loadSettings() { try { return JSON.parse(window.localStorage.getItem("gestural.settings") || "{}") || {}; } catch (e) { return {}; } }
  G.GesturalConsoleApp = GesturalConsoleApp;

  PG.fontsReady.then(() => {
    const shell = PG.mountShell({ stripHeight: 120 });
    const app = new GesturalConsoleApp(shell.screen);
    window.__app = app;
    const q = new URLSearchParams(window.location.search).get("view");
    if (q && /^[1-4]$/.test(q)) app.switch_view(+q - 1);
    const strip = new PG.StripView(shell.stripCanvas, "SIMULATED WS2812B STRIP (FRAME SENT TO THE LED WORKER, AFTER ITS POWER GOVERNOR)");
    window.__stripSum = () => { const s = app.strip_rgb; let t = 0; if (s) for (let i = 0; i < s.length; i++) t += s[i]; return t; };
    window.__stripHash = () => { const s = app.strip_rgb; let t = 0; if (s) for (let i = 0; i < s.length; i++) t = (t * 31 + s[i] * (i + 1)) % 1000000007; return t; };
    PG.run((dt) => {
      app.step(dt);
      if (app.strip_rgb) strip.draw(app.strip_rgb, app.strip_rgb.length / 3, (app.strip_amps || 0).toFixed(2) + " A  ·  " + app.color_order);
    }, 60);
  });
})();
