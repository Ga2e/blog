/**
 * 页面底部的像素画「地面」：左侧近景高山 + 古镇，右侧海角，再往右是远海。
 * 透视：左边近（元素大、位置低），右边远（元素小、靠近地平线）。
 * 逻辑分辨率同样 640×200；天空部分是透明的，让页面的网格背景透上来。
 */

import { drawSprite, type Sprite } from './sprite';

export const TERRAIN_W = 640;
export const TERRAIN_H = 200;

/** 海平线（右侧远海的天际线） */
const SEA_HORIZON = 132;
/** 海角尖端：陆地在这里结束，往右全是海 */
const CAPE_X = 424;
/** 海角崖顶的高度 */
const CAPE_TOP = 160;

export interface TerrainPalette {
  ridgeFar: string;
  ridgeMid: string;
  peak: string;
  peakLight: string;
  peakShade: string;
  ground: string;
  groundEdge: string;
  townWall: string;
  townWallShade: string;
  townRoof: string;
  window: string;
  seaFar: string;
  seaNear: string;
  seaLight: string;
  seaDash: string;
  island: string;
}

export const terrainDark: TerrainPalette = {
  ridgeFar: '#0b1526',
  ridgeMid: '#112037',
  peak: '#16283f',
  peakLight: '#20364f',
  peakShade: '#0d1a2b',
  ground: '#0e1b2d',
  groundEdge: '#1a2d45',
  townWall: '#17283f',
  townWallShade: '#0e1b2d',
  townRoof: '#21395a',
  window: '#ffb86b',
  seaFar: '#060e18',
  seaNear: '#0a1828',
  seaLight: '#132a44',
  seaDash: '#1d3555',
  island: '#0d1a2c',
};

export const terrainLight: TerrainPalette = {
  ridgeFar: '#d7e1f0',
  ridgeMid: '#c8d5e8',
  peak: '#b6c6dd',
  peakLight: '#d3dded',
  peakShade: '#a3b4ce',
  ground: '#b0c1d9',
  groundEdge: '#98aac6',
  townWall: '#c4d1e3',
  townWallShade: '#a8b8d0',
  townRoof: '#8fa2bf',
  window: '#d9691f',
  seaFar: '#c6d5eb',
  seaNear: '#b9cae3',
  seaLight: '#e2ebf7',
  seaDash: '#a2b6d4',
  island: '#bccbe2',
};

export const terrainThemes = { light: terrainLight, dark: terrainDark };
export type TerrainThemeName = keyof typeof terrainThemes;

/* -------------------------------------------------------------------------- */
/* 地形剖面                                                                    */
/* -------------------------------------------------------------------------- */

type Point = [number, number];

function profile(points: Point[]): number[] {
  return Array.from({ length: TERRAIN_W }, (_, x) => {
    for (let i = 0; i < points.length - 1; i += 1) {
      const [x0, y0] = points[i];
      const [x1, y1] = points[i + 1];
      if (x >= x0 && x <= x1) {
        const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
        return Math.round(y0 + (y1 - y0) * t);
      }
    }
    return points[points.length - 1][1];
  });
}

/** 远山：三个尖峰，越往右越低，收进海平线 */
const ridgeFar = profile([
  [0, 104],
  [52, 56],
  [96, 84],
  [152, 44],
  [206, 88],
  [262, 62],
  [322, 98],
  [382, 118],
  [440, SEA_HORIZON],
  [640, SEA_HORIZON],
]);

/** 中山：更宽，压住远山的山脚 */
const ridgeMid = profile([
  [0, 128],
  [58, 94],
  [112, 110],
  [172, 76],
  [232, 114],
  [292, 96],
  [352, 122],
  [418, 140],
  [640, 140],
]);

/** 近景高地：古镇踩在上面，右侧抬成海角 */
const groundTop = profile([
  [0, 150],
  [110, 154],
  [220, 162],
  [300, 168],
  [368, 166],
  [CAPE_X, CAPE_TOP],
  [640, CAPE_TOP],
]);

/** 近景山体：左侧一大块岩壁，顶部有棱 */
const peakTop = profile([
  [0, 150],
  [26, 118],
  [58, 132],
  [92, 96],
  [128, 128],
  [168, 146],
  [210, 168],
  [260, 200],
]);

