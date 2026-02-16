const db = require('../../config/db');

function parseJsonContent(content) {
  if (typeof content === 'string') {
    try {
      return JSON.parse(content);
    } catch (_error) {
      return [];
    }
  }
  return content;
}

async function getPublicPageBySlug(slug) {
  const [rows] = await db.query(
    `SELECT u.publicName, u.bio, u.avatarUrl, pv.content
     FROM users u
     INNER JOIN pages p ON p.userId = u.id
     INNER JOIN page_versions pv ON pv.pageId = p.id
     WHERE u.slug = ? AND pv.type = 'published'
     LIMIT 1`,
    [slug]
  );

  if (rows.length === 0) {
    const err = new Error('Public page not found');
    err.statusCode = 404;
    throw err;
  }

  const row = rows[0];

  return {
    publicName: row.publicName,
    bio: row.bio,
    avatarUrl: row.avatarUrl,
    content: parseJsonContent(row.content)
  };
}

module.exports = {
  getPublicPageBySlug
};
