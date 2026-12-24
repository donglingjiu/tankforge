import Phaser from 'phaser';

// B3:暂停覆盖层——独立场景接管输入(被暂停场景的键盘监听会失效)
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    this.add.rectangle(cx, cy, this.scale.width, this.scale.height, 0x000000, 0.72);
    this.add.text(cx, cy - 40, '已暂停', {
      fontSize: '36px', color: '#00f0ff', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(cx, cy + 10, '按 ESC 继续 · 按 R 放弃本局从头再来', {
      fontSize: '18px', color: '#9fe8ff'
    }).setOrigin(0.5);

    this.input.keyboard!.on('keydown-ESC', () => {
      this.scene.stop();
      this.scene.resume('Game');
    });
    this.input.keyboard!.on('keydown-R', () => {
      this.scene.stop('Game');
      this.scene.start('Game', { level: 0, score: 0, lives: 3 });
    });
  }
}
