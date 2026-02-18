const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./modules/auth/auth.routes');
const pagesRoutes = require('./modules/pages/pages.routes');
const publicRoutes = require('./modules/public/public.routes');

const app = express();
app.set('etag', false);

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/me', pagesRoutes);
app.use('/p', publicRoutes);

app.use((_req, res) => {
  return res.status(404).json({ message: 'Route not found' });
});

app.use((error, _req, res, _next) => {
  if (error && error.message === 'Only image uploads are allowed') {
    return res.status(400).json({ message: error.message });
  }

  if (error && error.name === 'MulterError') {
    return res.status(400).json({ message: error.message });
  }

  const statusCode = error.statusCode || 500;
  const message = error.message || 'Internal server error';

  return res.status(statusCode).json({ message });
});

module.exports = app;
