
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { env } = require('./config/env');
const apiRoutes = require('./routes');

const {
  notFoundHandler,
  errorHandler,
} = require('./middleware/errorMiddleware');

function createApp() {
  const app = express();

  // Security middleware
  app.use(helmet());

  // Allowed frontend origins
  const allowedOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'https://roxiler-store-rating-system-578e.vercel.app',
    ...env.corsOrigins,
  ];

  // CORS configuration
  const corsOptions = {
    origin: function (origin, callback) {
      // Allow requests without an origin (Postman, server-to-server)
      if (!origin) {
        return callback(null, true);
      }

      if (
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }

      console.error('CORS blocked origin:', origin);

      return callback(
        new Error(`CORS policy: Origin ${origin} is not allowed`)
      );
    },

    methods: [
      'GET',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],

    allowedHeaders: [
      'Content-Type',
      'Authorization',
    ],

    credentials: true,

    optionsSuccessStatus: 204,
  };

  app.use(cors(corsOptions));

  // Handle preflight requests
  app.options(/.*/, cors(corsOptions));

  // Body parser
  app.use(express.json({ limit: '1mb' }));

  app.use(express.urlencoded({ extended: true }));

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'Store Rating API is running',
      environment: env.nodeEnv,
    });
  });

  // API routes
  app.use('/api', apiRoutes);

  // 404 handler
  app.use(notFoundHandler);

  // Global error handler
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
