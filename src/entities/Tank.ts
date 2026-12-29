import Phaser from 'phaser';
import { TILE_SIZE } from '../utils/tilemap';

export enum Dir {
  UP = 0,
  RIGHT = 90,
  DOWN = 180,
  LEFT = 270
}

export class Tank extends Phaser.GameObjects.Sprite {
  speed = 90;                          // M2-C:可写,三型敌人速度不同
  private facing: Dir = Dir.UP;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    this.setDepth(5);
    this.setRotation(Phaser.Math.DegToRad(this.facing));
  }

  get currentDir(): Dir {
    return this.facing;
  }

  muzzle(): { x: number; y: number } {
    const rad = Phaser.Math.DegToRad(this.facing);
    return { x: this.x + Math.sin(rad) * 16, y: this.y - Math.cos(rad) * 16 };
  }

  drive(dir: Dir | null, dt: number, canPass: (nx: number, ny: number) => boolean): void {
    if (dir === null) return;

    if (dir !== this.facing) {
      this.facing = dir;
      this.setRotation(Phaser.Math.DegToRad(dir));
      const CELL = TILE_SIZE * 2;                     // 32px全格=坦克边长
      if (dir === Dir.UP || dir === Dir.DOWN) {
        const sx = Math.round(this.x / CELL) * CELL;  // 最近全格中心(旧半格吸附令30px碰撞盒斜跨1.5全格而卡墙)
        if (canPass(sx, this.y)) { this.x = sx; }     // 吸附安全才应用,否则原地转向不卡死
      } else {
        const sy = Math.round(this.y / CELL) * CELL;
        if (canPass(this.x, sy)) { this.y = sy; }
      }
    }

    const step = this.speed * dt;
    const rad = Phaser.Math.DegToRad(this.facing);
    const nx = this.x + Math.sin(rad) * step;
    const ny = this.y - Math.cos(rad) * step;
    if (canPass(nx, ny)) {
      this.x = nx;
      this.y = ny;
    }
  }
}
