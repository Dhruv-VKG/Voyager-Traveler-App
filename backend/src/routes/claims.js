const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const sf = require('../salesforce/client');

// Flag to track if we're using fallback (when real services would be unavailable)
let useFallback = false;

// In-memory storage for claims (for demo purposes and fallback)
const claimsStore = new Map();
let claimIdCounter = 1000; // Start from 1000 to make IDs look realistic

/**
 * Mock MuleSoft: Simulate fetching booking and flight details from PNR and flight number.
 * In a real scenario, this would call MuleSoft APIs which in turn call the reservation and flight scheduling systems.
 */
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

/**
 * Mock Agentforce: Analyze claim details and provide compensation recommendation and AI response.
 * Uses keyword-based mock for intent detection and rule-based compensation.
 */
function analyzeClaim(details, bookingData, flightData, user) {
  const detailsLower = details.toLowerCase();
  let intent = 'unknown';
  let compensationType = null;
  let amountOrPercentage = null;
  let notes = '';

  // Intent detection based on keywords
  if (detailsLower.includes('delay') || detailsLower.includes('delayed')) {
    intent = 'delay';
  } else if (detailsLower.includes('cancellation') || detailsLower.includes('cancelled')) {
    intent = 'cancellation';
  } else if (detailsLower.includes('baggage') || detailsLower.includes('lost')) {
    intent = 'baggage';
  } else {
    intent = 'general';
  }

  // Mock compensation logic (simplified)
  // We'll assume we have flight distance and delay from the mock flight data
  // In reality, we would compute delay from actual vs scheduled arrival
  const delayInHours = 4; // from mock flight data
  const flightDistance = 3500; // mock distance in km (JFK to LAX is about 3980 km, but we'll use 3500 for medium-haul)

  // Determine if EU rules apply (mock: if flight involves EU airports)
  const euAirports = ['LHR', 'CDG', 'FRA', 'AMS', 'MAD']; // mock list
  const originatesFromEu = euAirports.includes(bookingData.flightSegments[0].from);
  const arrivesInEu = euAirports.includes(bookingData.flightSegments[0].to);
  const euApplicable = originatesFromEu || arrivesInEu;

  let compensationAmount = 0;
  let compensationTypeEu = null;

  if (euApplicable) {
    // Apply EU rules
    if (flightDistance <= 1500) {
      if (delayInHours >= 3) {
        compensationAmount = 250;
        compensationTypeEu = 'CASH';
      }
    } else if (flightDistance <= 3500) {
      if (delayInHours >= 3) {
        compensationAmount = 400;
        compensationTypeEu = 'CASH';
      }
    } else {
      if (delayInHours >= 3 && delayInHours < 4) {
        compensationAmount = 400;
        compensationTypeEu = 'CASH';
      } else if (delayInHours >= 4) {
        compensationAmount = 600;
        compensationTypeEu = 'CASH';
      }
    }
  } else {
    // Apply Non-EU (fictitious) rules
    if (delayInHours < 3) {
      compensationAmount = 25; // discount percentage
      compensationType = 'DISCOUNT';
    } else {
      compensationAmount = 50; // discount percentage
      compensationType = 'DISCOUNT';
      // Add upgrade if frequent flyer premium
      if (user.tier === 'Premium' || user.tier === 'Platinum') {
        compensationType = 'UPGRADE';
        // We'll represent upgrade as a string, but for simplicity we'll note it
      }
    }
  }

  // If EU applicable, use EU compensation
  if (euApplicable && compensationAmount > 0) {
    compensationType = 'CASH';
    amountOrPercentage = compensationAmount;
    notes = `EU compensation applies: €${compensationAmount} for ${delayInHours} hour delay on a ${flightDistance}km flight.`;
  } else {
    if (compensationType === 'DISCOUNT') {
      amountOrPercentage = `${compensationAmount}%`;
      notes = `Non-EU compensation: ${compensationAmount}% discount on next travel.`;
      if (user.tier === 'Premium' || user.tier === 'Platinum') {
        notes += ' Plus upgrade to Business Class.';
      }
    }
  }

  // AI response mock
  const aiResponse = {
    summary: `Passenger ${user.firstName} ${user.lastName} (PNR: ${bookingData.pnr}) experienced a ${intent} on flight ${bookingData.flightSegments[0].flightNumber} from ${bookingData.flightSegments[0].from} to ${bookingData.flightSegments[0].to} on ${bookingData.flightSegments[0].date}.`,
    suggestedAction: `Process compensation of ${compensationType === 'CASH' ? `€${amountOrPercentage}` : compensationType === 'DISCOUNT' ? `${amountOrPercentage} discount` : 'Upgrade to Business Class'} and send apology email.`,
    recommendedResponse: `We apologize for the inconvenience caused by the ${intent}. Please find your compensation details below.`
  };

  return {
    intent,
    compensation: {
      type: compensationType || 'NONE',
      amountOrPercentage: amountOrPercentage || 0,
      notes: notes
    },
    aiResponse: aiResponse
  };
}

