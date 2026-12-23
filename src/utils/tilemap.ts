export enum TileType {
  EMPTY = 0,
  BRICK = 1,
  STEEL = 2,
  WATER = 3,
  FOREST = 4,
  ICE = 5,
  EAGLE = 6
}

export const HALF_GRID = 26;
export const TILE_SIZE = 16;
export const FIELD_SIZE = HALF_GRID * TILE_SIZE;

const CHAR_MAP: Record<string, TileType> = {
  '.': TileType.EMPTY,
  'B': TileType.BRICK,
  'S': TileType.STEEL,
  'W': TileType.WATER,
  'F': TileType.FOREST,
  'I': TileType.ICE,
  'E': TileType.EAGLE
};

export function expandToHalfGrid(bigGrid: string[]): string[] {
  const out: string[] = [];
  for (const row of bigGrid) {
    const doubled = row.split('').map(ch => ch + ch).join('');
    out.push(doubled, doubled);
  }
  return out;
}

export function parseTilemap(grid: string[]): TileType[][] {
  return grid.map(row =>
    row.split('').map(ch => {
      const t = CHAR_MAP[ch];
      if (t === undefined) throw new Error(`未知地形字符: ${ch}`);
      return t;
    })
  );
}

// 坦克不可穿越的地形(子弹规则不同:M3 单独定义)
export function isBlocked(t: TileType): boolean {
  return t === TileType.BRICK ||
         t === TileType.STEEL ||
         t === TileType.WATER ||
         t === TileType.EAGLE;
}
