import Phaser from 'phaser';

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

  // 每帧由场景调用;canPass 为地形碰撞查询回调
  drive(dir: Dir | null, dt: number, canPass: (nx: number, ny: number) => boolean): void {
    if (dir === null) return;

    if (dir !== this.facing) {                      // 转向:换角度 + 垂直轴吸附半格中心(原版手感)
      this.facing = dir;
      this.setRotation(Phaser.Math.DegToRad(dir));
      const HALF = TILE_SIZE;
      if (dir === Dir.UP || dir === Dir.DOWN) {
        this.x = Math.floor(this.x / HALF) * HALF + HALF / 2;
      } else {
        this.y = Math.floor(this.y / HALF) * HALF + HALF / 2;
      }
    }

    const step = this.speed * dt;                   // 方向三角函数:0°上 90°右 180°下 270°左
    const rad = Phaser.Math.DegToRad(this.facing);
    const nx = this.x + Math.sin(rad) * step;
    const ny = this.y - Math.cos(rad) * step;
    if (canPass(nx, ny)) {
      this.x = nx;
      this.y = ny;
    }
  }
}
