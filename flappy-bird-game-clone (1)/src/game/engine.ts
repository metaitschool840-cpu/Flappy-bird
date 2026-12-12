import {
  BIRD_H,
  BIRD_HIT_OFFSET_X,
  BIRD_HIT_RADIUS,
  BIRD_PLAY_X,
  BIRD_READY_Y,
  BIRD_TITLE_X,
  BIRD_TITLE_Y,
  BIRD_W,
  BOB_AMPLITUDE,
  BOB_SPEED,
  BTN_OK_RECT,
  BTN_PAUSE_RECT,
  BTN_PLAY_RECT,
  BTN_SCORE_RECT,
  BTN_SOUND_RECT,
  type BgTheme,
  type BirdColor,
  CEILING_Y,
  DIE_SFX_DELAY,
  FADE_HALF_DURATION,
  FLAP_CYCLE,
  FLAP_FRAME_DURATION_IDLE,
  FLAP_FRAME_DURATION_PLAY,
  FLAP_VELOCITY,
  FLASH_DURATION,
  GAMEOVER_PANEL_DELAY,
  GAMEOVER_PANEL_SLIDE_DURATION,
  GAMEOVER_START_DELAY,
  GRAVITY,
  GROUND_H,
  GROUND_LOOP_PX,
  GROUND_Y,
  type GameState,
  LOGICAL_H,
  LOGICAL_W,
  MAX_FALL_SPEED,
  type MedalType,
  PIPE_FIRST_X,
  PIPE_GAP,
  PIPE_GAP_MAX_CENTER,
  PIPE_GAP_MIN_CENTER,
  PIPE_H,
  PIPE_SPACING,
  PIPE_W,
  PIXEL,
  ROT_DIVE_VY_THRESHOLD,
  ROT_DOWN_DEG,
  ROT_DOWN_SPEED,
  ROT_UP_DEG,
  ROT_UP_SPEED,
  type Rect,
  SCROLL_SPEED,
  SHAKE_DURATION,
  SHAKE_MAGNITUDE,
  STORAGE_BEST_KEY,
  STORAGE_SCORES_KEY,
  getMedalForScore,
} from './constants';
import { SoundManager } from './sound';
import { buildSpriteAtlas, type SpriteAtlas } from './sprites';

interface PipePair {
  x: number;
  gapCenterY: number;
  scored: boolean;
}

type ButtonId = 'play' | 'score' | 'ok' | 'pause' | 'sound';

const BIRD_COLORS: BirdColor[] = ['yellow', 'blue', 'red'];
const SCOREBOARD_X = 31; // (288 - 226) / 2
const SCOREBOARD_TARGET_Y = 180;
const LEADERBOARD_X = 31;
const LEADERBOARD_Y = 132;
const BANNER_SCALE = 3; // integer 3x for crisp bold pixel-art banners

function pointInRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  cr: number,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
): boolean {
  const closestX = Math.max(rx, Math.min(cx, rx + rw));
  const closestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < cr * cr;
}

function easeOutCubic(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u;
}

