// B1:存储防护——隐私模式/受限环境不崩
const KEY = 'tankforge.best';

export function loadBest(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

export function saveBest(score: number): void {
  try {
    localStorage.setItem(KEY, String(score));
  } catch {
    // 存储不可用时静默降级:本局内仍可对比
  }
}
const CUSTOM_KEY = 'tankforge.custom';

// D4:自定义关卡——13×13全格字符网格,与LEVELS.grid同形态
export function loadCustom(): string[] | null {
  try {
    const raw = localStorage.getItem(CUSTOM_KEY);
    if (!raw) return null;
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr) || arr.length !== 13) return null;
    return arr.every(r => typeof r === 'string' && r.length === 13) ? arr : null;
  } catch {
    return null;
  }
}

export function saveCustom(grid: string[]): void {
  try {
    localStorage.setItem(CUSTOM_KEY, JSON.stringify(grid));
  } catch {
    // 存储不可用时静默降级
  }
}

// D7:静音状态持久化
const MUTED_KEY = 'tankforge.muted';

export function loadMuted(): boolean {
  try { return localStorage.getItem(MUTED_KEY) === '1'; } catch { return false; }
}

export function saveMuted(m: boolean): void {
  try { localStorage.setItem(MUTED_KEY, m ? '1' : '0'); } catch { }
}