/* -------------------------------------------------------------------------- */
/* 古镇                                                                        */
/* -------------------------------------------------------------------------- */

interface House {
  x: number;
  w: number;
  h: number;
  roof: number;
  /** 窗灯位置（相对房子左上角的比例） */
  windows: Array<[number, number]>;
}
/** 左边近、右边远：房子越往右越小 */
const houses: House[] = [
  { x: 132, w: 26, h: 17, roof: 7, windows: [[6, 8], [16, 8]] },
  { x: 162, w: 20, h: 13, roof: 6, windows: [[6, 6]] },
  { x: 186, w: 30, h: 20, roof: 8, windows: [[6, 9], [18, 9], [6, 15]] },
  { x: 220, w: 18, h: 12, roof: 5, windows: [[7, 5]] },
  { x: 250, w: 22, h: 15, roof: 6, windows: [[6, 7], [14, 7]] },
  { x: 278, w: 16, h: 11, roof: 5, windows: [[6, 5]] },
  { x: 300, w: 14, h: 10, roof: 4, windows: [[4, 4]] },
  { x: 320, w: 12, h: 9, roof: 4, windows: [[4, 4]] },
  { x: 338, w: 11, h: 8, roof: 3, windows: [[4, 3]] },
  { x: 354, w: 9, h: 7, roof: 3, windows: [[3, 3]] },
  { x: 368, w: 8, h: 6, roof: 2, windows: [[3, 2]] },
];

/** 教堂：塔楼 + 阶梯尖顶，镇子里最高的一栋 */
const church = { x: 206, w: 12, h: 26, spire: 12 };

/** 海角上的灯塔 */
const lighthouse = { x: 404, w: 6, h: 16 };

const boat: Sprite = {
  rows: ['mm..', '.mmm', '..m.'],
  colors: {},
};

/* -------------------------------------------------------------------------- */
/* 绘制                                                                        */
/* -------------------------------------------------------------------------- */

