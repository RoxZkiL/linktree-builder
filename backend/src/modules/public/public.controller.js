const { getPublicPageBySlug } = require('./public.service');

async function getPublicPage(req, res, next) {
  try {
    const result = await getPublicPageBySlug(req.params.slug);
    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getPublicPage
};
