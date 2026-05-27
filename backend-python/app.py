"""
AI Bus Ticket Booking System - Python/Flask Backend
A simple Flask API with SQLite database for bus ticket booking.
"""

import os
from datetime import datetime, timedelta
from functools import wraps

from flask import Flask, request, jsonify, g
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import (
    JWTManager, create_access_token, jwt_required, get_jwt_identity
)
from flask_migrate import Migrate
from dotenv import load_dotenv
import bcrypt
import openai

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)

# Configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///bus_ticket_system.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 604800))

# Initialize extensions
db = SQLAlchemy(app)
migrate = Migrate(app, db)
CORS(app, resources={r"/api/*": {"origins": os.getenv('FRONTEND_URL', 'http://localhost:5173')}})
jwt = JWTManager(app)

# OpenAI configuration (optional)
openai.api_key = os.getenv('OPENAI_API_KEY', '')

# ============== Models ==============

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    role = db.Column(db.String(20), default='user')
    is_verified = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    bookings = db.relationship('Booking', backref='user', lazy=True)
    
    def set_password(self, password):
        self.password = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    
    def check_password(self, password):
        return bcrypt.checkpw(password.encode('utf-8'), self.password.encode('utf-8'))
    
    def to_dict(self):
        return {
            'id': self.id,
            'firstName': self.first_name,
            'lastName': self.last_name,
            'email': self.email,
            'phone': self.phone,
            'role': self.role,
            'isVerified': self.is_verified,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }


class Bus(db.Model):
    __tablename__ = 'buses'
    
    id = db.Column(db.Integer, primary_key=True)
    bus_name = db.Column(db.String(100), nullable=False)
    bus_number = db.Column(db.String(20), unique=True, nullable=False)
    operator = db.Column(db.String(100), nullable=False)
    total_seats = db.Column(db.Integer, nullable=False)
    available_seats = db.Column(db.Integer, nullable=False)
    source = db.Column(db.String(100), nullable=False)
    destination = db.Column(db.String(100), nullable=False)
    departure_time = db.Column(db.String(20), nullable=False)
    arrival_time = db.Column(db.String(20), nullable=False)
    distance = db.Column(db.Integer, nullable=False)
    duration = db.Column(db.String(20), nullable=False)
    price = db.Column(db.Float, nullable=False)
    amenities = db.Column(db.Text)  # JSON string
    rating = db.Column(db.Float, default=4.5)
    reviews = db.Column(db.Integer, default=0)
    bus_type = db.Column(db.String(50), default='AC')
    journey_date = db.Column(db.DateTime, nullable=False)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    bookings = db.relationship('Booking', backref='bus', lazy=True)
    seats = db.relationship('Seat', backref='bus', lazy=True)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'busName': self.bus_name,
            'busNumber': self.bus_number,
            'operator': self.operator,
            'totalSeats': self.total_seats,
            'availableSeats': self.available_seats,
            'source': self.source,
            'destination': self.destination,
            'departureTime': self.departure_time,
            'arrivalTime': self.arrival_time,
            'distance': self.distance,
            'duration': self.duration,
            'price': self.price,
            'amenities': json.loads(self.amenities) if self.amenities else [],
            'rating': self.rating,
            'reviews': self.reviews,
            'busType': self.bus_type,
            'journeyDate': self.journey_date.isoformat() if self.journey_date else None,
            'isActive': self.is_active
        }


class Seat(db.Model):
    __tablename__ = 'seats'
    
    id = db.Column(db.Integer, primary_key=True)
    bus_id = db.Column(db.Integer, db.ForeignKey('buses.id'), nullable=False)
    seat_number = db.Column(db.String(10), nullable=False)
    status = db.Column(db.String(20), default='available')  # available, booked, reserved
    price = db.Column(db.Float, nullable=False)
    booked_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'seatNumber': self.seat_number,
            'status': self.status,
            'price': self.price
        }


