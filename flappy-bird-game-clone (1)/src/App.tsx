import { useEffect, useRef } from 'react';
import { FlappyEngine } from './game/engine';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const engine = new FlappyEngine(canvas, container);
    return () => {
      engine.destroy();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="flappy-root flex h-full w-full items-center justify-center overflow-hidden bg-[#111315]"
    >
      <canvas
        ref={canvasRef}
        tabIndex={0}
        className="flappy-canvas"
        aria-label="Flappy Bird"
        role="img"
      />
    </div>
  );
}

export default App;
