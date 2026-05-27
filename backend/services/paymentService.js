import Stripe from 'stripe';
import config from '../config/env.js';

// Initialize Stripe
let stripe = null;
if (config.stripeSecretKey) {
  stripe = new Stripe(config.stripeSecretKey);
}

// Process Stripe payment
export const processStripePayment = async ({
  amount,
  currency,
  paymentMethodId,
  customerId,
  description,
}) => {
  if (!stripe) {
    return await processMockPayment({ amount, currency, paymentMethod: paymentMethodId });
  }

  try {
    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Convert to smallest currency unit
      currency,
      payment_method: paymentMethodId,
      customer: customerId,
      description,
      confirm: true,
      return_url: `${config.frontendUrl}/payment/success`,
      automatic_payment_methods: {
        enabled: true,
      },
    });

    return {
      success: paymentIntent.status === 'succeeded',
      response: paymentIntent,
    };
  } catch (error) {
    console.error('Stripe payment error:', error.message);
    return {
      success: false,
      error: {
        message: error.message,
        code: error.code,
      },
    };
  }
};

// Verify payment status
export const verifyPayment = async (transactionId) => {
  if (!stripe) {
    return { status: 'unknown' };
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(transactionId);
    return {
      status: paymentIntent.status,
      amount: paymentIntent.amount / 100,
      currency: paymentIntent.currency,
    };
  } catch (error) {
    console.error('Payment verification error:', error.message);
    return { status: 'error' };
  }
};

// Create refund
export const createRefund = async (paymentIntentId, amount = null) => {
  if (!stripe) {
    return {
      success: false,
      error: { message: 'Payment gateway not configured' },
    };
  }

  try {
    const refund = await stripe.refunds.create({
      payment_intent: paymentIntentId,
      amount: amount ? Math.round(amount * 100) : undefined,
      reason: 'requested_by_customer',
    });

    return {
      success: refund.status === 'succeeded',
      refund,
    };
  } catch (error) {
    console.error('Refund error:', error.message);
    return {
      success: false,
      error: { message: error.message },
    };
  }
};

// Create Stripe customer
export const createCustomer = async ({ email, name }) => {
  if (!stripe) {
    return null;
  }

  try {
    const customer = await stripe.customers.create({
      email,
      name,
    });
    return customer.id;
  } catch (error) {
    console.error('Create customer error:', error.message);
    return null;
  }
};

// Mock payment for development/testing
export const processMockPayment = async ({ amount, currency, paymentMethod }) => {
  // Simulate payment processing delay
  await new Promise(resolve => setTimeout(resolve, 1000));

  // 90% success rate for mock payments
  const success = Math.random() > 0.1;

  if (success) {
    return {
      success: true,
      response: {
        id: `mock_${Date.now()}`,
        amount,
        currency,
        status: 'succeeded',
        payment_method: paymentMethod,
      },
    };
  } else {
    return {
      success: false,
      error: { message: 'Mock payment failed - insufficient funds' },
    };
  }
};

export default {
  processStripePayment,
  verifyPayment,
  createRefund,
  createCustomer,
  processMockPayment,
};