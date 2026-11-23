import { useEffect, useRef } from 'react';
import {
  BANNER_H,
  BANNER_W,
  cameraFromProgress,
  drawSky,
  skyThemes,
  type SkyThemeName,
} from '../lib/pixel/sky';

/** 24fps：比底部的地面高一些，偏航才跟手 */
const FPS = 24;
/** 相机阻尼：每帧向目标偏航靠拢的比例 */
const DAMPING = 0.14;

function currentTheme(): SkyThemeName {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/**
 * 顶部像素画：一整幅星空。页面下滚时整个星场向下流动 ——
 * 画面中间那条水平线走得最慢、上下两边走得快，越远的天体走得越少；
 * 每帧只画星 + 月亮 + 行星，画布透明，主页背景从下面透上来。
 */
export default function PixelBanner() {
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

    let target = 0;
    let shown = 0;
    let lastLoopAt = 0;

    const readScroll = () => {
      // 进度按「滚动量 / 横幅高度」算：横幅滚出首屏时，一次完整的位移刚好走完，
      // 否则在整页滚动范围里取比例，横幅还在视野里时位移只走了很小一段，观感几乎不动
      const span = Math.max(1, canvas.clientHeight);
      target = cameraFromProgress(window.scrollY / span).progress;
    };

    const paint = (time: number) =>
      drawSky(ctx, skyThemes[themeName], time, { progress: shown }, themeName);

    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      if (now - lastPaint < 1000 / FPS) return;

      lastPaint = now;
      lastLoopAt = now;
      elapsed += 1 / FPS;

      const delta = target - shown;
      shown = Math.abs(delta) < 0.0005 ? target : shown + delta * DAMPING;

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
      if (reduce.matches) {
        shown = target;
        paint(elapsed);
      } else if (visible && !document.hidden) {
        start();
      }
    };

    const onScroll = () => {
      readScroll();
      // rAF 在窗口被遮挡/最小化时会被节流甚至不跑：这时由滚动补帧，位移才不会脱节
      const now = performance.now();
      if (now - lastLoopAt > 200) {
        lastLoopAt = now;
        shown = target;
        paint(elapsed);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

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

    readScroll();
    shown = target;
    paint(0);
    applyMotionMode();

    return () => {
      stop();
      observer.disconnect();
      watcher.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      reduce.removeEventListener('change', applyMotionMode);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      className="pixel-banner__canvas"
      width={BANNER_W}
      height={BANNER_H}
      role="img"
      aria-label="像素画：一整幅星空。夜空里布满大小不一的星，一条银河斜着穿过画面，还有三颗星球（其中一颗带环）和一轮月亮。向下滚动页面时，整片星空向下流动：越靠画面中间走得越慢、越靠上下两边越快，离得越远的天体幅度越小。"
    />
  );
}