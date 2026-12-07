import { z } from 'zod'
import { defineCollection, defineConfig, fields } from 'v0-cms/config'

export default defineConfig({
  collections: {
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