class Booking(db.Model):
    __tablename__ = 'bookings'
    
    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.String(50), unique=True, nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    bus_id = db.Column(db.Integer, db.ForeignKey('buses.id'), nullable=False)
    seats = db.Column(db.Text, nullable=False)  # JSON string of seat numbers
    passengers = db.Column(db.Text, nullable=False)  # JSON string of passenger details
    journey_source = db.Column(db.String(100), nullable=False)
    journey_destination = db.Column(db.String(100), nullable=False)
    journey_date = db.Column(db.DateTime, nullable=False)
    departure_time = db.Column(db.String(20), nullable=False)
    arrival_time = db.Column(db.String(20), nullable=False)
    base_fare = db.Column(db.Float, nullable=False)
    tax = db.Column(db.Float, default=0)
    total_fare = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, confirmed, completed, cancelled
    payment_status = db.Column(db.String(20), default='pending')  # pending, completed, failed
    special_requests = db.Column(db.Text, nullable=True)
    boarding_point = db.Column(db.String(200), nullable=True)
    dropping_point = db.Column(db.String(200), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    def to_dict(self):
        import json
        return {
            'id': self.id,
            'bookingId': self.booking_id,
            'userId': self.user_id,
            'busId': self.bus_id,
            'seats': json.loads(self.seats) if self.seats else [],
            'passengers': json.loads(self.passengers) if self.passengers else [],
            'journey': {
                'source': self.journey_source,
                'destination': self.journey_destination,
                'date': self.journey_date.isoformat() if self.journey_date else None,
                'departureTime': self.departure_time,
                'arrivalTime': self.arrival_time,
                'boardingPoint': self.boarding_point,
                'droppingPoint': self.dropping_point
            },
            'fare': {
                'baseFare': self.base_fare,
                'tax': self.tax,
                'totalFare': self.total_fare,
                'currency': 'INR'
            },
            'status': self.status,
            'paymentStatus': self.payment_status,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }


# ============== Helper Functions ==============

def generate_booking_id():
    """Generate a unique booking ID"""
    import uuid
    return f"BK{datetime.now().strftime('%Y%m%d')}{str(uuid.uuid4())[:6].upper()}"


def json_serializer(obj):
    """JSON serializer for objects not serializable by default json code"""
    if isinstance(obj, datetime):
        return obj.isoformat()
    raise TypeError(f"Type {type(obj)} not serializable")


# ============== Routes ==============

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'Server is running', 'timestamp': datetime.utcnow().isoformat()})


# Auth Routes
@app.route('/api/auth/register', methods=['POST'])
def register():
    """Register a new user"""
    data = request.get_json()
    
    # Validate required fields
    required_fields = ['firstName', 'lastName', 'email', 'password', 'phone']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    # Check if user already exists
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'message': 'Email already registered'}), 400
    
    # Create new user
    user = User(
        first_name=data['firstName'],
        last_name=data['lastName'],
        email=data['email'],
        phone=data['phone']
    )
    user.set_password(data['password'])
    
    db.session.add(user)
    db.session.commit()
    
    # Generate JWT token
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'User registered successfully',
        'token': access_token,
        'user': user.to_dict()
    }), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    """User login"""
    data = request.get_json()
    
    if not data or 'email' not in data or 'password' not in data:
        return jsonify({'message': 'Email and password are required'}), 400
    
    user = User.query.filter_by(email=data['email']).first()
    
    if not user or not user.check_password(data['password']):
        return jsonify({'message': 'Invalid email or password'}), 401
    
    # Generate JWT token
    access_token = create_access_token(identity=user.id)
    
    return jsonify({
        'message': 'Login successful',
        'token': access_token,
        'user': user.to_dict()
    })


@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current user profile"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'message': 'User not found'}), 404
    
    return jsonify({'user': user.to_dict()})


