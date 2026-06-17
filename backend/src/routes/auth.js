const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const authMiddleware = require('../middleware/auth');
const userStore = require('../services/userStore');

const JWT_SECRET = () => process.env.JWT_SECRET || 'fallback-secret';

router.post('/signup', async (req, res) => {
  try {
    const { email, password, firstName, lastName, phone, tier } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'Email, password, first name, and last name are required' });
    }

    if (process.env.SF_INSTANCE_URL && !userStore.isFallback()) {
      try {
        const sf = require('../salesforce/client');
        const UserService = require('../services/userService');

        const existingUser = await UserService.findByEmail(email);
        if (existingUser) {
          return res.status(400).json({ error: 'User with this email already exists' });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const sfUser = await UserService.create({ email, passwordHash, firstName, lastName, phone: phone || '', tier: tier || 'Silver' });

        const token = jwt.sign(
          { sfId: sfUser.Id, email, firstName, lastName, tier: tier || 'Silver' },
          JWT_SECRET(),
          { expiresIn: '24h' }
        );

        return res.status(201).json({
          message: 'User created successfully',
          token,
          user: { id: sfUser.Id, email, firstName, lastName, phone: phone || '', tier: tier || 'Silver' }
        });
      } catch (sfError) {
        console.error('[FALLBACK] Salesforce signup failed, switching to in-memory users:', sfError.message);
        userStore.activateFallback();
      }
    } else if (!process.env.SF_INSTANCE_URL) {
      console.log('[FALLBACK] using in-memory users (SF_INSTANCE_URL not set)');
      userStore.activateFallback();
    }

    if (userStore.users.has(email)) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userId = `fallback-user-${Date.now()}`;
    const user = { id: userId, email, passwordHash, firstName, lastName, phone: phone || '', tier: tier || 'Silver' };
    userStore.users.set(email, user);

    const token = jwt.sign(
      { sfId: userId, email, firstName, lastName, tier: user.tier },
      JWT_SECRET(),
      { expiresIn: '24h' }
    );

    res.status(201).json({
      message: 'User created successfully (using fallback storage)',
      token,
      user: { id: userId, email, firstName, lastName, phone: user.phone, tier: user.tier }
    });
  } catch (error) {
    console.error('Auth Signup Error:', error);
    res.status(500).json({ error: 'Failed to signup' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    if (process.env.SF_INSTANCE_URL && !userStore.isFallback()) {
      try {
        const UserService = require('../services/userService');
        const user = await UserService.findByEmail(email);
        if (!user) {
          return res.status(401).json({ error: 'Invalid login credentials' });
        }

        const isMatch = await bcrypt.compare(password, user.PasswordHash__c);
        if (!isMatch) {
          return res.status(401).json({ error: 'Invalid login credentials' });
        }

        const token = jwt.sign(
          { sfId: user.Id, email: user.Email__c, firstName: user.FirstName__c || '', lastName: user.LastName__c || '', tier: user.MembershipTier__c || 'Silver' },
          JWT_SECRET(),
          { expiresIn: '24h' }
        );

        return res.json({
          message: 'Login successful',
          token,
          user: {
            id: user.Id,
            email: user.Email__c,
            firstName: user.FirstName__c || '',
            lastName: user.LastName__c || '',
            phone: user.Phone__c || '',
            tier: user.MembershipTier__c || 'Silver'
          }
        });
      } catch (sfError) {
        console.error('[FALLBACK] Salesforce login failed, switching to in-memory users:', sfError.message);
        userStore.activateFallback();
      }
    } else if (!process.env.SF_INSTANCE_URL) {
      console.log('[FALLBACK] using in-memory users (SF_INSTANCE_URL not set)');
      userStore.activateFallback();
    }

    const user = userStore.users.get(email);
    if (!user) {
      return res.status(401).json({ error: 'Invalid login credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid login credentials' });
    }

    const token = jwt.sign(
      { sfId: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, tier: user.tier || 'Silver' },
      JWT_SECRET(),
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful (using fallback storage)',
      token,
      user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone || '', tier: user.tier || 'Silver' }
    });
  } catch (error) {
    console.error('Auth Login Error:', error);
    res.status(500).json({ error: 'Failed to login' });
  }
});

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
        console.error('[FALLBACK] Salesforce /me failed, switching to in-memory users:', sfError.message);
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
    console.error('Auth Me Error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

module.exports = router;
