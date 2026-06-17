const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const axios = require('axios');

router.post('/message', authMiddleware, async (req, res) => {
  try {
    const { message } = req.body;
    const user = req.user;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    // In a real implementation, we would forward this to Agentforce
    // For the hackathon, we'll mock Agentforce responses based on keywords

    // Mock Agentforce response
    const agentforceResponse = mockAgentforceResponse(message, user);

    res.json({ reply: agentforceResponse });
  } catch (error) {
    console.error('Chat Error:', error);
    // Graceful fallback so chat never hard-fails
    res.json({ reply: 'I am having trouble connecting to the AI service. Please try again later.' });
  }
});

/**
 * Mock Agentforce: Generate intelligent responses based on message content and user context
 */
function mockAgentforceResponse(message, user) {
  const messageLower = message.toLowerCase();
  const { firstName, tier } = user;

  // Greeting responses
  if (messageLower.includes('hello') || messageLower.includes('hi') ||
      messageLower.includes('hey') || messageLower.includes('greetings')) {
    return `Hello ${firstName}! I'm your Voyager AI Agent. How can I assist you with your travel needs today?`;
  }

  // Booking-related questions
  if (messageLower.includes('book') || messageLower.includes('booking') ||
      messageLower.includes('flight') || messageLower.includes('reserve')) {
    if (messageLower.includes('price') || messageLower.includes('cost') ||
        messageLower.includes('fare') || messageLower.includes('expensive')) {
      return `For the best fares, I recommend booking at least 3 weeks in advance. As a ${tier} member, you have access to exclusive discounts. Would you like me to help you check availability for specific dates?`;
    } else if (messageLower.includes('change') || messageLower.includes('modify') ||
               messageLower.includes('cancel')) {
      return `As a ${tier} member, you enjoy flexible change policies. Platinum and Gold members have waived change fees, while Silver members receive discounted changes. Would you like assistance with modifying an existing booking?`;
    } else {
      return `I'd be happy to help you with flight bookings! As a ${tier} member, you receive priority boarding and additional baggage allowance. What destinations are you considering?`;
    }
  }

  // Claims-related questions
  if (messageLower.includes('claim') || messageLower.includes('compensation') ||
      messageLower.includes('delay') || messageLower.includes('cancelled')) {
    if (messageLower.includes('status') || messageLower.includes('status') ||
        messageLower.includes('progress') || messageLower.includes('update')) {
      return `I can help you check the status of your claim. Do you have your case reference number handy? Alternatively, I can look up recent claims associated with your account.`;
    } else if (messageLower.includes('how long') || messageLower.includes('time')) {
      return `Claim processing typically takes 7-10 business days for review. As a ${tier} member, you may qualify for expedited processing. Would you like to submit a new claim or check on an existing one?`;
    } else {
      return `I assist with flight delay, cancellation, and service-related compensation claims. Based on your ${tier} status, you may be eligible for enhanced benefits. What type of issue are you experiencing?`;
    }
  }

  // Baggage-related questions
  if (messageLower.includes('baggage') || messageLower.includes('luggage') ||
      messageLower.includes('bag')) {
    if (messageLower.includes('lost') || messageLower.includes('missing') ||
        messageLower.includes('delayed')) {
      return `I'm sorry to hear about your baggage issue. As a ${tier} member, you have access to priority baggage tracing and may be eligible for essential item reimbursement. Have you already filed a baggage irregularity report at the airport?`;
    } else if (messageLower.includes('allowance') || messageLower.includes('weight') ||
               messageLower.includes('size') || messageLower.includes('fee')) {
      return `Baggage allowances vary by fare class and tier status: Platinum (40kg), Gold (30kg), Silver (20kg) plus standard fare class allowances. Would you like specific details for your upcoming flight?`;
    } else {
      return `I can help with baggage tracking, allowance inquiries, and damaged/missing item claims. What specific baggage concern do you have?`;
    }
  }

  // Loyalty/Membership questions
  if (messageLower.includes('tier') || messageLower.includes('membership') ||
      messageLower.includes('status') || messageLower.includes('benefit') ||
      messageLower.includes('reward') || messageLower.includes('point')) {
    const benefits = {
      Platinum: 'Platinum members enjoy: 40kg baggage allowance, priority boarding, lounge access, waived change fees, complimentary upgrades, and dedicated customer service.',
      Gold: 'Gold members enjoy: 30kg baggage allowance, priority boarding, discounted change fees, upgrade opportunities, and enhanced baggage tracking.',
      Silver: 'Silver members enjoy: standard baggage allowance, online check-in, and access to our basic customer service portal.'
    };
    return `Your current tier is ${tier}. ${benefits[tier] || benefits.Silver} Would you like to know about earning more points or tier requirements?`;
  }

  // Check-in/boarding questions
  if (messageLower.includes('check-in') || messageLower.includes('checkin') ||
      messageLower.includes('boarding') || messageLower.includes('gate') ||
      messageLower.includes('seat')) {
    if (messageLower.includes('early') || messageLower.includes('advance')) {
      return `As a ${tier} member, you can check in online starting 24 hours before departure (Platinum: 30 hours, Gold: 28 hours, Silver: 24 hours). Mobile boarding passes are available immediately after check-in.`;
    } else if (messageLower.includes('seat') || messageLower.includes('upgrade')) {
      return `Seat selection is complimentary for all members. Platinum and Gold members receive complimentary upgrade eligibility based on availability. Would you like assistance with seat selection for an upcoming flight?`;
    } else {
      return `I can help with check-in procedures, boarding times, gate information, and seat assignments. What specific information do you need for your upcoming travel?`;
    }
  }

  // General help/fallback
  return `Hello ${firstName}! I'm your Voyager AI Agent. I can assist you with flight bookings, claim submissions, baggage inquiries, loyalty program questions, and general travel assistance. How can I help you today?`;
}

module.exports = router;