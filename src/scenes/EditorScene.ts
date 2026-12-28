// D4: 关卡编辑器——13×13全格字符网格(与LEVELS.grid同形态),B/S/W/F/I可摆,E老鹰固定于(6,12)
import Phaser from 'phaser';
import { PALETTE } from '../config';
import { loadCustom, saveCustom } from '../utils/storage';

const GRID_N = 13;
const CELL = 24;
const EAGLE = { r: 12, c: 6 };
const TYPES: { ch: string; name: string; color: number }[] = [
  { ch: 'B', name: '砖墙', color: 0xff5a3c },
  { ch: 'S', name: '钢墙', color: 0x9fd8ff },
  { ch: 'W', name: '水域', color: 0x1e90ff },
  { ch: 'F', name: '森林', color: 0x39ff6e },
  { ch: 'I', name: '冰面', color: 0xcfeef5 },
  { ch: '.', name: '空地', color: 0x14201e }
];

export class EditorScene extends Phaser.Scene {
  private grid: string[][] = [];
  private cells: Phaser.GameObjects.Rectangle[][] = [];
  private btns: Phaser.GameObjects.Rectangle[] = [];
  private curIdx = 0;
  private originX = 0;
  private originY = 86;

  constructor() { super('Editor'); }

  create(): void {
    this.originX = (this.scale.width - GRID_N * CELL) / 2;
    this.add.rectangle(this.scale.width / 2, this.scale.height / 2, this.scale.width, this.scale.height, PALETTE.outerSpace, 1);
    this.loadGrid();

    this.add.text(this.scale.width / 2, 18, '关卡编辑器', {
      fontSize: '22px', color: '#e8e8e8', fontStyle: 'bold'
    }).setOrigin(0.5);
    this.add.text(this.scale.width / 2, 44, '左键放置 · 右键清除 · 可拖刷 · 老鹰基座固定', {
      fontSize: '13px', color: '#5a8a9a'
    }).setOrigin(0.5);

    TYPES.forEach((t, i) => {
      const bx = 330 + i * 52;
      const btn = this.add.rectangle(bx, 66, 44, 26, t.color, 0.9)
        .setStrokeStyle(2, 0x333344).setInteractive({ useHandCursor: true });
      this.add.text(bx, 66, t.ch, { fontSize: '14px', color: '#111', fontStyle: 'bold' }).setOrigin(0.5);
      btn.on('pointerdown', () => { this.curIdx = i; this.refreshSel(); });
      this.btns.push(btn);
    });

    this.cells = [];
    for (let r = 0; r < GRID_N; r++) {
      const row: Phaser.GameObjects.Rectangle[] = [];
      for (let c = 0; c < GRID_N; c++) {
        const cell = this.add.rectangle(
          this.originX + c * CELL + CELL / 2,
          this.originY + r * CELL + CELL / 2,
          CELL - 1, CELL - 1, this.colorAt(r, c), 0.92
        ).setDepth(1).setInteractive();
        cell.on('pointerdown', (p: Phaser.Input.Pointer) => this.paint(r, c, p.rightButtonDown()));
        cell.on('pointerover', () => {
          const act = this.input.activePointer;
          if (act.isDown) this.paint(r, c, act.rightButtonDown());
        });
        row.push(cell);
      }
      this.cells.push(row);
    }

    this.add.text(this.originX + EAGLE.c * CELL + CELL / 2, this.originY + EAGLE.r * CELL + CELL / 2, '🦅', {
      fontSize: '16px'
    }).setOrigin(0.5).setDepth(3);
    this.add.text(this.originX + 4.5 * CELL, this.originY + 12.5 * CELL, 'P1', {
      fontSize: '10px', color: '#7dffda'
    }).setOrigin(0.5).setDepth(3);

    this.mkBtn(240, 452, '💾 保存', () => this.doSave());
    this.mkBtn(360, 452, '▶ 试玩', () => this.doTest());
    this.mkBtn(480, 452, '🗑 清空', () => this.doClear());
    this.mkBtn(600, 452, '← 返回', () => this.scene.start('Title'));
    this.refreshSel();
  }

  private mkBtn(x: number, y: number, label: string, fn: () => void): void {
    const t = this.add.text(x, y, label, {
      fontSize: '16px', color: '#e8e8e8', backgroundColor: '#0a0a14', padding: { x: 8, y: 5 }
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    t.on('pointerover', () => t.setColor('#7dffda'));
    t.on('pointerout', () => t.setColor('#e8e8e8'));
    t.on('pointerdown', fn);
  }

  private colorAt(r: number, c: number): number {
    const t = TYPES.find(t => t.ch === this.grid[r][c]);
    return t ? t.color : 0x14201e;
  }

  private loadGrid(): void {
    const saved = loadCustom();
    this.grid = [];
    for (let r = 0; r < GRID_N; r++) {
      const row: string[] = [];
      for (let c = 0; c < GRID_N; c++) {
        const ch = saved && saved[r] && saved[r][c] ? saved[r][c] : '.';
        row.push(ch);
      }
      this.grid.push(row);
    }
    this.grid[EAGLE.r][EAGLE.c] = 'E';
  }

  private paint(r: number, c: number, erase: boolean): void {
    if (r === EAGLE.r && c === EAGLE.c) return;
    const next = erase ? '.' : TYPES[this.curIdx].ch;
    if (this.grid[r][c] === next) return;
    this.grid[r][c] = next;
    this.cells[r][c].setFillStyle(this.colorAt(r, c));
  }

  private refreshSel(): void {
    this.btns.forEach((b, i) => b.setStrokeStyle(2, i === this.curIdx ? 0x7dffda : 0x333344));
  }

  private serialize(): string[] {
    return this.grid.map(row => row.join(''));
  }

  private doSave(): void {
    saveCustom(this.serialize());
    this.cameras.main.flash(200, 125, 255, 218);
  }

  private doClear(): void {
    for (let r = 0; r < GRID_N; r++) {
      for (let c = 0; c < GRID_N; c++) {
        if (r === EAGLE.r && c === EAGLE.c) continue;
        this.grid[r][c] = '.';
        this.cells[r][c].setFillStyle(this.colorAt(r, c));
      }
    }
  }

  private doTest(): void {
    saveCustom(this.serialize());
    this.scene.start('Game', { level: 0, score: 0, lives: 3, customGrid: this.serialize() });
  }
}
