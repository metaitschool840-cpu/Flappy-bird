import { FlappyEngine } from './engine';

declare global {
  interface Window {
    __FLAPPY_MOUNTED__?: boolean;
  }
}

function mountStandalone(): void {
  if (window.__FLAPPY_MOUNTED__) return;
  window.__FLAPPY_MOUNTED__ = true;

  const root = document.getElementById('root') || document.body;
  if (!root) return;
  root.innerHTML = '';

  const container = document.createElement('div');
  container.className = 'flappy-root';
  container.style.cssText = [
    'display:flex',
    'width:100%',
    'height:100%',
    'min-height:100vh',
    'align-items:center',
    'justify-content:center',
    'overflow:hidden',
    'background-color:#111315',
    'margin:0',
    'padding:0',
  ].join(';');

  const canvas = document.createElement('canvas');
  canvas.className = 'flappy-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Flappy Bird');
  canvas.setAttribute('role', 'img');
  canvas.style.cssText = [
    'display:block',
    'image-rendering:pixelated',
    'box-shadow:0 0 0 2px rgba(0,0,0,0.65),0 20px 60px rgba(0,0,0,0.75)',
    'touch-action:none',
    'outline:none',
    'cursor:pointer',
  ].join(';');

  container.appendChild(canvas);
  root.appendChild(container);

  new FlappyEngine(canvas, container);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mountStandalone, { once: true });
} else {
  mountStandalone();
}
