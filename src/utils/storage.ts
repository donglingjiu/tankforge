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
