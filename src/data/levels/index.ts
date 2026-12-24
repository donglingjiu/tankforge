import { LEVEL01_GRID } from './level01';
import { LEVEL02_GRID } from './level02';
import { LEVEL03_GRID } from './level03';
import { LEVEL04_GRID } from './level04';
import { LEVEL05_GRID } from './level05';

export interface LevelDef {
  grid: string[];
  enemyCount: number;
}

export const LEVELS: LevelDef[] = [
  { grid: LEVEL01_GRID, enemyCount: 8 },
  { grid: LEVEL02_GRID, enemyCount: 10 },
  { grid: LEVEL03_GRID, enemyCount: 12 },
  { grid: LEVEL04_GRID, enemyCount: 14 },
  { grid: LEVEL05_GRID, enemyCount: 16 }
];
