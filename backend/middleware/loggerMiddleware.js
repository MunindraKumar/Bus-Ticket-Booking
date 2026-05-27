import config from '../config/env.js';

// Custom logger middleware
const loggerMiddleware = (req, res, next) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.originalUrl;
  const ip = req.ip || req.connection.remoteAddress;
  const userAgent = req.get('User-Agent') || 'Unknown';

  // Log request
  if (config.nodeEnv === 'development') {
    console.log(`[${timestamp}] ${method} ${url} - IP: ${ip}`);
  }

  // Record response time
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;

    const logEntry = {
      timestamp,
      method,
      url,
      statusCode,
      duration: `${duration}ms`,
      ip,
      userAgent,
    };

    // Log in development
    if (config.nodeEnv === 'development') {
      console.log(`[${timestamp}] ${method} ${url} ${statusCode} - ${duration}ms`);
    }

    // Log errors in production
    if (statusCode >= 400) {
      console.error(`[ERROR] ${JSON.stringify(logEntry)}`);
    }

    // Could also write to file or external logging service
    // fs.appendFileSync('logs/access.log', JSON.stringify(logEntry) + '\n');
  });

  next();
};

// Request ID middleware - adds unique ID to each request
export const requestId = (req, res, next) => {
  const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  req.id = id;
  res.setHeader('X-Request-ID', id);
  next();
};

// Performance monitoring middleware
export const performanceMonitor = (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const duration = Number(end - start) / 1000000; // Convert to milliseconds

    if (duration > 1000) { // Log slow requests (>1s)
      console.warn(`[SLOW REQUEST] ${req.method} ${req.originalUrl} took ${duration.toFixed(2)}ms`);
    }
  });

  next();
};

export default loggerMiddleware;