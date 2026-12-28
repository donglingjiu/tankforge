// C3.1: CRT 氛围层——磷光底色+扫描线+暗角(纯 Graphics 绘制,无 shader,depth 40+ 屏幕层)
export class CrtOverlay {
  constructor(scene: Phaser.Scene) {
    const w = scene.scale.width;
    const h = scene.scale.height;
    scene.add.rectangle(w / 2, h / 2, w, h, 0x00f0ff, 0.02).setDepth(40);
    const g = scene.add.graphics().setDepth(41);
    g.fillStyle(0x000000, 0.07);
    for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
    for (let i = 0; i < 8; i++) {
      g.lineStyle(1, 0x000000, 0.02 + i * 0.006);
      g.strokeRect(2 + i * 3, 2 + i * 3, w - 4 - i * 6, h - 4 - i * 6);
    }
  }
}
