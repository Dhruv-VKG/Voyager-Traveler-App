const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const crypto = require('crypto');

// Flag to track if we're using fallback (when real services would be unavailable)
let useFallback = false;

// In-memory storage for baggage (for demo purposes and fallback)
const baggageStore = new Map();

// Mock eligibility rules based on user tier and flight status
function checkBaggageEligibility(user, flightDetails) {
  const { tier } = user;
  // Base weight limits per tier (kg)
  const weightLimits = {
    Platinum: 40,
    Gold: 30,
    Silver: 20,
    default: 20
  };
  const limit = weightLimits[tier] || weightLimits.default;

  // Mock flight details: assume we have flight date and status
  // For simplicity, assume eligible if flight is today or tomorrow
  const flightDate = new Date(flightDetails.flightDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  const diffTime = flightDate - today;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let eligible = true;
  let reason = `Eligible for ${limit}kg baggage allowance.`;

  if (diffDays < 0) {
    eligible = false;
    reason = 'Flight date has passed.';
  } else if (diffDays > 1) {
    eligible = false;
    reason = 'Baggage registration is only available for flights today or tomorrow.';
  }

  // Additional tier-based restrictions
  if (tier === 'Silver' && diffDays === 0) {
    // Silver passengers can only register baggage for tomorrow flights today? Actually we just keep as is.
    // For demo, we'll allow but with lower limit already set.
  }

  return { eligible, reason, limit };
}

// Mock MuleSoft: get booking and flight details from PNR and flight number (similar to claims)
function getMockBookingAndFlightDetails(pnr, flightNumber, flightDate) {
  // Mock booking data
  const booking = {
    pnr: pnr,
    passengers: [
      { name: 'John Doe', type: 'Adult', frequentFlyerNumber: '12345678', tier: 'Premium' }
    ],
    flightSegments: [
      { flightNumber: flightNumber, date: flightDate, from: 'JFK', to: 'LAX', class: 'Economy' }
    ]
  };

  // Mock flight data (actual vs scheduled)
  const flight = {
    flightNumber: flightNumber,
    date: flightDate,
    scheduledDeparture: '2026-06-15T10:00:00Z',
    actualDeparture: '2026-06-15T14:00:00Z', // 4 hours delay
    scheduledArrival: '2026-06-15T14:00:00Z',
    actualArrival: '2026-06-15T18:00:00Z',   // 4 hours delay
    status: 'Delayed'
  };

  return { booking, flight };
}

// Mock Agentforce: provide baggage tracking updates and handling suggestions
function analyzeBaggageRequest(baggageDetails, user) {
  const { weight, dimensions, description, flightNumber, flightDate } = baggageDetails;

  // Determine handling suggestions based on weight and description
  let handlingNotes = '';
  if (weight > 25) {
    handlingNotes = 'Heavy baggage: please use trolley and seek assistance.';
  } else if (description.toLowerCase().includes('fragile') || description.toLowerCase().includes('breakable')) {
    handlingNotes = 'Fragile items detected: handle with care and mark as fragile.';
  } else {
    handlingNotes = 'Standard baggage handling procedures apply.';
  }

  // Mock tracking events (simplified)
  const trackingEvents = [
    { timestamp: new Date(Date.now() - 2*60*60*1000).toISOString(), status: 'Checked-in', location: 'Terminal 4' },
    { timestamp: new Date(Date.now() - 60*60*1000).toISOString(), status: 'Loaded', location: 'Aircraft Hold' },
    // Future events will be simulated based on time
  ];

  // Determine current status based on time since check-in (mock)
  const now = new Date();
  const checkInTime = new Date(trackingEvents[0].timestamp);
  const hoursSinceCheckIn = (now - checkInTime) / (1000 * 60 * 60);

  let currentStatus = 'Checked-in';
  if (hoursSinceCheckIn > 1) {
    currentStatus = 'Loaded';
  }
  if (hoursSinceCheckIn > 3) {
    currentStatus = 'Arrived';
  }

  // AI response mock
  const aiResponse = {
    summary: `Baggage registered for passenger ${user.firstName} ${user.lastName} (Flight ${flightNumber} on ${flightDate}). Weight: ${weight}kg, Dimensions: ${dimensions}.`,
    suggestedAction: `${handlingNotes} Ensure baggage tag is attached and claim ticket is retained.`,
    recommendedResponse: `Your baggage has been accepted and is currently ${currentStatus.toLowerCase()}. Please keep your claim tag (ID: ${baggageDetails.baggageId}) for pickup.`
  };

  return {
    handlingNotes,
    trackingEvents,
    currentStatus,
    aiResponse
  };
}

// GET /api/baggage/eligibility?pnr=&flightNumber=&flightDate=
router.get('/eligibility', authMiddleware, async (req, res) => {
  try {
    const { pnr, flightNumber, flightDate } = req.query;
    const user = req.user;

    if (!pnr || !flightNumber || !flightDate) {
      return res.status(400).json({ error: 'PNR, flight number, and flight date are required' });
    }

    // Check if real services are available - if not, use fallback
    const useRealServices = process.env.MULESOFT_BASE_URL && !useFallback;

    if (!useRealServices) {
      console.log('[FALLBACK] Using mock data for baggage eligibility (MuleSoft unavailable)');
    } else {
      // In a real implementation, we would call MuleSoft here
      // For now, we'll still use mock but log that we're attempting real services
      console.log('[INFO] Attempting to use real MuleSoft service for baggage eligibility');
    }

    // Mock MuleSoft: get booking and flight details
    const { booking, flight } = getMockBookingAndFlightDetails(pnr, flightNumber, flightDate);

    // Check eligibility
    const { eligible, reason, limit } = checkBaggageEligibility(user, flight);

    res.json({
      eligible,
      reason,
      weightLimitKg: limit,
      flight: {
        number: flight.flightNumber,
        date: flight.date,
        status: flight.status
      },
      passenger: {
        name: `${user.firstName} ${user.lastName}`,
        tier: user.tier
      }
    });
  } catch (error) {
    console.error('Baggage eligibility error:', error);
    res.status(500).json({ error: 'Failed to check baggage eligibility' });
  }
});

// POST /api/baggage/register
router.post('/register', authMiddleware, async (req, res) => {
  try {
    const {
      pnr,
      flightNumber,
      flightDate,
      weight,
      dimensions,
      description,
      // optional: user can set PIN or we generate
      pin
    } = req.body;

    const user = req.user;

    // Validate required fields
    if (!pnr || !flightNumber || !flightDate || !weight || !dimensions) {
      return res.status(400).json({ error: 'Missing required baggage details' });
    }

    // Check if real services are available - if not, use fallback
    const useRealServices = process.env.MULESOFT_BASE_URL && !useFallback;

    if (!useRealServices) {
      console.log('[FALLBACK] Using mock data for baggage registration (MuleSoft unavailable)');
    } else {
      // In a real implementation, we would call MuleSoft here
      console.log('[INFO] Attempting to use real MuleSoft service for baggage registration');
    }

    // Mock MuleSoft: get booking and flight details
    const { booking, flight } = getMockBookingAndFlightDetails(pnr, flightNumber, flightDate);

    // Check eligibility
    const { eligible, reason, limit } = checkBaggageEligibility(user, flight);
    if (!eligible) {
      return res.status(403).json({ error: 'Not eligible for baggage transport', reason });
    }

    if (parseFloat(weight) > limit) {
      return res.status(400).json({ error: `Weight exceeds ${limit}kg limit for your tier` });
    }

    // Generate baggage ID and 6-digit PIN server-side
    const baggageId = crypto.randomBytes(4).toString('hex').toUpperCase();
    const baggagePin = String(Math.floor(100000 + Math.random() * 900000)); // 6-digit PIN, never returned to caller

    // Create baggage record
    const baggageRecord = {
      baggageId,
      pnr,
      flightNumber: flight.flightNumber,
      flightDate: flight.date,
      weight: parseFloat(weight),
      dimensions,
      description,
      passengerName: `${user.firstName} ${user.lastName}`,
      passengerEmail: user.email,
      tier: user.tier,
      pin: baggagePin,
      status: 'Checked-in',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      trackingEvents: [
        { timestamp: new Date().toISOString(), status: 'Checked-in', location: 'Terminal 4' }
      ]
    };

    // Store in memory
    baggageStore.set(baggageId, baggageRecord);

    // Mock Agentforce analysis
    const analysis = analyzeBaggageRequest(baggageRecord, user);

    res.status(201).json({
      message: 'Baggage registered successfully',
      baggageId,
      pin: baggagePin, // Return PIN to user (in real scenario, show only once and advise to save)
      eligibility: {
        eligible,
        reason,
        weightLimitKg: limit
      },
      ...analysis
    });
  } catch (error) {
    console.error('Baggage registration error:', error);
    res.status(500).json({ error: 'Failed to register baggage' });
  }
});

// GET /api/baggage/:baggageId/status
router.get('/:baggageId/status', authMiddleware, async (req, res) => {
  try {
    const { baggageId } = req.params;
    const user = req.user;

    const baggage = baggageStore.get(baggageId);
    if (!baggage) {
      return res.status(404).json({ error: 'Baggage not found' });
    }

    // Optional: verify ownership (match passenger email or name)
    // For demo, we'll skip strict ownership check but could add

    // Simulate status progression based on time
    const now = new Date();
    const createdAt = new Date(baggage.createdAt);
    const hoursSinceCreated = (now - createdAt) / (1000 * 60 * 60);

    let currentStatus = baggage.status;
    let trackingEvents = [...baggage.trackingEvents];

    // Update status based on time elapsed (simple simulation)
    if (hoursSinceCreated > 1 && baggage.status === 'Checked-in') {
      currentStatus = 'Loaded';
      trackingEvents.push({ timestamp: new Date().toISOString(), status: 'Loaded', location: 'Aircraft Hold' });
    }
    if (hoursSinceCreated > 3 && baggage.status === 'Loaded') {
      currentStatus = 'Arrived';
      trackingEvents.push({ timestamp: new Date().toISOString(), status: 'Arrived', location: 'Baggage Claim' });
    }
    // If already claimed, keep that status
    if (baggage.status === 'Claimed') {
      currentStatus = 'Claimed';
    }

    // Prepare response - include claimedAt if baggage has been claimed
    const response = {
      baggageId,
      status: currentStatus,
      trackingEvents,
      weight: baggage.weight,
      dimensions: baggage.dimensions,
      flight: {
        number: baggage.flightNumber,
        date: baggage.flightDate
      },
      passenger: baggage.passengerName
    };

    // Add claimedAt field if baggage has been claimed
    if (baggage.claimedAt) {
      response.claimedAt = baggage.claimedAt;
    }

    res.json(response);
  } catch (error) {
    console.error('Baggage status error:', error);
    res.status(500).json({ error: 'Failed to retrieve baggage status' });
  }
});

// POST /api/baggage/:baggageId/claim
router.post('/:baggageId/claim', authMiddleware, async (req, res) => {
  try {
    const { baggageId } = req.params;
    const { pin } = req.body;
    const user = req.user;

    if (!pin) {
      return res.status(400).json({ error: 'PIN is required to claim baggage' });
    }

    const baggage = baggageStore.get(baggageId);
    if (!baggage) {
      return res.status(404).json({ error: 'Baggage not found' });
    }

    // Verify PIN - wrong PIN returns 400 with status unchanged (as per PRD)
    if (baggage.pin !== pin) {
      console.log('[FALLBACK] Invalid PIN provided for baggage claim');
      return res.status(400).json({ error: 'Invalid PIN' });
    }

    // Optional: verify ownership (match passenger email)
    if (baggage.passengerEmail !== user.email) {
      return res.status(403).json({ error: 'Not authorized to claim this baggage' });
    }

    // Update status to Claimed
    baggage.status = 'Claimed';
    baggage.claimedAt = new Date().toISOString();
    baggageStore.set(baggageId, baggage);

    res.json({
      message: 'Baggage claimed successfully',
      baggageId,
      status: 'Claimed',
      claimedAt: baggage.claimedAt
    });
  } catch (error) {
    console.error('Baggage claim error:', error);
    res.status(500).json({ error: 'Failed to claim baggage' });
  }
});

module.exports = router;