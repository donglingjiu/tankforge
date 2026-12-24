import Phaser from 'phaser';

// B3:点火片头——1.8s 后交给 Title 门面(M1 时代标语退役)
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const { width, height } = this.scale;
    const title = this.add.text(width / 2, height / 2 - 40, 'TankForge', {
      fontSize: '64px', color: '#00d9ff', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 20, '霓虹坦克 · 基地保卫战', {
      fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5);
    this.add.text(width / 2, height / 2 + 60,
      'Powered by Phaser ' + Phaser.VERSION + ' · 正在点火...', {
      fontSize: '16px', color: '#888888'
    }).setOrigin(0.5);
    this.tweens.add({
      targets: title, alpha: { from: 1, to: 0.4 }, duration: 800, yoyo: true, repeat: -1
    });
    this.time.delayedCall(1800, () => this.scene.start('Title'));
  }
}
