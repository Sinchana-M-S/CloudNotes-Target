const express = require('express');
const cors = require('cors');
const path = require('path');
const { initializeDatabase } = require('./db');

// Updated to express-fileupload@1.1.9 or later to fix prototype pollution.
const fileUpload = require('express-fileupload');

// moment@2.29.1 is vulnerable to ReDoS; consider upgrading to a patched version.
const moment = require('moment');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// VULNERABLE: express-fileupload with no filename sanitization
app.use(fileUpload({
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  useTempFiles: true,
  tempFileDir: '/tmp/'
}));

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

// Database initialization promise (used by tests & server)
const dbReady = initializeDatabase().then(() => {
  // Register routes AFTER db is ready
  const authRoutes = require('./routes/auth');
  const notesRoutes = require('./routes/notes');
  const attachmentRoutes = require('./routes/attachments');
  const renderRoutes = require('./routes/render');

  app.use('/api/auth', authRoutes);
  app.use('/api/notes', notesRoutes);
  app.use('/api/attachments', attachmentRoutes);
  app.use('/api/render', renderRoutes);

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', app: 'CloudNotes', version: '1.0.0' });
  });

  // Serve frontend for all other routes
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  });
});

app.dbReady = dbReady;

module.exports = app;