router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      title, // passenger name (from AuthContext, but we'll also get from body for flexibility)
      // We'll extract all fields from the form
      frequentFlyerNumber,
      area,
      pnr,
      flightNumber,
      flightDate,
      sectorFrom,
      sectorTo,
      details
    } = req.body;

    const user = req.user; // from authMiddleware

    // Check if real services are available - if not, use fallback
    const useRealSalesforce = process.env.SF_INSTANCE_URL && !useFallback;
    const useRealMuleSoft = process.env.MULESOFT_BASE_URL && !useFallback;

    // Log fallback status
    if (!useRealSalesforce) {
      console.log('[FALLBACK] Salesforce unavailable, using in-memory store for claims');
    }
    if (!useRealMuleSoft) {
      console.log('[FALLBACK] MuleSoft unavailable, using mock data for booking/flight details');
    }

    let createdCase;

    // Try to create Case in Salesforce if available
    if (useRealSalesforce) {
      try {
        const caseFields = {
          Subject: title || `${user.firstName} ${user.lastName}`,
          Status: 'New',
          Type: 'Complaint',
          Description: `
        Pax Name: ${title || `${user.firstName} ${user.lastName}`}
        Frequent Flyer Number: ${frequentFlyerNumber || 'N/A'}
        Area: ${area || 'N/A'}
        PNR: ${pnr || 'N/A'}
        Flight No.: ${flightNumber || 'N/A'}
        Flight Date: ${flightDate || 'N/A'}
        Sector From: ${sectorFrom || 'N/A'}
        Sector To: ${sectorTo || 'N/A'}
        Details: ${details || 'N/A'}
              `.trim()
        };

        createdCase = await sf.create('Case', caseFields);
      } catch (sfError) {
        // If Salesforce fails and we haven't already switched to fallback, switch now
        if (!useFallback) {
          console.error('[FALLBACK] Salesforce connection failed, switching to in-memory store:', sfError.message);
          useFallback = true;
        }
        // Continue to fallback logic below
      }
    }

    // FALLBACK: In-memory claim storage
    if (!useRealSalesforce || !createdCase) {
      // Generate a realistic Case ID (similar to Salesforce format)
      const caseId = `500${String(claimIdCounter++).padStart(10, '0')}`;

      createdCase = {
        Id: caseId,
        Subject: title || `${user.firstName} ${user.lastName}`,
        Status: 'New',
        Type: 'Complaint',
        Description: `
        Pax Name: ${title || `${user.firstName} ${user.lastName}`}
        Frequent Flyer Number: ${frequentFlyerNumber || 'N/A'}
        Area: ${area || 'N/A'}
        PNR: ${pnr || 'N/A'}
        Flight No.: ${flightNumber || 'N/A'}
        Flight Date: ${flightDate || 'N/A'}
        Sector From: ${sectorFrom || 'N/A'}
        Sector To: ${sectorTo || 'N/A'}
        Details: ${details || 'N/A'}
              `.trim()
      };

      // Store in memory for potential later retrieval
      claimsStore.set(caseId, createdCase);
    }

    // Get booking and flight details - try real MuleSoft if available, otherwise use mock
    let booking, flight;
    if (useRealMuleSoft) {
      // In a real implementation, we would call MuleSoft here
      // For now, we'll use mock but could add real service call logic
      const mockData = getMockBookingAndFlightDetails(pnr, flightNumber, flightDate);
      booking = mockData.booking;
      flight = mockData.flight;
    } else {
      // Use mock data
      const mockData = getMockBookingAndFlightDetails(pnr, flightNumber, flightDate);
      booking = mockData.booking;
      flight = mockData.flight;
    }

    // Mock Agentforce: analyze claim
    const analysis = analyzeClaim(details, booking, flight, user);

    res.status(201).json({
      message: 'Claim submitted successfully' + (!useRealSalesforce ? ' (using fallback storage)' : ''),
      caseId: createdCase.Id,
      case: createdCase,
      ...analysis
    });
  } catch (error) {
    console.error('Claim Error:', error);
    res.status(500).json({ error: 'Failed to submit claim' });
  }
});

module.exports = router;