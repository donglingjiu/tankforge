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
  private slideAxis: 'x' | 'y' | null = null; // D6贴墙滑行轴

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
    if (dir === null) { this.slideAxis = null; return; }
    const CELL = TILE_SIZE * 2; // 32px全格=坦克边长
    const step = this.speed * dt;

    if (dir !== this.facing) {
      this.facing = dir;
      this.setRotation(Phaser.Math.DegToRad(dir));
      // 全格吸附(安全才应用): 30px碰撞盒恰好覆盖本全格
      if (dir === Dir.UP || dir === Dir.DOWN) {
        const sx = Math.round(this.x / CELL) * CELL;
        if (canPass(sx, this.y)) this.x = sx;
      } else {
        const sy = Math.round(this.y / CELL) * CELL;
        if (canPass(this.x, sy)) this.y = sy;
      }
      // 转向当帧试走:被挡则进入贴墙滑行模式(D6)
      const r0 = Phaser.Math.DegToRad(dir);
      this.slideAxis = canPass(this.x + Math.sin(r0) * step, this.y - Math.cos(r0) * step)
        ? null
        : (dir === Dir.UP || dir === Dir.DOWN ? 'x' : 'y');
    }

    const rad = Phaser.Math.DegToRad(this.facing);
    const nx = this.x + Math.sin(rad) * step;
    const ny = this.y - Math.cos(rad) * step;
    if (canPass(nx, ny)) {
      this.x = nx; this.y = ny;
      this.slideAxis = null;
      return;
    }

    // D6 贴墙滑行:沿旧移动轴微推对齐通道入口(原版Battle City手感)
    if (this.slideAxis) {
      const r1 = Phaser.Math.DegToRad(this.facing);
      const leadOK = (mx: number, my: number) =>
        canPass(mx + Math.sin(r1) * step, my - Math.cos(r1) * step);
      let moved = false;
      if (this.slideAxis === 'x') {
        if (canPass(this.x + step, this.y) && leadOK(this.x + step, this.y)) { this.x += step; moved = true; }
        else if (canPass(this.x - step, this.y) && leadOK(this.x - step, this.y)) { this.x -= step; moved = true; }
        else if (canPass(this.x + step, this.y)) { this.x += step; moved = true; }
        else if (canPass(this.x - step, this.y)) { this.x -= step; moved = true; }
      } else {
        if (canPass(this.x, this.y + step) && leadOK(this.x, this.y + step)) { this.y += step; moved = true; }
        else if (canPass(this.x, this.y - step) && leadOK(this.x, this.y - step)) { this.y -= step; moved = true; }
        else if (canPass(this.x, this.y + step)) { this.y += step; moved = true; }
        else if (canPass(this.x, this.y - step)) { this.y -= step; moved = true; }
      }
      if (moved) {
        // 滑行一步后立即重试新方向(当帧拐弯)
        const mx = this.x + Math.sin(r1) * step;
        const my = this.y - Math.cos(r1) * step;
        if (canPass(mx, my)) { this.x = mx; this.y = my; this.slideAxis = null; }
      } else {
        this.slideAxis = null; // 两侧皆死路,放弃滑行
      }
    }
  }
}
