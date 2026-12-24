// B1:全局配置——所有可调参数集中于此,调平衡不再搜全文
export const CONFIG = {
  // 战场几何
  fieldSize: 416,
  tileSize: 16,                              // 半格
  playerSpawn: { x: 144, y: 400 },           // 相对战场
  eagleCenter: { x: 208, y: 400 },
  spawnPoints: [ {x:16,y:16}, {x:208,y:16}, {x:400,y:16} ],

  // 玩家与子弹
  playerShieldAtBirth: 2,
  bulletSpeed: 300,

  // 打击感
  hitStopMs: 90,
  shakeKill:  { dur: 150, int: 0.008 },
  shakeHurt:  { dur: 220, int: 0.012 },
  shakeBrick: { dur: 50,  int: 0.002 },

  // 连击与掉落
  comboWindowMs: 2000,
  dropChance: 0.3,
  pickupRadius: 22,
  livesMax: 5,

  // 道具时长
  shieldDuration: 8,
  freezeDuration: 5,

  // AI 导演
  directorPeriodSec: 10,
  difficultyMin: 0.6,
  difficultyMax: 1.6,
  threatHigh: 1.3,
  threatLow: 0.85,
  spawnIntervalBase: 3
} as const;
