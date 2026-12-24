import Phaser from 'phaser';
import { Dir } from './Tank';

export type BulletOwner = 'player' | 'enemy';

export class Bullet extends Phaser.GameObjects.Rectangle {
  private readonly speed = 300;        // 像素/秒
  private readonly dir: Dir;
  readonly owner: BulletOwner;

  constructor(scene: Phaser.Scene, x: number, y: number, dir: Dir, owner: BulletOwner) {
    super(scene, x, y, 8, 6, owner === 'player' ? 0xe8e8e8 : 0xd8b0a8);
    scene.add.existing(this);
    this.dir = dir;
    this.owner = owner;
    this.setDepth(6);
    this.setRotation(Phaser.Math.DegToRad(dir));
  }

  // 前进一步,返回前缘点(判定用)
  step(dt: number): { x: number; y: number } {
    const rad = Phaser.Math.DegToRad(this.dir);
    this.x += Math.sin(rad) * this.speed * dt;
    this.y += -Math.cos(rad) * this.speed * dt;
    return { x: this.x + Math.sin(rad) * 5, y: this.y - Math.cos(rad) * 5 };
  }
}
