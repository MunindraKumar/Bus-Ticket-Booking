import json
import os
import sqlite3
from datetime import datetime, timedelta

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DB_PATH = os.path.join(BASE_DIR, 'database.db')

SCHEMA = '''
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS buses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bus_name TEXT NOT NULL,
    bus_number TEXT NOT NULL,
    operator TEXT NOT NULL,
    total_seats INTEGER NOT NULL,
    available_seats INTEGER NOT NULL,
    source TEXT NOT NULL,
    destination TEXT NOT NULL,
    departure_time TEXT NOT NULL,
    arrival_time TEXT NOT NULL,
    duration TEXT NOT NULL,
    price REAL NOT NULL,
    amenities TEXT,
    journey_date TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seats (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bus_id INTEGER NOT NULL,
    seat_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available',
    price REAL NOT NULL,
    booked_by INTEGER,
    FOREIGN KEY(bus_id) REFERENCES buses(id)
);

CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL,
    bus_id INTEGER NOT NULL,
    seats TEXT NOT NULL,
    passenger_name TEXT NOT NULL,
    journey_source TEXT NOT NULL,
    journey_destination TEXT NOT NULL,
    journey_date TEXT NOT NULL,
    departure_time TEXT NOT NULL,
    arrival_time TEXT NOT NULL,
    base_fare REAL NOT NULL,
    tax REAL NOT NULL,
    total_fare REAL NOT NULL,
    status TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(bus_id) REFERENCES buses(id)
);
'''

SAMPLE_BUSES = [
    {
        'bus_name': 'Express Comfort',
        'bus_number': 'EX-301',
        'operator': 'CityLine',
        'total_seats': 30,
        'available_seats': 30,
        'source': 'New Delhi',
        'destination': 'Jaipur',
        'departure_time': '08:30 AM',
        'arrival_time': '12:45 PM',
        'duration': '4h 15m',
        'price': 799.00,
        'amenities': ['AC', 'WiFi', 'Charging Port'],
        'journey_date': (datetime.utcnow() + timedelta(days=2)).strftime('%Y-%m-%d'),
    },
    {
        'bus_name': 'Rainbow Cruiser',
        'bus_number': 'RB-412',
        'operator': 'Star Travels',
        'total_seats': 30,
        'available_seats': 30,
        'source': 'Mumbai',
        'destination': 'Pune',
        'departure_time': '10:00 AM',
        'arrival_time': '01:00 PM',
        'duration': '3h 0m',
        'price': 349.00,
        'amenities': ['AC', 'Blankets', 'Snack'],
        'journey_date': (datetime.utcnow() + timedelta(days=1)).strftime('%Y-%m-%d'),
    },
    {
        'bus_name': 'Sunrise Deluxe',
        'bus_number': 'SR-520',
        'operator': 'GoBus',
        'total_seats': 30,
        'available_seats': 30,
        'source': 'Bangalore',
        'destination': 'Mysore',
        'departure_time': '06:00 AM',
        'arrival_time': '09:15 AM',
        'duration': '3h 15m',
        'price': 279.50,
        'amenities': ['AC', 'Water Bottle', 'Recliner'],
        'journey_date': (datetime.utcnow() + timedelta(days=3)).strftime('%Y-%m-%d'),
    },
]


def create_database():
    with sqlite3.connect(DB_PATH) as conn:
        conn.executescript(SCHEMA)

        cursor = conn.cursor()
        cursor.execute('DELETE FROM buses')
        cursor.execute('DELETE FROM seats')
        cursor.execute('DELETE FROM users')
        cursor.execute('DELETE FROM bookings')

        for bus in SAMPLE_BUSES:
            cursor.execute(
                'INSERT INTO buses (bus_name, bus_number, operator, total_seats, available_seats, source, destination, departure_time, arrival_time, duration, price, amenities, journey_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
                (
                    bus['bus_name'],
                    bus['bus_number'],
                    bus['operator'],
                    bus['total_seats'],
                    bus['available_seats'],
                    bus['source'],
                    bus['destination'],
                    bus['departure_time'],
                    bus['arrival_time'],
                    bus['duration'],
                    bus['price'],
                    json.dumps(bus['amenities']),
                    bus['journey_date'],
                ),
            )
            bus_id = cursor.lastrowid
            seat_price = round(bus['price'] / 10, 2)
            for row in range(1, 6):
                for col in range(1, 7):
                    seat_number = f'{row}{chr(64 + col)}'
                    cursor.execute(
                        'INSERT INTO seats (bus_id, seat_number, status, price) VALUES (?, ?, ?, ?)',
                        (bus_id, seat_number, 'available', seat_price),
                    )

        default_password = bcrypt.hashpw('password123'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        cursor.execute(
            'INSERT OR IGNORE INTO users (first_name, last_name, email, password, phone, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
            ('Guest', 'User', 'guest@example.com', default_password, '9999999999', datetime.utcnow(), datetime.utcnow()),
        )
        conn.commit()


if __name__ == '__main__':
    import bcrypt

    create_database()
    print('Database created and seeded at', DB_PATH)
