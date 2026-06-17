const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');

const bookingsStore = new Map();
let bookingCounter = 1;

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { tripType, from, to, departDate, returnDate, travelClass, passengers, amount, paymentStatus } = req.body;
    const user = req.user;

    if (!from || !to || !departDate) {
      return res.status(400).json({ error: 'from, to, and departDate are required' });
    }

    let created = null;

    if (process.env.MULESOFT_BASE_URL) {
      try {
        const axios = require('axios');
        const resp = await axios.post(`${process.env.MULESOFT_BASE_URL}/bookings`, {
          tripType, from, to, departDate, returnDate, travelClass, passengers, amount
        }, { timeout: 5000 });
        created = resp.data;
      } catch (err) {
        console.error('[FALLBACK] MuleSoft booking failed, using in-memory store:', err.message);
      }
    } else {
      console.log('[FALLBACK] MULESOFT_BASE_URL not set, using in-memory store for booking');
    }

    if (!created) {
      const bookingId = `BK${String(bookingCounter++).padStart(6, '0')}`;
      created = {
        bookingId,
        userId: user.sfId,
        passengerName: `${user.firstName} ${user.lastName}`,
        tripType: tripType || 'one-way',
        from,
        to,
        departDate,
        returnDate: returnDate || null,
        travelClass: travelClass || 'Economy',
        passengers: parseInt(passengers) || 1,
        amount: parseFloat(amount) || 0,
        paymentStatus: paymentStatus || 'Paid',
        status: 'Confirmed',
        createdAt: new Date().toISOString(),
        fallback: true
      };
      bookingsStore.set(bookingId, created);
    }

    res.status(201).json({
      message: 'Booking confirmed' + (created.fallback ? ' (using fallback storage)' : ''),
      bookingId: created.bookingId,
      booking: created
    });
  } catch (error) {
    console.error('Booking Error:', error);
    res.status(500).json({ error: 'Failed to create booking' });
  }
});

module.exports = router;
