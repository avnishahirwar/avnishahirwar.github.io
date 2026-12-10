import { z } from 'zod'
import { defineCollection, defineConfig, fields } from 'v0-cms/config'

export default defineConfig({
  collections: {
    newsArticles: defineCollection({
      label: 'Original news articles',
      schema: z.object({
        title: z.string().min(1).max(110),
        description: fields.textarea().min(40).max(220),
        publishedAt: z.string().datetime({ offset: true }),
        modifiedAt: z.string().datetime({ offset: true }),
        status: z.enum(['draft', 'published']).default('draft'),
        category: z.string().min(1),
        image: fields.image().default(''),
        imageAlt: z.string().default(''),
        sourceUrl: fields.url(),
        sourceName: z.string().min(1),
      }),
    }),
    localeGuides: defineCollection({
      label: 'Language content drafts',
      schema: z.object({
        title: z.string().min(1),
        language: z.string().min(1),
        targetPage: z.string().min(1),
        status: z.enum(['draft', 'reviewed']).default('draft'),
        reviewNotes: fields.textarea().optional(),
      }),
    }),
  },
})