@app.route('/api/auth/profile', methods=['PUT'])
@jwt_required()
def update_profile():
    """Update user profile"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'message': 'User not found'}), 404
    
    data = request.get_json()
    
    # Update allowed fields
    if 'firstName' in data:
        user.first_name = data['firstName']
    if 'lastName' in data:
        user.last_name = data['lastName']
    if 'phone' in data:
        user.phone = data['phone']
    
    db.session.commit()
    
    return jsonify({'user': user.to_dict()})


# Bus Routes
@app.route('/api/buses', methods=['GET'])
def search_buses():
    """Search buses by route and date"""
    source = request.args.get('source', '')
    destination = request.args.get('destination', '')
    date = request.args.get('date', '')
    
    query = Bus.query.filter_by(is_active=True)
    
    if source:
        query = query.filter(Bus.source.ilike(f'%{source}%'))
    if destination:
        query = query.filter(Bus.destination.ilike(f'%{destination}%'))
    if date:
        try:
            journey_date = datetime.fromisoformat(date)
            query = query.filter(db.func.date(Bus.journey_date) == journey_date.date())
        except ValueError:
            pass
    
    buses = query.all()
    return jsonify({'data': [bus.to_dict() for bus in buses]})


@app.route('/api/buses/<int:bus_id>', methods=['GET'])
def get_bus(bus_id):
    """Get bus details by ID"""
    bus = Bus.query.get(bus_id)
    
    if not bus:
        return jsonify({'message': 'Bus not found'}), 404
    
    return jsonify({'data': bus.to_dict()})


@app.route('/api/buses/<int:bus_id>/seats', methods=['GET'])
def get_available_seats(bus_id):
    """Get available seats for a bus"""
    bus = Bus.query.get(bus_id)
    
    if not bus:
        return jsonify({'message': 'Bus not found'}), 404
    
    available_seats = Seat.query.filter_by(bus_id=bus_id, status='available').all()
    
    return jsonify({'data': {'seats': [seat.to_dict() for seat in available_seats]}})


# Booking Routes
@app.route('/api/bookings', methods=['POST'])
@jwt_required()
def create_booking():
    """Create a new booking"""
    user_id = get_jwt_identity()
    data = request.get_json()
    
    # Validate required fields
    required_fields = ['busId', 'seats', 'passengers', 'journey']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    # Check if bus exists
    bus = Bus.query.get(data['busId'])
    if not bus:
        return jsonify({'message': 'Bus not found'}), 404
    
    import json
    
    # Calculate fare
    num_seats = len(data['seats'])
    base_fare = bus.price * num_seats
    tax = base_fare * 0.12  # 12% tax
    total_fare = base_fare + tax
    
    # Create booking
    booking = Booking(
        booking_id=generate_booking_id(),
        user_id=user_id,
        bus_id=data['busId'],
        seats=json.dumps(data['seats']),
        passengers=json.dumps(data['passengers']),
        journey_source=data['journey'].get('source', bus.source),
        journey_destination=data['journey'].get('destination', bus.destination),
        journey_date=datetime.fromisoformat(data['journey']['departureDate']) if isinstance(data['journey'].get('departureDate'), str) else bus.journey_date,
        departure_time=data['journey'].get('departureTime', bus.departure_time),
        arrival_time=data['journey'].get('arrivalTime', bus.arrival_time),
        base_fare=base_fare,
        tax=tax,
        total_fare=total_fare,
        special_requests=data.get('specialRequests'),
        boarding_point=data.get('boardingPoint'),
        dropping_point=data.get('droppingPoint')
    )
    
    db.session.add(booking)
    
    # Update bus available seats
    bus.available_seats -= num_seats
    
    # Mark seats as booked
    for seat_number in data['seats']:
        seat = Seat.query.filter_by(bus_id=bus.id, seat_number=seat_number).first()
        if seat:
            seat.status = 'booked'
            seat.booked_by = user_id
    
    db.session.commit()
    
    return jsonify({'data': booking.to_dict()}), 201


@app.route('/api/bookings/my-bookings', methods=['GET'])
@jwt_required()
def get_user_bookings():
    """Get current user's bookings"""
    user_id = get_jwt_identity()
    bookings = Booking.query.filter_by(user_id=user_id).order_by(Booking.created_at.desc()).all()
    
    return jsonify({'data': [booking.to_dict() for booking in bookings]})


@app.route('/api/bookings/<int:booking_id>', methods=['GET'])
@jwt_required()
def get_booking(booking_id):
    """Get booking details"""
    booking = Booking.query.get(booking_id)
    
    if not booking:
        return jsonify({'message': 'Booking not found'}), 404
    
    return jsonify({'data': booking.to_dict()})


# AI Routes
@app.route('/api/ai/chat', methods=['POST'])
@jwt_required()
def ai_chat():
    """Chat with AI assistant"""
    if not openai.api_key:
        return jsonify({
            'success': False,
            'message': 'AI service is not configured. Please add OPENAI_API_KEY to environment variables.'
        })
    
    data = request.get_json()
    message = data.get('message', '')
    history = data.get('history', [])
    
    if not message:
        return jsonify({'message': 'Message is required'}), 400
    
    try:
        messages = [
            {'role': 'system', 'content': 'You are a helpful AI travel assistant for a bus booking system. You help users find buses, make bookings, track their trips, and handle refunds/cancellations. Be friendly, concise, and helpful.'}
        ] + history + [{'role': 'user', 'content': message}]
        
        response = openai.ChatCompletion.create(
            model='gpt-3.5-turbo',
            messages=messages,
            max_tokens=500
        )
        
        return jsonify({
            'success': True,
            'message': response.choices[0].message.content
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'AI service error: {str(e)}'
        }), 500


