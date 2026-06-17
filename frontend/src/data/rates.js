const MOCK_RATES = [
  { pair: 'USD/MUR', rate: 45.25, change: '+0.15', changePercent: '+0.33%' },
  { pair: 'EUR/MUR', rate: 48.90, change: '-0.20', changePercent: '-0.41%' },
  { pair: 'GBP/MUR', rate: 56.75, change: '+0.05', changePercent: '+0.09%' },
  { pair: 'ZAR/MUR', rate: 2.45, change: '-0.03', changePercent: '-1.21%' },
  { pair: 'INR/MUR', rate: 0.55, change: '+0.01', changePercent: '+1.85%' },
];

export const getRates = () => {
  return Promise.resolve(MOCK_RATES);
};