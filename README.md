# AI Bus Ticket Booking System

A modern full-stack bus ticket booking platform with AI-powered recommendations, seat suggestions, fare prediction, and route optimization.

## ✨ Features

### Core Features
- **User Authentication** - Login and registration with JWT
- **Search Buses** - Find buses by route, date, and preferences
- **Seat Selection** - Interactive seat map with real-time availability
- **Ticket Booking** - Complete booking flow with passenger details
- **Payment Integration** - Secure payment processing (Stripe ready)
- **Booking History** - View and manage past bookings
- **User Profile** - Manage account and preferences

### AI-Powered Features
- **AI Travel Assistant** - Chat-based assistant for travel queries
- **Smart Recommendations** - Personalized bus suggestions
- **Fare Prediction** - AI-powered price estimates
- **Route Optimization** - Best route suggestions
- **Seat Suggestions** - Intelligent seat recommendations

### UI/UX Features
- **Responsive Design** - Works on desktop, tablet, and mobile
- **Dark/Light Mode** - Toggle between themes
- **Modern Interface** - Clean, intuitive design with Tailwind CSS
- **Real-time Updates** - Socket.io for live notifications

## 🛠️ Tech Stack

### Frontend
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router v6** - Client-side routing
- **Tailwind CSS** - Utility-first CSS framework
- **Zustand** - State management
- **Axios** - HTTP client
- **Framer Motion** - Animations

### Backend (Node.js)
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - Database (with Mongoose ODM)
- **JWT** - Authentication
- **Socket.io** - Real-time communication
- **OpenAI API** - AI chatbot and recommendations

### Backend (Python) - Alternative
- **Python 3.8+** - Programming language
- **Flask** - Web framework
- **SQLite** - Lightweight database
- **Flask-JWT-Extended** - JWT authentication
- **OpenAI API** - AI chatbot and recommendations

### DevOps
- **Docker** - Containerization
- **Nginx** - Reverse proxy

## 📁 Project Structure

```
bus-ticket-system/
├── backend/                    # Node.js backend
│   ├── config/                 # Configuration files
│   ├── controllers/            # Route controllers
│   ├── middleware/             # Express middleware
│   ├── models/                 # MongoDB models
│   ├── routes/                 # API routes
│   ├── services/               # Business logic services
│   ├── utils/                  # Utility functions
│   ├── database/               # Database seeding
│   ├── server.js               # Main server file
│   └── .env                    # Environment variables
├── frontend/                   # React frontend
│   ├── public/                 # Static assets
│   ├── src/
│   │   ├── components/         # Reusable components
│   │   ├── pages/              # Page components
│   │   ├── services/           # API services
│   │   ├── styles/             # CSS files
│   │   ├── utils/              # Utility functions
│   │   ├── App.js              # Main app component
│   │   ├── main.js             # Entry point
│   │   └── store.js            # Zustand store
│   ├── index.html              # HTML template
│   ├── vite.config.js          # Vite configuration
│   └── tailwind.config.js      # Tailwind configuration
├── database/                   # SQL schemas (for reference)
├── docker/                     # Docker configuration
├── docs/                       # Documentation
└── tests/                      # Test files
```

## 🚀 Quick Start

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- npm or yarn
- OpenAI API key (optional, for AI features)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd bus-ticket-system
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Copy environment file
cp .env.example .env

# Edit .env and configure:
# - MONGODB_URI: Your MongoDB connection string
# - JWT_SECRET: Your secret key for JWT
# - OPENAI_API_KEY: Your OpenAI API key (optional)
# - STRIPE_SECRET_KEY: Your Stripe key (optional)

# Install dependencies
npm install

# Seed the database with sample data
npm run seed

# Start the development server
npm run dev
```

The backend will be available at `http://localhost:5000`

### 3. Frontend Setup

```bash
# Open a new terminal and navigate to frontend directory
cd frontend

# Copy environment file
cp .env.example .env

# Install dependencies
npm install

# Start the development server
npm run dev
```

The frontend will be available at `http://localhost:5173`

### 4. Default Credentials

After seeding, you can login with:
- **Email:** admin@busticketsystem.com
- **Password:** Admin@123

---

## 🐍 Python Backend (Alternative)

If you prefer Python over Node.js, you can use the Python/Flask backend with SQLite database.

### Prerequisites
- Python 3.8 or higher
- pip (Python package manager)
- OpenAI API key (optional, for AI features)

### Setup Python Backend

```bash
# Navigate to Python backend directory
cd backend-python

# Copy environment file
cp .env.example .env

# (Optional) Edit .env and configure:
# - SECRET_KEY: Your secret key
# - OPENAI_API_KEY: Your OpenAI API key (optional)
# - STRIPE_SECRET_KEY: Your Stripe key (optional)

# Create virtual environment (recommended)
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Initialize and seed the database
python seed.py

# Start the Flask server
python app.py
```

The Python backend will be available at `http://localhost:5000`

### Python Backend Features
- Same API endpoints as Node.js backend
- SQLite database (no separate database setup needed)
- JWT authentication
- AI chatbot integration (with OpenAI API key)
- Compatible with the same React frontend

---

## 🐳 Docker Setup

Build and run with Docker Compose:

```bash
cd docker
docker-compose up --build
```

The application will be available at `http://localhost:80`

## 📱 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update profile |

### Buses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/buses` | Search buses |
| GET | `/api/buses/:id` | Get bus details |
| GET | `/api/buses/:id/seats` | Get available seats |

### Bookings
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings/my-bookings` | Get user bookings |
| GET | `/api/bookings/:id` | Get booking details |
| PUT | `/api/bookings/:id/cancel` | Cancel booking |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/payments/initialize` | Initialize payment |
| GET | `/api/payments/verify/:transactionId` | Verify payment |

### AI Features
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/chat` | Chat with AI assistant |
| POST | `/api/ai/recommendations` | Get AI recommendations |
| POST | `/api/ai/fare-prediction` | Predict fares |
| POST | `/api/ai/route-optimization` | Optimize route |
| POST | `/api/ai/seat-suggestions` | Get seat suggestions |

## 🎨 UI Components

### Key Components
- **Navbar** - Navigation bar with theme toggle and AI assistant button
- **AIChat** - Floating AI chat assistant
- **SeatSelection** - Interactive seat map
- **TicketCard** - Booking ticket display
- **Footer** - Page footer

### Pages
- **Home** - Landing page with features
- **Login/Register** - Authentication pages
- **Search** - Bus search interface
- **SeatSelection** - Seat selection page
- **Booking** - Booking details and passenger info
- **Payment** - Checkout page
- **Profile** - User dashboard

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Server
PORT=5000
NODE_ENV=development

# Database
MONGODB_URI=mongodb://localhost:27017/bus-ticket-system

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d

# OpenAI (optional)
OPENAI_API_KEY=your-openai-api-key

# Stripe (optional)
STRIPE_SECRET_KEY=your-stripe-key
STRIPE_PUBLISHABLE_KEY=your-stripe-publishable-key

# Email (optional)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-email-password

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
```

## 🧪 Testing

```bash
# Run backend tests
cd backend
npm test

# Run frontend tests
cd frontend
npm test
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📞 Support

For support, email support@busticketsystem.com or open an issue in the repository.

---

Built with ❤️ using React, Node.js, and AI