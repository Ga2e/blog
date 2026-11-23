import { useEffect, useRef } from 'react';
import {
  TERRAIN_H,
  TERRAIN_W,
  drawTerrain,
  terrainThemes,
  type TerrainThemeName,
} from '../lib/pixel/terrain';

const FPS = 12;

function currentTheme(): TerrainThemeName {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/**
 * 页面底部的像素画「地面」。逻辑分辨率 640×200，天空透明，
 * 所以山脉以上透出页面的网格背景。
 */
export default function PixelTerrain() {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.imageSmoothingEnabled = false;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let themeName = currentTheme();
    let frame = 0;
    let lastPaint = 0;
    let elapsed = 0;
    let visible = true;

    const paint = (time: number) => drawTerrain(ctx, terrainThemes[themeName], time);

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now - lastPaint < 1000 / FPS) return;
      lastPaint = now;
      elapsed += 1 / FPS;
      paint(elapsed);
    };

    const start = () => {
      if (frame) return;
      lastPaint = 0;
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (!frame) return;
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const applyMotionMode = () => {
      stop();
      if (reduce.matches) paint(elapsed);
      else if (visible && !document.hidden) start();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const next = entries.some((entry) => entry.isIntersecting);
        if (next === visible) return;
        visible = next;
        applyMotionMode();
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const onVisibility = () => applyMotionMode();
    document.addEventListener('visibilitychange', onVisibility);

    const watcher = new MutationObserver(() => {
      const next = currentTheme();
      if (next === themeName) return;
      themeName = next;
      paint(elapsed);
    });
    watcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    reduce.addEventListener('change', applyMotionMode);

    paint(0);
    applyMotionMode();

    return () => {
      stop();
      observer.disconnect();
      watcher.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      reduce.removeEventListener('change', applyMotionMode);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pixel-terrain__canvas"
      width={TERRAIN_W}
      height={TERRAIN_H}
      role="img"
      aria-label="像素画：左侧近处是高耸的山峰和一座古镇，教堂尖顶亮着窗灯；右侧三分之一是海角与灯塔，崖外是伸向远方的海面，海上有一艘小船和远处的岛影。"
    />
  );
}