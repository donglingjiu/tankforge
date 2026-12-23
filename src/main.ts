import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 960,
  height: 480,
  parent: 'game',
  backgroundColor: '#1a1a2e',
  scene: [BootScene]
};

new Phaser.Game(config);
