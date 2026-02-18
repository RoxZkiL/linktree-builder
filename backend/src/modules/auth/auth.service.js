const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');
const db = require('../../config/db');
const { signToken } = require('../../utils/jwt');

function nowSqlDate() {
  return new Date();
}

function buildEmptyPageContent() {
  return {
    publicName: null,
    bio: null,
    avatarUrl: null,
    blocks: []
  };
}

async function registerUser(input) {
  const { email, name, password } = input;

  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [emailRows] = await connection.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (emailRows.length > 0) {
      const err = new Error('Email is already in use');
      err.statusCode = 409;
      throw err;
    }

    const userId = uuidv4();
    const pageId = uuidv4();
    const draftVersionId = uuidv4();
    const publishedVersionId = uuidv4();
    const createdAt = nowSqlDate();
    const passwordHash = await bcrypt.hash(password, 10);
    const emptyContent = JSON.stringify(buildEmptyPageContent());

    await connection.query(
      `INSERT INTO users (id, email, name, passwordHash, publicName, slug, bio, avatarUrl, createdAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, email, name, passwordHash, null, null, null, null, createdAt]
    );

    await connection.query(
      'INSERT INTO pages (id, userId, createdAt) VALUES (?, ?, ?)',
      [pageId, userId, createdAt]
    );

    await connection.query(
      `INSERT INTO page_versions (id, pageId, type, content, updatedAt)
       VALUES (?, ?, 'draft', ?, ?), (?, ?, 'published', ?, ?)`,
      [draftVersionId, pageId, emptyContent, createdAt, publishedVersionId, pageId, emptyContent, createdAt]
    );

    await connection.commit();

    const token = signToken({ userId });

    return {
      token,
      user: {
        id: userId,
        email,
        name,
        publicName: null,
        slug: null,
        bio: null,
        avatarUrl: null
      }
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function loginUser(input) {
  const { email, password } = input;

  const [rows] = await db.query(
    'SELECT id, email, passwordHash, publicName, slug, bio, avatarUrl FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  if (rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const user = rows[0];
  const passwordMatches = await bcrypt.compare(password, user.passwordHash);

  if (!passwordMatches) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  const token = signToken({ userId: user.id });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      publicName: user.publicName,
      slug: user.slug,
      bio: user.bio,
      avatarUrl: user.avatarUrl
    }
  };
}

module.exports = {
  registerUser,
  loginUser
};
