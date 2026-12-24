import Phaser from 'phaser';
import { Tank, Dir } from './Tank';

export type EnemyType = 'patrol' | 'rusher' | 'sniper';

// M2-C 三型:巡逻(品红,随机游走) / 突击(橙,快+偏下冲基地) / 狙击(紫,慢+高频开火横向走位)
export class EnemyTank extends Tank {
  lastMoved = false;
  readonly type: EnemyType;
  private thinkTimer = 1.0;
  private stuckCount = 0;
  private fireTimer = 2.0;
  private shield = 1.2;
  onFireRequest?: (e: EnemyTank) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, type: EnemyType = 'patrol') {
    const tex = type === 'rusher' ? 'tankRush' : type === 'sniper' ? 'tankSniper' : 'tankEnemy';
    super(scene, x, y, tex);
    this.type = type;
    this.speed = type === 'rusher' ? 115 : type === 'sniper' ? 75 : 90;
    this.fireTimer = type === 'sniper' ? 1.2 : 2.0;
  }

  get isShielded(): boolean {
    return this.shield > 0;
  }

  decide(dt: number, moved: boolean): Dir | null {
    this.shield = Math.max(0, this.shield - dt);
    if (this.isShielded) {
      this.setAlpha(0.35 + 0.65 * Math.abs(Math.sin(this.scene.time.now / 80)));
      return null;
    }
    this.setAlpha(1);

    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.fireTimer = this.type === 'sniper' ? 1.0 + Math.random() : 1.5 + Math.random() * 2;
      const prob = this.type === 'sniper' ? 0.75 : 0.6;
      if (Math.random() < prob && this.onFireRequest) this.onFireRequest(this);
    }

    this.thinkTimer -= dt;
    this.stuckCount = moved ? 0 : this.stuckCount + 1;
    if (this.thinkTimer <= 0 || this.stuckCount > 25) {
      this.thinkTimer = 1.0 + Math.random() * 1.5;
      this.stuckCount = 0;
      const r = Math.random();
      if (this.type === 'rusher') {
        return r < 0.6 ? Dir.DOWN : r < 0.8 ? Dir.LEFT : Dir.RIGHT;
      }
      if (this.type === 'sniper') {
        return r < 0.4 ? Dir.LEFT : r < 0.8 ? Dir.RIGHT : Dir.UP;
      }
      return r < 0.35 ? Dir.DOWN : r < 0.60 ? Dir.LEFT : r < 0.85 ? Dir.RIGHT : Dir.UP;
    }
    return null;
  }
}
