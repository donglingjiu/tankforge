import Phaser from 'phaser';
import { LEVEL01_GRID } from '../data/levels/level01';
import { expandToHalfGrid, parseTilemap, TileType, isBlocked, TILE_SIZE, FIELD_SIZE } from '../utils/tilemap';
import { Tank, Dir } from '../entities/Tank';
import { Bullet } from '../entities/Bullet';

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
  private ground!: Phaser.GameObjects.Graphics;
  private player!: Tank;
  private playerBullet: Bullet | null = null;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { [key: string]: Phaser.Input.Keyboard.Key };
  private fireKey!: Phaser.Input.Keyboard.Key;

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

    this.ground = this.add.graphics();
    const forest = this.add.graphics();
    this.drawGroundTiles();

    for (let r = 0; r < this.tiles.length; r++) {
      for (let c = 0; c < this.tiles[r].length; c++) {
        if (this.tiles[r][c] === TileType.FOREST) {
          forest.fillStyle(COLORS[TileType.FOREST]!, 1);
          forest.fillRect(this.offX + c * TILE_SIZE, this.offY + r * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }
    forest.setDepth(10);

    this.makeTankTexture();
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as { [key: string]: Phaser.Input.Keyboard.Key };
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

    this.player = new Tank(this, this.offX + 144, this.offY + 400, 'tank');

    this.add.text(this.scale.width / 2, 14, 'M1-C · 方向键/WASD 驾驶 · 空格开火', {
      fontSize: '18px', color: '#888888'
    }).setOrigin(0.5).setDepth(20);
    this.add.text(this.scale.width / 2, this.scale.height - 10,
      '金色块 = 老鹰基地 · 护住它', {
      fontSize: '14px', color: '#d4a017'
    }).setOrigin(0.5).setDepth(20);
  }

  // 地面层绘制(砖钢水冰基地) — create 与砖块破坏后共用
  private drawGroundTiles(): void {
    this.ground.clear();
    for (let r = 0; r < this.tiles.length; r++) {
      for (let c = 0; c < this.tiles[r].length; c++) {
        const t = this.tiles[r][c];
        if (t === TileType.FOREST) continue;
        const color = COLORS[t];
        if (color === undefined) continue;
        const x = this.offX + c * TILE_SIZE;
        const y = this.offY + r * TILE_SIZE;
        this.ground.fillStyle(color, 1);
        this.ground.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (t === TileType.BRICK) {
          this.ground.fillStyle(0x7a2d18, 1);
          this.ground.fillRect(x, y + 7, TILE_SIZE, 1);
          this.ground.fillRect(x + 7, y, 1, 7);
          this.ground.fillRect(x + 3, y + 8, 1, 8);
        }
        if (t === TileType.STEEL) {
          this.ground.fillStyle(0xd7dade, 1);
          this.ground.fillRect(x, y, TILE_SIZE, 2);
          this.ground.fillRect(x, y, 2, TILE_SIZE);
        }
        if (t === TileType.WATER) {
          this.ground.fillStyle(0x4d9fff, 1);
          this.ground.fillRect(x, y + 4, TILE_SIZE, 1);
          this.ground.fillRect(x, y + 11, TILE_SIZE, 1);
        }
      }
    }
  }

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

  // 碰撞查询:车体矩形覆盖的半格是否阻挡/出界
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

  // 子弹前缘点探测
  private probeTile(x: number, y: number): { out: boolean; tile: TileType; r: number; c: number } {
    const out = x < this.offX || x >= this.offX + FIELD_SIZE ||
                y < this.offY || y >= this.offY + FIELD_SIZE;
    const c = Math.floor((x - this.offX) / TILE_SIZE);
    const r = Math.floor((y - this.offY) / TILE_SIZE);
    return { out, tile: out ? TileType.EMPTY : this.tiles[r][c], r, c };
  }

  // 视觉反馈:碎屑飞溅(规约7:无声)
  private burst(x: number, y: number, color: number): void {
    for (let i = 0; i < 6; i++) {
      const p = this.add.rectangle(x, y, 4, 4, color).setDepth(8);
      this.tweens.add({
        targets: p,
        x: x + Phaser.Math.Between(-14, 14),
        y: y + Phaser.Math.Between(-14, 14),
        alpha: 0,
        duration: 260,
        onComplete: () => p.destroy()
      });
    }
  }

  // 视觉反馈:白光弹开(规约7:无声)
  private flash(x: number, y: number): void {
    const c = this.add.circle(x, y, 6, 0xffffff).setDepth(8);
    this.tweens.add({ targets: c, scale: 2, alpha: 0, duration: 140, onComplete: () => c.destroy() });
  }

  private fire(): void {
    if (this.playerBullet) return;             // FC 原版:单发限制
    const m = this.player.muzzle();
    this.playerBullet = new Bullet(this, m.x, m.y, this.player.currentDir);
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

    if (Phaser.Input.Keyboard.JustDown(this.fireKey)) this.fire();

    if (this.playerBullet) {
      const front = this.playerBullet.step(dt);
      const hit = this.probeTile(front.x, front.y);
      if (hit.out) {                                       // 边界:弹开闪光
        this.flash(front.x, front.y);
        this.playerBullet.destroy();
        this.playerBullet = null;
      } else if (hit.tile === TileType.BRICK) {            // 半格破坏
        this.tiles[hit.r][hit.c] = TileType.EMPTY;
        this.drawGroundTiles();
        this.burst(front.x, front.y, 0xd86a3a);
        this.playerBullet.destroy();
        this.playerBullet = null;
      } else if (hit.tile === TileType.STEEL || hit.tile === TileType.EAGLE) {
        this.flash(front.x, front.y);                      // 钢/基地:弹开不毁
        this.playerBullet.destroy();
        this.playerBullet = null;
      }
      // EMPTY:继续飞行
    }
  }
}
