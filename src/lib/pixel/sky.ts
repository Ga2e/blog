/**
 * 顶部像素画：一整幅星空。
 *
 * 运动模型（针孔投影 + 自定义向下位移场）：
 * - 地平线固定在画面底边，所以画面里永远是**一段完整的天空**（仰角 0°~52°），
 *   没有任何地面、山脊或水体 —— 星空铺满整个元素；
 * - 页面下滚时相机不转，而是给每个天体算一个**向下位移**（`motionOffset`）：
 *   全部向下，但速度随位置变 —— 画面中间那条水平线最慢，越往上下两边越快；
 *   再乘一个随距离衰减的 gain，越远走得越小。这种「速度随位置变」的场没有对应的刚体相机，
 *   但它正是把「整幅平面在滑」变成有纵深的流动的那一步；
 * - 星分布在四层距离上（1.2~2.2 / 2.5~5 / 6~14 / 20~70）：近的更少、更大、也更亮；
 * - 月亮给距离 80（几乎不动），三颗行星 3.5 / 12 / 45 —— 越远幅度越小；
 * - 天空**没有底色**：画布透明，直接让主页背景（`--bg` + 12px 像素网格）透上来，横幅与页面融成一体；
 * - 亮暗两套配色只有 `star / moon / planet` 三组色值，几何完全同源；
 *
 * 横版构图：720×360（2:1）。性能：每帧只画星 + 月亮 + 行星，没有任何背景烘焙。
 */

export const BANNER_W = 720;
export const BANNER_H = 360;

/** 地平线落在画面底边：底边 = 仰角 0°，顶边 = 仰角约 52° */
const HORIZON = BANNER_H;
/** 视场角的一半：104° 广角 */
const HALF_FOV = ((104 * Math.PI) / 180) / 2;
const FOCAL = BANNER_W / 2 / Math.tan(HALF_FOV);
/**
 * 滚动位移场（这不是刚体相机能实现的）：全部向下，但**速度**随位置和距离变。
 * - 画面中间那条水平线上最慢（DRIFT_BASE），越往上下两边越快（+ DRIFT_EDGE）；
 * - 再乘一个随距离衰减的 gain：越远走得越小。
 */
const DRIFT_BASE = 24;
const DRIFT_EDGE = 48;
/** 距离衰减：gain = 1 / (1 + d / DEPTH_FALLOFF) */
const DEPTH_FALLOFF = 22;
/** 星点抽样要在画面外留的余量（最大位移 + 一点富余） */
const SAMPLE_PAD = DRIFT_BASE + DRIFT_EDGE + 40;
const DEG = Math.PI / 180;

export interface Camera {
  /** 0 → 1，页面滚动进度：整个位移场由它驱动 */
  progress: number;
}

export function cameraFromProgress(progress: number): Camera {
  return { progress: Math.min(1, Math.max(0, progress)) };
}

export interface SkyPalette {
  star: [string, string, string];
  moon: { face: string; shade: string; crater: string };
  planet: {
    ice: [string, string, string];
    rust: [string, string, string];
    teal: [string, string, string];
    ring: string;
  };
}

export const skyLight: SkyPalette = {
  star: ['#3a63bd', '#6d8fc4', '#a8bcd9'],
  moon: { face: '#eef3fc', shade: '#c3cfe4', crater: '#d3ddec' },
  planet: {
    ice: ['#c3d4ea', '#93a9c7', '#71879f'],
    rust: ['#dda385', '#b97a5d', '#8d5c46'],
    teal: ['#adcac6', '#83a4a1', '#64817f'],
    ring: '#a3b5cb',
  },
};

export const skyDark: SkyPalette = {
  star: ['#b9c9e2', '#6f88b8', '#2c3e59'],
  moon: { face: '#eef3ff', shade: '#9fb0cc', crater: '#7e90b0' },
  planet: {
    ice: ['#c2d6ef', '#7591b8', '#26364c'],
    rust: ['#d99a6c', '#a05f38', '#3f2418'],
    teal: ['#93c8bd', '#4f837c', '#1f3634'],
    ring: '#5f7799',
  },
};

export const skyThemes = { light: skyLight, dark: skyDark };
export type SkyThemeName = keyof typeof skyThemes;

/* -------------------------------------------------------------------------- */
/* 天球数据（固定种子，构建与客户端一致）                                       */
/* -------------------------------------------------------------------------- */

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Star {
  az: number;
  el: number;
  /** 距离（世界单位）：近的星视差大、画得更大 */
  d: number;
  /** 屏幕上的边长，1~3 像素 */
  size: 1 | 2 | 3;
  /** 亮度档：0 最亮，2 最暗（随距离） */
  tier: 0 | 1 | 2;
  phase: number;
  glint: boolean;
}

