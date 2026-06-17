const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

// Mock exchange rates data
const mockRates = {
  USD: { EUR: 0.92, GBP: 0.79, JPY: 149.50, CAD: 1.35, AUD: 1.49 },
  EUR: { USD: 1.09, GBP: 0.86, JPY: 162.50, CAD: 1.47, AUD: 1.62 },
  GBP: { USD: 1.27, EUR: 1.16, JPY: 189.00, CAD: 1.71, AUD: 1.88 },
};

// GET /api/currency/rates?base=USD&symbols=EUR,GBP,JPY
router.get('/rates', authMiddleware, (req, res) => {
  const { base = 'USD', symbols } = req.query;

  if (!mockRates[base]) {
    return res.status(400).json({ error: 'Base currency not supported' });
  }

  let rates = mockRates[base];
  if (symbols) {
    const requestedSymbols = symbols.split(',');
    rates = {};
    requestedSymbols.forEach(symbol => {
      if (mockRates[base][symbol]) {
        rates[symbol] = mockRates[base][symbol];
      }
    });
  }

  res.json({
    base,
    rates,
    timestamp: new Date().toISOString(),
  });
});

// POST /api/currency/transfer
// Simulates a QR payment by returning a success message and a mock QR code image URL (using QuickChart)
router.post('/transfer', authMiddleware, (req, res) => {
  const { amount, currency, recipient } = req.body;

  // In a real app, you would process the payment and generate a QR code for the user to scan
  // For the hackathon, we'll return a mock QR code URL that encodes the payment details
  const paymentInfo = {
    amount,
    currency,
    recipient: recipient || 'Voyager Travel',
    timestamp: new Date().toISOString(),
  };

  // Encode the payment info as a JSON string for the QR code
  const qrText = JSON.stringify(paymentInfo);
  const qrUrl = `https://quickchart.io/qr?text=${encodeURIComponent(qrText)}&size=150`;

  res.json({
    message: 'Payment initiated. Please scan the QR code to complete the transaction.',
    qrCode: qrUrl,
    paymentInfo,
  });
});

module.exports = router;