import Phaser from 'phaser';

export type PowerKind = 'shield' | 'freeze' | 'bomb' | 'life';

const STYLE: Record<PowerKind, { color: number; icon: string }> = {
  shield: { color: 0x39ff6e, icon: '🛡' },
  freeze: { color: 0x4dc3ff, icon: '❄' },
  bomb:   { color: 0xff5a3c, icon: '💣' },
  life:   { color: 0xff4fa8, icon: '♥' }
};

// M5:霓虹道具(菱形底座+emoji图标+呼吸闪烁)
export class PowerUp extends Phaser.GameObjects.Container {
  readonly kind: PowerKind;

  constructor(scene: Phaser.Scene, x: number, y: number, kind: PowerKind) {
    super(scene, x, y);
    this.kind = kind;
    const s = STYLE[kind];
    const plate = scene.add.rectangle(0, 0, 20, 20, s.color, 0.9)
      .setStrokeStyle(2, 0xffffff, 0.85).setAngle(45);
    const icon = scene.add.text(0, 0, s.icon, { fontSize: '13px' }).setOrigin(0.5);
    this.add([plate, icon]);
    scene.add.existing(this);
    this.setDepth(9);
    scene.tweens.add({
      targets: this, alpha: { from: 1, to: 0.3 }, duration: 380, yoyo: true, repeat: -1
    });
  }
}
