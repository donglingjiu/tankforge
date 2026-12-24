import Phaser from 'phaser';
import { Tank, Dir } from './Tank';

// M1-D 简单 AI:定时随机换向 + 撞墙强制转向 + 概率开火 + 出生保护
export class EnemyTank extends Tank {
  lastMoved = false;
  private thinkTimer = 1.0;
  private stuckCount = 0;
  private fireTimer = 2.0;
  private shield = 1.2;
  onFireRequest?: (e: EnemyTank) => void;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'tankEnemy');       // M2-B:专用品红纹理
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
      this.fireTimer = 1.5 + Math.random() * 2;
      if (Math.random() < 0.6 && this.onFireRequest) this.onFireRequest(this);
    }

    this.thinkTimer -= dt;
    this.stuckCount = moved ? 0 : this.stuckCount + 1;
    if (this.thinkTimer <= 0 || this.stuckCount > 25) {
      this.thinkTimer = 1.0 + Math.random() * 1.5;
      this.stuckCount = 0;
      const r = Math.random();
      return r < 0.35 ? Dir.DOWN : r < 0.60 ? Dir.LEFT : r < 0.85 ? Dir.RIGHT : Dir.UP;
    }
    return null;
  }
}