/**
 * 星：先在画面坐标里均匀撒点、再反投影回天球（保证密度均匀，不会顶部稀底部密），
 * 然后给每颗星一个**距离**：近处的一层视差大、画成 2~3px，远处的 1px。
 * 距离不是装饰 —— 相机滚动时除了抬头还会往上浮一点，只有有限距离的星才会错位产生视差，
 * 整片星空才有纵深，而不是一张平面在上下滑。
 */
const stars: Star[] = (() => {
  const rand = mulberry32(4242);
  const list: Star[] = [];

  const push = (az: number, el: number) => {
    // 四层距离：越近的越少、越大、动得越远（景深全靠这个跨度）
    const shell = rand();
    const d =
      shell < 0.08
        ? 1.2 + rand() * 1
        : shell < 0.25
          ? 2.5 + rand() * 2.5
          : shell < 0.5
            ? 6 + rand() * 8
            : 20 + rand() * 50;
    const size: 1 | 2 | 3 = d < 2.2 ? 3 : d < 5 ? 2 : 1;
    const tier: 0 | 1 | 2 = d < 4 ? 0 : d < 12 ? 1 : 2;
    list.push({ az, el, d, size, tier, phase: rand() * Math.PI * 2, glint: rand() < 0.06 });
  };

  for (let i = 0; i < 420; i += 1) {
    const sx = rand() * BANNER_W;
    const sy = -SAMPLE_PAD + rand() * (BANNER_H + SAMPLE_PAD * 2);
    const cx = (sx - BANNER_W / 2) / FOCAL;
    const cy = (HORIZON - sy) / FOCAL;
    const len = Math.hypot(cx, cy, 1);
    push(Math.atan2(cx, 1), Math.asin(cy / len));
  }

  // 银河：沿一条斜带加密的小星
  for (let i = 0; i < 150; i += 1) {
    const az = (-60 + rand() * 120) * DEG;
    const el = (26 + Math.sin(az * 0.9) * 11 + (rand() - 0.5) * 9) * DEG;
    push(az, el);
  }

  return list;
})();

/* -------------------------------------------------------------------------- */
/* 行星                                                                        */
/* -------------------------------------------------------------------------- */

interface Planet {
  az: number;
  el: number;
  r: number;
  key: 'ice' | 'rust' | 'teal';
  /** 距离：给一点视差，让行星也参与纵深 */
  d: number;
  ring: boolean;
}

/** 三颗行星：青灰大颗、带环的冰蓝中颗、暖色小颗；都避开月亮所在的位置 */
const planets: Planet[] = [
  { az: -30 * DEG, el: 31 * DEG, r: 13, key: 'teal', ring: false, d: 3.5 },
  { az: 34 * DEG, el: 39 * DEG, r: 10, key: 'ice', ring: true, d: 12 },
  { az: -9 * DEG, el: 48 * DEG, r: 5, key: 'rust', ring: false, d: 45 },
];

/* -------------------------------------------------------------------------- */
/* 投影                                                                        */
/* -------------------------------------------------------------------------- */

interface Projected {
  x: number;
  y: number;
  /** 边缘放大系数：1 在画面中心，越大越靠边 */
  spread: number;
}

/**
 * 针孔投影：把「方向 + 距离」的世界点投到屏幕上（相机固定在原点、朝向方位角 0）。
 * 滚动带来的位移不在这里，而在 motionOffset() —— 那是按屏幕纵坐标和距离各自算的速度场。
 */
function project(az: number, el: number, d: number): Projected | null {
  const cosEl = Math.cos(el);
  // 世界坐标（Y 上，+Z 为方位角 0）
  const px = cosEl * Math.sin(az) * d;
  const py = Math.sin(el) * d;
  const pz = cosEl * Math.cos(az) * d;
  if (pz < 1e-4) return null;
  return {
    x: BANNER_W / 2 + (FOCAL * px) / pz,
    y: HORIZON - (FOCAL * py) / pz,
    spread: Math.max(0.3, pz),
  };
}

/**
 * 一次滚动（progress 0→1）要往下走多少像素：
 * 中线附近 ≈ DRIFT_BASE·gain，上下边缘 ≈ (DRIFT_BASE + DRIFT_EDGE)·gain，gain 随距离衰减。
 */
function motionOffset(y: number, d: number, progress: number): number {
  const r = Math.min(1, Math.abs(y - BANNER_H / 2) / (BANNER_H / 2));
  const gain = 1 / (1 + d / DEPTH_FALLOFF);
  return progress * (DRIFT_BASE + DRIFT_EDGE * r) * gain;
}

/* -------------------------------------------------------------------------- */
/* 绘制                                                                        */
/* -------------------------------------------------------------------------- */

