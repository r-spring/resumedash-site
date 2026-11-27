/* Optional, page-scoped controls for browsers that support WebMCP. */
(() => {
  const context = document.modelContext;
  if (!context?.registerTool) return;
  const lifecycle = new AbortController();
  const read = () => {
    const v = window.crimpViewer;
    if (!v?.ready) throw new Error('The model is not ready.');
    const reach = position => v.model.parameters.palm_rear_y_mm - position + v.model.parameters.crimp_depth_mm / 2;
    return {playerAReachMm: reach(v.state.a), playerBReachMm: reach(v.state.b), sledPositionMm: v.state.travel, pullToWinMm: v.limits()};
  };
  const tools = [{
    name: 'read_grip_settings', title: 'Read grip settings',
    description: 'Read the two selected hand reaches, fixed-centre sled position and pull-to-win distances.',
    inputSchema: {type: 'object', properties: {}, additionalProperties: false},
    annotations: {readOnlyHint: true, untrustedContentHint: false},
    execute: read,
  }, {
    name: 'configure_hand_settings', title: 'Configure hand settings',
    description: 'Set both players to supported hand reaches and return the sled to its fixed centre start. Changes only the visible preview.',
    inputSchema: {type: 'object', properties: {playerAReachMm: {type: 'number', enum: [90,80,70,60]}, playerBReachMm: {type: 'number', enum: [90,80,70,60]}}, required: ['playerAReachMm','playerBReachMm'], additionalProperties: false},
    annotations: {readOnlyHint: false, untrustedContentHint: false},
    async execute(input) {
      if (!input || typeof input !== 'object' || Object.keys(input).length !== 2 || ![90,80,70,60].includes(input.playerAReachMm) || ![90,80,70,60].includes(input.playerBReachMm)) throw new Error('Each hand reach must be 90, 80, 70 or 60 mm.');
      read();
      window.crimpViewer.assemble?.();
      for (const [side, reach] of [['a',input.playerAReachMm],['b',input.playerBReachMm]]) {
        const control = document.getElementById('hold-' + side);
        control.value = String([90,80,70,60].indexOf(reach));
        control.dispatchEvent(new Event('input', {bubbles: true}));
      }
      document.getElementById('centre').click();
      await new Promise(resolve => requestAnimationFrame(resolve));
      return read();
    }
  }];
  for (const tool of tools) {
    try { Promise.resolve(context.registerTool(tool, {signal: lifecycle.signal})).catch(() => {}); }
    catch { /* The interactive controls work without this optional API. */ }
  }
  window.addEventListener('pagehide', () => lifecycle.abort(), {once: true});
})();
