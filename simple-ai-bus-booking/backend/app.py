import json
import os
import sqlite3
from datetime import datetime, timedelta

import bcrypt
import openai
from dotenv import load_dotenv
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import (JWTManager, create_access_token,
                                get_jwt_identity, jwt_required)

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, '..', 'frontend'))
DB_PATH = os.path.join(BASE_DIR, 'database.db')

load_dotenv(os.path.join(BASE_DIR, '.env'))

app = Flask(__name__, static_folder=FRONTEND_DIR, static_url_path='')
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', 'dev-secret-key')
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'jwt-secret-key')
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)

CORS(app)
jwt = JWTManager(app)
openai.api_key = os.getenv('OPENAI_API_KEY', '')


def get_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def row_to_dict(row):
    return dict(row) if row else None


def fetch_all(query, args=()):
    conn = get_connection()
    cursor = conn.execute(query, args)
    rows = [row_to_dict(row) for row in cursor.fetchall()]
    conn.close()
    return rows


def fetch_one(query, args=()):
    conn = get_connection()
    cursor = conn.execute(query, args)
    row = cursor.fetchone()
    conn.close()
    return row_to_dict(row)


def execute(query, args=()):
    conn = get_connection()
    cursor = conn.execute(query, args)
    conn.commit()
    last_id = cursor.lastrowid
    conn.close()
    return last_id


@app.route('/')
def home():
    return app.send_static_file('index.html')


@app.route('/api/register', methods=['POST'])
def register():
    data = request.json or {}
    first_name = data.get('firstName', '').strip()
    last_name = data.get('lastName', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    phone = data.get('phone', '').strip()

    if not (first_name and last_name and email and password and phone):
        return jsonify({'error': 'Please provide all required fields.'}), 400

    existing = fetch_one('SELECT id FROM users WHERE email = ?', (email,))
    if existing:
        return jsonify({'error': 'A user with that email already exists.'}), 400

    password_hash = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
    execute(
        'INSERT INTO users (first_name, last_name, email, password, phone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        (first_name, last_name, email, password_hash, phone, datetime.utcnow(), datetime.utcnow()),
    )

    return jsonify({'message': 'Registration successful. Please log in.'}), 201


@app.route('/api/login', methods=['POST'])
def login():
    data = request.json or {}
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    user = fetch_one('SELECT * FROM users WHERE email = ?', (email,))
    if not user:
        return jsonify({'error': 'Invalid email or password.'}), 401

    if not bcrypt.checkpw(password.encode('utf-8'), user['password'].encode('utf-8')):
        return jsonify({'error': 'Invalid email or password.'}), 401

    access_token = create_access_token(identity=user['id'])
    user_data = {
        'id': user['id'],
        'firstName': user['first_name'],
        'lastName': user['last_name'],
        'email': user['email'],
        'phone': user['phone'],
    }

    return jsonify({'token': access_token, 'user': user_data})


@app.route('/api/buses', methods=['GET'])
def search_buses():
    source = request.args.get('source', '').strip()
    destination = request.args.get('destination', '').strip()
    date = request.args.get('date', '').strip()

    query = 'SELECT * FROM buses WHERE 1=1'
    params = []

    if source:
        query += ' AND LOWER(source) LIKE ?'
        params.append(f'%{source.lower()}%')
    if destination:
        query += ' AND LOWER(destination) LIKE ?'
        params.append(f'%{destination.lower()}%')
    if date:
        query += ' AND DATE(journey_date) = DATE(?)'
        params.append(date)

    buses = fetch_all(query, tuple(params))
    for bus in buses:
        bus['amenities'] = json.loads(bus['amenities']) if bus['amenities'] else []
        bus['journeyDate'] = bus['journey_date']
        bus['availableSeats'] = int(bus['available_seats'])
        bus['price'] = float(bus['price'])

    return jsonify({'buses': buses})


@app.route('/api/bus/<int:bus_id>/seats', methods=['GET'])
def bus_seats(bus_id):
    seats = fetch_all('SELECT * FROM seats WHERE bus_id = ? ORDER BY seat_number', (bus_id,))
    for seat in seats:
        seat['price'] = float(seat['price'])
    return jsonify({'seats': seats})


@app.route('/api/book', methods=['POST'])
@jwt_required()
def book_ticket():
    user_id = get_jwt_identity()
    data = request.json or {}
    bus_id = data.get('busId')
    seat_numbers = data.get('seatNumbers', [])
    passenger_name = data.get('passengerName', '').strip()

    if not bus_id or not seat_numbers or not passenger_name:
        return jsonify({'error': 'Bus, seats, and passenger name are required.'}), 400

    bus = fetch_one('SELECT * FROM buses WHERE id = ?', (bus_id,))
    if not bus:
        return jsonify({'error': 'Bus not found.'}), 404

    available_seats = fetch_all(
        'SELECT * FROM seats WHERE bus_id = ? AND seat_number IN ({}) AND status = ?'.format(','.join('?' for _ in seat_numbers)),
        tuple([bus_id] + seat_numbers + ['available'])
    )
    if len(available_seats) != len(seat_numbers):
        return jsonify({'error': 'One or more selected seats are no longer available.'}), 409

    total_fare = sum(float(seat['price']) for seat in available_seats)
    booking_id = f'BOOK{int(datetime.utcnow().timestamp())}{user_id}'
    journey_date = bus['journey_date']

    execute(
        'INSERT INTO bookings (booking_id, user_id, bus_id, seats, passenger_name, journey_source, journey_destination, journey_date, departure_time, arrival_time, base_fare, tax, total_fare, status, payment_status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        (
            booking_id,
            user_id,
            bus_id,
            json.dumps(seat_numbers),
            passenger_name,
            bus['source'],
            bus['destination'],
            journey_date,
            bus['departure_time'],
            bus['arrival_time'],
            total_fare,
            round(total_fare * 0.05, 2),
            round(total_fare * 1.05, 2),
            'pending',
            'pending',
            datetime.utcnow(),
            datetime.utcnow(),
        ),
    )

    for seat_number in seat_numbers:
        execute(
            'UPDATE seats SET status = ?, booked_by = ? WHERE bus_id = ? AND seat_number = ?',
            ('booked', user_id, bus_id, seat_number),
        )

    execute(
        'UPDATE buses SET available_seats = available_seats - ? WHERE id = ?',
        (len(seat_numbers), bus_id),
    )

    return jsonify({'message': 'Booking created.', 'bookingId': booking_id})


