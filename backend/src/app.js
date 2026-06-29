const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/user.routes');
const chatRoutes = require('./routes/chat.routes');
const recordingRoutes = require('./routes/recording.routes');
const documentRoutes = require('./routes/document.routes');
const formulaRoutes = require('./routes/formula.routes');
const statsRoutes = require('./routes/stats.routes');
const searchRoutes = require('./routes/search.routes');
const newsRoutes = require('./routes/news.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// --- Core middleware ---
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// --- Rate limiting ---
const limiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 200,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// --- Health check ---
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'mathematical-ai-backend' }));

// --- API routes ---
app.use('/api/auth', authRoutes);
app.use('/api/user', userRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/record', recordingRoutes);
app.use('/api/export', documentRoutes);
app.use('/api/formulas', formulaRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/news', newsRoutes);

// --- 404 ---
app.use((req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

// --- Centralized error handler ---
app.use(errorHandler);

module.exports = app;
