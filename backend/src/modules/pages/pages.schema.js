const { z } = require('zod');

const blockSchema = z.object({
  id: z.string().uuid(),
  type: z.string().min(1),
  enabled: z.boolean(),
  props: z.record(z.string(), z.any())
});

const updateDraftSchema = z
  .union([
    z.array(blockSchema),
    z.object({
      blocks: z.array(blockSchema),
      publicName: z.string().min(1).max(100).nullable().optional(),
      slug: z
        .string()
        .min(3)
        .max(100)
        .regex(/^[a-z0-9-]+$/, 'Slug can contain lowercase letters, numbers, and hyphens only')
        .nullable()
        .optional(),
      bio: z.string().max(2000).nullable().optional(),
      avatarUrl: z.string().max(255).nullable().optional()
    })
  ])
  .transform((value) => {
    if (Array.isArray(value)) {
      return { blocks: value };
    }
    return value;
  });

module.exports = {
  updateDraftSchema
};
