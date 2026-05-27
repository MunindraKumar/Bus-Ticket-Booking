# Setup Guide

## Backend

1. Copy `backend/.env.example` to `backend/.env`.
2. Update MongoDB connection and API keys.
3. Install dependencies:
   ```bash
   cd backend
   npm install
   ```
4. Seed demo data:
   ```bash
   npm run seed
   ```
5. Start development server:
   ```bash
   npm run dev
   ```

## Frontend

1. Copy `frontend/.env.example` to `frontend/.env`.
2. Install dependencies:
   ```bash
   cd frontend
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```

## Docker

From the repo root:

```bash
cd docker
docker-compose up --build
```

## Notes

- Use `OPENAI_API_KEY` for AI assistant features.
- For email notifications, configure SMTP settings in `backend/.env`.
- The admin user seeded by default is `admin@busticketsystem.com` with password `Admin@123`.
