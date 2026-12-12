// Native 1x pixel-art resolution is 144x256; logical 2x space is 288x512 (exact original Flappy Bird).
export const LOGICAL_W = 288;
export const LOGICAL_H = 512;
export const PIXEL = 2;

export const GROUND_Y = 400; // 200 * 2
export const GROUND_H = 112; // 56 * 2
export const GROUND_LOOP_PX = 24; // 12 * 2 (diagonal stripe period)

// Bird (17x12 native -> 34x24 logical)
export const BIRD_W = 34;
export const BIRD_H = 24;
export const BIRD_PLAY_X = 76;
export const BIRD_TITLE_X = LOGICAL_W / 2;
export const BIRD_TITLE_Y = 204;
export const BIRD_READY_Y = 228;
export const BIRD_HIT_RADIUS = 10; // fair inset circle matching the original plump body
export const BIRD_HIT_OFFSET_X = -1; // slightly back from beak tip

// Physics (tuned to match original 2013 iOS Flappy Bird at 60fps in 288x512 space)
export const SCROLL_SPEED = 120; // px/s (2.0 px/frame @ 60fps)
export const GRAVITY = 980; // px/s^2
export const FLAP_VELOCITY = -290; // px/s (~43px hop, ~0.30s to apex)
export const MAX_FALL_SPEED = 420; // px/s
export const ROT_UP_DEG = -25;
export const ROT_DOWN_DEG = 90;
export const ROT_UP_SPEED = 680; // deg/s snappy upward tilt on flap
export const ROT_DOWN_SPEED = 360; // deg/s dive tilt
export const ROT_DIVE_VY_THRESHOLD = 115; // px/s before nose starts dropping
export const CEILING_Y = -6; // prevents leaving sky, does not kill (pipes still block)

// Pipes (26x160 native -> 52x320 logical)
export const PIPE_W = 52;
export const PIPE_H = 320;
export const PIPE_GAP = 100; // exact original gap
export const PIPE_SPACING = 168; // center-to-center distance (1.40s @ 120px/s)
export const PIPE_FIRST_X = LOGICAL_W + 148;
export const PIPE_GAP_MIN_CENTER = 112;
export const PIPE_GAP_MAX_CENTER = 288;

// Animation
export const FLAP_CYCLE = [0, 1, 2, 1] as const;
export const FLAP_FRAME_DURATION_IDLE = 0.11;
export const FLAP_FRAME_DURATION_PLAY = 0.075;
export const BOB_AMPLITUDE = 4;
export const BOB_SPEED = 5.4; // rad/s

// Screen transition & game-over choreography
export const FADE_HALF_DURATION = 0.18;
export const FLASH_DURATION = 0.16;
export const SHAKE_DURATION = 0.22;
export const SHAKE_MAGNITUDE = 3;
export const DIE_SFX_DELAY = 0.26;
export const GAMEOVER_START_DELAY = 0.32;
export const GAMEOVER_PANEL_DELAY = 0.42;
export const GAMEOVER_PANEL_SLIDE_DURATION = 0.34;

// Medals
export type MedalType = 'bronze' | 'silver' | 'gold' | 'platinum';

export function getMedalForScore(score: number): MedalType | null {
  if (score >= 40) return 'platinum';
  if (score >= 30) return 'gold';
  if (score >= 20) return 'silver';
  if (score >= 10) return 'bronze';
  return null;
}

export type BirdColor = 'yellow' | 'blue' | 'red';
export type BgTheme = 'day' | 'night';
export type GameState = 'TITLE' | 'READY' | 'PLAYING' | 'PAUSED' | 'DYING' | 'GAMEOVER';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

// Button rects in logical 288x512 coordinates (52x29 native -> 104x58 logical)
export const BTN_PLAY_RECT: Rect = { x: 30, y: 330, w: 104, h: 58 };
export const BTN_SCORE_RECT: Rect = { x: 154, y: 330, w: 104, h: 58 };
export const BTN_OK_RECT: Rect = { x: 104, y: 348, w: 80, h: 28 };
export const BTN_PAUSE_RECT: Rect = { x: 12, y: 12, w: 26, h: 28 };
export const BTN_SOUND_RECT: Rect = { x: LOGICAL_W - 12 - 26, y: 12, w: 26, h: 28 };

// Storage keys
export const STORAGE_BEST_KEY = 'flappy_bird_best_v1';
export const STORAGE_SCORES_KEY = 'flappy_bird_scores_v1';
export const STORAGE_MUTED_KEY = 'flappy_bird_muted_v1';

// Core shared palette
export const OUTLINE = '#543847';
