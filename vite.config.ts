import { defineConfig } from 'vite';

// B4:GitHub Pages 子路径部署——base 必须与仓库名一致
export default defineConfig({
  base: '/tankforge/',
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096
  }
});
