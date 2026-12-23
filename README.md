# TankForge 坦克工坊
网页版坦克大战 · 100%还原FC经典 + AI增强 + 一键跨平台部署

## 产品定位
- 忠实还原1985 FC原版: 6种地形 / 半格破坏 / 8级升级 / 6种道具 / 35关原版地图
- AI超越原版: A*寻路 / 视线检测 / 策略锁定 / 团队协作 / 难度自适应 / AI托管
- 体验升级: WebAudio 8bit合成音效 / 粒子特效 / 现代UI / 手机触屏 / 局域网联机
- 一键部署: deploy.ps1 + deploy.sh 一条命令 构建+打包+发布, 全平台可用

## 技术栈
Phaser 3 + TypeScript + Vite + Vitest | 联机: Node.js + WebSocket | 部署: 双脚本 + Docker

## 六条规约
1. 产品名称统一 TankForge / 坦克工坊
2. 代码持续推送GitHub, 拉源码调优防指令偏移
3. 所有依赖通过指令安装并验证
4. 所有文件目录操作以指令方式下发粘贴执行
5. 全指令兼容 Windows PowerShell
6. 交付必须支持一键打包跨平台部署

## 常用命令
npm install | npm run dev | npm run build | npm run deploy

## 目录结构
src/scenes 场景 · src/entities 实体 · src/systems 系统 · src/utils 工具
src/data/levels 关卡 · server 联机 · deploy 部署 · docs 文档 · tests 测试

## 文档索引
docs/PRODUCT_ANALYSIS.md · TODO.md | License: MIT
