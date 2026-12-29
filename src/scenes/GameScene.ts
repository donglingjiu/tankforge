import Phaser from 'phaser';
import { LEVELS } from '../data/levels';
import { CONFIG, PALETTE } from '../config';
import { loadBest, saveBest, loadMuted, saveMuted } from '../utils/storage';
import { expandToHalfGrid, parseTilemap, TileType, isBlocked, TILE_SIZE, FIELD_SIZE } from '../utils/tilemap';
import { Tank, Dir } from '../entities/Tank';
import { Bullet } from '../entities/Bullet';
import { EnemyTank, EnemyType } from '../entities/EnemyTank';
import { PowerUp, PowerKind } from '../entities/PowerUp';
import { FxFactory } from '../fx/FxFactory';
import { TouchControls } from '../ui/TouchControls';
import { AudioManager } from '../audio/AudioManager';
import { Haptics } from '../ui/Haptics';
import { PauseScene } from './PauseScene';
import { CrtOverlay } from '../fx/CrtOverlay';


const COLORS: Partial<Record<TileType, number>> = {
  [TileType.BRICK]: 0xff5a3c,
  [TileType.STEEL]: 0x9fd8ff,
  [TileType.WATER]: 0x1e90ff,
  [TileType.FOREST]: 0x39ff6e,
  [TileType.ICE]: 0xcfeef5
};

// B2:导演情绪文案池
const EMOTE = {
  taunt: ['就这?', '基地在哭哦', '下一条命也不保', '盯紧你的老鹰'],
  comfort: ['调整呼吸,再来', '稳住,能翻盘', '导演为你放水了', '深呼吸,冲'],
  cheer: ['漂亮!', '行云流水!', '神枪手!', '无人能挡!'],
  eagleFall: ['天塌了…', '防线告破…', '一切结束了']
} as const;

interface SceneInit {
  level: number;
  score: number;
  lives: number;
  twoPlayers?: boolean;
  customGrid?: string[];
}

export class GameScene extends Phaser.Scene {
  preload(): void {
    this.load.svg('tank', 'assets/tank-player.svg', { width: 32, height: 32 });
    this.load.svg('tankEnemy', 'assets/enemy-patrol.svg', { width: 32, height: 32 });
    this.load.svg('tankRush', 'assets/enemy-rusher.svg', { width: 32, height: 32 });
    this.load.svg('tankSniper', 'assets/enemy-sniper.svg', { width: 32, height: 32 });
  }