@app.route('/api/payment', methods=['POST'])
@jwt_required()
def process_payment():
    user_id = get_jwt_identity()
    data = request.json or {}
    booking_id = data.get('bookingId')

    booking = fetch_one('SELECT * FROM bookings WHERE booking_id = ? AND user_id = ?', (booking_id, user_id))
    if not booking:
        return jsonify({'error': 'Booking not found.'}), 404

    execute('UPDATE bookings SET payment_status = ?, status = ?, updated_at = ? WHERE booking_id = ?',
            ('completed', 'confirmed', datetime.utcnow(), booking_id))

    return jsonify({'message': 'Payment successful. Your seats are confirmed.'})


@app.route('/api/bookings', methods=['GET'])
@jwt_required()
def booking_history():
    user_id = get_jwt_identity()
    bookings = fetch_all('SELECT * FROM bookings WHERE user_id = ? ORDER BY created_at DESC', (user_id,))
    for booking in bookings:
        booking['seats'] = json.loads(booking['seats'])
        booking['total_fare'] = float(booking['total_fare'])
    return jsonify({'bookings': bookings})


@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json or {}
    message = data.get('message', '').strip()

    if not message:
        return jsonify({'error': 'Please send a message.'}), 400

    if openai.api_key:
        try:
            completion = openai.ChatCompletion.create(
                model='gpt-3.5-turbo',
                messages=[
                    {'role': 'system', 'content': 'You are a friendly bus travel assistant.'},
                    {'role': 'user', 'content': message},
                ],
                max_tokens=150,
                temperature=0.7,
            )
            reply = completion.choices[0].message.content.strip()
            return jsonify({'reply': reply})
        except Exception:
            pass

    fallback = get_local_reply(message)
    return jsonify({'reply': fallback})


def get_local_reply(message):
    message = message.lower()
    if 'hello' in message or 'hi' in message:
        return 'Hi there! I can help you search buses, choose seats, and complete your booking.'
    if 'search' in message or 'route' in message:
        return 'Use the search form to find buses by source, destination, and date. The app shows available seats for each bus.'
    if 'payment' in message or 'pay' in message:
        return 'To pay, complete your booking and then go to the payment page to confirm your ticket.'
    if 'history' in message or 'booking' in message:
        return 'Your booking history is visible under the Booking History section after logging in.'
    return 'I am here to help with bus booking questions. Try asking how to search for buses or select seats.'


@app.route('/<path:path>')
def static_file(path):
    if path.startswith('api/'):
        return jsonify({'error': 'Not found'}), 404
    return app.send_static_file(path)


if __name__ == '__main__':
    if not os.path.exists(DB_PATH):
        print('Database missing. Run seed.py first.')
    app.run(host='0.0.0.0', port=5000, debug=True)
