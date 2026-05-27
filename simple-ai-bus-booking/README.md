# Simple Bus Ticket Booking System

A beginner-friendly bus ticket booking app built with **HTML**, **CSS**, **JavaScript**, **Python**, and **SQLite**.

## Features

- User **login** and **registration**
- **Search buses** by route and date
- **Seat selection** with available seat view
- **Ticket booking** flow
- **Payment simulation** page
- **Booking history**
- **AI chatbot assistant** for travel help
- Responsive **modern UI** for mobile and desktop

## Tech Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Python, Flask
- Database: SQLite
- Optional AI: OpenAI Chat API fallback with local assistant responses

## Folder Structure

```
simple-ai-bus-booking/
├── backend/
│   ├── app.py
│   ├── seed.py
│   ├── requirements.txt
│   ├── .env.example
│   └── database.db (created after seeding)
├── frontend/
│   ├── index.html
│   ├── styles.css
│   └── script.js
└── README.md
```

## Setup Instructions

### 1. Install Python dependencies

```bash
cd simple-ai-bus-booking/backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Seed the database

```bash
python seed.py
```

### 3. Run the backend server

```bash
python app.py
```

### 4. Open the app

Open your browser to: `http://localhost:5000`

## Optional AI Chat Setup

If you want to enable OpenAI responses for the chatbot, copy `.env.example` to `.env` and add your API key:

```bash
cp .env.example .env
```

Then edit `.env`:

```env
OPENAI_API_KEY=your_openai_api_key
```

If no API key is provided, the assistant uses built-in travel tips.

## Default Test Account

- Email: `guest@example.com`
- Password: `password123`

## Notes

- Payment is simulated for a beginner-friendly demo.
- The backend serves the frontend files, so no separate web server is required.
