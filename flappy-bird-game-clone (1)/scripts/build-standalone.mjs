import { buildSync } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const result = buildSync({
  entryPoints: [path.join(rootDir, 'src/game/standalone.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2018'],
  platform: 'browser',
  write: false,
  charset: 'utf8',
});

const jsCode = result.outputFiles[0].text.trim();

// 1. Write public/flappy-standalone.js (used by index.html when opened without Vite)
const publicDir = path.join(rootDir, 'public');
fs.mkdirSync(publicDir, { recursive: true });
const jsOutPath = path.join(publicDir, 'flappy-standalone.js');
fs.writeFileSync(jsOutPath, jsCode + '\n', 'utf8');

// 2. Write flappy-bird.html (100% single-file, zero dependencies, works via file:// & Live Server)
// Escape any accidental </script> sequence inside bundled JS
const safeInlineJs = jsCode.replace(/<\/script/gi, '<\\/script');

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
    />
    <meta name="theme-color" content="#4EC0CA" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <title>Flappy Bird</title>
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 17 12' shape-rendering='crispEdges'%3E%3Crect x='6' y='0' width='6' height='1' fill='%23543847'/%3E%3Crect x='4' y='1' width='2' height='1' fill='%23543847'/%3E%3Crect x='6' y='1' width='4' height='1' fill='%23FBE46C'/%3E%3Crect x='10' y='1' width='2' height='1' fill='%23FFFFFF'/%3E%3Crect x='12' y='1' width='1' height='1' fill='%23543847'/%3E%3Crect x='3' y='2' width='1' height='1' fill='%23543847'/%3E%3Crect x='4' y='2' width='5' height='1' fill='%23F8B733'/%3E%3Crect x='9' y='2' width='4' height='1' fill='%23FFFFFF'/%3E%3Crect x='13' y='2' width='1' height='1' fill='%23543847'/%3E%3Crect x='2' y='3' width='1' height='3' fill='%23543847'/%3E%3Crect x='3' y='3' width='6' height='4' fill='%23F8B733'/%3E%3Crect x='9' y='3' width='3' height='3' fill='%23FFFFFF'/%3E%3Crect x='12' y='3' width='1' height='2' fill='%23543847'/%3E%3Crect x='13' y='3' width='1' height='3' fill='%23FFFFFF'/%3E%3Crect x='14' y='3' width='1' height='3' fill='%23543847'/%3E%3Crect x='10' y='6' width='6' height='1' fill='%23543847'/%3E%3Crect x='9' y='7' width='7' height='2' fill='%23FA6631'/%3E%3Crect x='16' y='7' width='1' height='2' fill='%23543847'/%3E%3Crect x='10' y='8' width='6' height='1' fill='%23543847'/%3E%3Crect x='3' y='7' width='6' height='3' fill='%23DF9227'/%3E%3Crect x='2' y='6' width='1' height='3' fill='%23543847'/%3E%3Crect x='3' y='9' width='2' height='1' fill='%23543847'/%3E%3Crect x='5' y='10' width='6' height='1' fill='%23543847'/%3E%3Crect x='10' y='9' width='5' height='1' fill='%23543847'/%3E%3C/svg%3E"
    />
    <style>
      html, body, #root {
        width: 100%;
        height: 100%;
        margin: 0;
        padding: 0;
        overflow: hidden;
        background-color: #111315;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        -webkit-user-select: none;
        touch-action: none;
      }
      .flappy-root {
        display: flex;
        width: 100%;
        width: 100vw;
        height: 100%;
        height: 100vh;
        height: 100dvh;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        background-color: #111315;
      }
      .flappy-canvas {
        display: block;
        image-rendering: -moz-crisp-edges;
        image-rendering: -webkit-crisp-edges;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        box-shadow: 0 0 0 2px rgba(0, 0, 0, 0.65), 0 20px 60px rgba(0, 0, 0, 0.75);
        touch-action: none;
        outline: none;
        cursor: pointer;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <script>${safeInlineJs}</script>
  </body>
</html>
`;

const htmlOutPath = path.join(rootDir, 'flappy-bird.html');
fs.writeFileSync(htmlOutPath, html, 'utf8');

console.log(
  `Built:\n - ${path.relative(rootDir, jsOutPath)} (${(jsCode.length / 1024).toFixed(1)} KB)\n - ${path.relative(rootDir, htmlOutPath)} (${(html.length / 1024).toFixed(1)} KB)`,
);
