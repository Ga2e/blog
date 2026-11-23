/**
 * 站点配置：改文案、改导航、改社交链接只需要动这个文件。
 */
export const site = {
  /** 中文名，出现在 logo 与页脚 */
  name: '深蓝孤岛',
  /** 拉丁名，出现在页脚与品牌副标题 */
  nameLatin: 'DEEP BLUE ISLE',
  /** 日文名，作为页脚的另一种读法 */
  nameJa: '深い青の孤島',
  /** 浏览器标题后缀 / meta description */
  description: '一个关于 AI、机器人与深蓝风景的像素博客',
  author: '岛主',

  /** 页脚的一句话 */
  tagline: '在深蓝里画像素，和机器一起看风景。',
  /** 页脚的日文副句：只做氛围，不参与阅读主线条 */
  taglineJa: '遠い島で、静かにピクセルを描く。',
  nav: [
    { label: '文章', href: '#posts', icon: 'posts' },
    { label: '后台', href: '/admin', icon: 'admin', soon: true },
  ],

  socials: [
    { label: 'GitHub', href: '#', icon: 'github', note: '待填' },
    { label: 'Email', href: '#', icon: 'email', note: '待填' },
    { label: 'RSS', href: '#', icon: 'rss', note: 'Phase 2' },
  ],
} as const;

export type SiteConfig = typeof site;