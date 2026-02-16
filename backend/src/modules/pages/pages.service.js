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

function serializeJsonContent(content) {
  if (typeof content === 'string') {
    return content;
  }
  return JSON.stringify(content);
}

async function getDraftByUserId(userId) {
  const [rows] = await db.query(
    `SELECT pv.content
     FROM pages p
     INNER JOIN page_versions pv ON pv.pageId = p.id
     WHERE p.userId = ? AND pv.type = 'draft'
     LIMIT 1`,
    [userId]
  );

  if (rows.length === 0) {
    const err = new Error('Draft not found');
    err.statusCode = 404;
    throw err;
  }

  return parseJsonContent(rows[0].content);
}

async function updateDraftByUserId(userId, content) {
  const [pageRows] = await db.query('SELECT id FROM pages WHERE userId = ? LIMIT 1', [userId]);

  if (pageRows.length === 0) {
    const err = new Error('Page not found');
    err.statusCode = 404;
    throw err;
  }

  const pageId = pageRows[0].id;

  await db.query(
    `UPDATE page_versions
     SET content = ?, updatedAt = ?
     WHERE pageId = ? AND type = 'draft'`,
    [JSON.stringify(content), new Date(), pageId]
  );

  return { success: true };
}

async function publishByUserId(userId) {
  const [rows] = await db.query(
    `SELECT p.id AS pageId, draft.content AS draftContent
     FROM pages p
     INNER JOIN page_versions draft ON draft.pageId = p.id AND draft.type = 'draft'
     WHERE p.userId = ?
     LIMIT 1`,
    [userId]
  );

  if (rows.length === 0) {
    const err = new Error('Page not found');
    err.statusCode = 404;
    throw err;
  }

  const { pageId, draftContent } = rows[0];

  await db.query(
    `UPDATE page_versions
     SET content = ?, updatedAt = ?
     WHERE pageId = ? AND type = 'published'`,
    [serializeJsonContent(draftContent), new Date(), pageId]
  );

  return { success: true };
}

async function updateAvatarByUserId(userId, avatarUrl) {
  await db.query('UPDATE users SET avatarUrl = ? WHERE id = ?', [avatarUrl, userId]);
  return { avatarUrl };
}

module.exports = {
  getDraftByUserId,
  updateDraftByUserId,
  publishByUserId,
  updateAvatarByUserId
};
