(() => {
  'use strict';
  const frame = document.querySelector('#hero-frame');
  const pause = document.querySelector('#pause-motion');
  const replay = document.querySelector('#replay-motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => {
    const motion = frame.contentWindow?.saunaMotion;
    if (!motion) return;
    const state = motion.state();
    pause.disabled = replay.disabled = state.reduced;
    pause.setAttribute('aria-pressed', String(state.paused));
    pause.setAttribute('aria-label', state.reduced ? 'Animation is still, following your reduced motion preference' : state.paused ? 'Play the landscape animation' : 'Pause the landscape animation');
    pause.title = state.reduced ? 'Reduced motion enabled' : state.paused ? 'Play animation' : 'Pause animation';
    pause.innerHTML = state.paused ? '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m6 3 10 7-10 7Z"/></svg>' : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 4v12M13 4v12"/></svg>';
  };
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow) return;
    if (event.data === 'sauna:ready') sync();
    if (event.data === 'sauna:signup') {
      document.querySelector('#keep-posted').scrollIntoView({behavior: reduced.matches ? 'instant' : 'smooth', block:'center'});
      document.querySelector('#email-top').focus({preventScroll:true});
    }
  });
  frame.addEventListener('load', sync);
  pause.addEventListener('click', () => { frame.contentWindow.saunaMotion.toggle(); sync(); });
  replay.addEventListener('click', () => { frame.contentWindow.saunaMotion.replay(); sync(); });
  const observer = new IntersectionObserver(entries => frame.contentWindow?.saunaMotion?.visible(entries[0].isIntersecting), {threshold:0});
  observer.observe(frame);
  for (const form of document.querySelectorAll('[data-preview-form]')) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      form.querySelector('.form-status').textContent = 'Thanks for trying the prototype. Your email has not been sent or saved.';
      form.reset();
    });
  }
})();
