const express = require('express');
const { getPublicPage } = require('./public.controller');

const router = express.Router();

router.get('/:slug', getPublicPage);

module.exports = router;
