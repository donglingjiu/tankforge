// C1: 触觉反馈装置——navigator.vibrate 按事件重要性节流(击发10/被击30/陷落pattern)
export class Haptics {
  private muted = false;
  fire(pattern: number | number[]): void {
    if (this.muted) return;
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  }
  toggleMute(): boolean { this.muted = !this.muted; return this.muted; }
}
