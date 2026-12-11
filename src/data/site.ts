/**
 * 站点配置：改文案、改导航、改社交链接只需要动这个文件。
 */
export const site = {
  /** 中文名，出现在 logo 与页脚 */
  name: 'Ga2e Blog',
  /** 浏览器标题后缀 / meta description */
  description: '一个关于 AI、机器人与像素画的博客',
  author: 'Ga2e',

  /** 页脚的一句话 */
  tagline: '一格一格地画像素，和机器一起做东西。',
  nav: [
    { label: '文章', href: '#posts', icon: 'posts' },
    { label: '后台', href: '/admin', icon: 'admin', soon: true },
  ],

  socials: [
    { label: 'GitHub', href: 'https://github.com/Ga2e', icon: 'github', note: '待填' },
    { label: 'Email', href: 'ldq2739606014@gmail.com', icon: 'email', note: '待填' },
    { label: 'RSS', href: '#', icon: 'rss', note: 'Phase 2' },
  ],
} as const;

export type SiteConfig = typeof site;
