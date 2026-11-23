/**
 * 像素精灵：用字符网格描述，'.' 为透明。
 * 与具体场景无关，横幅、图标都能用。
 */

export interface Sprite {
  rows: string[];
  colors: Record<string, string>;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * 绘制精灵。(x, y) 是左上角（内部取整）。
 * overrides 用于临时替换某个字符的颜色（例如眨眼时把眼睛换成描边色）。
 */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  overrides?: Record<string, string>,
): void {
  const left = Math.round(x);
  const top = Math.round(y);

  for (let row = 0; row < sprite.rows.length; row += 1) {
    const line = sprite.rows[row];
    for (let col = 0; col < line.length; col += 1) {
      const ch = line[col];
      if (ch === '.' || ch === ' ') continue;
      const color = overrides?.[ch] ?? sprite.colors[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(left + col, top + row, 1, 1);
    }
  }
}

/** 精灵底边中点对齐到某个屏幕点时的左上角坐标 */
export function spriteAnchorTopLeft(sprite: Sprite, centerX: number, bottomY: number): Point {
  const width = sprite.rows[0]?.length ?? 0;
  return {
    x: Math.round(centerX - width / 2),
    y: Math.round(bottomY - sprite.rows.length),
  };
}