const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

router.post('/create-intent', authMiddleware, async (req, res) => {
  try {
    const { amount, currency = 'usd' } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Valid amount is required' });
    }

    if (process.env.STRIPE_SECRET_KEY) {
      try {
        const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
        const paymentIntent = await stripe.paymentIntents.create({
          amount: Math.round(parseFloat(amount) * 100),
          currency: currency.toLowerCase(),
        });
        return res.json({ clientSecret: paymentIntent.client_secret });
      } catch (stripeError) {
        console.error('[FALLBACK] Stripe failed, using mock payment intent:', stripeError.message);
      }
    } else {
      console.log('[FALLBACK] STRIPE_SECRET_KEY not set, using mock payment intent');
    }

    const mockSecret = `pi_fallback_${Date.now()}_secret_mock`;
    res.json({ clientSecret: mockSecret, fallback: true });
  } catch (error) {
    console.error('Payment Error:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

module.exports = router;