export class FlappyEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private container: HTMLElement;
  private atlas: SpriteAtlas;
  private sound: SoundManager;

  private rafId: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private destroyed = false;

  // Game state
  private state: GameState = 'TITLE';
  private theme: BgTheme = 'day';
  private birdColor: BirdColor = 'yellow';
  private hasPlayedFirstRun = false;
  private leaderboardOpen = false;

  // World
  private groundOffset = 0;
  private pipes: PipePair[] = [];

  // Bird
  private birdX = BIRD_TITLE_X;
  private birdY = BIRD_TITLE_Y;
  private birdVy = 0;
  private birdRotDeg = 0;
  private flapTimer = 0;
  private flapIndex = 1;

  // Score
  private score = 0;
  private bestScore = 0;
  private previousBest = 0;
  private isNewBest = false;
  private topScores: number[] = [];

  // Effects & transitions
  private readyFadeAlpha = 1;
  private flashTimer = 0;
  private shakeTimer = 0;
  private fadeState: 'none' | 'out' | 'in' = 'none';
  private fadeTimer = 0;
  private fadeMidCallback: (() => void) | null = null;

  // Dying choreography
  private hitPipe = false;
  private dieSfxPlayed = false;
  private dyingTimer = 0;
  private landedTimer = 0;
  private birdLanded = false;

  // Game Over choreography
  private goTimer = 0;
  private panelSwooshPlayed = false;
  private displayScore = 0;
  private countUpDone = false;
  private countUpTimer = 0;
  private earnedMedal: MedalType | null = null;
  private buttonsVisible = false;

  // Medal sparkle
  private sparkleTimer = 0;
  private sparkleX = 0;
  private sparkleY = 0;
  private sparkleActive = false;

  // Input
  private pressedButton: ButtonId | null = null;
  private activePointerId: number | null = null;

  // Canvas transform cache (CSS pixels -> logical 288x512)
  private scaleX = 1;
  private scaleY = 1;
  private resizeObserver: ResizeObserver | null = null;

  constructor(canvas: HTMLCanvasElement, container: HTMLElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.container = container;
    this.atlas = buildSpriteAtlas();
    this.sound = new SoundManager();

    this.loadScores();
    this.resize();
    this.bindEvents();
    this.startLoop();
  }

  // --------------------------------------------------------------------------
  // Persistence
  // --------------------------------------------------------------------------

  private loadScores(): void {
    try {
      const rawBest = localStorage.getItem(STORAGE_BEST_KEY);
      const parsedBest = rawBest ? parseInt(rawBest, 10) : 0;
      this.bestScore = Number.isFinite(parsedBest) && parsedBest > 0 ? parsedBest : 0;

      const rawList = localStorage.getItem(STORAGE_SCORES_KEY);
      if (rawList) {
        const arr = JSON.parse(rawList);
        if (Array.isArray(arr)) {
          this.topScores = arr
            .map((n) => parseInt(String(n), 10))
            .filter((n) => Number.isFinite(n) && n > 0)
            .sort((a, b) => b - a)
            .slice(0, 5);
        }
      }
      if (this.bestScore > 0 && !this.topScores.includes(this.bestScore)) {
        this.topScores = [...this.topScores, this.bestScore].sort((a, b) => b - a).slice(0, 5);
      }
    } catch {
      this.bestScore = 0;
      this.topScores = [];
    }
  }

  private saveRunScore(score: number): void {
    if (score > this.bestScore) {
      this.bestScore = score;
      try {
        localStorage.setItem(STORAGE_BEST_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
    if (score > 0) {
      this.topScores = [...this.topScores, score].sort((a, b) => b - a).slice(0, 5);
      try {
        localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(this.topScores));
      } catch {
        // ignore
      }
    }
  }

  // --------------------------------------------------------------------------
  // Lifecycle & resizing
  // --------------------------------------------------------------------------

  private resize = (): void => {
    const rect = this.container.getBoundingClientRect();
    const fallbackW = window.innerWidth || document.documentElement.clientWidth || LOGICAL_W;
    const fallbackH = window.innerHeight || document.documentElement.clientHeight || LOGICAL_H;
    const availW = Math.max(1, rect.width > 0 ? rect.width : fallbackW);
    const availH = Math.max(1, rect.height > 0 ? rect.height : fallbackH);
    const targetAspect = LOGICAL_W / LOGICAL_H;

    let cssW: number;
    let cssH: number;
    if (availW / availH > targetAspect) {
      cssH = availH;
      cssW = Math.round(cssH * targetAspect);
    } else {
      cssW = availW;
      cssH = Math.round(cssW / targetAspect);
    }

    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;

    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    // Ensure crisp backing resolution (at least 2x logical for clean rotated bird pixels)
    const pixelW = Math.max(LOGICAL_W * 2, Math.round(cssW * dpr));
    const pixelH = Math.max(LOGICAL_H * 2, Math.round(cssH * dpr));
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }
    this.scaleX = pixelW / LOGICAL_W;
    this.scaleY = pixelH / LOGICAL_H;
    this.ctx.imageSmoothingEnabled = false;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('orientationchange', this.resize);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resize());
      this.resizeObserver.observe(this.container);
    }

    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('pointerup', this.onWindowPointerUp);
    window.addEventListener('pointercancel', this.onWindowPointerCancel);
    this.container.addEventListener('pointerdown', this.onBackdropPointerDown);
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('orientationchange', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onCanvasPointerDown);
    window.removeEventListener('pointerup', this.onWindowPointerUp);
    window.removeEventListener('pointercancel', this.onWindowPointerCancel);
    this.container.removeEventListener('pointerdown', this.onBackdropPointerDown);
  }

  private onVisibilityChange = (): void => {
    if (document.hidden && this.state === 'PLAYING') {
      this.state = 'PAUSED';
    }
  };

  // --------------------------------------------------------------------------
  // Input handling
  // --------------------------------------------------------------------------

  private clientToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return { x: -1, y: -1 };
    return {
      x: ((clientX - r.left) / r.width) * LOGICAL_W,
      y: ((clientY - r.top) / r.height) * LOGICAL_H,
    };
  }

  private hitTestButton(x: number, y: number): ButtonId | null {
    // Sound toggle is always accessible in top-right (except during fade)
    if (pointInRect(x, y, BTN_SOUND_RECT)) return 'sound';

    if (this.leaderboardOpen) {
      if (pointInRect(x, y, BTN_OK_RECT)) return 'ok';
      return null;
    }

    if (this.state === 'TITLE') {
      if (pointInRect(x, y, BTN_PLAY_RECT)) return 'play';
      if (pointInRect(x, y, BTN_SCORE_RECT)) return 'score';
      return null;
    }

    if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      if (pointInRect(x, y, BTN_PAUSE_RECT)) return 'pause';
      return null;
    }

    if (this.state === 'GAMEOVER' && this.buttonsVisible) {
      if (pointInRect(x, y, BTN_PLAY_RECT)) return 'play';
      if (pointInRect(x, y, BTN_SCORE_RECT)) return 'score';
      return null;
    }

    return null;
  }

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    if (typeof this.canvas.focus === 'function') {
      this.canvas.focus({ preventScroll: true });
    }
    this.sound.unlock();

    if (this.fadeState !== 'none') return;

    const pt = this.clientToLogical(e.clientX, e.clientY);
    const btn = this.hitTestButton(pt.x, pt.y);

    if (btn) {
      this.pressedButton = btn;
      this.activePointerId = e.pointerId;
      return;
    }

    if (this.leaderboardOpen) return;

    if (this.state === 'READY') {
      this.beginPlaying();
    } else if (this.state === 'PLAYING') {
      this.flap();
    }
  };

  private onBackdropPointerDown = (e: PointerEvent): void => {
    if (e.target === this.canvas) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.sound.unlock();
    if (this.fadeState !== 'none' || this.leaderboardOpen) return;
    if (this.state === 'READY') {
      this.beginPlaying();
    } else if (this.state === 'PLAYING') {
      this.flap();
    }
  };

  private onWindowPointerUp = (e: PointerEvent): void => {
    if (this.activePointerId === null || e.pointerId !== this.activePointerId) return;
    const btn = this.pressedButton;
    this.pressedButton = null;
    this.activePointerId = null;
    if (!btn || this.fadeState !== 'none') return;

    const pt = this.clientToLogical(e.clientX, e.clientY);
    const releasedOn = this.hitTestButton(pt.x, pt.y);
    if (releasedOn === btn) {
      this.activateButton(btn);
    }
  };

  private onWindowPointerCancel = (e: PointerEvent): void => {
    if (e.pointerId === this.activePointerId) {
      this.pressedButton = null;
      this.activePointerId = null;
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter') {
      e.preventDefault();
    }
    if (e.repeat) return;
    this.sound.unlock();

    if (code === 'KeyM') {
      this.sound.toggleMute();
      return;
    }

    if (this.fadeState !== 'none') return;

    if (this.leaderboardOpen) {
      if (code === 'Escape' || code === 'Enter' || code === 'Space') {
        this.activateButton('ok');
      }
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      if (this.state === 'PLAYING' || this.state === 'PAUSED') {
        this.togglePause();
      }
      return;
    }

    const isFlapKey = code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
    const isConfirmKey = code === 'Space' || code === 'Enter';

    if (this.state === 'TITLE' && isConfirmKey) {
      this.activateButton('play');
    } else if (this.state === 'READY' && isFlapKey) {
      this.beginPlaying();
    } else if (this.state === 'PLAYING' && isFlapKey) {
      this.flap();
    } else if (this.state === 'GAMEOVER' && this.buttonsVisible && isConfirmKey) {
      this.activateButton('play');
    }
  };

  private activateButton(btn: ButtonId): void {
    switch (btn) {
      case 'sound':
        this.sound.toggleMute();
        break;
      case 'pause':
        this.togglePause();
        break;
      case 'play':
        this.sound.playSwoosh();
        this.startFade(() => this.enterReady());
        break;
      case 'score':
        this.sound.playSwoosh();
        this.leaderboardOpen = true;
        break;
      case 'ok':
        this.sound.playSwoosh();
        this.leaderboardOpen = false;
        break;
    }
  }

  private togglePause(): void {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.lastTime = performance.now();
    }
  }

  // --------------------------------------------------------------------------
  // State transitions
  // --------------------------------------------------------------------------

  private startFade(onMidpoint: () => void): void {
    this.fadeState = 'out';
    this.fadeTimer = 0;
    this.fadeMidCallback = onMidpoint;
  }

  private enterReady(): void {
    // Keep iconic Day + Yellow bird for the very first run, then randomize like original v1.2
    if (this.hasPlayedFirstRun) {
      this.theme = Math.random() < 0.5 ? 'day' : 'night';
      this.birdColor = BIRD_COLORS[Math.floor(Math.random() * BIRD_COLORS.length)];
    } else {
      this.theme = 'day';
      this.birdColor = 'yellow';
    }

    this.state = 'READY';
    this.leaderboardOpen = false;
    this.pipes = [];
    this.score = 0;
    this.displayScore = 0;
    this.isNewBest = false;
    this.earnedMedal = null;
    this.buttonsVisible = false;
    this.countUpDone = false;
    this.readyFadeAlpha = 1;
    this.flashTimer = 0;
    this.shakeTimer = 0;

    this.birdX = BIRD_PLAY_X;
    this.birdY = BIRD_READY_Y;
    this.birdVy = 0;
    this.birdRotDeg = 0;
    this.flapTimer = 0;
    this.flapIndex = 1;
  }

  private beginPlaying(): void {
    this.hasPlayedFirstRun = true;
    this.state = 'PLAYING';
    this.pipes = [];
    this.spawnPipe(PIPE_FIRST_X);
    this.flap();
  }

  private flap(): void {
    this.birdVy = FLAP_VELOCITY;
    this.flapTimer = 0;
    this.flapIndex = 0;
    this.sound.playWing();
  }

  private spawnPipe(x: number): void {
    const gapCenterY =
      PIPE_GAP_MIN_CENTER + Math.random() * (PIPE_GAP_MAX_CENTER - PIPE_GAP_MIN_CENTER);
    this.pipes.push({ x, gapCenterY: Math.round(gapCenterY), scored: false });
  }

  private triggerDeath(hitPipe: boolean): void {
    this.state = 'DYING';
    this.hitPipe = hitPipe;
    this.dieSfxPlayed = false;
    this.dyingTimer = 0;
    this.landedTimer = 0;
    this.birdLanded = !hitPipe;
    this.flashTimer = FLASH_DURATION;
    this.shakeTimer = SHAKE_DURATION;
    this.sound.playHit();

    if (hitPipe) {
      // Small slight upward pop feels crisp only if rising; otherwise keep falling
      if (this.birdVy < -80) this.birdVy = -80;
    } else {
      this.birdY = GROUND_Y - BIRD_H / 2 + 1;
      this.birdVy = 0;
      this.birdRotDeg = Math.max(this.birdRotDeg, 70);
    }
  }

  private enterGameOver(): void {
    this.state = 'GAMEOVER';
    this.goTimer = 0;
    this.panelSwooshPlayed = false;
    this.displayScore = 0;
    this.countUpDone = false;
    this.countUpTimer = 0;
    this.buttonsVisible = false;
    this.previousBest = this.bestScore;
    this.isNewBest = this.score > 0 && this.score > this.previousBest;
    this.earnedMedal = getMedalForScore(this.score);
    this.sparkleActive = false;
    this.sparkleTimer = 0.25;
    this.saveRunScore(this.score);
    this.sound.playSwoosh();
  }

  // --------------------------------------------------------------------------
  // Main loop & simulation
  // --------------------------------------------------------------------------

  private startLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.destroyed) return;
      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    // Screen fade transition
    if (this.fadeState !== 'none') {
      this.fadeTimer += dt;
      if (this.fadeState === 'out' && this.fadeTimer >= FADE_HALF_DURATION) {
        this.fadeTimer -= FADE_HALF_DURATION;
        this.fadeState = 'in';
        if (this.fadeMidCallback) {
          const cb = this.fadeMidCallback;
          this.fadeMidCallback = null;
          cb();
        }
      } else if (this.fadeState === 'in' && this.fadeTimer >= FADE_HALF_DURATION) {
        this.fadeState = 'none';
        this.fadeTimer = 0;
      }
    }

    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);

    if (this.state === 'PAUSED') return;

    this.elapsed += dt;

    if (this.state === 'TITLE') {
      this.scrollGround(dt);
      this.birdX = BIRD_TITLE_X;
      this.birdY = BIRD_TITLE_Y + Math.sin(this.elapsed * BOB_SPEED) * BOB_AMPLITUDE;
      this.birdRotDeg = 0;
      this.advanceWing(dt, FLAP_FRAME_DURATION_IDLE);
      return;
    }

    if (this.state === 'READY') {
      this.scrollGround(dt);
      this.birdX = BIRD_PLAY_X;
      this.birdY = BIRD_READY_Y + Math.sin(this.elapsed * BOB_SPEED) * BOB_AMPLITUDE;
      this.birdRotDeg = 0;
      this.advanceWing(dt, FLAP_FRAME_DURATION_IDLE);
      return;
    }

    if (this.state === 'PLAYING') {
      if (this.readyFadeAlpha > 0) {
        this.readyFadeAlpha = Math.max(0, this.readyFadeAlpha - dt / 0.22);
      }

      this.scrollGround(dt);

      // Bird physics
      this.birdVy = Math.min(MAX_FALL_SPEED, this.birdVy + GRAVITY * dt);
      this.birdY += this.birdVy * dt;

      if (this.birdY < CEILING_Y) {
        this.birdY = CEILING_Y;
        if (this.birdVy < 0) this.birdVy = 0;
      }

      // Authentic rotation: snap up to -25 deg on flap, hold through apex, nose-dive to +90 deg
      if (this.birdVy < ROT_DIVE_VY_THRESHOLD) {
        this.birdRotDeg = Math.max(ROT_UP_DEG, this.birdRotDeg - ROT_UP_SPEED * dt);
      } else {
        this.birdRotDeg = Math.min(ROT_DOWN_DEG, this.birdRotDeg + ROT_DOWN_SPEED * dt);
      }

      // Wings flap briskly while climbing/level, freeze on mid-frame during steep dive
      if (this.birdRotDeg < 22) {
        this.advanceWing(dt, FLAP_FRAME_DURATION_PLAY);
      } else {
        this.flapIndex = 1;
      }

      // Pipes movement, spawning & scoring
      for (const p of this.pipes) {
        p.x -= SCROLL_SPEED * dt;
        if (!p.scored && p.x + PIPE_W / 2 <= this.birdX) {
          p.scored = true;
          this.score += 1;
          this.sound.playPoint();
        }
      }

      const lastPipe = this.pipes[this.pipes.length - 1];
      if (lastPipe && lastPipe.x <= LOGICAL_W + PIPE_SPACING - PIPE_W) {
        this.spawnPipe(lastPipe.x + PIPE_SPACING);
      }

      // Remove off-screen pipes
      while (this.pipes.length > 0 && this.pipes[0].x + PIPE_W < -8) {
        this.pipes.shift();
      }

      // Collision detection
      if (this.birdY + BIRD_HIT_RADIUS + 1 >= GROUND_Y) {
        this.triggerDeath(false);
        return;
      }

      const cx = this.birdX + BIRD_HIT_OFFSET_X;
      const cy = this.birdY;
      for (const p of this.pipes) {
        if (p.x > cx + BIRD_HIT_RADIUS + 4 || p.x + PIPE_W < cx - BIRD_HIT_RADIUS - 4) {
          continue;
        }
        const topBottom = p.gapCenterY - PIPE_GAP / 2;
        const botTop = p.gapCenterY + PIPE_GAP / 2;
        // Top pipe extends infinitely upward so player cannot fly over it
        const hitTop = circleIntersectsRect(
          cx,
          cy,
          BIRD_HIT_RADIUS,
          p.x + 1,
          -1000,
          PIPE_W - 2,
          topBottom + 1000,
        );
        const hitBot = circleIntersectsRect(
          cx,
          cy,
          BIRD_HIT_RADIUS,
          p.x + 1,
          botTop,
          PIPE_W - 2,
          GROUND_Y - botTop,
        );
        if (hitTop || hitBot) {
          this.triggerDeath(true);
          return;
        }
      }
      return;
    }

    if (this.state === 'DYING') {
      this.dyingTimer += dt;
      if (this.hitPipe && !this.dieSfxPlayed && this.dyingTimer >= DIE_SFX_DELAY) {
        this.dieSfxPlayed = true;
        this.sound.playDie();
      }

      if (!this.birdLanded) {
        this.birdVy = Math.min(MAX_FALL_SPEED * 1.1, this.birdVy + GRAVITY * 1.05 * dt);
        this.birdY += this.birdVy * dt;
        this.birdRotDeg = Math.min(ROT_DOWN_DEG, this.birdRotDeg + ROT_DOWN_SPEED * 1.25 * dt);

        if (this.birdY >= GROUND_Y - BIRD_H / 2 + 1) {
          this.birdY = GROUND_Y - BIRD_H / 2 + 1;
          this.birdVy = 0;
          this.birdRotDeg = ROT_DOWN_DEG;
          this.birdLanded = true;
        }
      } else {
        this.landedTimer += dt;
        if (this.landedTimer >= GAMEOVER_START_DELAY) {
          this.enterGameOver();
        }
      }
      return;
    }

    if (this.state === 'GAMEOVER') {
      this.goTimer += dt;
      if (!this.panelSwooshPlayed && this.goTimer >= GAMEOVER_PANEL_DELAY) {
        this.panelSwooshPlayed = true;
        this.sound.playSwoosh();
      }

      const panelLandedAt = GAMEOVER_PANEL_DELAY + GAMEOVER_PANEL_SLIDE_DURATION;
      if (this.goTimer >= panelLandedAt && !this.countUpDone) {
        if (this.score === 0) {
          this.displayScore = 0;
          this.countUpDone = true;
          this.buttonsVisible = true;
        } else {
          this.countUpTimer += dt;
          const totalDur = Math.min(0.65, Math.max(0.22, this.score * 0.045));
          const progress = Math.min(1, this.countUpTimer / totalDur);
          this.displayScore = Math.floor(progress * this.score);
          if (progress >= 1) {
            this.displayScore = this.score;
            this.countUpDone = true;
            this.buttonsVisible = true;
          }
        }
      }

      // Twinkling sparkle on earned medal
      if (this.countUpDone && this.earnedMedal) {
        this.sparkleTimer -= dt;
        if (!this.sparkleActive && this.sparkleTimer <= 0) {
          this.sparkleActive = true;
          this.sparkleTimer = 0.45;
          const angle = Math.random() * Math.PI * 2;
          const dist = 4 + Math.random() * 13;
          this.sparkleX = Math.round(Math.cos(angle) * dist);
          this.sparkleY = Math.round(Math.sin(angle) * dist);
        } else if (this.sparkleActive && this.sparkleTimer <= 0) {
          this.sparkleActive = false;
          this.sparkleTimer = 0.35 + Math.random() * 0.45;
        }
      }
    }
  }

  private scrollGround(dt: number): void {
    this.groundOffset = (this.groundOffset + SCROLL_SPEED * dt) % GROUND_LOOP_PX;
  }

  private advanceWing(dt: number, frameDuration: number): void {
    this.flapTimer += dt;
    while (this.flapTimer >= frameDuration) {
      this.flapTimer -= frameDuration;
      this.flapIndex = (this.flapIndex + 1) % FLAP_CYCLE.length;
    }
  }

  // --------------------------------------------------------------------------
  // Rendering
  // --------------------------------------------------------------------------

  private render(): void {
    const ctx = this.ctx;
    ctx.setTransform(this.scaleX, 0, 0, this.scaleY, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Pre-fill sky/sand so impact screen shake never exposes an un-drawn edge
    if (this.shakeTimer > 0) {
      ctx.fillStyle = this.theme === 'day' ? '#4EC0CA' : '#008793';
      ctx.fillRect(0, 0, LOGICAL_W, GROUND_Y);
      ctx.fillStyle = '#DED895';
      ctx.fillRect(0, GROUND_Y, LOGICAL_W, GROUND_H);
    }

    ctx.save();

    // Subtle impact screen shake
    if (this.shakeTimer > 0) {
      const intensity = (this.shakeTimer / SHAKE_DURATION) * SHAKE_MAGNITUDE;
      const sx = Math.round((Math.random() * 2 - 1) * intensity);
      const sy = Math.round((Math.random() * 2 - 1) * intensity);
      ctx.translate(sx, sy);
    }

    // 1. Background (static, exact original)
    const bg = this.theme === 'day' ? this.atlas.bgDay : this.atlas.bgNight;
    ctx.drawImage(bg, 0, 0, LOGICAL_W, LOGICAL_H);

    // 2. Pipes
    for (const p of this.pipes) {
      const px = Math.round(p.x);
      const topBottom = Math.round(p.gapCenterY - PIPE_GAP / 2);
      const botTop = Math.round(p.gapCenterY + PIPE_GAP / 2);
      ctx.drawImage(this.atlas.pipeTop, px, topBottom - PIPE_H, PIPE_W, PIPE_H);
      ctx.drawImage(this.atlas.pipeBottom, px, botTop, PIPE_W, PIPE_H);
    }

    // 3. Scrolling ground
    const gx = -Math.floor(this.groundOffset);
    const gw = this.atlas.ground.width * PIXEL;
    ctx.drawImage(this.atlas.ground, gx, GROUND_Y, gw, GROUND_H);
    if (this.shakeTimer > 0) {
      ctx.drawImage(this.atlas.ground, gx - GROUND_LOOP_PX, GROUND_Y, gw, GROUND_H);
    }

    // 4. Bird
    this.drawBird(ctx);

    // 5. State-specific HUD & banners
    if (this.state === 'TITLE') {
      this.drawBanner(ctx, this.atlas.title, 108);
      if (!this.leaderboardOpen) {
        this.drawButton(ctx, this.atlas.btnPlay, BTN_PLAY_RECT, 'play');
        this.drawButton(ctx, this.atlas.btnScore, BTN_SCORE_RECT, 'score');
      }
    } else if (this.state === 'READY') {
      this.drawBigScore(ctx, 0, 52);
      this.drawReadyOverlay(ctx, 1);
    } else if (this.state === 'PLAYING' || this.state === 'PAUSED') {
      this.drawBigScore(ctx, this.score, 52);
      if (this.readyFadeAlpha > 0) {
        this.drawReadyOverlay(ctx, this.readyFadeAlpha);
      }
      const pauseSprite = this.state === 'PAUSED' ? this.atlas.btnResume : this.atlas.btnPause;
      this.drawButton(ctx, pauseSprite, BTN_PAUSE_RECT, 'pause');
    } else if (this.state === 'DYING') {
      this.drawBigScore(ctx, this.score, 52);
    } else if (this.state === 'GAMEOVER') {
      this.drawGameOverUI(ctx);
    }

    // 6. Optional local Top Scores overlay
    if (this.leaderboardOpen) {
      this.drawLeaderboardOverlay(ctx);
    }

    // 7. Sound toggle mini-button (top-right)
    const soundSprite = this.sound.isMuted() ? this.atlas.btnSoundOff : this.atlas.btnSoundOn;
    this.drawButton(ctx, soundSprite, BTN_SOUND_RECT, 'sound');

    ctx.restore();

    // 8. White impact flash
    if (this.flashTimer > 0) {
      const a = Math.min(1, (this.flashTimer / FLASH_DURATION) * 0.85);
      ctx.fillStyle = `rgba(255, 255, 255, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }

    // 9. Black screen transition fade
    if (this.fadeState !== 'none') {
      const t = Math.min(1, this.fadeTimer / FADE_HALF_DURATION);
      const a = this.fadeState === 'out' ? t : 1 - t;
      ctx.fillStyle = `rgba(0, 0, 0, ${a.toFixed(3)})`;
      ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
    }
  }

  private drawBird(ctx: CanvasRenderingContext2D): void {
    const frameIdx = FLAP_CYCLE[this.flapIndex];
    const sprite = this.atlas.birds[this.birdColor][frameIdx];
    ctx.save();
    ctx.translate(Math.round(this.birdX), Math.round(this.birdY));
    ctx.rotate((this.birdRotDeg * Math.PI) / 180);
    ctx.drawImage(sprite, -BIRD_W / 2, -BIRD_H / 2, BIRD_W, BIRD_H);
    ctx.restore();
  }

  private drawBanner(ctx: CanvasRenderingContext2D, sprite: HTMLCanvasElement, y: number): void {
    const w = sprite.width * BANNER_SCALE;
    const h = sprite.height * BANNER_SCALE;
    const x = Math.round((LOGICAL_W - w) / 2);
    ctx.drawImage(sprite, x, Math.round(y), w, h);
  }

  private drawReadyOverlay(ctx: CanvasRenderingContext2D, alpha: number): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    this.drawBanner(ctx, this.atlas.getReady, 118);
    const tut = this.atlas.tutorial;
    const tw = tut.width * PIXEL;
    const th = tut.height * PIXEL;
    ctx.drawImage(tut, Math.round((LOGICAL_W - tw) / 2), 214, tw, th);
    ctx.restore();
  }

  private drawGameOverUI(ctx: CanvasRenderingContext2D): void {
    // 1. "Game Over" banner pops in with subtle classic upward-then-settle bounce
    const bannerT = Math.min(1, this.goTimer / 0.28);
    const bounce = Math.sin(bannerT * Math.PI) * -8;
    ctx.save();
    ctx.globalAlpha = Math.min(1, this.goTimer / 0.16);
    this.drawBanner(ctx, this.atlas.gameOver, 108 + bounce);
    ctx.restore();

    // 2. Scoreboard slides up from bottom
    if (this.goTimer >= GAMEOVER_PANEL_DELAY) {
      const slideT = (this.goTimer - GAMEOVER_PANEL_DELAY) / GAMEOVER_PANEL_SLIDE_DURATION;
      const eased = easeOutCubic(slideT);
      const startY = LOGICAL_H + 12;
      const panelY = Math.round(startY + (SCOREBOARD_TARGET_Y - startY) * eased);

      const sb = this.atlas.scoreboard;
      ctx.drawImage(sb, SCOREBOARD_X, panelY, sb.width * PIXEL, sb.height * PIXEL);

      // Right-aligned SCORE & BEST digits
      const rightX = SCOREBOARD_X + 101 * PIXEL;
      this.drawDigitsRight(ctx, this.atlas.digitsMed, this.displayScore, rightX, panelY + 32, 2);

      const shownBest = this.countUpDone ? this.bestScore : this.previousBest;
      this.drawDigitsRight(ctx, this.atlas.digitsMed, shownBest, rightX, panelY + 74, 2);

      // NEW badge
      if (this.countUpDone && this.isNewBest) {
        const nb = this.atlas.newBadge;
        ctx.drawImage(nb, SCOREBOARD_X + 68 * PIXEL, panelY + 28 * PIXEL, nb.width * PIXEL, nb.height * PIXEL);
      }

      // Earned medal + twinkling sparkle
      if (this.countUpDone && this.earnedMedal) {
        const m = this.atlas.medals[this.earnedMedal];
        const mx = SCOREBOARD_X + 24 * PIXEL - m.width;
        const my = panelY + 31 * PIXEL - m.height;
        ctx.drawImage(m, mx, my, m.width * PIXEL, m.height * PIXEL);

        if (this.sparkleActive) {
          const p = 1 - this.sparkleTimer / 0.45;
          const seq = [0, 1, 2, 1, 0];
          const si = Math.min(seq.length - 1, Math.floor(p * seq.length));
          const sp = this.atlas.sparkles[seq[si]];
          const scx = SCOREBOARD_X + 24 * PIXEL + this.sparkleX;
          const scy = panelY + 31 * PIXEL + this.sparkleY;
          ctx.drawImage(sp, scx - sp.width, scy - sp.height, sp.width * PIXEL, sp.height * PIXEL);
        }
      }
    }

    // 3. Play & Score buttons
    if (this.buttonsVisible && !this.leaderboardOpen) {
      this.drawButton(ctx, this.atlas.btnPlay, BTN_PLAY_RECT, 'play');
      this.drawButton(ctx, this.atlas.btnScore, BTN_SCORE_RECT, 'score');
    }
  }

  private drawLeaderboardOverlay(ctx: CanvasRenderingContext2D): void {
    // Subtle dark backdrop tint
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const lb = this.atlas.leaderboard;
    ctx.drawImage(lb, LEADERBOARD_X, LEADERBOARD_Y, lb.width * PIXEL, lb.height * PIXEL);

    for (let i = 0; i < 5; i++) {
      const rowY = LEADERBOARD_Y + (23 + i * 13) * PIXEL;
      const val = this.topScores[i];
      const rightX = LEADERBOARD_X + 99 * PIXEL;

      if (typeof val === 'number') {
        const medal = getMedalForScore(val);
        if (medal) {
          const ms = this.atlas.medals[medal];
          // Tiny crisp 18x18 mini-medal badge next to rank
          ctx.drawImage(ms, LEADERBOARD_X + 26 * PIXEL, rowY - 1, 18, 18);
        }
        this.drawDigitsRight(ctx, this.atlas.digitsSmall, val, rightX, rowY + 1, 2);
      } else {
        const dash = this.atlas.emptyDash;
        ctx.drawImage(dash, rightX - dash.width * PIXEL, rowY + 5, dash.width * PIXEL, dash.height * PIXEL);
      }
    }

    this.drawButton(ctx, this.atlas.btnOk, BTN_OK_RECT, 'ok');
  }

  private drawButton(
    ctx: CanvasRenderingContext2D,
    sprite: HTMLCanvasElement,
    rect: Rect,
    id: ButtonId,
  ): void {
    const offsetY = this.pressedButton === id ? 2 : 0;
    ctx.drawImage(sprite, rect.x, rect.y + offsetY, rect.w, rect.h);
  }

  private drawBigScore(ctx: CanvasRenderingContext2D, value: number, y: number): void {
    const str = String(Math.max(0, Math.floor(value)));
    const gap = 2;
    let totalW = 0;
    for (let i = 0; i < str.length; i++) {
      const d = this.atlas.digitsBig[str.charCodeAt(i) - 48];
      totalW += d.width * PIXEL + (i < str.length - 1 ? gap : 0);
    }
    let x = Math.round((LOGICAL_W - totalW) / 2);
    for (let i = 0; i < str.length; i++) {
      const d = this.atlas.digitsBig[str.charCodeAt(i) - 48];
      const dw = d.width * PIXEL;
      const dh = d.height * PIXEL;
      ctx.drawImage(d, x, y, dw, dh);
      x += dw + gap;
    }
  }

  private drawDigitsRight(
    ctx: CanvasRenderingContext2D,
    digits: HTMLCanvasElement[],
    value: number,
    rightX: number,
    y: number,
    gap: number,
  ): void {
    const str = String(Math.max(0, Math.floor(value)));
    let x = rightX;
    for (let i = str.length - 1; i >= 0; i--) {
      const d = digits[str.charCodeAt(i) - 48];
      const dw = d.width * PIXEL;
      const dh = d.height * PIXEL;
      x -= dw;
      ctx.drawImage(d, x, y, dw, dh);
      x -= gap;
    }
  }
}
