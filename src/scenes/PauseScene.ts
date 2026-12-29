import Phaser from 'phaser';

// B4:暂停枢纽——键盘三键 + 鼠标三按钮(对标 Tanki 暂停菜单)
export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(): void {
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    this.add.rectangle(cx, cy, this.scale.width, this.scale.height, 0x000000, 0.72);
    this.add.text(cx, cy - 80, '已暂停', {
      fontSize: '36px', color: '#00f0ff', fontStyle: 'bold'
    }).setOrigin(0.5);
    // D6: 状态提示——一眼知道为什么暂停、怎么继续
    const hint = this.add.text(cx, cy - 36, '战斗挂起中 · 点按钮或按括号键继续', {
      fontSize: '15px', color: '#9fe8ff'
    }).setOrigin(0.5).setAlpha(0.85);
    this.tweens.add({ targets: hint, alpha: { from: 0.85, to: 0.4 }, duration: 900, yoyo: true, repeat: -1 });

    const opts = [
      { t: '▶  继续作战（ESC）', act: () => { this.scene.stop(); this.scene.resume('Game'); } },
      { t: '⟲  放弃本局,从头再来（R）', act: () => { this.scene.stop('Game'); this.scene.start('Game', { level: 0, score: 0, lives: 3 }); } },
      { t: '⌂  回主菜单（Q）', act: () => { this.scene.stop('Game'); this.scene.start('Title'); } }
    ];
    opts.forEach((o, i) => {
      const b = this.add.text(cx, cy - 10 + i * 52, o.t, {
        fontSize: '20px', color: '#9fe8ff', backgroundColor: '#0a0a14',
        padding: { x: 16, y: 8 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      b.on('pointerover', () => b.setColor('#ffc832'));
      b.on('pointerout', () => b.setColor('#9fe8ff'));
      b.on('pointerdown', o.act);
    });

    this.input.keyboard!.on('keydown-ESC', () => {
      this.scene.stop();
      this.scene.resume('Game');
    });
    this.input.keyboard!.on('keydown-R', () => {
      this.scene.stop('Game');
      this.scene.start('Game', { level: 0, score: 0, lives: 3 });
    });
    this.input.keyboard!.on('keydown-Q', () => {
      this.scene.stop('Game');
      this.scene.start('Title');
    });
  }
}
