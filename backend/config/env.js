import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const config = {
  port: process.env.PORT || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/bus-ticket-system',
  jwtSecret: process.env.JWT_SECRET || 'default-jwt-secret-change-me',
  jwtExpire: process.env.JWT_EXPIRE || '7d',
  openaiKey: process.env.OPENAI_API_KEY,
  emailHost: process.env.EMAIL_HOST,
  emailPort: Number(process.env.EMAIL_PORT) || 587,
  emailUser: process.env.EMAIL_USER,
  emailPass: process.env.EMAIL_PASS,
  emailFrom: process.env.EMAIL_FROM || 'noreply@busticketsystem.com',
  stripeSecretKey: process.env.STRIPE_SECRET_KEY,
  stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  sessionSecret: process.env.SESSION_SECRET || 'default-session-secret',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 900000,
  rateLimitMaxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS, 10) || 100,
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE, 10) || 10485760,
  uploadPath: process.env.UPLOAD_PATH || './uploads',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@busticketsystem.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'Admin@123456',
};

const requiredEnvVars = ['jwtSecret', 'mongodbUri'];
const missingVars = requiredEnvVars.filter((varName) => !config[varName]);

if (missingVars.length > 0 && config.nodeEnv !== 'test') {
  console.warn(`Warning: Missing required environment variables: ${missingVars.join(', ')}`);
}

export default config;
