const { ZodError } = require('zod');
const {
  getDraftByUserId,
  updateDraftByUserId,
  publishByUserId,
  updateAvatarByUserId
} = require('./pages.service');
const { updateDraftSchema } = require('./pages.schema');

async function getMyDraft(req, res, next) {
  try {
    const content = await getDraftByUserId(req.user.id);
    res.set('Cache-Control', 'no-store');
    return res.status(200).json(content);
  } catch (error) {
    return next(error);
  }
}

async function updateMyDraft(req, res, next) {
  try {
    const payload = updateDraftSchema.parse(req.body);
    await updateDraftByUserId(req.user.id, payload);
    return res.status(200).json({ message: 'Draft updated' });
  } catch (error) {
    if (error instanceof ZodError) {
      return res.status(400).json({ message: 'Validation error', errors: error.flatten() });
    }
    return next(error);
  }
}

async function publishMyPage(req, res, next) {
  try {
    await publishByUserId(req.user.id);
    return res.status(200).json({ message: 'Page published' });
  } catch (error) {
    return next(error);
  }
}

async function uploadMyAvatar(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Avatar file is required' });
    }

    const avatarUrl = `/uploads/avatars/${req.file.filename}`;
    await updateAvatarByUserId(req.user.id, avatarUrl);

    return res.status(200).json({ avatarUrl });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getMyDraft,
  updateMyDraft,
  publishMyPage,
  uploadMyAvatar
};
