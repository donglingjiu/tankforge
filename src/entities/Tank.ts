import Phaser from 'phaser';
import { TILE_SIZE } from '../utils/tilemap';

export enum Dir {
  UP = 0,
  RIGHT = 90,
  DOWN = 180,
  LEFT = 270
}

export class Tank extends Phaser.GameObjects.Sprite {
  readonly speed = 90;                 // 像素/秒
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

  // 炮口位置:车体前缘 16px
  muzzle(): { x: number; y: number } {
    const rad = Phaser.Math.DegToRad(this.facing);
    return { x: this.x + Math.sin(rad) * 16, y: this.y - Math.cos(rad) * 16 };
  }

  drive(dir: Dir | null, dt: number, canPass: (nx: number, ny: number) => boolean): void {
    if (dir === null) return;

    if (dir !== this.facing) {         // 转向:换角度 + 垂直轴吸附半格中心(原版手感)
      this.facing = dir;
      this.setRotation(Phaser.Math.DegToRad(dir));
      const HALF = TILE_SIZE;
      if (dir === Dir.UP || dir === Dir.DOWN) {
        this.x = Math.floor(this.x / HALF) * HALF + HALF / 2;
      } else {
        this.y = Math.floor(this.y / HALF) * HALF + HALF / 2;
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
