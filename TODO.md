# TankForge 开发任务清单 (M0-M5)

## M0 项目基建
- [ ] Vite+TypeScript+Phaser 跑通 npm run dev
- [ ] 目录结构 + ESLint/Prettier
- [ ] GitHub 首推 + deploy 脚本占位

## M1 原版机制100%还原
- [ ] 状态机: BOOT/MENU/STAGE_INTRO/PLAYING/PAUSED/CLEAR/GAME_OVER
- [ ] 6种地形: 砖/钢/林/水/冰/基地 + 砖墙半格破坏(10px)
- [ ] 玩家坦克: 4向网格移动 + 8级升级
- [ ] 敌方4型: Basic100/Fast200/Power300/Armor400(血量变色)
- [ ] 子弹三角碰撞: vs子弹相消 / vs砖半格 / vs钢反弹 / vs坦克 / vs基地即败 / vs边界
- [ ] 6种道具: 星/盔/命/锹/钟/雷 + 生成与拾取规则
- [ ] 35关地图数据 + 敌方配置表 + 计分结算面板

## M2 AI增强(超越原版)
- [ ] 基线AI: 随机游走+概率朝基地偏置
- [ ] A*寻路(破墙代价可配置) + 视线检测即射
- [ ] 策略锁定3-5秒防横跳 + 兜底改猎杀玩家
- [ ] 团队协作包抄 + 预判射击 + 难度自适应 + 玩家挂机AI托管

## M3 体验升级
- [ ] WebAudio 8bit音效合成引擎(零音频文件)
- [ ] 粒子特效(爆炸/碎屑) + 屏幕震动
- [ ] 玻璃拟态UI + HUD + 响应式 + 手机虚拟按键
- [ ] localStorage 存档(进度/最高分/设置)

## M4 联机与工具
- [ ] 本地双人(合作/对战)
- [ ] 可视化关卡编辑器(导出JSON)
- [ ] WebSocket联机大厅 + 无头AI对局统计

## M5 一键部署交付
- [ ] deploy.ps1 / deploy.sh 一键构建打包部署
- [ ] Dockerfile + GitHub Actions 自动发布
- [ ] RELEASE.md 部署使用说明

## 补充规约
- 7. 全程默认静音:办公环境禁止任何声音输出,所有音效代码默认muted且永不自动播放
- 8. 合规红线:不绕过企业安全管控;公司数据不进GitHub不进AI对话;项目保持100%个人原创
- 9. tsc绿灯是commit前置条件,红灯即停
