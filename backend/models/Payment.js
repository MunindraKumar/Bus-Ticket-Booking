import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const refundSchema = new Schema(
  {
    amount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'completed', 'rejected', 'none'],
      default: 'none',
    },
    initiatedAt: { type: Date },
    reason: { type: String, default: '' },
  },
  { _id: false }
);

const paymentSchema = new Schema(
  {
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'INR' },
    paymentMethod: {
      type: String,
      enum: ['credit_card', 'debit_card', 'upi', 'wallet', 'netbanking'],
      default: 'credit_card',
    },
    transactionId: { type: String, required: true, unique: true },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed'],
      default: 'pending',
    },
    gatewayResponse: { type: Schema.Types.Mixed },
    failureReason: { type: String, default: '' },
    attempts: { type: Number, default: 1 },
    maxAttempts: { type: Number, default: 3 },
    refund: { type: refundSchema, default: () => ({}) },
  },
  { timestamps: true }
);

export default model('Payment', paymentSchema);
