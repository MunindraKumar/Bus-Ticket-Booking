import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Bus from '../models/Bus.js';

const buses = [
  {
    busName: 'Horizon Express',
    busNumber: 'HX-101',
    operator: 'MetroTransit',
    totalSeats: 40,
    availableSeats: 40,
    source: 'Bangalore',
    destination: 'Chennai',
    departureTime: '22:00',
    arrivalTime: '06:30',
    distance: 350,
    duration: '8h 30m',
    price: 1200,
    amenities: ['Wi-Fi', 'AC', 'Recliner', 'Charging Points'],
    rating: 4.8,
    reviews: 124,
    busType: 'Sleeper',
    journeyDate: new Date(new Date().setDate(new Date().getDate() + 3)),
  },
  {
    busName: 'Silver Line',
    busNumber: 'SL-204',
    operator: 'CityLine',
    totalSeats: 42,
    availableSeats: 42,
    source: 'Mumbai',
    destination: 'Pune',
    departureTime: '08:00',
    arrivalTime: '11:30',
    distance: 150,
    duration: '3h 30m',
    price: 550,
    amenities: ['AC', 'Recliner', 'Snack', 'Blanket'],
    rating: 4.6,
    reviews: 89,
    busType: 'AC',
    journeyDate: new Date(new Date().setDate(new Date().getDate() + 2)),
  },
  {
    busName: 'Coastal Cruiser',
    busNumber: 'CC-330',
    operator: 'CoastLine',
    totalSeats: 36,
    availableSeats: 36,
    source: 'Goa',
    destination: 'Mangalore',
    departureTime: '14:30',
    arrivalTime: '21:00',
    distance: 400,
    duration: '6h 30m',
    price: 900,
    amenities: ['AC', 'Wi-Fi', 'Curtains', 'Entertainment'],
    rating: 4.7,
    reviews: 53,
    busType: 'Semi-Sleeper',
    journeyDate: new Date(new Date().setDate(new Date().getDate() + 5)),
  },
];

const generateSeats = (totalSeats, price) => {
  const seats = [];
  const rows = Math.ceil(totalSeats / 4);
  const seatLetters = ['A', 'B', 'C', 'D'];

  for (let row = 1; row <= rows; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const seatNumber = `${row}${seatLetters[col]}`;
      if (seats.length < totalSeats) {
        seats.push({ seatNumber, status: 'available', price, bookedBy: null });
      }
    }
  }

  return seats;
};

const seedDatabase = async () => {
  try {
    await connectDB();

    await User.deleteMany();
    await Bus.deleteMany();

    const adminUser = await User.create({
      firstName: 'System',
      lastName: 'Admin',
      email: 'admin@busticketsystem.com',
      password: 'Admin@123',
      phone: '+911234567890',
      role: 'admin',
      isVerified: true,
    });

    const seededBuses = await Promise.all(
      buses.map(async (bus) => Bus.create({
        ...bus,
        availableSeats: bus.totalSeats,
        seats: generateSeats(bus.totalSeats, bus.price),
      }))
    );

    console.log(`Created admin user: ${adminUser.email}`);
    console.log(`Seeded ${seededBuses.length} buses`);
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
};

seedDatabase();
