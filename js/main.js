'use strict';

(() => {
  const stage = document.querySelector('.study');
  if (!window.WebGLRenderingContext) return;
  const canvas = stage.querySelector('canvas');
  const button = stage.querySelector('.view-study');
  const status = stage.querySelector('.study-status');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const start = -.34;
  const side = .66;
  let draw, requested, animation;
  let current = start;
  let selected = false;
  let frame = 0;
  let visible = true;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    animation = undefined;
  }
  function fallback() {
    stop();
    draw = undefined;
    selected = false;
    current = start;
    stage.classList.remove('live');
    button.setAttribute('aria-pressed','false');
    button.hidden = true;
    status.textContent = 'Still image shown.';
  }

  function paint(now) {
    frame = 0;
    if (!draw || !visible || document.hidden) return;
    if (animation) {
      animation.start ??= now;
      const t = reduce.matches ? 1 : Math.min(1,(now-animation.start)/370);
      current = animation.from + (animation.to-animation.from) * (1-(1-t)**3);
      if(t===1)animation=undefined;
    }
    const width = Math.min(1260,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)));
    if(width!==canvas.width){
      canvas.width = width;
      canvas.height = Math.round(width*3/5);
    }
    if (draw(current)) stage.classList.add('live');
    if (animation) schedule();
  }
  function schedule() {
    if (!visible || document.hidden || frame || !draw) return;
    frame = requestAnimationFrame(paint);
  }
  function move() {
    animation = {from: current,to: selected ? side : start};
    schedule();
  }
  function initialize() {
    try { draw = window.mountStudy(canvas); } catch { draw = null; }
    if (!draw) return fallback();
    status.textContent = '';
    move();
  }

  button.addEventListener('click', () => {
    selected = !selected;
    button.setAttribute('aria-pressed',String(selected));
    if (draw) return move();
    if (window.mountStudy) return initialize();
    if (requested) return;
    requested = document.createElement('script');
    requested.src = stage.dataset.scene;
    requested.onload = () => window.mountStudy ? initialize() : fallback();
    requested.onerror = fallback;
    status.textContent = 'Loading the study…';
    document.head.append(requested);
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    fallback();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    button.hidden = false;
    status.textContent = '';
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : move());
  window.addEventListener('resize', schedule);
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) stop();
      else if (draw) move();
    }).observe(stage);
  }
  button.hidden = false;
})();
