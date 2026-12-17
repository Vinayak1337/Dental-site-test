'use strict';

const menu = document.querySelector('.menu');
const toggle = menu.querySelector('summary');

document.addEventListener('click', (event) => {
  if (!menu.open || toggle.contains(event.target)) return;
  if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false;
});

document.addEventListener('focusin', (event) => {
  if (!menu.contains(event.target)) menu.open = false;
});

document.addEventListener('keydown', (event) => {
  if (menu.open && event.key === 'Escape') {
    menu.open = false;
    toggle.focus();
  }
});

matchMedia('(min-width: 1201px)').addEventListener('change', () => {
  menu.open = false;
});

// The slide can be adjusted with touch, mouse, or the native range keys.
const comparison = document.querySelector('.comparison');
const slider = comparison.querySelector('input');
const updateComparison = () => comparison.style.setProperty('--split', slider.value + '%');
slider.addEventListener('input', updateComparison);
updateComparison();

// Horizontal browsing, without an auto-advancing timer. Without script the
// same patient stories are readable via native horizontal scrolling.
const stories = document.querySelector('.stories-scroll');
const cards = Array.from(stories.querySelectorAll('.story-slide'));
const dots = document.querySelector('#testimonialDots');
const previous = document.querySelector('#prevTestimonialBtn');
const next = document.querySelector('#nextTestimonialBtn');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const go = (index) => {
  stories.scrollTo({
    left: cards[index].offsetLeft - cards[0].offsetLeft,
    behavior: motion.matches ? 'instant' : 'smooth',
  });
};
let active = 0;
const dotButtons = [];
for (const [index] of cards.entries()) {
  const dot = document.createElement('button');
  dot.type = 'button';
  dot.setAttribute('aria-label', `Go to testimonial slide ${index + 1}`);
  dot.addEventListener('click', () => go(index));
  dots.append(dot);
  dotButtons.push(dot);
}
function updateStories() {
  const indexAt = (position) => {
    const x = position + cards[0].offsetLeft;
    return cards.findIndex((card, i) => !cards[i + 1] || x < (card.offsetLeft + cards[i + 1].offsetLeft) / 2);
  };
  active = indexAt(stories.scrollLeft);
  const last = indexAt(stories.scrollWidth - stories.clientWidth);
  dotButtons.forEach((button, i) => {
    button.hidden = i > last;
    button.setAttribute('aria-current', String(i === active));
  });
  previous.disabled = stories.scrollLeft <= 1;
  next.disabled = stories.scrollLeft + stories.clientWidth >= stories.scrollWidth - 2;
}
previous.addEventListener('click', () => go(Math.max(0, active - 1)));
next.addEventListener('click', () => go(Math.min(cards.length - 1, active + 1)));
stories.addEventListener('scroll', updateStories, { passive: true });
addEventListener('resize', updateStories);
document.querySelector('.stories').classList.add('stories-ready');
updateStories();

// Keep layout and all patient actions independent of the renderer. Even a
// low-power visitor who never uses the model pays for just the poster.
function enableSculpture(stage) {
  if (!window.WebGLRenderingContext) return;

  const surface = stage.querySelector('.sculpture');
  const canvas = surface.querySelector('canvas');
  const controls = stage.querySelector('.tools');
  const turn = controls.querySelector('.turn');
  const mode = controls.querySelector('.mode');
  const status = stage.querySelector('.scene-status');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let render, loading, drag, tween;
  let frame = 0;
  let angle = 0;
  let mesh = false;
  let visible = true;

  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    if (tween) angle = tween.end;
    tween = null;
    drag = null;
  }

  function poster() {
    pause();
    render = null;
    mesh = false;
    angle = 0;
    controls.hidden = true;
    stage.classList.remove('ready', 'interactive');
    mode.setAttribute('aria-pressed', 'false');
    status.textContent = 'Still image shown. 3D isn’t available here.';
  }

  function paint(time) {
    frame = 0;
    if (document.hidden || !visible || !render) return;
    if (tween) {
      if (!tween.start) tween.start = time;
      const t = reduced.matches ? 1 : Math.min(1, (time - tween.start) / 320);
      angle = tween.end - tween.distance * (1 - t) ** 3;
      if (t < 1) requestPaint();
      else tween = null;
    }
    // Keep fragment fill bounded even on high-DPR mobile displays.
    const cssWidth = surface.clientWidth;
    const cap = cssWidth < 480 ? 800 : 1190;
    const width = Math.min(cap, Math.round(cssWidth * Math.min(devicePixelRatio, 2)));
    if (width !== canvas.width) {
      canvas.width = width;
      canvas.height = Math.round((width * 6) / 7);
    }
    if (render(angle, mesh)) stage.classList.add('ready');
  }

  function requestPaint() {
    if (document.hidden || !visible || frame || controls.hidden) return;
    if (!render) {
      if (loading) return;
      if (window.createEnamel) {
        try {
          render = window.createEnamel(canvas);
        } catch {
          poster();
          return;
        }
      } else {
        // Classic script works when opening index.html directly from disk.
        loading = document.createElement('script');
        loading.src = stage.dataset.scene;
        loading.onload = () => {
          loading = null;
          status.textContent = '';
          if (window.createEnamel) requestPaint();
          else poster();
        };
        loading.onerror = poster;
        status.textContent = 'Loading the 3D view…';
        document.head.append(loading);
        return;
      }
    }
    frame = requestAnimationFrame(paint);
  }

  function rotate(direction) {
    const end = (tween?.end ?? angle) + (direction * Math.PI) / 3;
    tween = { end, distance: end - angle };
    requestPaint();
  }

  turn.addEventListener('click', () => rotate(1));
  turn.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      rotate(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  mode.addEventListener('click', () => {
    mesh = !mesh;
    mode.setAttribute('aria-pressed', String(mesh));
    requestPaint();
  });
  surface.addEventListener('pointerdown', (event) => {
    if (controls.hidden || !event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, angle };
    surface.setPointerCapture(event.pointerId);
  });
  surface.addEventListener('pointermove', (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    if (!drag.active && Math.abs(dx) < Math.max(5, Math.abs(event.clientY - drag.y))) return;
    drag.active = true;
    tween = null;
    angle = drag.angle + (Math.PI * dx * 1.65) / surface.clientWidth;
    requestPaint();
  });
  surface.addEventListener('lostpointercapture', () => {
    drag = null;
  });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    poster();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    stage.classList.add('interactive');
    controls.hidden = false;
    status.textContent = '';
  });
  function refresh() {
    if (render || (window.createEnamel && (mesh || tween || angle))) requestPaint();
  }
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : refresh()));
  window.addEventListener('resize', refresh);
  if (window.IntersectionObserver) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) pause();
      else refresh();
    }).observe(stage);
  }
  stage.classList.add('interactive');
  controls.hidden = false;
}
enableSculpture(document.querySelector('.model'));
