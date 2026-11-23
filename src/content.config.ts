import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

/**
 * 文章集合：Markdown 文件放在 src/content/posts/ 下，文件名即 slug。
 * frontmatter 全部字段都在这里校验，写错了构建会直接报错。
 */
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    tags: z.array(z.string()).default([]),
    /** true 时不会出现在首页与列表页 */
    draft: z.boolean().default(false),
    cover: z.string().optional(),
  }),
});

export const collections = { posts };