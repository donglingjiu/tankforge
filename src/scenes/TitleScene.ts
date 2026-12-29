import Phaser from 'phaser';
import { LEVELS } from '../data/levels';
import { loadBest } from '../utils/storage';
import { CrtOverlay } from '../fx/CrtOverlay';

// B4:门面升级——辉光LOGO/敌人图鉴/紧凑重排
export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
  new CrtOverlay(this);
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

    const logo = this.add.text(cx, 100, 'TANKFORGE', {
      fontSize: '58px', color: '#00f0ff', fontStyle: 'bold'
    }).setOrigin(0.5);
    logo.setShadow(0, 0, '#00f0ff', 18, true, true);   // 霓虹辉光
    this.tweens.add({
      targets: logo, scale: { from: 1, to: 1.05 }, duration: 900, yoyo: true, repeat: -1
    });
    // C3.2: 坦克驶入编排
    const hero = this.add.image(cx - 400, 100, 'tank').setScale(1.6);
    this.tweens.add({ targets: hero, x: cx - 210, duration: 900, ease: 'Back.easeOut' });
    this.add.text(cx, 148, '霓虹坦克 · 基地保卫战', {
      fontSize: '18px', color: '#ff4fa8'
    }).setOrigin(0.5);

    const best = loadBest();
    this.add.text(cx, 190, best > 0 ? `历史最高 ${best}` : '尚无纪录 · 期待您开创', {
      fontSize: '20px', color: best > 0 ? '#ffc832' : '#5a8a9a'
    }).setOrigin(0.5);

    const start = this.add.text(cx, 240, '▶ 开始游戏（从 STAGE 1）', {
      fontSize: '24px', color: '#e8e8e8'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    start.on('pointerover', () => start.setColor('#7dffda'));
    start.on('pointerout', () => start.setColor('#e8e8e8'));
    start.on('pointerdown', () => this.scene.start('Game', { level: 0, score: 0, lives: 3 }));
    const duo = this.add.text(cx, 274, '👥 双人模式', {
      fontSize: '20px', color: '#e8e8e8'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    duo.on('pointerover', () => duo.setColor('#7dffda'));
    duo.on('pointerout', () => duo.setColor('#e8e8e8'));
    duo.on('pointerdown', () => this.scene.start('Game', { level: 0, score: 0, lives: 3, twoPlayers: true }));
    const ed = this.add.text(cx, 436, '🛠 关卡编辑器', {
      fontSize: '20px', color: '#e8e8e8'
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    ed.on('pointerover', () => ed.setColor('#ffc832'));
    ed.on('pointerout', () => ed.setColor('#e8e8e8'));
    ed.on('pointerdown', () => this.scene.start('Editor'));
    this.input.keyboard!.on('keydown-E', () => this.scene.start('Editor')); // D7
    this.tweens.add({ targets: start, alpha: { from: 1, to: 0.75 }, duration: 800, yoyo: true, repeat: -1 });

    LEVELS.forEach((_, i) => {
      const btn = this.add.text(cx - 160 + i * 80, 292, `S${i + 1}`, {
        fontSize: '22px', color: '#9fe8ff', backgroundColor: '#0a0a14',
        padding: { x: 10, y: 6 }
      }).setOrigin(0.5).setInteractive({ useHandCursor: true });
      btn.on('pointerover', () => btn.setColor('#ffc832'));
      btn.on('pointerout', () => btn.setColor('#9fe8ff'));
      btn.on('pointerdown', () => this.scene.start('Game', { level: i, score: 0, lives: 3 }));
    });
    this.add.text(cx - 110, 330, '—— 选关练习 ——', {
      fontSize: '14px', color: '#5a8a9a'
    }).setOrigin(0.5);

    // B4:敌人图鉴(横排三列——认识你的对手)
    this.add.text(cx, 356, '—— 敌军图鉴 ——', {
      fontSize: '14px', color: '#5a8a9a'
    }).setOrigin(0.5);
    const rosters = [
      { x: cx - 220, tex: 'tankEnemy', name: '巡逻兵', desc: '游走伺机' },
      { x: cx, tex: 'tankRush', name: '突击兵', desc: '直扑老鹰' },
      { x: cx + 220, tex: 'tankSniper', name: '狙击手', desc: '预判拦截' }
    ];
    rosters.forEach(r => {
      const rect = this.add.rectangle(r.x - 46, 388, 28, 28).setStrokeStyle(1, 0x00f0ff, 0.55);
      this.add.image(r.x - 46, 388, r.tex).setDisplaySize(24, 24);
      const nameT = this.add.text(r.x + 8, 388, r.name, {
        fontSize: '17px', color: '#e8e8e8', fontStyle: 'bold'
      }).setOrigin(0.5);
      const descT = this.add.text(r.x, 408, r.desc, {
        fontSize: '13px', color: '#5a8a9a'
      }).setOrigin(0.5);
      rect.setInteractive({ useHandCursor: true });
      rect.on('pointerover', () => { rect.setStrokeStyle(2, 0xffc832, 1); nameT.setColor('#ffc832'); descT.setColor('#e8e8e8'); });
      rect.on('pointerout', () => { rect.setStrokeStyle(1, 0x00f0ff, 0.55); nameT.setColor('#e8e8e8'); descT.setColor('#5a8a9a'); });
    });

    this.add.text(cx, 444, '方向键/WASD 机动 · 触屏有虚拟按键 · 基地被毁即败 · 手机请横屏', {
      fontSize: '15px', color: '#9fe8ff'
    }).setOrigin(0.5);
  }
}
