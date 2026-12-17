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

matchMedia('(min-width: 901px)').addEventListener('change', () => {
  menu.open = false;
});

// Keep links to the original guide, directory and location useful.
const redirects = new Map([
  ['#fees', '#care'],
  ['#specialities', '#care'],
  ['#about', '#dentists'],
  ['#clinic-info', '#location'],
]);

function redirectSection() {
  const section = redirects.get(location.hash);
  if (section) location.replace(section);
}
redirectSection();
window.addEventListener('hashchange', redirectSection);

// No health information, tracking, or storage: only the four displayed prompts.
const copyButton = document.querySelector('#copy-questions');
const statusLine = document.querySelector('.status');
const questions = document.querySelector('#question-list');

copyButton.hidden = false;
copyButton.addEventListener('click', async () => {
  const text = Array.from(questions.children, (item) => item.textContent).join('\n');
  try {
    await navigator.clipboard.writeText(text);
    statusLine.textContent = 'Copied. Paste into your notes to take along.';
  } catch {
    const selection = window.getSelection();
    selection?.selectAllChildren(questions);
    statusLine.textContent = 'Use your device’s Copy command to save these questions.';
  }
});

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