export function drawSky(
  ctx: CanvasRenderingContext2D,
  palette: SkyPalette,
  time: number,
  camera: Camera,
  _themeKey: SkyThemeName,
): void {
  const { progress } = camera;
  // 静止时也有一点点极缓的起伏
  const breath = Math.sin(time * 0.18) * 3;

  // 天空是透明的：让主页背景（底色 + 12px 像素网格）直接透上来，横幅和页面融成一体
  ctx.clearRect(0, 0, BANNER_W, BANNER_H);

  // 星：整幅向下走，中间那条水平线最慢、上下两边快，越远越慢
  for (const star of stars) {
    const p = project(star.az, star.el, star.d);
    if (!p) continue;
    p.y += motionOffset(p.y, star.d, progress) + breath;
    if (p.x < 0 || p.x >= BANNER_W || p.y < 0 || p.y >= BANNER_H) continue;

    const twinkle = Math.sin(time * 1.8 + star.phase);
    // 亮度随距离分档（近的亮、远的暗）；闪到最低点时压成最暗一档
    ctx.fillStyle = palette.star[twinkle < -0.75 ? 2 : star.tier];
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    const s = star.size;
    ctx.fillRect(x, y, s, s);
    // 极少数亮星带十字光芒
    if (star.glint && twinkle > 0.7) {
      ctx.fillRect(x - s, y, s, s);
      ctx.fillRect(x + s, y, s, s);
      ctx.fillRect(x, y - s, s, s);
      ctx.fillRect(x, y + s, s, s);
    }
  }

  // 月亮：给它一个有限距离（80），这样它也服从「越远越慢」，几乎不动
  const moon = project(26 * DEG, 17 * DEG, 80);
  if (moon) moon.y += motionOffset(moon.y, 80, progress) + breath;
  const moonR = 12;
  if (moon) {
    for (let dy = -moonR; dy <= moonR; dy += 1) {
      for (let dx = -moonR; dx <= moonR; dx += 1) {
        const d2 = dx * dx + dy * dy;
        if (d2 > moonR * moonR) continue;
        const rim = d2 > (moonR - 2) * (moonR - 2);
        const crater =
          (dx + 3) * (dx + 3) + (dy + 3) * (dy + 3) < 6 ||
          (dx - 2) * (dx - 2) + (dy - 2) * (dy - 2) < 4;
        ctx.fillStyle = rim ? palette.moon.shade : crater ? palette.moon.crater : palette.moon.face;
        ctx.fillRect(Math.round(moon.x + dx), Math.round(moon.y + dy), 1, 1);
      }
    }
  }
  // 行星：自带明暗面，朝月亮的一侧亮；带环的那颗分前后两半画
  for (const planet of planets) {
    const p = project(planet.az, planet.el, planet.d);
    if (!p) continue;
    p.y += motionOffset(p.y, planet.d, progress) + breath;
    const [lit, mid, shade] = palette.planet[planet.key];
    const r = planet.r;
    const cx = Math.round(p.x);
    const cy = Math.round(p.y);
    const ringRx = Math.round(r * 1.9);
    const ringRy = Math.max(2, Math.round(r * 0.55));
    if (cx + ringRx < 0 || cx - ringRx > BANNER_W || cy + r + ringRy < 0 || cy - r - ringRy > BANNER_H) continue;

    // 光照方向：从行星指向月亮（屏幕坐标 + 一点固定的正面光）
    const lx0 = (moon ? moon.x : BANNER_W / 2) - p.x;
    const ly0 = (moon ? moon.y : p.y - 40) - p.y;
    const ll = Math.hypot(lx0, ly0, 80);
    const lx = lx0 / ll;
    const ly = ly0 / ll;
    const lz = 80 / ll;

    if (planet.ring) {
      // 环的后半：先画，随后被星球盖住
      for (let dy = -ringRy; dy <= 0; dy += 1) {
        for (let dx = -ringRx; dx <= ringRx; dx += 1) {
          const e = (dx * dx) / (ringRx * ringRx) + (dy * dy) / (ringRy * ringRy);
          if (e < 0.5 || e > 1) continue;
          ctx.fillStyle = palette.planet.ring;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }

    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        const d2 = dx * dx + dy * dy;
        if (d2 > r * r) continue;
        const nz = Math.sqrt(Math.max(0, 1 - d2 / (r * r)));
        const lambert = (dx / r) * lx + (dy / r) * ly + nz * lz;
        const edge = d2 > (r - 1.5) * (r - 1.5);
        ctx.fillStyle = lambert > (edge ? 0.34 : 0.56) ? lit : lambert > 0.04 ? mid : shade;
        ctx.fillRect(cx + dx, cy + dy, 1, 1);
      }
    }

    if (planet.ring) {
      // 环的前半：跳过压在星球上的像素
      for (let dy = 1; dy <= ringRy; dy += 1) {
        for (let dx = -ringRx; dx <= ringRx; dx += 1) {
          const e = (dx * dx) / (ringRx * ringRx) + (dy * dy) / (ringRy * ringRy);
          if (e < 0.5 || e > 1) continue;
          if (dx * dx + dy * dy <= r * r) continue;
          ctx.fillStyle = palette.planet.ring;
          ctx.fillRect(cx + dx, cy + dy, 1, 1);
        }
      }
    }
  }


}