import Phaser from 'phaser';
import { LEVEL01_GRID } from '../data/levels/level01';
import { expandToHalfGrid, parseTilemap, TileType, TILE_SIZE, FIELD_SIZE } from '../utils/tilemap';

const COLORS: Partial<Record<TileType, number>> = {
  [TileType.BRICK]: 0xb5482a,
  [TileType.STEEL]: 0x9aa0a6,
  [TileType.WATER]: 0x1e6bd6,
  [TileType.FOREST]: 0x2e7d32,
  [TileType.ICE]: 0xcfeef5,
  [TileType.EAGLE]: 0xd4a017
};

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  create(): void {
    const tiles = parseTilemap(expandToHalfGrid(LEVEL01_GRID));
    const offX = (this.scale.width - FIELD_SIZE) / 2;
    const offY = (this.scale.height - FIELD_SIZE) / 2;

    // 战场底色与外框
    const frame = this.add.graphics();
    frame.fillStyle(0x101018, 1);
    frame.fillRect(offX, offY, FIELD_SIZE, FIELD_SIZE);
    frame.lineStyle(2, 0x555566, 1);
    frame.strokeRect(offX - 2, offY - 2, FIELD_SIZE + 4, FIELD_SIZE + 4);

    // 地面层(砖钢水冰基地) + 顶层(草,将来画在坦克之上)
    const ground = this.add.graphics();
    const forest = this.add.graphics();

    for (let r = 0; r < tiles.length; r++) {
      for (let c = 0; c < tiles[r].length; c++) {
        const t = tiles[r][c];
        const color = COLORS[t];
        if (color === undefined) continue;
        const x = offX + c * TILE_SIZE;
        const y = offY + r * TILE_SIZE;
        const g = t === TileType.FOREST ? forest : ground;
        g.fillStyle(color, 1);
        g.fillRect(x, y, TILE_SIZE, TILE_SIZE);

        if (t === TileType.BRICK) {          // 砖缝细节
          g.fillStyle(0x7a2d18, 1);
          g.fillRect(x, y + 7, TILE_SIZE, 1);
          g.fillRect(x + 7, y, 1, 7);
          g.fillRect(x + 3, y + 8, 1, 8);
        }
        if (t === TileType.STEEL) {          // 钢块高光
          g.fillStyle(0xd7dade, 1);
          g.fillRect(x, y, TILE_SIZE, 2);
          g.fillRect(x, y, 2, TILE_SIZE);
        }
        if (t === TileType.WATER) {          // 水纹
          g.fillStyle(0x4d9fff, 1);
          g.fillRect(x, y + 4, TILE_SIZE, 1);
          g.fillRect(x, y + 11, TILE_SIZE, 1);
        }
      }
    }

    this.add.text(this.scale.width / 2, 14, 'M1 · 地形系统 — Level 1', {
      fontSize: '18px', color: '#888888'
    }).setOrigin(0.5);
  }
}
