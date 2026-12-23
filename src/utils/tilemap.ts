export enum TileType {
  EMPTY = 0,
  BRICK = 1,
  STEEL = 2,
  WATER = 3,
  FOREST = 4,
  ICE = 5,
  EAGLE = 6
}

export const HALF_GRID = 26;                      // 战场 26×26 半格
export const TILE_SIZE = 16;                      // 每半格 16px
export const FIELD_SIZE = HALF_GRID * TILE_SIZE;  // 416px 战场边长

const CHAR_MAP: Record<string, TileType> = {
  '.': TileType.EMPTY,
  'B': TileType.BRICK,
  'S': TileType.STEEL,
  'W': TileType.WATER,
  'F': TileType.FOREST,
  'I': TileType.ICE,
  'E': TileType.EAGLE
};

// 13×13 大格 → 26×26 半格(每字符展开为 2×2)
export function expandToHalfGrid(bigGrid: string[]): string[] {
  const out: string[] = [];
  for (const row of bigGrid) {
    const doubled = row.split('').map(ch => ch + ch).join('');
    out.push(doubled, doubled);
  }
  return out;
}

// 字符矩阵 → 地形类型矩阵
export function parseTilemap(grid: string[]): TileType[][] {
  return grid.map(row =>
    row.split('').map(ch => {
      const t = CHAR_MAP[ch];
      if (t === undefined) throw new Error(`未知地形字符: ${ch}`);
      return t;
    })
  );
}
