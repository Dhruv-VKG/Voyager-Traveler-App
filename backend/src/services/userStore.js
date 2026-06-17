const bcrypt = require('bcryptjs');

const users = new Map();
let _fallback = false;
let _initialized = false;

const initializeFallback = () => {
  if (_initialized) return;
  _initialized = true;
  const hashedPassword = bcrypt.hashSync('Voyager123!', 10);
  users.set('test@voyager.com', {
    id: 'fallback-user-1',
    email: 'test@voyager.com',
    passwordHash: hashedPassword,
    firstName: 'Test',
    lastName: 'User',
    tier: 'Gold'
  });
  console.log('[FALLBACK] using in-memory users (test@voyager.com / Voyager123!)');
};

const activateFallback = () => {
  if (!_fallback) {
    _fallback = true;
    initializeFallback();
  }
};

const isFallback = () => _fallback;

module.exports = { users, activateFallback, isFallback };
