import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const { width, height } = this.scale;

    const title = this.add.text(width / 2, height / 2 - 40, 'TankForge', {
      fontSize: '64px', color: '#00d9ff', fontStyle: 'bold'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 20, '坦克工坊 · M1 地形系统', {
      fontSize: '24px', color: '#ffffff'
    }).setOrigin(0.5);

    this.add.text(width / 2, height / 2 + 60, 'Powered by Phaser ' + Phaser.VERSION + ' · 即将进入战场...', {
      fontSize: '16px', color: '#888888'
    }).setOrigin(0.5);

    this.tweens.add({
      targets: title,
      alpha: { from: 1, to: 0.4 },
      duration: 800, yoyo: true, repeat: -1
    });

    this.time.delayedCall(2500, () => this.scene.start('Game'));
  }
}
