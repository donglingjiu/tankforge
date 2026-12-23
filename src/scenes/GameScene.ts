import Phaser from 'phaser';
import { LEVEL01_GRID } from '../data/levels/level01';
import { expandToHalfGrid, parseTilemap, TileType, isBlocked, TILE_SIZE, FIELD_SIZE } from '../utils/tilemap';
import { Tank, Dir } from '../entities/Tank';

const COLORS: Partial<Record<TileType, number>> = {
  [TileType.BRICK]: 0xb5482a,
  [TileType.STEEL]: 0x9aa0a6,
  [TileType.WATER]: 0x1e6bd6,
  [TileType.FOREST]: 0x2e7d32,
  [TileType.ICE]: 0xcfeef5,
  [TileType.EAGLE]: 0xd4a017
};

export class GameScene extends Phaser.Scene {
  private tiles: TileType[][] = [];
  private offX = 0;
  private offY = 0;
  private player!: Tank;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { [key: string]: Phaser.Input.Keyboard.Key };

  constructor() {
    super('Game');
  }

  create(): void {
    this.tiles = parseTilemap(expandToHalfGrid(LEVEL01_GRID));
    this.offX = (this.scale.width - FIELD_SIZE) / 2;
    this.offY = (this.scale.height - FIELD_SIZE) / 2;

    const frame = this.add.graphics();
    frame.fillStyle(0x101018, 1);
    frame.fillRect(this.offX, this.offY, FIELD_SIZE, FIELD_SIZE);
    frame.lineStyle(2, 0x555566, 1);
    frame.strokeRect(this.offX - 2, this.offY - 2, FIELD_SIZE + 4, FIELD_SIZE + 4);

    const ground = this.add.graphics();
    const forest = this.add.graphics();

    for (let r = 0; r < this.tiles.length; r++) {
      for (let c = 0; c < this.tiles[r].length; c++) {
        const t = this.tiles[r][c];
        const color = COLORS[t];
        if (color === undefined) continue;
        const x = this.offX + c * TILE_SIZE;
        const y = this.offY + r * TILE_SIZE;
        const g = t === TileType.FOREST ? forest : ground;
        g.fillStyle(color, 1);
        g.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (t === TileType.BRICK) {
          g.fillStyle(0x7a2d18, 1);
          g.fillRect(x, y + 7, TILE_SIZE, 1);
          g.fillRect(x + 7, y, 1, 7);
          g.fillRect(x + 3, y + 8, 1, 8);
        }
        if (t === TileType.STEEL) {
          g.fillStyle(0xd7dade, 1);
          g.fillRect(x, y, TILE_SIZE, 2);
          g.fillRect(x, y, 2, TILE_SIZE);
        }
        if (t === TileType.WATER) {
          g.fillStyle(0x4d9fff, 1);
          g.fillRect(x, y + 4, TILE_SIZE, 1);
          g.fillRect(x, y + 11, TILE_SIZE, 1);
        }
      }
    }
    forest.setDepth(10);                    // 草永远盖在坦克上方

    this.makeTankTexture();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as { [key: string]: Phaser.Input.Keyboard.Key };

    // 玩家1 出生点:大格 col4 r12 → 2×2 半格中心 (offX+144, offY+400)
    this.player = new Tank(this, this.offX + 144, this.offY + 400, 'tank');

    this.add.text(this.scale.width / 2, 14, 'M1-B · 方向键 / WASD 驾驶坦克', {
      fontSize: '18px', color: '#888888'
    }).setOrigin(0.5);
    this.add.text(this.offX + FIELD_SIZE / 2, this.offY + FIELD_SIZE - 20,
      '金色块 = 老鹰基地 · 护住它', {
      fontSize: '14px', color: '#d4a017'
    }).setOrigin(0.5);
  }

  // 生成朝上坦克纹理(履带+车体+炮管),四方向靠 rotation
  private makeTankTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(0x555533, 1);
    g.fillRect(4, 1, 6, 30);
    g.fillRect(22, 1, 6, 30);
    g.fillStyle(0x9c9c4e, 1);
    g.fillRect(10, 8, 12, 20);
    g.fillStyle(0xc2c26e, 1);
    g.fillRect(14, 0, 4, 14);
    g.generateTexture('tank', 32, 32);
    g.destroy();
  }

  // 碰撞查询:车体矩形(30×30,留2px缝)覆盖的半格是否阻挡/出界
  private canPass(nx: number, ny: number): boolean {
    const HW = 15;
    const x0 = Math.floor((nx - HW - this.offX) / TILE_SIZE);
    const x1 = Math.floor((nx + HW - this.offX) / TILE_SIZE);
    const y0 = Math.floor((ny - HW - this.offY) / TILE_SIZE);
    const y1 = Math.floor((ny + HW - this.offY) / TILE_SIZE);
    for (let r = y0; r <= y1; r++) {
      for (let c = x0; c <= x1; c++) {
        if (r < 0 || c < 0 || r >= this.tiles.length || c >= this.tiles[r].length) return false;
        if (isBlocked(this.tiles[r][c])) return false;
      }
    }
    return true;
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    const k = this.cursors;
    let dir: Dir | null = null;
    if (k.up.isDown || this.wasd['W'].isDown) dir = Dir.UP;
    else if (k.down.isDown || this.wasd['S'].isDown) dir = Dir.DOWN;
    else if (k.left.isDown || this.wasd['A'].isDown) dir = Dir.LEFT;
    else if (k.right.isDown || this.wasd['D'].isDown) dir = Dir.RIGHT;
    this.player.drive(dir, dt, (nx, ny) => this.canPass(nx, ny));
  }
}
