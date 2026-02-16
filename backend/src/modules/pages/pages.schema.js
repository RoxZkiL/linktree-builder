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
      blocks: z.array(blockSchema)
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
