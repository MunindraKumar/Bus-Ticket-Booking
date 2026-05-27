import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const passengerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const journeySchema = new Schema(
  {
    source: {
      city: { type: String, default: '' },
      terminal: { type: String, default: '' },
    },
    destination: {
      city: { type: String, default: '' },
      terminal: { type: String, default: '' },
    },
    departureDate: { type: Date, required: true },
    departureTime: { type: String, required: true },
    arrivalTime: { type: String, required: true },
    boardingPoint: { type: String, default: '' },
    droppingPoint: { type: String, default: '' },
  },
  { _id: false }
);

const fareSchema = new Schema(
  {
    baseFare: { type: Number, required: true, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    totalFare: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'INR' },
  },
  { _id: false }
);

const bookingSchema = new Schema(
  {
    bookingId: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    busId: { type: Schema.Types.ObjectId, ref: 'Bus', required: true },
    seats: [{ type: String, required: true }],
    passengers: { type: [passengerSchema], required: true },
    journey: { type: journeySchema, required: true },
    fare: { type: fareSchema, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    specialRequests: { type: String, default: '' },
    emergencyContact: { type: String, default: '' },
    boardingPoint: { type: String, default: '' },
    droppingPoint: { type: String, default: '' },
    cancelReason: { type: String, default: '' },
    cancellationDate: { type: Date },
    refundAmount: { type: Number, default: 0 },
    refundStatus: {
      type: String,
      enum: ['pending', 'completed', 'none'],
      default: 'none',
    },
    payment: { type: Schema.Types.ObjectId, ref: 'Payment' },
  },
  { timestamps: true }
);

export default model('Booking', bookingSchema);
