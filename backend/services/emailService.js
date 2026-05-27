import nodemailer from 'nodemailer';
import config from '../config/env.js';

// Create transporter
const createTransporter = () => {
  if (!config.emailHost || !config.emailUser) {
    console.warn('Email configuration not set. Emails will not be sent.');
    return null;
  }

  return nodemailer.createTransport({
    host: config.emailHost,
    port: config.emailPort,
    secure: config.emailPort === 465,
    auth: {
      user: config.emailUser,
      pass: config.emailPass,
    },
  });
};

// Send email helper
const sendEmail = async (options) => {
  const transporter = createTransporter();

  if (!transporter) {
    console.log('Email not sent (configuration missing):', options.subject);
    return;
  }

  const mailOptions = {
    from: config.emailFrom,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${options.to}: ${options.subject}`);
  } catch (error) {
    console.error('Error sending email:', error.message);
  }
};

// Welcome email template
export const sendWelcomeEmail = async (to, name) => {
  const subject = 'Welcome to Bus Ticket System!';
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🚌 Welcome to Bus Ticket System!</h1>
        </div>
        <div class="content">
          <p>Hi ${name},</p>
          <p>Thank you for registering with Bus Ticket System! We're excited to help you book your bus tickets with ease.</p>
          <p>With our AI-powered platform, you can:</p>
          <ul>
            <li>Search and compare buses across multiple operators</li>
            <li>Get personalized recommendations</li>
            <li>Book tickets in just a few clicks</li>
            <li>Track your bookings in real-time</li>
            <li>Get instant refunds on cancellations</li>
          </ul>
          <a href="${config.frontendUrl}/search" class="button">Start Booking Now</a>
          <div class="footer">
            <p>Best regards,<br>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Hi ${name},\n\nThank you for registering with Bus Ticket System!\n\nStart booking your tickets now at ${config.frontendUrl}/search\n\nBest regards,\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

// Password reset email
export const sendPasswordResetEmail = async (to, name, resetToken) => {
  const subject = 'Password Reset Request - Bus Ticket System';
  const resetUrl = `${config.frontendUrl}/reset-password/${resetToken}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #f39c12; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .button { display: inline-block; background: #f39c12; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin-top: 20px; }
        .warning { background: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin-top: 20px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔐 Password Reset Request</h1>
        </div>
        <div class="content">
          <p>Hi ${name},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <a href="${resetUrl}" class="button">Reset Password</a>
          <div class="warning">
            <strong>⚠️ Important:</strong> This link will expire in 1 hour. If you didn't request this, please ignore this email.
          </div>
          <div class="footer">
            <p>Best regards,<br>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Hi ${name},\n\nClick the link below to reset your password:\n${resetUrl}\n\nThis link expires in 1 hour.\n\nIf you didn't request this, please ignore this email.\n\nBest regards,\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

// Booking confirmation email
export const sendBookingConfirmationEmail = async (to, name, booking) => {
  const subject = `Booking Confirmed - ${booking.bookingId}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .ticket { background: white; border: 2px dashed #38ef7d; padding: 20px; margin: 20px 0; border-radius: 10px; }
        .detail { display: flex; justify-content: space-between; margin: 10px 0; }
        .label { font-weight: bold; color: #666; }
        .value { color: #333; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎫 Booking Confirmed!</h1>
        </div>
        <div class="content">
          <p>Hi ${name},</p>
          <p>Your bus ticket has been booked successfully. Here are your booking details:</p>
          <div class="ticket">
            <h2 style="text-align: center; color: #11998e;">Booking ID: ${booking.bookingId}</h2>
            <div class="detail"><span class="label">Bus:</span><span class="value">${booking.busId?.busName || 'N/A'} (${booking.busId?.busNumber || 'N/A'})</span></div>
            <div class="detail"><span class="label">Route:</span><span class="value">${booking.journey?.source?.city || 'N/A'} → ${booking.journey?.destination?.city || 'N/A'}</span></div>
            <div class="detail"><span class="label">Date:</span><span class="value">${new Date(booking.journey?.departureDate).toLocaleDateString() || 'N/A'}</span></div>
            <div class="detail"><span class="label">Time:</span><span class="value">${booking.journey?.departureTime || 'N/A'} - ${booking.journey?.arrivalTime || 'N/A'}</span></div>
            <div class="detail"><span class="label">Seats:</span><span class="value">${booking.seats?.join(', ') || 'N/A'}</span></div>
            <div class="detail"><span class="label">Passengers:</span><span class="value">${booking.passengers?.length || 0}</span></div>
            <div class="detail"><span class="label">Total Fare:</span><span class="value" style="color: #11998e; font-weight: bold;">₹${booking.fare?.totalFare || 0}</span></div>
          </div>
          <p>Please arrive at the boarding point 15 minutes before departure.</p>
          <div class="footer">
            <p>Safe travels!<br>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Hi ${name},\n\nYour booking is confirmed!\n\nBooking ID: ${booking.bookingId}\nBus: ${booking.busId?.busName}\nRoute: ${booking.journey?.source?.city} → ${booking.journey?.destination?.city}\nDate: ${new Date(booking.journey?.departureDate).toLocaleDateString()}\nSeats: ${booking.seats?.join(', ')}\nTotal Fare: ₹${booking.fare?.totalFare}\n\nSafe travels!\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

// Booking cancellation email
export const sendBookingCancellationEmail = async (to, bookingId, refundAmount, reason) => {
  const subject = `Booking Cancelled - ${bookingId}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #e74c3c; color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .info { background: #e8f4fd; border-left: 4px solid #3498db; padding: 15px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>❌ Booking Cancelled</h1>
        </div>
        <div class="content">
          <p>Your booking <strong>${bookingId}</strong> has been cancelled.</p>
          <div class="info">
            <h3>Refund Information</h3>
            <p>Refund Amount: <strong>₹${refundAmount}</strong></p>
            <p>The refund will be processed to your original payment method within 5-7 business days.</p>
          </div>
          <p>We're sorry to see you go. We hope to serve you again soon!</p>
          <div class="footer">
            <p>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Your booking ${bookingId} has been cancelled.\n\nRefund Amount: ₹${refundAmount}\n\nThe refund will be processed within 5-7 business days.\n\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

// Payment success email
export const sendPaymentSuccessEmail = async (to, name, bookingId, amount) => {
  const subject = `Payment Successful - Booking ${bookingId}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .success { background: #d4edda; border: 1px solid #c3e6cb; padding: 15px; border-radius: 5px; margin: 20px 0; text-align: center; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>✅ Payment Successful</h1>
        </div>
        <div class="content">
          <div class="success">
            <h2>Payment Confirmed!</h2>
            <p>Amount: <strong>₹${amount}</strong></p>
          </div>
          <p>Hi ${name},</p>
          <p>Your payment for booking <strong>${bookingId}</strong> has been successfully processed.</p>
          <p>Your ticket has been confirmed. You will receive your booking details shortly.</p>
          <div class="footer">
            <p>Thank you for choosing Bus Ticket System!<br>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Hi ${name},\n\nYour payment of ₹${amount} for booking ${bookingId} was successful.\n\nThank you for choosing Bus Ticket System!\n\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

// Payment failure email
export const sendPaymentFailureEmail = async (to, name, bookingId, reason) => {
  const subject = `Payment Failed - Booking ${bookingId}`;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 20px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
        .warning { background: #fdecea; border: 1px solid #f5c6cb; padding: 15px; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⚠️ Payment Failed</h1>
        </div>
        <div class="content">
          <div class="warning">
            <h2>Payment was not processed</h2>
            <p>Reason: ${reason || 'Unknown error'}</p>
          </div>
          <p>Hi ${name},</p>
          <p>Unfortunately, your payment for booking <strong>${bookingId}</strong> could not be completed.</p>
          <p>Please try again or use a different payment method. If you need help, contact support.</p>
          <div class="footer">
            <p>The Bus Ticket System Team</p>
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  const text = `Hi ${name},\n\nYour payment for booking ${bookingId} failed.\nReason: ${reason || 'Unknown error'}\n\nPlease try again or contact support.\n\nThe Bus Ticket System Team`;

  await sendEmail({ to, subject, html, text });
};

export default {
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendBookingConfirmationEmail,
  sendBookingCancellationEmail,
  sendPaymentSuccessEmail,
  sendPaymentFailureEmail,
};