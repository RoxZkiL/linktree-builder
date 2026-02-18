const db = require("../../config/db");
const { v4: uuidv4 } = require("uuid");

function parseJsonContent(content) {
  if (typeof content === "string") {
    try {
      return JSON.parse(content);
    } catch (_error) {
      return null;
    }
  }
  return content;
}

function serializeJsonContent(content) {
  if (typeof content === "string") {
    return content;
  }
  return JSON.stringify(content);
}

function hasOwn(object, key) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

function buildEmptyDraftContent() {
  return {
    publicName: null,
    slug: null,
    bio: null,
    avatarUrl: null,
    blocks: [],
  };
}

function normalizeDraftContent(content) {
  const parsed = parseJsonContent(content);
  const empty = buildEmptyDraftContent();

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return empty;
  }

  return {
    publicName: parsed.publicName ?? null,
    slug: parsed.slug ?? null,
    bio: parsed.bio ?? null,
    avatarUrl: parsed.avatarUrl ?? null,
    blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
  };
}

function mergeDraftContent(existingContent, payload) {
  const current = normalizeDraftContent(existingContent);
  const merged = { ...current };

  if (hasOwn(payload, "publicName")) {
    merged.publicName = payload.publicName;
  }

  if (hasOwn(payload, "slug")) {
    merged.slug = payload.slug;
  }

  if (hasOwn(payload, "bio")) {
    merged.bio = payload.bio;
  }

  if (hasOwn(payload, "avatarUrl")) {
    merged.avatarUrl = payload.avatarUrl;
  }

  merged.blocks = payload.blocks;

  return merged;
}

async function getDraftByUserId(userId) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [userRows] = await connection.query(
      "SELECT publicName, slug, bio, avatarUrl FROM users WHERE id = ? LIMIT 1",
      [userId],
    );

    if (userRows.length === 0) {
      const err = new Error("User not found");
      err.statusCode = 404;
      throw err;
    }

    const user = userRows[0];

    const [pageRows] = await connection.query(
      "SELECT id FROM pages WHERE userId = ? LIMIT 1",
      [userId],
    );
    const pageId = pageRows.length > 0 ? pageRows[0].id : uuidv4();

    if (pageRows.length === 0) {
      await connection.query(
        "INSERT INTO pages (id, userId, createdAt) VALUES (?, ?, ?)",
        [pageId, userId, new Date()],
      );
    }

    const [draftRows] = await connection.query(
      `SELECT id, content
       FROM page_versions
       WHERE pageId = ? AND type = 'draft'
       LIMIT 1`,
      [pageId],
    );

    let draftContent;

    if (draftRows.length === 0) {
      draftContent = {
        publicName: user.publicName ?? null,
        slug: user.slug ?? null,
        bio: user.bio ?? null,
        avatarUrl: user.avatarUrl ?? null,
        blocks: [],
      };

      await connection.query(
        `INSERT INTO page_versions (id, pageId, type, content, updatedAt)
         VALUES (?, ?, 'draft', ?, ?)`,
        [uuidv4(), pageId, JSON.stringify(draftContent), new Date()],
      );
    } else {
      draftContent = normalizeDraftContent(draftRows[0].content);
    }

    await connection.commit();

    return draftContent;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function updateDraftByUserId(userId, payload) {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [pageRows] = await connection.query(
      "SELECT id FROM pages WHERE userId = ? LIMIT 1",
      [userId],
    );

    if (pageRows.length === 0) {
      const err = new Error("Page not found");
      err.statusCode = 404;
      throw err;
    }

    const pageId = pageRows[0].id;

    const [draftRows] = await connection.query(
      `SELECT id, content
       FROM page_versions
       WHERE pageId = ? AND type = 'draft'
       LIMIT 1`,
      [pageId],
    );

    const nextDraftContent = mergeDraftContent(
      draftRows.length > 0 ? draftRows[0].content : null,
      payload,
    );

    if (draftRows.length > 0) {
      await connection.query(
        `UPDATE page_versions
         SET content = ?, updatedAt = ?
         WHERE id = ?`,
        [JSON.stringify(nextDraftContent), new Date(), draftRows[0].id],
      );
    } else {
      await connection.query(
        `INSERT INTO page_versions (id, pageId, type, content, updatedAt)
         VALUES (?, ?, 'draft', ?, ?)`,
        [uuidv4(), pageId, JSON.stringify(nextDraftContent), new Date()],
      );
    }

    const updateClauses = [];
    const updateValues = [];

    if (hasOwn(payload, "publicName")) {
      updateClauses.push("publicName = ?");
      updateValues.push(payload.publicName);
    }

    if (hasOwn(payload, "slug")) {
      if (payload.slug !== null) {
        const [slugRows] = await connection.query(
          "SELECT id FROM users WHERE slug = ? AND id <> ? LIMIT 1",
          [payload.slug, userId],
        );

        if (slugRows.length > 0) {
          const err = new Error("Slug is already in use");
          err.statusCode = 409;
          throw err;
        }
      }

      updateClauses.push("slug = ?");
      updateValues.push(payload.slug);
    }

    if (hasOwn(payload, "bio")) {
      updateClauses.push("bio = ?");
      updateValues.push(payload.bio);
    }

    if (hasOwn(payload, "avatarUrl")) {
      updateClauses.push("avatarUrl = ?");
      updateValues.push(payload.avatarUrl);
    }

    if (updateClauses.length > 0) {
      updateValues.push(userId);
      await connection.query(
        `UPDATE users SET ${updateClauses.join(", ")} WHERE id = ?`,
        updateValues,
      );
    }

    await connection.commit();

    return { success: true };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function publishByUserId(userId) {
  const [rows] = await db.query(
    `SELECT p.id AS pageId, draft.content AS draftContent
     FROM pages p
     INNER JOIN page_versions draft ON draft.pageId = p.id AND draft.type = 'draft'
     WHERE p.userId = ?
     LIMIT 1`,
    [userId],
  );

  if (rows.length === 0) {
    const err = new Error("Page not found");
    err.statusCode = 404;
    throw err;
  }

  const { pageId, draftContent } = rows[0];

  await db.query(
    `UPDATE page_versions
     SET content = ?, updatedAt = ?
     WHERE pageId = ? AND type = 'published'`,
    [serializeJsonContent(draftContent), new Date(), pageId],
  );

  return { success: true };
}

async function updateAvatarByUserId(userId, avatarUrl) {
  await db.query("UPDATE users SET avatarUrl = ? WHERE id = ?", [
    avatarUrl,
    userId,
  ]);
  return { avatarUrl };
}

module.exports = {
  getDraftByUserId,
  updateDraftByUserId,
  publishByUserId,
  updateAvatarByUserId,
};
