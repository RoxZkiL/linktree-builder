const express = require('express');
const authMiddleware = require('../../middleware/auth');
const upload = require('../../middleware/upload');
const {
  getMyDraft,
  updateMyDraft,
  publishMyPage,
  uploadMyAvatar
} = require('./pages.controller');

const router = express.Router();

router.use(authMiddleware);

router.get('/page', getMyDraft);
router.put('/page/draft', updateMyDraft);
router.post('/page/publish', publishMyPage);
router.post('/avatar', upload.single('avatar'), uploadMyAvatar);

module.exports = router;
