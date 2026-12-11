// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

// https://astro.build/config
export default defineConfig({
  // 部署到 GitHub Pages 时改成你的地址，例如：
  //   https://<用户名>.github.io        （用户主页仓库）
  //   https://<用户名>.github.io/<仓库名> （项目仓库，需要同时设置 base: '/<仓库名>'）
  site: 'https://example.github.io',

  // 纯静态：astro build 产出 dist/，不含服务端运行时
  output: 'static',

  integrations: [react()],

  // 截图/验收时不显示开发工具条
  devToolbar: { enabled: false },

  // 监听所有网卡，局域网/容器外可访问
  server: {
    host: '0.0.0.0',
    port: 4321,
  },

  build: {
    inlineStylesheets: 'auto',
  },
});