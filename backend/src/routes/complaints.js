const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const sf = require('../salesforce/client');

// Flag to track if we're using fallback (when real services would be unavailable)
let useFallback = false;

// In-memory storage for complaints (for demo purposes and fallback)
const complaintsStore = new Map();
let complaintIdCounter = 2000; // Start from 2000 to make IDs look realistic

/**
 * Mock Agentforce: Classify complaint severity and suggest response
 * Uses keyword-based mock for severity detection and response generation.
 */
function analyzeComplaint(details, category, user) {
  const detailsLower = details.toLowerCase();
  let severity = 'medium';
  let suggestedResponse = '';
  let priority = 'normal';

  // Severity detection based on keywords
  if (detailsLower.includes('injured') || detailsLower.includes('hurt') ||
      detailsLower.includes('emergency') || detailsLower.includes('unsafe')) {
    severity = 'high';
    priority = 'high';
  } else if (detailsLower.includes('lost') || detailsLower.includes('missed') ||
             detailsLower.includes('stranded') || detailsLower.includes('cancelled')) {
    severity = 'medium-high';
    priority = 'medium';
  } else if (detailsLower.includes('delayed') || detailsLower.includes('late') ||
             detailsLower.includes('rude') || detailsLower.includes('unprofessional')) {
    severity = 'medium';
    priority = 'medium';
  } else {
    severity = 'low';
    priority = 'low';
  }

  // Generate suggested response based on category and severity
  if (category === 'Flight') {
    if (severity === 'high') {
      suggestedResponse = 'We apologize for the serious disruption to your flight. Our team is investigating immediately and will contact you with compensation options within 24 hours.';
    } else if (severity === 'medium-high') {
      suggestedResponse = 'We understand this flight disruption caused significant inconvenience. Please allow us 4-6 hours to investigate and provide appropriate resolution.';
    } else if (severity === 'medium') {
      suggestedResponse = 'Thank you for bringing this flight issue to our attention. We are reviewing your case and will respond with next steps shortly.';
    } else {
      suggestedResponse = 'We appreciate your feedback regarding your flight experience. Our team will review this matter and respond accordingly.';
    }
  } else if (category === 'Staff') {
    if (severity === 'high') {
      suggestedResponse = 'We take allegations of staff misconduct very seriously. This has been escalated to our customer relations manager for immediate investigation.';
    } else if (severity === 'medium-high') {
      suggestedResponse = 'We apologize for any unprofessional behavior you experienced. This feedback has been forwarded to the relevant supervisor for review.';
    } else if (severity === 'medium') {
      suggestedResponse = 'Thank you for highlighting this staff interaction concern. We will address this with the appropriate team member.';
    } else {
      suggestedResponse = 'We appreciate your feedback about our staff. All comments are reviewed to help us improve our service.';
    }
  } else if (category === 'Airport hazard') {
    if (severity === 'high') {
      suggestedResponse = 'We take airport safety concerns seriously. This has been immediately forwarded to our airport operations safety team for investigation.';
    } else if (severity === 'medium-high') {
      suggestedResponse = 'Thank you for bringing this potential safety hazard to our attention. Our safety team is investigating this matter.';
    } else if (severity === 'medium') {
      suggestedResponse = 'We appreciate you reporting this airport facility concern. It has been logged for review by our operations team.';
    } else {
      suggestedResponse = 'Thank you for your observation regarding airport facilities. We regularly review such feedback to maintain safety standards.';
    }
  }

  // Mock AI response
  const aiResponse = {
    summary: `Passenger ${user.firstName} ${user.lastName} submitted a ${category.toLowerCase()} complaint regarding: "${details.substring(0, 100)}${details.length > 100 ? '...' : ''}".`,
    suggestedAction: `Process complaint with ${severity} severity. ${suggestedResponse}`,
    recommendedResponse: suggestedResponse
  };

  return {
    severity,
    priority,
    aiResponse: aiResponse
  };
}

router.post('/', authMiddleware, async (req, res) => {
  try {
    const {
      category,
      details
    } = req.body;

    const user = req.user;

    // Validate required fields
    if (!category || !details) {
      return res.status(400).json({ error: 'Category and details are required' });
    }

    // Check if real services are available - if not, use fallback
    const useRealSalesforce = process.env.SF_INSTANCE_URL && !useFallback;

    // Log fallback status
    if (!useRealSalesforce) {
      console.log('[FALLBACK] Salesforce unavailable, using in-memory store for complaints');
    }
    // Note: Agentforce is already mocked, so no need to check MULESOFT_BASE_URL here

    let createdCase;

    // Try to create Case in Salesforce if available
    if (useRealSalesforce) {
      try {
        const caseFields = {
          Subject: `Complaint: ${category} - ${user.firstName} ${user.lastName}`,
          Status: 'New',
          Type: 'Complaint',
          Category__c: category, // Assuming custom field for complaint category
          Description: `
        Category: ${category}
        Reporter: ${user.firstName} ${user.lastName}
        Email: ${user.email || 'N/A'}
        Phone: ${user.phone || 'N/A'}
        Membership Tier: ${user.tier || 'Silver'}
        Details: ${details}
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

    // FALLBACK: In-memory complaint storage
    if (!useRealSalesforce || !createdCase) {
      // Generate a realistic Case ID (similar to Salesforce format)
      const caseId = `500${String(complaintIdCounter++).padStart(10, '0')}`;

      createdCase = {
        Id: caseId,
        Subject: `Complaint: ${category} - ${user.firstName} ${user.lastName}`,
        Status: 'New',
        Type: 'Complaint',
        Category__c: category,
        Description: `
        Category: ${category}
        Reporter: ${user.firstName} ${user.lastName}
        Email: ${user.email || 'N/A'}
        Phone: ${user.phone || 'N/A'}
        Membership Tier: ${user.tier || 'Silver'}
        Details: ${details}
              `.trim()
      };

      // Store in memory for potential later retrieval
      complaintsStore.set(caseId, createdCase);
    }

    // Mock Agentforce analysis
    const analysis = analyzeComplaint(details, category, user);

    res.status(201).json({
      message: 'Complaint submitted successfully' + (!useRealSalesforce ? ' (using fallback storage)' : ''),
      caseId: createdCase.Id,
      case: createdCase,
      ...analysis
    });
  } catch (error) {
    console.error('Complaint Error:', error);
    res.status(500).json({ error: 'Failed to submit complaint' });
  }
});

module.exports = router;