@app.route('/api/ai/recommendations', methods=['POST'])
@jwt_required()
def ai_recommendations():
    """Get AI-powered recommendations"""
    if not openai.api_key:
        return jsonify({
            'success': False,
            'message': 'AI service is not configured.'
        })
    
    data = request.get_json()
    preferences = data.get('preferences', {})
    
    try:
        prompt = f"Based on user preferences: {preferences}, provide personalized bus travel recommendations."
        
        response = openai.ChatCompletion.create(
            model='gpt-3.5-turbo',
            messages=[{'role': 'user', 'content': prompt}],
            max_tokens=500
        )
        
        return jsonify({
            'success': True,
            'recommendations': response.choices[0].message.content
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500


# ============== Database Initialization ==============

def init_db():
    """Initialize database with tables"""
    with app.app_context():
        db.create_all()
        print("Database initialized successfully!")


def seed_database():
    """Seed database with sample data"""
    with app.app_context():
        # Check if data already exists
        if User.query.first():
            print("Database already seeded!")
            return
        
        import json
        
        # Create admin user
        admin = User(
            first_name='System',
            last_name='Admin',
            email='admin@busticketsystem.com',
            phone='+911234567890',
            role='admin',
            is_verified=True
        )
        admin.set_password('Admin@123')
        db.session.add(admin)
        
        # Create sample buses
        buses_data = [
            {
                'bus_name': 'Horizon Express',
                'bus_number': 'HX-101',
                'operator': 'MetroTransit',
                'total_seats': 40,
                'available_seats': 40,
                'source': 'Bangalore',
                'destination': 'Chennai',
                'departure_time': '22:00',
                'arrival_time': '06:30',
                'distance': 350,
                'duration': '8h 30m',
                'price': 1200,
                'amenities': json.dumps(['Wi-Fi', 'AC', 'Recliner', 'Charging Points']),
                'rating': 4.8,
                'reviews': 124,
                'bus_type': 'Sleeper',
                'journey_date': datetime.now() + timedelta(days=3)
            },
            {
                'bus_name': 'Silver Line',
                'bus_number': 'SL-204',
                'operator': 'CityLine',
                'total_seats': 42,
                'available_seats': 42,
                'source': 'Mumbai',
                'destination': 'Pune',
                'departure_time': '08:00',
                'arrival_time': '11:30',
                'distance': 150,
                'duration': '3h 30m',
                'price': 550,
                'amenities': json.dumps(['AC', 'Recliner', 'Snack', 'Blanket']),
                'rating': 4.6,
                'reviews': 89,
                'bus_type': 'AC',
                'journey_date': datetime.now() + timedelta(days=2)
            },
            {
                'bus_name': 'Coastal Cruiser',
                'bus_number': 'CC-330',
                'operator': 'CoastLine',
                'total_seats': 36,
                'available_seats': 36,
                'source': 'Goa',
                'destination': 'Mangalore',
                'departure_time': '14:30',
                'arrival_time': '21:00',
                'distance': 400,
                'duration': '6h 30m',
                'price': 900,
                'amenities': json.dumps(['AC', 'Wi-Fi', 'Curtains', 'Entertainment']),
                'rating': 4.7,
                'reviews': 53,
                'bus_type': 'Semi-Sleeper',
                'journey_date': datetime.now() + timedelta(days=5)
            }
        ]
        
        for bus_data in buses_data:
            bus = Bus(**bus_data)
            db.session.add(bus)
            
            # Create seats for this bus
            seat_letters = ['A', 'B', 'C', 'D']
            rows = (bus_data['total_seats'] + 3) // 4
            
            for row in range(1, rows + 1):
                for col in range(4):
                    if len(bus.seats) < bus_data['total_seats']:
                        seat = Seat(
                            bus_id=bus.id,
                            seat_number=f"{row}{seat_letters[col]}",
                            status='available',
                            price=bus_data['price']
                        )
                        db.session.add(seat)
        
        db.session.commit()
        print("Database seeded successfully!")
        print(f"Admin user: admin@busticketsystem.com / Admin@123")


# ============== Main ==============

if __name__ == '__main__':
    # Initialize database
    init_db()
    
    # Run the app
    app.run(
        host=os.getenv('HOST', '0.0.0.0'),
        port=int(os.getenv('PORT', 5000)),
        debug=os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    )