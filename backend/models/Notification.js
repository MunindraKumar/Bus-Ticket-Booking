import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['booking', 'payment', 'cancellation', 'promotion', 'system'],
      default: 'system',
    },
    relatedBooking: { type: Schema.Types.ObjectId, ref: 'Booking' },
    relatedPayment: { type: Schema.Types.ObjectId, ref: 'Payment' },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
  },
  { timestamps: true }
);

export default model('Notification', notificationSchema);
