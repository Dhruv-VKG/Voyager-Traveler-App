const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const userStore = require('../services/userStore');

router.get('/me', authMiddleware, async (req, res) => {
  try {
    if (process.env.SF_INSTANCE_URL && !userStore.isFallback()) {
      try {
        const sf = require('../salesforce/client');
        const records = await sf.query(
          `SELECT Id, Email__c, FirstName__c, LastName__c, Phone__c, MembershipTier__c FROM User__c WHERE Id = '${req.user.sfId}'`
        );

        if (!records || records.length === 0) {
          return res.status(404).json({ error: 'User not found' });
        }

        const u = records[0];
        return res.json({
          id: u.Id,
          email: u.Email__c,
          firstName: u.FirstName__c || '',
          lastName: u.LastName__c || '',
          phone: u.Phone__c || '',
          tier: u.MembershipTier__c || 'Silver'
        });
      } catch (sfError) {
        console.error('[FALLBACK] Salesforce /users/me failed, switching to in-memory users:', sfError.message);
        userStore.activateFallback();
      }
    } else if (!process.env.SF_INSTANCE_URL) {
      userStore.activateFallback();
    }

    let user = null;
    for (const userData of userStore.users.values()) {
      if (userData.id === req.user.sfId) { user = userData; break; }
    }

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone || '',
      tier: user.tier || 'Silver'
    });
  } catch (error) {
    console.error('Users Me Error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

module.exports = router;
