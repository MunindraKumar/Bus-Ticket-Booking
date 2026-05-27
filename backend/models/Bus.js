import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const seatSchema = new Schema(
  {
    seatNumber: { type: String, required: true },
    status: { type: String, enum: ['available', 'booked', 'reserved'], default: 'available' },
    price: { type: Number, required: true },
    bookedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { _id: false }
);

const busSchema = new Schema(
  {
    busName: { type: String, required: true, trim: true },
    busNumber: { type: String, required: true, trim: true, unique: true },
    operator: { type: String, required: true, trim: true },
    totalSeats: { type: Number, required: true, min: 1 },
    availableSeats: { type: Number, required: true, min: 0 },
    source: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    departureTime: { type: String, required: true, trim: true },
    arrivalTime: { type: String, required: true, trim: true },
    distance: { type: Number, required: true },
    duration: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    amenities: [{ type: String, trim: true }],
    rating: { type: Number, default: 4.5 },
    reviews: { type: Number, default: 0 },
    busType: { type: String, default: 'AC', trim: true },
    journeyDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    seats: { type: [seatSchema], default: [] },
  },
  { timestamps: true }
);

export default model('Bus', busSchema);
