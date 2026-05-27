#!/usr/bin/env python3
"""
Database seeding script for the Python/Flask backend.
Run this script to populate the database with sample data.
"""

from app import app, db, User, Bus, Seat
from datetime import datetime, timedelta
import json

def seed_database():
    """Seed database with sample data"""
    with app.app_context():
        # Check if data already exists
        if User.query.first():
            print("Database already seeded!")
            return
        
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
        print("✅ Database seeded successfully!")
        print(f"📧 Admin user: admin@busticketsystem.com")
        print(f"🔑 Password: Admin@123")
        print(f"🚌 Created {len(buses_data)} buses with seats")

if __name__ == '__main__':
    seed_database()