export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  palette: TerrainPalette,
  time: number,
): void {
  ctx.clearRect(0, 0, TERRAIN_W, TERRAIN_H);

  // 远山 / 中山：先画，后面被近景压住
  for (let x = 0; x < TERRAIN_W; x += 1) {
    ctx.fillStyle = palette.ridgeFar;
    ctx.fillRect(x, ridgeFar[x], 1, TERRAIN_H - ridgeFar[x]);
  }
  for (let x = 0; x < TERRAIN_W; x += 1) {
    ctx.fillStyle = palette.ridgeMid;
    ctx.fillRect(x, ridgeMid[x], 1, TERRAIN_H - ridgeMid[x]);
  }

  // 右侧远海：从海平线到画面底部，越远越亮
  for (let y = SEA_HORIZON; y < TERRAIN_H; y += 1) {
    const t = (y - SEA_HORIZON) / (TERRAIN_H - SEA_HORIZON);
    ctx.fillStyle = t < 0.35 ? palette.seaFar : palette.seaNear;
    ctx.fillRect(CAPE_X, y, TERRAIN_W - CAPE_X, 1);
  }

  // 海面横线：越近越疏
  const drift = Math.floor(time * 2) % 8;
  for (let row = 0; row < 7; row += 1) {
    const y = SEA_HORIZON + 4 + row * 9;
    ctx.fillStyle = palette.seaDash;
    for (let x = CAPE_X + 6 + ((drift + row * 5) % 16); x < TERRAIN_W; x += 26) {
      ctx.fillRect(x, y, 7, 1);
    }
  }

  // 远处的小岛影
  ctx.fillStyle = palette.island;
  ctx.fillRect(506, SEA_HORIZON - 5, 26, 5);
  ctx.fillRect(512, SEA_HORIZON - 8, 12, 3);

  // 海上的小船（两艘，越远越小）
  const boatSprite: Sprite = { rows: boat.rows, colors: { m: palette.seaLight } };
  drawSprite(ctx, boatSprite, 470 + Math.round(Math.sin(time * 0.3) * 2), SEA_HORIZON + 14);
  drawSprite(ctx, boatSprite, 560, SEA_HORIZON + 8);

  // 左侧近景岩壁：先画山，再用地面把山脚压住
  for (let x = 0; x < 262; x += 1) {
    const top = peakTop[x];
    if (top >= TERRAIN_H) continue;
    ctx.fillStyle = palette.peak;
    ctx.fillRect(x, top, 1, TERRAIN_H - top);
    // 山脊顶上的一条亮边，给岩体一点转折
    ctx.fillStyle = palette.peakLight;
    ctx.fillRect(x, top, 1, 2);
  }

  // 近景高地（古镇与海角踩着的那块地）
  for (let x = 0; x < CAPE_X; x += 1) {
    const top = groundTop[x];
    ctx.fillStyle = palette.ground;
    ctx.fillRect(x, top, 1, TERRAIN_H - top);
  }

  // 海角崖壁：从崖顶往下收，切出斜边
  for (let y = CAPE_TOP; y < TERRAIN_H; y += 1) {
    const edge = CAPE_X - Math.floor((y - CAPE_TOP) * 0.55);
    ctx.fillStyle = palette.seaNear;
    ctx.fillRect(edge, y, TERRAIN_W - edge, 1);
    ctx.fillStyle = palette.groundEdge;
    ctx.fillRect(edge - 1, y, 1, 1);
  }
  // 镇子：窗灯按时间缓慢明灭
  houses.forEach((house, index) => {
    const base = groundTop[Math.min(TERRAIN_W - 1, house.x)] + 2;
    const left = house.x;
    const top = base - house.h;

    ctx.fillStyle = palette.townWall;
    ctx.fillRect(left, top, house.w, house.h);
    ctx.fillStyle = palette.townWallShade;
    ctx.fillRect(left, base - 2, house.w, 2);

    // 阶梯屋顶：每往上 2px 收窄 2px
    ctx.fillStyle = palette.townRoof;
    for (let step = 0; step < house.roof; step += 2) {
      const inset = Math.floor(step / 2) * 2;
      const w = house.w - inset * 2;
      if (w <= 0) break;
      ctx.fillRect(left + inset, top - step - 2, w, 2);
    }

    const flicker = Math.sin(time * 0.8 + index * 1.7) > -0.6;
    if (flicker) {
      ctx.fillStyle = palette.window;
      for (const [wx, wy] of house.windows) {
        ctx.fillRect(left + wx, top + wy, 2, 2);
      }
    }
  });

  // 教堂
  {
    const base = groundTop[church.x] + 2;
    const left = church.x;
    const top = base - church.h;
    ctx.fillStyle = palette.townWall;
    ctx.fillRect(left, top, church.w, church.h);
    ctx.fillStyle = palette.townRoof;
    for (let step = 0; step < church.spire; step += 2) {
      const inset = Math.floor(step / 2) * 2;
      const w = church.w - inset * 2;
      if (w <= 0) break;
      ctx.fillRect(left + inset, top - step - 2, w, 2);
    }
    ctx.fillStyle = palette.window;
    ctx.fillRect(left + 5, top + 6, 2, 3);
    ctx.fillRect(left + 5, top + 14, 2, 3);
  }

  // 灯塔：塔身 + 每 3.2 秒闪一次的光
  {
    const base = groundTop[lighthouse.x] + 2;
    const left = lighthouse.x;
    const top = base - lighthouse.h;
    ctx.fillStyle = palette.townWallShade;
    ctx.fillRect(left, top, lighthouse.w, lighthouse.h);
    ctx.fillStyle = palette.townRoof;
    ctx.fillRect(left, top, lighthouse.w, 2);

    const phase = (time % 3.2) / 3.2;
    if (phase < 0.35) {
      ctx.fillStyle = palette.window;
      ctx.fillRect(left + 2, top + 3, 2, 2);
      ctx.globalAlpha = 0.45;
      ctx.fillRect(left + 1, top + 2, 4, 4);
      ctx.globalAlpha = 1;
    }
  }

  // 前景：一条压住画面的暗色地边，让底部收得干净
  ctx.fillStyle = palette.ground;
  for (let x = 0; x < CAPE_X; x += 1) {
    ctx.fillRect(x, TERRAIN_H - 3, 1, 3);
  }
}