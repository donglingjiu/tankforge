import Phaser from 'phaser';
import { PALETTE } from '../config';

export class TouchControls {
    private dir: 'U' | 'D' | 'L' | 'R' | null = null;
    private firing = false;
    private built = false;

    constructor(private scene: Phaser.Scene, private onPause: () => void) {}

    attach(): void {
        this.scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
            if (p.wasTouch && !this.built) this.build();
        });
    }

    private build(): void {
        this.built = true;
        const pad = (x: number, y: number, label: string, d: 'U' | 'D' | 'L' | 'R' | 'F'): void => {
            const isFire = d === 'F';
            const btn = this.scene.add.rectangle(
                x, y, isFire ? 76 : 44, isFire ? 76 : 44,
                isFire ? 0xff4fa8 : 0x0a0a14, isFire ? 0.55 : 0.45
            ).setStrokeStyle(2, isFire ? 0xffd6ec : PALETTE.neonCyan, 0.7).setDepth(30);
            this.scene.add.text(x, y, label, {
                fontSize: isFire ? '22px' : '24px',
                color: isFire ? '#ffd6ec' : '#9fe8ff', fontStyle: 'bold'
            }).setOrigin(0.5).setDepth(31);
            btn.setInteractive();
            if (isFire) {
                btn.on('pointerdown', () => { this.firing = true; btn.setScale(0.9); btn.setFillStyle(0xff4fa8, 0.85); });
                btn.on('pointerup', () => { this.firing = false; btn.setScale(1); btn.setFillStyle(0xff4fa8, 0.55); });
                btn.on('pointerout', () => { this.firing = false; btn.setScale(1); btn.setFillStyle(0xff4fa8, 0.55); });
            } else {
                btn.on('pointerdown', () => { this.dir = d; btn.setScale(0.9); btn.setFillStyle(0x1e4a5a, 0.7); });
                btn.on('pointerup', () => { if (this.dir === d) this.dir = null; btn.setScale(1); btn.setFillStyle(0x0a0a14, 0.45); });
                btn.on('pointerout', () => { if (this.dir === d) this.dir = null; btn.setScale(1); btn.setFillStyle(0x0a0a14, 0.45); });
            }
        };
        pad(70, 356, '↑', 'U');
        pad(70, 444, '↓', 'D');
        pad(26, 400, '←', 'L');
        pad(114, 400, '→', 'R');
        pad(890, 400, 'FIRE', 'F');
        const pz = this.scene.add.rectangle(936, 20, 40, 28, 0x0a0a14, 0.5)
            .setStrokeStyle(1, PALETTE.neonCyan, 0.7).setDepth(30);
        this.scene.add.text(936, 20, '⏸', { fontSize: '16px', color: '#9fe8ff' })
            .setOrigin(0.5).setDepth(31);
        pz.setInteractive();
        pz.on('pointerdown', () => this.onPause());
    }

    isDown(d: 'U' | 'D' | 'L' | 'R'): boolean { return this.dir === d; }
    isFiring(): boolean { return this.firing; }
}
