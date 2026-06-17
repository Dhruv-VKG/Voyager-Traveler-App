require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Mount Routers
const routes = {
  auth: require('./routes/auth'),
  users: require('./routes/users'),
  claims: require('./routes/claims'),
  booking: require('./routes/booking'),
  currency: require('./routes/currency'),
  baggage: require('./routes/baggage'),
  complaints: require('./routes/complaints'),
  chat: require('./routes/chat'),
  payments: require('./routes/payments'),
};

Object.entries(routes).forEach(([path, router]) => {
  app.use(`/api/${path}`, router);
});

app.listen(PORT, () => {
  console.log(`Voyager Backend running on port ${PORT}`);
});
