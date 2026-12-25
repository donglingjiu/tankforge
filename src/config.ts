// B2:全局配置——核心平衡参数(B1)+概率判定参数(B2补收)全部集中
export const CONFIG = {
  // 战场几何
  fieldSize: 416,
  tileSize: 16,
  playerSpawn: { x: 144, y: 400 },
  eagleCenter: { x: 208, y: 400 },
  spawnPoints: [ {x:16,y:16}, {x:208,y:16}, {x:400,y:16} ],

  // 玩家与子弹
  playerShieldAtBirth: 2,
  bulletSpeed: 300,

  // 打击感
  reducedMotion: false, // C1: 无障碍——true 时抑制镜头震动
  hitStopMs: 90,
  shakeKill:  { dur: 150, int: 0.008 },
  shakeHurt:  { dur: 220, int: 0.012 },
  shakeBrick: { dur: 50,  int: 0.002 },
  eagleShake: { dur: 350, int: 0.02 },

  // 连击与掉落
  comboWindowMs: 2000,
  comboBarWidth: 120,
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
  spawnIntervalBase: 3,
  maxEnemiesHighThreat: 1.25,

  // 敌型权重
  sniperWeight: 0.25,
  rushCutBase: 0.40,
  rushCutHigh: 0.55,
  rushCutHighThreat: 1.2,

  // 判定与概率
  dustChance: 0.15,
  trailChance: 0.35,
  sfxVolume: 0.8,
  enemyNearRadius: 30,
  spawnBlockRadius: 40,
  hitRadius: 15,
  interceptRadius: 10,

  // B2:情绪系统
  emoteCooldownSec: 4,
  tauntChance: 0.5,
  cheerComboSteps: [3, 5]
} as const;

export const PALETTE = { outerSpace: 0x070710, battlefield: 0x0a0a14, neonCyan: 0x00f0ff, grid: 0x00f0ff } as const;