  private tiles: TileType[][] = [];
  private offX = 0;
  private offY = 0;
  private ground!: Phaser.GameObjects.Graphics;
  private players: Tank[] = [];
  private playerBullets: Bullet[] = [];
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: { [key: string]: Phaser.Input.Keyboard.Key };
  private fireKey!: Phaser.Input.Keyboard.Key;
  private muteKey!: Phaser.Input.Keyboard.Key;
  private enemies: EnemyTank[] = [];
  private enemyBullets: Bullet[] = [];
  private spawnPoints: { x: number; y: number }[] = [];
  private spawnTimer = 1;
  private spawnIndex = 0;
  private enemiesToSpawn = 8;
  private lives = 3;
  private playerShields: number[] = [];
  private ended = false;
  private hudText!: Phaser.GameObjects.Text;
  private threatText!: Phaser.GameObjects.Text;
  private threatLamp!: Phaser.GameObjects.Arc;
  private comboBar!: Phaser.GameObjects.Rectangle;
  private score = 0;
  private combo = 0;
  private lastKillAt = 0;
  private freeze = 0;
  private levelNo = 0;
  private bestScore = 0;
  private powerUps: PowerUp[] = [];
  private freezeTimer = 0;
  private emoteCd = 0;
  private totalShots = 0;
  private totalHits = 0;
  private diffHistory: number[] = [];
  private director = { shots: 0, hits: 0, hitsTaken: 0, difficulty: 1.0, assessTimer: CONFIG.directorPeriodSec };
  private reserveIcons: Phaser.GameObjects.Rectangle[] = [];
  private freezeBar!: Phaser.GameObjects.Rectangle;
  private twoPlayers = false;
  private enterKey!: Phaser.Input.Keyboard.Key;
  private shieldBars: Phaser.GameObjects.Rectangle[] = [];
    private touch = new TouchControls(this, () => this.requestPause());
    private fx = new FxFactory(this);
    private audio = new AudioManager(CONFIG.sfxVolume);
    private haptics = new Haptics();
    private bannerText: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Game');
  }

  create(data: SceneInit): void {
    new CrtOverlay(this);
    this.levelNo = data?.level ?? 0;
    this.score = data?.score ?? 0;
    this.lives = data?.lives ?? 3;
    this.twoPlayers = data?.twoPlayers ?? false;
    this.bestScore = loadBest();
    this.audio.setMuted(loadMuted()); // D7:静音状态恢复

    this.enemies = [];
    this.enemyBullets = [];
    this.playerBullets = [];
    this.enemiesToSpawn = LEVELS[this.levelNo].enemyCount;
    this.playerShields = [];
    this.spawnTimer = 2.5;
    this.spawnIndex = 0;
    this.ended = false;
    this.combo = 0;
    this.lastKillAt = 0;
    this.freeze = 0;
    this.powerUps = [];
    this.freezeTimer = 0;
    this.emoteCd = 0;
    this.totalShots = 0;
    this.totalHits = 0;
    this.diffHistory = [];
    this.diffHistory.push(this.director.difficulty);
    this.director = { shots: 0, hits: 0, hitsTaken: 0, difficulty: 1.0, assessTimer: CONFIG.directorPeriodSec };

    this.tiles = parseTilemap(expandToHalfGrid(data?.customGrid ?? LEVELS[this.levelNo].grid));
    this.offX = (this.scale.width - FIELD_SIZE) / 2;
    this.offY = (this.scale.height - FIELD_SIZE) / 2;
    this.spawnPoints = CONFIG.spawnPoints.map(p => ({ x: this.offX + p.x, y: this.offY + p.y }));

    const bg = this.add.graphics();
    bg.fillStyle(PALETTE.outerSpace, 1);
    bg.fillRect(0, 0, this.scale.width, this.scale.height);
    for (let i = 0; i < 42; i++) {
      bg.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.10, 0.35));
      bg.fillCircle(
        Phaser.Math.Between(8, this.scale.width - 8),
        Phaser.Math.Between(8, this.scale.height - 8), 1
      );
    }

    const frame = this.add.graphics();
    frame.fillStyle(PALETTE.battlefield, 1);
    frame.fillRect(this.offX, this.offY, FIELD_SIZE, FIELD_SIZE);
    frame.lineStyle(1, PALETTE.grid, 0.06);
    for (let g = 0; g <= FIELD_SIZE; g += TILE_SIZE) {
      frame.lineBetween(this.offX + g, this.offY, this.offX + g, this.offY + FIELD_SIZE);
      frame.lineBetween(this.offX, this.offY + g, this.offX + FIELD_SIZE, this.offY + g);
    }
    frame.lineStyle(6, PALETTE.neonCyan, 0.16);
    frame.strokeRect(this.offX - 3, this.offY - 3, FIELD_SIZE + 6, FIELD_SIZE + 6);
    frame.lineStyle(2, PALETTE.neonCyan, 0.9);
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
    this.eagleImg = this.add.image(this.offX + CONFIG.eagleCenter.x + TILE_SIZE / 2, this.offY + CONFIG.eagleCenter.y + TILE_SIZE / 2, 'eagle').setDisplaySize(24, 24).setDepth(3);

    
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = this.input.keyboard!.addKeys('W,A,S,D') as { [key: string]: Phaser.Input.Keyboard.Key };
    this.fireKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.enterKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    this.muteKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.M);
        this.input.keyboard!.on('keydown-ESC', () => this.requestPause());
        this.input.gamepad?.on('down', (_pad: unknown, b: { index: number }) => { if (b.index === 9) this.requestPause(); });
        const onVis = () => { if (document.hidden && !this.ended && this.scene.isActive('Game')) this.requestPause(); };
        document.addEventListener('visibilitychange', onVis);
        this.events.once('shutdown', () => document.removeEventListener('visibilitychange', onVis));

    this.players = [new Tank(this, this.offX + CONFIG.playerSpawn.x, this.offY + CONFIG.playerSpawn.y, 'tank')];
    if (this.twoPlayers) {
      const p2 = new Tank(this, this.offX + CONFIG.playerSpawn.x + 32, this.offY + CONFIG.playerSpawn.y, 'tank');
      p2.setTint(0x66ffcc);
      this.players.push(p2);
    }
    this.playerShields = this.players.map(() => CONFIG.playerShieldAtBirth);

    this.add.text(this.scale.width / 2, 14, `STAGE ${this.levelNo + 1} / ${LEVELS.length}`, {
      fontSize: '18px', color: '#5a8a9a'
    }).setOrigin(0.5).setDepth(20);
    this.add.text(this.scale.width / 2, this.scale.height - 10, '金色基地被毁即败 · 碾过闪烁道具获得强化', {
      fontSize: '14px', color: '#ffc832'
    }).setOrigin(0.5).setDepth(20);

    this.threatLamp = this.add.circle(6, 22, 5, 0xffc832).setDepth(20);
    this.tweens.add({
      targets: this.threatLamp, scale: { from: 1, to: 1.5 }, duration: 600, yoyo: true, repeat: -1
    });
    this.threatText = this.add.text(16, 14, '威胁 1.00', {
      fontSize: '16px', color: '#ffc832'
    }).setDepth(20);

    this.comboBar = this.add.rectangle(
      this.scale.width / 2, 62, CONFIG.comboBarWidth, 4, 0x7dffda, 0.9
    ).setDepth(27).setVisible(false);

    // B4:敌军待命图标队列(原版致敬——每出生一台消一个)
    this.reserveIcons = [];
    for (let i = 0; i < this.enemiesToSpawn; i++) {
      const icon = this.add.rectangle(
        this.scale.width - 14, 56 + i * 12, 8, 8, 0xff4fa8
      ).setDepth(20);
      this.reserveIcons.push(icon);
    }

    // B4:玩家头顶双状态条(护盾青/冻结蓝,宽度按剩余时间)
    this.shieldBars = this.players.map((p) => this.add.rectangle(
      p.x, p.y - 22, 28, 3, 0x39ff6e, 0.9
    ).setDepth(11).setVisible(false));
    this.freezeBar = this.add.rectangle(this.players[0].x, this.players[0].y - 18, 28, 3, 0x4dc3ff, 0.9)
      .setDepth(11).setVisible(false);

    this.add.rectangle(this.scale.width - 165, 36, 320, 44, PALETTE.battlefield, 0.55)
      .setStrokeStyle(1, PALETTE.neonCyan, 0.35).setDepth(19);
    this.hudText = this.add.text(this.scale.width - 12, 14, '', {
      fontSize: '16px', color: '#9fe8ff', lineSpacing: 6
    }).setOrigin(1, 0).setDepth(20);

    const veil = this.add.rectangle(
      this.scale.width / 2, this.scale.height / 2,
      this.scale.width, this.scale.height, 0x000000, 1
    ).setDepth(40);
    const st = this.add.text(this.scale.width / 2, this.scale.height / 2,
      `STAGE ${this.levelNo + 1}`, {
      fontSize: '46px', color: '#e8e8e8', fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(41);
    this.audio.play('stage');
    this.tweens.add({
      targets: [veil, st], alpha: 0, delay: 1200, duration: 500,
      onComplete: () => { veil.destroy(); st.destroy(); }
    });

        this.touch.attach();
  }

    private requestPause(): void {
        if (this.ended) return;
        if (!this.scene.manager.getScene('Pause')) this.scene.add('Pause', PauseScene, false);
        this.scene.launch('Pause', { level: this.levelNo });
        this.scene.pause();
    }

  private eagleImg: Phaser.GameObjects.Image | null = null;
  private drawGroundTiles(): void {
    this.ground.clear();
    for (let r = 0; r < this.tiles.length; r++) {
      for (let c = 0; c < this.tiles[r].length; c++) {
        const t = this.tiles[r][c];
        if (t === TileType.FOREST) continue;
        if (t === TileType.EAGLE) continue;
        const color = COLORS[t];
        if (color === undefined) continue;
        const x = this.offX + c * TILE_SIZE;
        const y = this.offY + r * TILE_SIZE;
        this.ground.fillStyle(color, 1);
        this.ground.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        if (t === TileType.BRICK) {
          this.ground.fillStyle(0x8a2a1a, 1);
          this.ground.fillRect(x, y + 7, TILE_SIZE, 1);
          this.ground.fillRect(x + 7, y, 1, 7);
          this.ground.fillRect(x + 3, y + 8, 1, 8);
        }
        if (t === TileType.STEEL) {
          this.ground.fillStyle(0xeaf6ff, 1);
          this.ground.fillRect(x, y, TILE_SIZE, 2);
          this.ground.fillRect(x, y, 2, TILE_SIZE);
        }
        if (t === TileType.WATER) {
          this.ground.fillStyle(0x7ab8ff, 1);
          this.ground.fillRect(x, y + 4, TILE_SIZE, 1);
          this.ground.fillRect(x, y + 11, TILE_SIZE, 1);
        }
      }
    }
  }

  private canPass(nx: number, ny: number): boolean {
    const HW = CONFIG.hitRadius;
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

  private enemyCanPass(nx: number, ny: number): boolean {
    if (!this.canPass(nx, ny)) return false;
    if (this.players.some(p => Math.hypot(nx - p.x, ny - p.y) < CONFIG.enemyNearRadius)) return false;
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
    return Math.abs(b.x - t.x) < CONFIG.hitRadius && Math.abs(b.y - t.y) < CONFIG.hitRadius;
  }

  private nearest(x: number, y: number): Tank {
    return this.players.reduce((a, b) => Math.hypot(x - a.x, y - a.y) <= Math.hypot(x - b.x, y - b.y) ? a : b);
  }
  private tryEmote(pool: readonly string[], color: string, force = false): void {
    if (!force && (this.emoteCd > 0 || this.ended)) return;
    this.emoteCd = CONFIG.emoteCooldownSec;
    const line = pool[Phaser.Math.Between(0, pool.length - 1)];
    this.fx.emote(line, color);
    this.directorBanner(line, color);
  }

  private directorBanner(line: string, color: string): void {
    if (this.bannerText) { this.bannerText.destroy(); this.bannerText = null; }
    const label = this.add.text(0, 0, `【导演】${line}`, {
      fontSize: '18px', color: color, fontStyle: 'bold'
    }).setOrigin(0.5);
    const bg = this.add.rectangle(0, 0, label.width + 44, 30, 0x0a0a14, 0.82)
      .setStrokeStyle(1, PALETTE.neonCyan, 0.5);
    const c = this.add.container(this.scale.width / 2, 96, [bg, label]).setDepth(30).setAlpha(0);
    this.bannerText = c;
    this.tweens.add({ targets: c, alpha: 1, y: 90, duration: 220, ease: 'Back.easeOut' });
    this.tweens.add({ targets: c, alpha: 0, delay: 2200, duration: 380, onComplete: () => { if (this.bannerText === c) this.bannerText = null; c.destroy(); } });
  }
  private threatColor(diff: number): number {
    const t = Phaser.Math.Clamp(
      (diff - CONFIG.difficultyMin) / (CONFIG.difficultyMax - CONFIG.difficultyMin), 0, 1
    );
    const from = t < 0.5 ? [0x39, 0xff, 0x6e] : [0xff, 0xc8, 0x32];
    const to = t < 0.5 ? [0xff, 0xc8, 0x32] : [0xff, 0x6b, 0x6b];
    const k = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const r = Math.round(from[0] + (to[0] - from[0]) * k);
    const g = Math.round(from[1] + (to[1] - from[1]) * k);
    const b = Math.round(from[2] + (to[2] - from[2]) * k);
    return (r << 16) | (g << 8) | b;
  }

  private recoil(t: Tank): void {
    t.setScale(1, 0.82);
    this.time.delayedCall(90, () => t.setScale(1, 1));
  }

  private assessDirector(): void {
    const d = this.director;
    let delta = 0;
    if (d.shots >= 5) {
      const acc = d.hits / d.shots;
      if (acc > 0.5) delta += 0.15;
      else if (acc < 0.2) delta -= 0.15;
    }
    if (d.hitsTaken === 0) delta += 0.10;
    else if (d.hitsTaken >= 2) {
      delta -= 0.20;
      this.tryEmote(EMOTE.comfort, '#9fe8ff');
    }
    d.difficulty = Phaser.Math.Clamp(d.difficulty + delta, CONFIG.difficultyMin, CONFIG.difficultyMax);
    this.diffHistory.push(d.difficulty);
    d.shots = 0;
    d.hits = 0;
    d.hitsTaken = 0;
    const col = this.threatColor(d.difficulty);
    this.threatText.setText(`威胁 ${d.difficulty.toFixed(2)}`).setColor(
      '#' + col.toString(16).padStart(6, '0')
    );
    this.threatLamp.setFillStyle(col);
  }

  private maxEnemies(): number {
    const d = this.director.difficulty;
    return d < CONFIG.threatLow ? 2
         : d > CONFIG.maxEnemiesHighThreat ? 4 : 3;
  }

  private pickEnemyType(): EnemyType {
    const roll = Math.random();
    if (roll < CONFIG.sniperWeight) return 'sniper';
    const rushCut = this.director.difficulty > CONFIG.rushCutHighThreat
                  ? CONFIG.rushCutHigh : CONFIG.rushCutBase;
    if (roll < rushCut) return 'rusher';
    return 'patrol';
  }

  private spawnEnemy(): void {
    if (this.enemiesToSpawn <= 0) return;
    const pt = this.spawnPoints[this.spawnIndex % 3];
    this.spawnIndex++;
    const occupied = this.enemies.some(e => Math.hypot(e.x - pt.x, e.y - pt.y) < CONFIG.spawnBlockRadius) ||
                     this.players.some(p => Math.hypot(p.x - pt.x, p.y - pt.y) < CONFIG.spawnBlockRadius);
    if (occupied) return;
    const kind = this.pickEnemyType();
    const e = new EnemyTank(this, pt.x, pt.y, kind);
    e.setData('kind', kind);
    e.setScale(kind === 'sniper' ? 1.08 : kind === 'rusher' ? 0.86 : 1);
    e.onFireRequest = t => this.enemyFire(t);
    this.enemies.push(e);
    this.enemiesToSpawn--;

    // B4:队列消一格
    const gone = this.reserveIcons.pop();
    gone?.destroy();

    if (kind === 'rusher') {
      this.fx.popText(pt.x, pt.y - 24, '怒!', '#ff6b6b');
      e.setTintFill(0xff4444);
      this.time.delayedCall(300, () => e.clearTint());
    } else if (kind === 'sniper') {
      this.fx.popText(pt.x, pt.y - 24, '狙!', '#d8bfff');
      const tgt = this.nearest(pt.x, pt.y);
      const line = this.add.line(0, 0, pt.x, pt.y, tgt.x, tgt.y, 0xa86bff, 0.5)
        .setDepth(6);
      this.tweens.add({
        targets: line, alpha: 0, delay: 400, duration: 800, onComplete: () => line.destroy()
      });
    }
  }

  private enemyFire(t: EnemyTank): void {
    const m = t.muzzle();
    this.enemyBullets.push(new Bullet(this, m.x, m.y, t.currentDir, 'enemy'));
    this.recoil(t);
    this.fx.flash(m.x, m.y, 4);
  }

  private dropPowerUp(x: number, y: number): void {
    const kinds: PowerKind[] = ['shield', 'freeze', 'bomb', 'life'];
    const kind = kinds[Phaser.Math.Between(0, 3)];
    const px = Phaser.Math.Clamp(x, this.offX + 20, this.offX + FIELD_SIZE - 20);
    const py = Phaser.Math.Clamp(y, this.offY + 20, this.offY + FIELD_SIZE - 20);
    this.powerUps.push(new PowerUp(this, px, py, kind));
  }

  private applyPower(kind: PowerKind, who: Tank): void {
    const px = who.x, py = who.y - 24;
    switch (kind) {
      case 'shield':
        this.playerShields[this.players.indexOf(who)] = CONFIG.shieldDuration;
        this.audio.play('powerup');
        this.fx.popText(px, py, `钢盔护盾 ×${CONFIG.shieldDuration}s`, '#7dffda');
        break;
      case 'freeze':
        this.freezeTimer = CONFIG.freezeDuration;
        for (const e of this.enemies) e.setAlpha(0.35);
        this.audio.play('powerup');
        this.fx.popText(px, py, `时间冻结 ×${CONFIG.freezeDuration}s`, '#4dc3ff');
        break;
      case 'bomb':
        this.audio.play('powerup');
        this.fx.popText(px, py, '空袭清屏!', '#ff9dc0');
        for (const e of [...this.enemies]) this.killEnemy(e);
        break;
      case 'life':
        this.lives = Math.min(CONFIG.livesMax, this.lives + 1);
        this.audio.play('powerup');
        this.fx.popText(px, py, '+1 ♥', '#ff8899');
        break;
    }
  }

  private killEnemy(e: EnemyTank): void {
    this.freeze = CONFIG.hitStopMs;
    if (!CONFIG.reducedMotion) this.cameras.main.shake(CONFIG.shakeKill.dur, CONFIG.shakeKill.int);
    this.cameras.main.setZoom(1.035);
    this.tweens.add({ targets: this.cameras.main, zoom: 1, duration: 150, ease: 'Sine.easeOut' });
    this.director.hits++;
    this.totalHits++;
    const now = this.time.now;
    this.combo = now - this.lastKillAt < CONFIG.comboWindowMs ? this.combo + 1 : 1;
    this.lastKillAt = now;
    const gained = 100 * this.combo;
    this.score += gained;
    if (this.combo > 1) {
      this.audio.play('enemyDie');
      this.fx.popText(e.x, e.y - 18, `+${gained}`, '#7dffda');
      const cb = this.add.text(e.x, e.y - 34, `COMBO ×${this.combo}`, {
        fontSize: `${16 + Math.min(this.combo, 6) * 4}px`, color: '#7dffda', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(26);
      this.tweens.add({ targets: cb, scale: { from: 1.8, to: 1 }, duration: 200, ease: 'Back.easeOut' });
      this.tweens.add({ targets: cb, y: e.y - 60, alpha: 0, delay: 380, duration: 320, onComplete: () => cb.destroy() });
    } else {
      this.audio.play('enemyDie');
      this.fx.popText(e.x, e.y - 18, `+${gained}`, '#7dffda');
    }
    if ((CONFIG.cheerComboSteps as readonly number[]).includes(this.combo)) {
      this.tryEmote(EMOTE.cheer, '#7dffda');
    }
    this.fx.burst(e.x, e.y, 0xff8844, 8);
    this.fx.burst(e.x, e.y, PALETTE.neonCyan, 6);
    this.fx.flash(e.x, e.y, 10);
    e.setTintFill(0xffffff);
    this.time.delayedCall(60, () => e.destroy());
    this.enemies = this.enemies.filter(x => x !== e);
    if (Math.random() < CONFIG.dropChance && this.powerUps.length === 0) this.dropPowerUp(e.x, e.y);
    if (this.enemies.length === 0 && this.enemiesToSpawn === 0) this.gameOver(true);
  }

  private hitPlayer(who: Tank): void {
    this.lives--;
    this.director.hitsTaken++;
    if (!CONFIG.reducedMotion) this.cameras.main.shake(CONFIG.shakeHurt.dur, CONFIG.shakeHurt.int);
    who.setTintFill(0xff4444);
    this.time.delayedCall(120, () => who.clearTint());
    this.audio.play('playerDie');
    this.haptics.fire(30);
    this.fx.popText(who.x, who.y - 20, '-1 ♥', '#ff8899');
    this.fx.burst(who.x, who.y, 0xff6644, 10);
    const vg = this.add.rectangle(
      this.scale.width / 2, this.scale.height / 2,
      this.scale.width, this.scale.height, 0xff3344, 0
    ).setStrokeStyle(10, 0xff3344, 0.6).setDepth(35);
    this.tweens.add({ targets: vg, alpha: { from: 0.85, to: 0 }, duration: 380, onComplete: () => vg.destroy() });
    if (this.lives <= 0) {
      this.gameOver(false);
    } else {
      who.setPosition(this.offX + CONFIG.playerSpawn.x + (this.players.indexOf(who) === 1 ? 32 : 0), this.offY + CONFIG.playerSpawn.y);
      this.playerShields[this.players.indexOf(who)] = CONFIG.playerShieldAtBirth;
      if (Math.random() < CONFIG.tauntChance) {
        this.tryEmote(EMOTE.taunt, '#ff8899');
      }
    }
  }

  private eagleDestroyed(): void {
    if (this.ended) return;
    this.ended = true;
    const ex = this.offX + CONFIG.eagleCenter.x;
    const ey = this.offY + CONFIG.eagleCenter.y;
    for (let r = 0; r < this.tiles.length; r++) {
      for (let c = 0; c < this.tiles[r].length; c++) {
        if (this.tiles[r][c] === TileType.EAGLE) this.tiles[r][c] = TileType.EMPTY;
      }
    }
    this.drawGroundTiles();
    if (!CONFIG.reducedMotion) this.cameras.main.shake(CONFIG.eagleShake.dur, CONFIG.eagleShake.int);
    this.eagleImg?.setTintFill(0x2a2a2a);
    this.fx.flash(ex, ey, 16);
    this.fx.burst(ex, ey, 0xff8844, 16);
    this.fx.burst(ex, ey, PALETTE.neonCyan, 12);
    this.audio.play('baseDown');
    this.haptics.fire([60, 40, 60]);
    this.fx.popText(ex, ey - 30, '基地被毁!', '#ff5555');
    this.tryEmote(EMOTE.eagleFall, '#ff9dc0', true);
    this.time.delayedCall(1000, () => this.gameOver(false));
  }

    // D2: 本地排行榜——localStorage top10,返回本局名次(0=未上榜)
    private pushBoard(): number {
      let board: { s: number; t: number }[] = [];
      try { board = JSON.parse(localStorage.getItem('tankforge.board') || '[]'); } catch { board = []; }
      const entry = { s: this.score, t: Date.now() };
      board.push(entry);
      board.sort((a, b) => b.s - a.s || b.t - a.t);
      const rank = board.indexOf(entry) + 1;
      board = board.slice(0, 10);
      try { localStorage.setItem('tankforge.board', JSON.stringify(board)); } catch { }
      return rank <= 10 ? rank : 0;
    }
  private settleScore(): boolean {
    const prev = loadBest();
    const isRecord = this.score > prev;
    if (isRecord) saveBest(this.score);
    this.bestScore = Math.max(prev, this.score);
    return isRecord;
  }

  private gameOver(win: boolean): void {
    this.ended = true;
    const isLast = this.levelNo >= LEVELS.length - 1;
    // C2.3: 导演报告面板——难度曲线+命中率(DDA 可视化,左上侧位避开结算 UI)
    const acc = this.totalShots > 0 ? Math.round((this.totalHits / this.totalShots) * 100) : -1;
    const accText = acc >= 0 ? `命中率 ${acc}%` : '命中率 --';
    this.add.text(14, 40, `导演报告 · ${accText}`, {
      fontSize: '15px', color: '#7dffda'
    }).setOrigin(0, 0.5).setDepth(31);
    const gg = this.add.graphics().setDepth(31);
    const gx = 14, gy = 52, gw = 196, gh = 44;
    gg.lineStyle(1, 0x00f0ff, 0.25);
    gg.strokeRect(gx, gy, gw, gh);
    gg.lineStyle(1, 0x00f0ff, 0.12);
    gg.lineBetween(gx, gy + gh / 2, gx + gw, gy + gh / 2);
    if (this.diffHistory.length >= 2) {
      const n = this.diffHistory.length - 1;
      gg.lineStyle(2, 0xffc832, 0.9);
      gg.beginPath();
      for (let i = 0; i < this.diffHistory.length; i++) {
        const px = gx + (gw * i) / n;
        const py = gy + gh - ((this.diffHistory[i] - CONFIG.difficultyMin) / (CONFIG.difficultyMax - CONFIG.difficultyMin)) * gh;
        if (i === 0) gg.moveTo(px, py); else gg.lineTo(px, py);
      }
      gg.strokePath();
    }

    if (win && isLast) {
      const isRecord = this.settleScore();
      const rank = this.pushBoard();
      const cx = this.scale.width / 2;
      const cy = this.scale.height / 2;
      const t1 = this.add.text(cx, cy - 64, 'ALL CLEAR!', {
        fontSize: '52px', color: '#66ff66', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(30);
      this.add.text(cx, cy, `最终得分 ${this.score}`, {
        fontSize: '28px', color: '#e8e8e8'
      }).setOrigin(0.5).setDepth(30);
      this.add.text(cx, cy + 40,
        isRecord ? '★ 新纪录! ★' : `历史最高 ${this.bestScore}`, {
        fontSize: '22px', color: isRecord ? '#ffc832' : '#888899'
      }).setOrigin(0.5).setDepth(30);
      if (rank > 0) this.add.text(cx, cy + 72, '🏆 本局排行 #' + rank, { fontSize: '20px', color: '#7dffda' }).setOrigin(0.5).setDepth(30);
      this.tweens.add({ targets: t1, scale: { from: 0.7, to: 1.15 }, duration: 450, yoyo: true, repeat: -1 });
      this.time.delayedCall(4500, () => this.scene.start('Game', { level: 0, score: 0, lives: 3 }));
    } else {
      const isRecord = win ? false : this.settleScore();
      const rank = win ? 0 : this.pushBoard();
      const msg = win ? 'STAGE CLEAR!' : 'GAME OVER';
      const t = this.add.text(this.scale.width / 2, this.scale.height / 2, msg, {
        fontSize: '48px', color: win ? '#66ff66' : '#ff5555', fontStyle: 'bold'
      }).setOrigin(0.5).setDepth(30);
      this.tweens.add({ targets: t, scale: { from: 0.6, to: 1.1 }, duration: 400, yoyo: true, repeat: -1 });
      if (!win) {
        this.add.text(this.scale.width / 2, this.scale.height / 2 + 44,
          isRecord ? `得分 ${this.score} · ★ 新纪录! ★` : `得分 ${this.score} · 历史最高 ${this.bestScore}`, {
          fontSize: '20px', color: isRecord ? '#ffc832' : '#9fe8ff'
        }).setOrigin(0.5).setDepth(30);
        if (rank > 0) this.add.text(this.scale.width / 2, this.scale.height / 2 + 72, '🏆 本局排行 #' + rank, { fontSize: '18px', color: '#7dffda' }).setOrigin(0.5).setDepth(30);
      }
      this.time.delayedCall(3000, () => {
        if (!win) {
          this.scene.start('Game', { level: 0, score: 0, lives: 3 });
        } else {
          this.scene.start('Game', {
            level: this.levelNo + 1,
            score: this.score,
            lives: this.lives
          });
        }
      });
    }
  }

  // C4.2: 手柄方向映射——左摇杆(轴0/1,阈值0.5)+十字键(标准mapping 12/13/14/15)
  private padDir(): Dir | null {
    const gp = this.input.gamepad?.getPad(0);
    if (!gp) return null;
    const ax = gp.axes[0]?.getValue() ?? 0;
    const ay = gp.axes[1]?.getValue() ?? 0;
    if (ay < -0.5) return Dir.UP;
    if (ay > 0.5) return Dir.DOWN;
    if (ax < -0.5) return Dir.LEFT;
    if (ax > 0.5) return Dir.RIGHT;
    if (gp.buttons[14]?.pressed) return Dir.LEFT;
    if (gp.buttons[15]?.pressed) return Dir.RIGHT;
    if (gp.buttons[12]?.pressed) return Dir.UP;
    if (gp.buttons[13]?.pressed) return Dir.DOWN;
    return null;
  }
  private fire(who: Tank): void {
    this.audio.play('fire');
    this.haptics.fire(10);
    if (this.playerBullets.some(b => b.getData('who') === who)) return;
    const m = who.muzzle();
    const b = new Bullet(this, m.x, m.y, who.currentDir, 'player');
    b.setData('who', who);
    this.playerBullets.push(b);
    this.director.shots++;
    this.totalShots++;
    this.recoil(who);
    this.fx.flash(m.x, m.y, 4);
  }

  update(_time: number, delta: number): void {
    if (this.ended) return;
    if (this.freeze > 0) {
      this.freeze -= delta;
      return;
    }
    const dt = delta / 1000;
    this.playerShields = this.playerShields.map(s => Math.max(0, s - dt));
    this.emoteCd = Math.max(0, this.emoteCd - dt);

    // B4:头顶状态条(护盾青/冻结蓝,宽度=剩余比例)
    this.players.forEach((p, i) => {
      const sh = this.playerShields[i];
      if (sh > 0) {
        this.shieldBars[i].setVisible(true)
          .setPosition(p.x, p.y - 22)
          .setScale(sh / CONFIG.shieldDuration, 1);
      } else {
        this.shieldBars[i].setVisible(false);
      }
    });
    if (this.freezeTimer > 0) {
      this.freezeBar.setVisible(true)
        .setPosition(this.players[0].x, this.players[0].y - 18)
        .setScale(this.freezeTimer / CONFIG.freezeDuration, 1);
    } else {
      this.freezeBar.setVisible(false);
    }

    const k = this.cursors;
    if (this.twoPlayers) {
      let d1: Dir | null = null;
      if (this.wasd['W'].isDown) d1 = Dir.UP;
      else if (this.wasd['S'].isDown) d1 = Dir.DOWN;
      else if (this.wasd['A'].isDown) d1 = Dir.LEFT;
      else if (this.wasd['D'].isDown) d1 = Dir.RIGHT;
      this.players[0].drive(d1, dt, (nx, ny) => this.canPass(nx, ny));
      let d2: Dir | null = null;
      if (k.up.isDown) d2 = Dir.UP;
      else if (k.down.isDown) d2 = Dir.DOWN;
      else if (k.left.isDown) d2 = Dir.LEFT;
      else if (k.right.isDown) d2 = Dir.RIGHT;
      this.players[1].drive(d2, dt, (nx, ny) => this.canPass(nx, ny));
    } else {
      const padDir = this.padDir();
      let dir: Dir | null = null;
      if (k.up.isDown || this.wasd['W'].isDown || this.touch.isDown('U') || padDir === Dir.UP) dir = Dir.UP;
      else if (k.down.isDown || this.wasd['S'].isDown || this.touch.isDown('D') || padDir === Dir.DOWN) dir = Dir.DOWN;
      else if (k.left.isDown || this.wasd['A'].isDown || this.touch.isDown('L') || padDir === Dir.LEFT) dir = Dir.LEFT;
      else if (k.right.isDown || this.wasd['D'].isDown || this.touch.isDown('R') || padDir === Dir.RIGHT) dir = Dir.RIGHT;
      this.players[0].drive(dir, dt, (nx, ny) => this.canPass(nx, ny));
    }

    if (Math.random() < CONFIG.dustChance) {
      const dust = this.add.rectangle(
        this.players[0].x + Phaser.Math.Between(-6, 6),
        this.players[0].y + Phaser.Math.Between(-6, 6),
        3, 3, 0x3a5a55
      ).setDepth(4).setAlpha(0.5);
      this.tweens.add({ targets: dust, alpha: 0, duration: 300, onComplete: () => dust.destroy() });
    }

    this.director.assessTimer -= dt;
    if (this.director.assessTimer <= 0) {
      this.director.assessTimer = CONFIG.directorPeriodSec;
      this.assessDirector();
    }

    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      if (this.freezeTimer <= 0) {
        for (const e of this.enemies) e.setAlpha(1);
      }
    } else {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && this.enemies.length < this.maxEnemies()) {
        this.spawnTimer = CONFIG.spawnIntervalBase / this.director.difficulty;
        this.spawnEnemy();
      }
      for (const e of this.enemies) {
        const want = e.decide(dt, e.lastMoved);
        const px = e.x, py = e.y;
        e.drive(e.isShielded ? null : (want ?? e.currentDir), dt,
          (nx, ny) => this.enemyCanPass(nx, ny));
        e.lastMoved = Math.abs(e.x - px) + Math.abs(e.y - py) > 0.1;
        if (e.getData('kind') === 'rusher' && e.lastMoved && Math.random() < 0.35) {
          this.fx.trail(e.x, e.y, 0xff8a3c);
        }
      }
    }

    if (Phaser.Input.Keyboard.JustDown(this.muteKey)) { const m = this.audio.toggleMute(); saveMuted(m); this.haptics.toggleMute(); this.fx.popText(this.players[0].x, this.players[0].y - 34, m ? '🔇 已静音' : '🔊 音效开', '#9fe8ff'); }
    if (this.twoPlayers) {
      if (Phaser.Input.Keyboard.JustDown(this.fireKey)) this.fire(this.players[0]);
      if (Phaser.Input.Keyboard.JustDown(this.enterKey)) this.fire(this.players[1]);
    } else {
      if (Phaser.Input.Keyboard.JustDown(this.fireKey) || this.touch.isFiring() || this.input.gamepad?.getPad(0)?.buttons[0]?.pressed === true) this.fire(this.players[0]);
    }

    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const pb = this.playerBullets[i];
      const front = pb.step(dt);
      if (Math.random() < CONFIG.trailChance) this.fx.trail(pb.x, pb.y, PALETTE.neonCyan);
      const hit = this.probeTile(front.x, front.y);
      if (hit.out) {
        this.fx.flash(front.x, front.y);
        pb.destroy(); this.playerBullets.splice(i, 1);
      } else if (hit.tile === TileType.BRICK) {
        this.tiles[hit.r][hit.c] = TileType.EMPTY;
        this.drawGroundTiles();
        this.audio.play('hit');
        this.fx.burst(front.x, front.y, 0xff5a3c);
        this.cameras.main.shake(CONFIG.shakeBrick.dur, CONFIG.shakeBrick.int);
        pb.destroy(); this.playerBullets.splice(i, 1);
      } else if (hit.tile === TileType.STEEL) {
        this.fx.flash(front.x, front.y);
        pb.destroy(); this.playerBullets.splice(i, 1);
      } else if (hit.tile === TileType.EAGLE) {
        this.eagleDestroyed();
        pb.destroy(); this.playerBullets.splice(i, 1);
      } else if (hit.tile === TileType.WATER) {
        // 子弹飞越水面(显式穿透)
      } else {
        for (const e of [...this.enemies]) {
          if (!e.isShielded && this.hitTank(pb, e)) {
            this.killEnemy(e);
            pb.destroy(); this.playerBullets.splice(i, 1);
            break;
          }
        }
      }
    }

    for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
      const b = this.enemyBullets[i];
      const front = b.step(dt);
      if (Math.random() < CONFIG.trailChance) this.fx.trail(b.x, b.y, 0xff4fa8);
      const hit = this.probeTile(front.x, front.y);
      if (hit.out) {
        this.fx.flash(front.x, front.y);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.BRICK) {
        this.tiles[hit.r][hit.c] = TileType.EMPTY;
        this.drawGroundTiles();
        this.audio.play('hit');
        this.fx.burst(front.x, front.y, 0xff5a3c);
        if (!CONFIG.reducedMotion) this.cameras.main.shake(CONFIG.shakeBrick.dur, CONFIG.shakeBrick.int);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.STEEL) {
        this.fx.flash(front.x, front.y);
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.EAGLE) {
        this.eagleDestroyed();
        b.destroy(); this.enemyBullets.splice(i, 1);
      } else if (hit.tile === TileType.WATER) {
        // 子弹飞越水面(显式穿透)
      } else {
        for (const p of this.players) {
          if (this.playerShields[this.players.indexOf(p)] <= 0 && this.hitTank(b, p)) {
            this.hitPlayer(p);
            b.destroy(); this.enemyBullets.splice(i, 1);
            break;
          }
        }
      }
    }

    for (let i = this.playerBullets.length - 1; i >= 0; i--) {
      const pb = this.playerBullets[i];
      for (let j = this.enemyBullets.length - 1; j >= 0; j--) {
        const eb = this.enemyBullets[j];
        if (Math.abs(eb.x - pb.x) < CONFIG.interceptRadius &&
            Math.abs(eb.y - pb.y) < CONFIG.interceptRadius) {
          this.fx.flash(eb.x, eb.y, 9);
          eb.destroy(); this.enemyBullets.splice(j, 1);
          pb.destroy(); this.playerBullets.splice(i, 1);
          break;
        }
      }
    }

    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      const who = this.players.find(pl => Math.hypot(p.x - pl.x, p.y - pl.y) < CONFIG.pickupRadius);
      if (who) {
        this.applyPower(p.kind, who);
        this.tweens.add({
          targets: p, x: who.x, y: who.y, scale: 0.25, alpha: 0,
          duration: 180, onComplete: () => p.destroy()
        });
        this.powerUps.splice(i, 1);
      }
    }

    const remain = CONFIG.comboWindowMs - (this.time.now - this.lastKillAt);
    if (this.combo > 1 && remain > 0) {
      this.comboBar.setVisible(true).setScale(remain / CONFIG.comboWindowMs, 1);
    } else {
      this.comboBar.setVisible(false);
    }

    this.hudText.setText(
      `分数 ${this.score} · 最高 ${this.bestScore}\n场上 ${this.enemies.length} · 生命 ${'♥'.repeat(Math.max(0, this.lives))}`
    );
  }
}


