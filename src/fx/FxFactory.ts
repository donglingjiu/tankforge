import Phaser from 'phaser';
import { PALETTE } from '../config';

export class FxFactory {
    constructor(private scene: Phaser.Scene) {}

    burst(x: number, y: number, color: number, count = 6): void {
        for (let i = 0; i < count; i++) {
            const p = this.scene.add.rectangle(x, y, 4, 4, color).setDepth(8).setScale(1.3);
            this.scene.tweens.add({ targets: p, x: x + Phaser.Math.Between(-16, 16), y: y + Phaser.Math.Between(-16, 16), scale: 0.4, alpha: 0, duration: Phaser.Math.Between(200, 320), onComplete: () => p.destroy() });
        }
    }
    flash(x: number, y: number, radius = 6): void {
        const halo = this.scene.add.circle(x, y, radius + 4, PALETTE.neonCyan, 0.35).setDepth(7);
        this.scene.tweens.add({ targets: halo, scale: 3, alpha: 0, duration: 220, onComplete: () => halo.destroy() });
        const c = this.scene.add.circle(x, y, radius, 0xffffff).setDepth(8);
        this.scene.tweens.add({ targets: c, scale: 2, alpha: 0, duration: 140, onComplete: () => c.destroy() });
    }
    trail(x: number, y: number, color: number): void {
        const g = this.scene.add.rectangle(x, y, 6, 4, color).setDepth(5).setAlpha(0.4);
        this.scene.tweens.add({ targets: g, alpha: 0, duration: 140, onComplete: () => g.destroy() });
    }
    popText(x: number, y: number, msg: string, color: string): void {
        const t = this.scene.add.text(x, y, msg, { fontSize: '18px', color, fontStyle: 'bold' }).setOrigin(0.5).setDepth(25);
        this.scene.tweens.add({ targets: t, y: y - 26, alpha: 0, duration: 700, ease: 'Cubic.Out', onComplete: () => t.destroy() });
    }
    emote(msg: string, color: string): void {
        const t = this.scene.add.text(this.scene.scale.width / 2, 84, msg, { fontSize: '20px', color, fontStyle: 'bold' }).setOrigin(0.5).setDepth(28).setAlpha(0);
        this.scene.tweens.add({ targets: t, alpha: 1, duration: 180 });
        this.scene.time.delayedCall(1200, () => {
            this.scene.tweens.add({ targets: t, alpha: 0, duration: 350, onComplete: () => t.destroy() });
        });
    }
}
