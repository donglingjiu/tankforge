import Phaser from 'phaser';
import { LEVELS } from '../data/levels';
import { loadBest } from '../utils/storage';

// B3:Title 门面——LOGO/开始/选关/最高分/操作说明
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const cx = this.scale.width / 2;

    const bg = this.add.graphics();
    bg.fillStyle(0x070710, 1);
    bg.fillRect(0, 0, this.scale.width, this.scale.height);
    for (let i = 0; i < 60; i++) {
      bg.fillStyle(0xffffff, Phaser.Math.FloatBetween(0.10, 0.40));
      bg.fillCircle(
        Phaser.Math.Between(8, this.scale.width - 8),
        Phaser.Math.Between(8, this.scale.height - 8), 1
      );
    }
    const fr = this.add.graphics();
    fr.lineStyle(2, 0x00f0ff, 0.9);
    fr.strokeRect(24, 24, this.scale.width - 48, this.scale.height - 48);

    const logo = this.add.text(cx, 110, 'TANKFORGE', {
      fontSize: '60px', color: '#00f0ff', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.tweens.add({
      targets: logo, scale: { from: 1, to: 1.06 }, duration: 900, yoyo: true, repeat: -1
    });
    this.add.text(cx, 160, '霓虹坦克 · 基地保卫战', {
      fontSize: '18px', color: '#ff4fa8'
    }).setOrigin(0.5);

    const best = loadBest();
    this.add.text(cx, 208, best > 0 ? `历史最高 ${best}` : '尚无纪录 · 期待您开创', {
      fontSize: '20px', color: best > 0 ? '#ffc832' : '#5a8a9a'
    }).setOrigin(0.5);

    const start = this.add.text(cx, 272, '▶ 开始游戏（从 STAGE 1）', {
      fontSize: '24px', color: '#e8e8e8'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    start.on('pointerover', () => start.setColor('#7dffda'));
    start.on('pointerout', () => start.setColor('#e8e8e8'));
    start.on('pointerdown', () => this.scene.start('Game', { level: 0, score: 0, lives: 3 }));

    LEVELS.forEach((_, i) => {
      const btn = this.add.text(cx - 160 + i * 80, 336, `S${i + 1}`, {
        fontSize: '22px', color: '#9fe8ff', backgroundColor: '#0a0a14',
        padding: { x: 10, y: 6 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setColor('#ffc832'));
      btn.on('pointerout', () => btn.setColor('#9fe8ff'));
      btn.on('pointerdown', () => this.scene.start('Game', { level: i, score: 0, lives: 3 }));
    });
    this.add.text(cx, 374, '—— 选关练习 ——', {
      fontSize: '14px', color: '#5a8a9a'
    }).setOrigin(0.5);

    this.add.text(cx, 420, '方向键/WASD 机动 · SPACE 开炮 · ESC 暂停', {
      fontSize: '16px', color: '#9fe8ff'
    }).setOrigin(0.5);
    this.add.text(cx, 448, '金色基地被毁即败 · 敌人也会有情绪', {
      fontSize: '14px', color: '#5a8a9a'
    }).setOrigin(0.5);
  }
}
