import Phaser from 'phaser';
import { LEVEL01_GRID } from '../data/levels/level01';
import { expandToHalfGrid, parseTilemap, TileType, isBlocked, TILE_SIZE, FIELD_SIZE } from '../utils/tilemap';
import { Tank, Dir } from '../entities/Tank';
import { Bullet } from '../entities/Bullet';
import { EnemyTank } from '../entities/EnemyTank';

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
  private enemies: EnemyTank[] = [];
  private enemyBullets: Bullet[] = [];
  private spawnPoints: { x: number; y: number }[] = [];
  private spawnTimer = 1;
  private spawnIndex = 0;
  private enemiesToSpawn = 8;
  private lives = 3;
  private playerShield = 0;
  private ended = false;
  private hudText!: Phaser.GameObjects.Text;

  constructor() {
    super('Game');
  }

  create(): void {
    // restart 不重跑构造函数,所有状态必须在此重置
    this.enemies = [];
    this.enemyBullets = [];
    this.playerBullet = null;
    this.enemiesToSpawn = 8;
    this.lives = 3;
    this.playerShield = 0;
    this.spawnTimer = 1;
    this.spawnIndex = 0;
    this.ended = false;

    this.tiles = parseTilemap(expandToHalfGrid(LEVEL01_GRID));
    this.offX = (this.scale.width - FIELD_SIZE) / 2;
    this.offY = (this.scale.height - FIELD_SIZE) / 2;
    this.spawnPoints = [
      { x: this.offX + 16, y: this.offY + 16 },
      { x: this.offX + 208, y: this.offY + 16 },
      { x: this.offX + 400, y: this.offY + 16 }
    ];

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
    this.playerShield = 2;             // 开局保护

    this.add.text(this.scale.width / 2, 14, 'M1-D · 消灭全部 8 台敌军', {
      fontSize: '18px', color: '#888888'
    }).setOrigin(0.5).setDepth(20);
    this.add.text(this.scale.width / 2, this.scale.height - 10, '金色块 = 老鹰基地 · 护住它', {
      fontSize: '14px', color: '#d4a017'
    }).setOrigin(0.5).setDepth(20);
    this.hudText = this.add.text(this.scale.width - 12, 14, '', {
      fontSize: '16px', color: '#aaaaaa'
    }).setOrigin(1, 0).setDepth(20);
  }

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

  // 敌人专用:地形 + 不与玩家重叠
  private enemyCanPass(e: EnemyTank, nx: number, ny: number): boolean {
    if (!this.canPass(nx, ny)) return false;
    if (Math.hypot(nx - this.player.x, ny - this.player.y) < 30) return false;
    return true;
  }

  private probeTile(x: number, y: number): { out: boolean; tile: TileType; r: number; c: number } {
    const out = x < this.offX || x >= this.offX + FIELD_SIZE ||
                y < this.offY || y >= this.offY + FIELD_SIZE;
    const c = Math.floor((x - this.offX) / TILE_SIZE);
    const r = Math.floor((y - this.offY) / TILE_SIZE);
    return { out, tile: out ? TileType.EMPTY : this.tiles[r][c], r, c };
  }

  private hitTank(b: Bullet, t: Tank): boolean {
    return Math.abs(b.x - t.x) < 15 && Math.abs(b.y - t.y) < 15;
  }

  private burst(x: number, y: number, color: number, count = 6): void {
    for (let i = 0; i < count; i++) {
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

  private flash(x: number, y: number): void {
    const c = this.add.circle(x, y, 6, 0xffffff).setDepth(8);
    this.tweens.add({ targets: c, scale: 2, alpha: 0, duration: 140, onComplete: () => c.destroy() });
  }

  private spawnEnemy(): void {
    if (this.enemiesToSpawn <= 0) return;
    const pt = this.spawnPoints[this.spawnIndex % 3];
    this.spawnIndex++;
    const occupied = this.enemies.some(e => Math.hypot(e.x - pt.x, e.y - pt.y) < 40) ||
                     Math.hypot(this.player.x - pt.x, this.player.y - pt.y) < 40;
    if (occupied) return;              // 出生点被占,下个周期再试
    const e = new EnemyTank(this, pt.x, pt.y);
    e.onFireRequest = t => this.enemyFire(t);
    this.enemies.push(e);
    this.enemiesToSpawn--;
  }

  private enemyFire(t: EnemyTank): void {
    const m = t.muzzle();
    this.enemyBullets.push(new Bullet(this, m.x, m.y, t.currentDir, 'enemy'));
  }

  private killEnemy(e: EnemyTank): void {
    this.burst(e.x, e.y, 0xff8844, 12);
    this.flash(e.x, e.y);
    e.destroy();
    this.enemies = this.enemies.filter(x => x !== e);
    if (this.enemies.length === 0 && this.enemiesToSpawn === 0) this.gameOver(true);
  }

  private hitPlayer(): void {
    this.lives--;
    this.burst(this.player.x, this.player.y, 0xff6644, 10);
    if (this.lives <= 0) {
      this.gameOver(false);
    } else {
      this.player.setPosition(this.offX + 144, this.offY + 400);
      this.playerShield = 2;
    }
  }

  private gameOver(win: boolean): void {
    this.ended = true;
    const t = this.add.text(this.scale.width / 2, this.scale.height / 2,
      win ? 'STAGE CLEAR!' : 'GAME OVER', {
      fontSize: '48px', color: win ? '#66ff66' : '#ff5555', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(30);
    this.tweens.add({ targets: t, scale: { from: 0.6, to: 1.1 }, duration: 400, yoyo: true, repeat: -1 });
    this.time.delayedCall(3000, () => this.scene.restart());
  }

  private fire(): void {
    if (this.playerBullet) return;     // FC 原版:单发限制
    const m = this.player.muzzle();
    this.playerBullet = new Bullet(this, m.x, m.y, this.player.currentDir, 'player');
  }

  update(_time: number, delta: number): void {
    if (this.ended) return;
    const dt = delta / 1000;
    this.playerShield = Math.max(0, this.playerShield - dt);

    // 1. 玩家驾驶
    const k = this.cursors;
    let dir: Dir | null = null;
    if (k.up.isDown || this.wasd['W'].isDown) dir = Dir.UP;
    else if (k.down.isDown || this.wasd['S'].isDown) dir = Dir.DOWN;
    else if (k.left.isDown || this.wasd['A'].isDown) dir = Dir.LEFT;
    else if (k.right.isDown || this.wasd['D'].isDown) dir = Dir.RIGHT;
    this.player.drive(dir, dt, (nx, ny) => this.canPass(nx, ny));

    // 2. 敌人生成(场上上限3,间隔3秒)
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.enemies.length < 3) {
      this.spawnTimer = 3;
      this.spawnEnemy();
    }

    // 3. 敌人 AI + 驾驶
    for (const e of this.enemies) {
      const want = e.decide(dt, e.lastMoved);
      const px = e.x, py = e.y;
      e.drive(e.isShielded ? null : (want ?? e.currentDir), dt,
        (nx, ny) => this.enemyCanPass(e, nx, ny));
      e.lastMoved = Math.abs(e.x - px) + Math.abs(e.y - py) > 0.1;
    }

    // 4. 开火
    if (Phaser.Input.Keyboard.JustDown(this.fireKey)) this.fire();

    // 5. 玩家弹:地形/边界/敌人
    const pb = this.playerBullet;
    if (pb) {
      const front = pb.step(dt);
      const hit = this.probeTile(front.x, front.y);
      if (hit.out) {
        this.flash(front.x, front.y);
        pb.destroy(); this.playerBullet = null;
      } else if (hit.tile === TileType.BRICK) {
        this.tiles[hit.r][hit.c] = TileType.EMPTY;
        this.drawGroundTiles();
        this.burst(front.x, front.y, 0xd86a3a);
        pb.destroy(); this.playerBullet = null;
      } else if (hit.tile === TileType.STEEL || hit.tile === TileType.EAGLE) {
        this.flash(front.x, front.y);
        pb.destroy(); this.playerBullet = null;
      } else {
        for (const e of [...this.enemies]) {
          if (!e.isShielded && this.hitTank(pb, e)) {
            this.killEnemy(e);
            pb.destroy(); this.playerBullet = null;
            break;
          }
        }
      }
    }

    // 6. 敌弹:地形/边界/玩家(敌弹同样削砖)
    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      const front = b.step(dt);
      const hit = this.probeTile(front.x, front.y);
      if (hit.out) {
        this.flash(front.x, front.y);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.BRICK) {
        this.tiles[hit.r][hit.c] = TileType.EMPTY;
        this.drawGroundTiles();
        this.burst(front.x, front.y, 0xd86a3a);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.STEEL || hit.tile === TileType.EAGLE) {
        this.flash(front.x, front.y);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (this.playerShield <= 0 && this.hitTank(b, this.player)) {
        this.hitPlayer();
        b.destroy(); this.enemyBullets.splice(i, 1);
      }
    }

    // 7. 弹弹互删(原版经典)
    if (this.playerBullet) {
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const eb = this.enemyBullets[i];
        if (Math.abs(eb.x - this.playerBullet.x) < 10 &&
            Math.abs(eb.y - this.playerBullet.y) < 10) {
          this.flash(eb.x, eb.y);
          eb.destroy(); this.enemyBullets.splice(i, 1);
          this.playerBullet.destroy(); this.playerBullet = null;
          break;
        }
      }
    }

    // 8. HUD
    const remaining = this.enemies.length + this.enemiesToSpawn;
    this.hudText.setText(`敌人 ${remaining} · 生命 ${'♥'.repeat(Math.max(0, this.lives))}`);
  }
}
