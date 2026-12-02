import crypto from 'crypto';

// Simulated payment gateway. All gateway details live here, so a real provider
// (Stripe, SSLCommerz, ...) could replace this file without touching the controllers.
// No card details are ever requested or stored.

export const currency = () => process.env.CURRENCY_LABEL || 'BDT';

// Step 1: describe a new payment attempt (the controller saves it as `pending`).
export function createPaymentIntent({ studentId, course }) {
  return {
    student: studentId,
    course: course._id,
    amount: course.price,
    currency: currency(),
    method: 'simulated',
    status: 'pending',
  };
}

// Step 2: "talk to the gateway" and report the outcome.
export function processOutcome(outcome) {
  const succeeded = outcome === 'success';
  return {
    status: succeeded ? 'succeeded' : 'failed',
    transactionId: `SIM-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
    paidAt: new Date(),
  };
}
