const MOCK_FLIGHTS = [
  {
    id: 'FL101',
    flight: 'MK101',
    route: { code: 'CDG→MRU', from: 'Paris', to: 'Mauritius' },
    departure: '10:30',
    arrival: '18:45',
    travelClass: 'Business',
    status: 'On Time',
    action: null
  },
  {
    id: 'FL102',
    flight: 'MK102',
    route: { code: 'MRU→CDG', from: 'Mauritius', to: 'Paris' },
    departure: '23:15',
    arrival: '06:20',
    travelClass: 'Economy',
    status: 'Delayed',
    action: 'Manage →'
  },
  {
    id: 'FL103',
    flight: 'MK103',
    route: { code: 'MRU→JNB', from: 'Mauritius', to: 'Johannesburg' },
    departure: '08:00',
    arrival: '12:15',
    travelClass: 'First',
    status: 'Boarding',
    action: null
  },
  {
    id: 'FL104',
    flight: 'MK104',
    route: { code: 'JNB→MRU', from: 'Johannesburg', to: 'Mauritius' },
    departure: '15:30',
    arrival: '20:00',
    travelClass: 'Economy',
    status: 'Cancelled',
    action: 'Rebook →'
  },
  {
    id: 'FL105',
    flight: 'MK105',
    route: { code: 'MRU→FRA', from: 'Mauritius', to: 'Frankfurt' },
    departure: '21:00',
    arrival: '05:30',
    travelClass: 'Business',
    status: 'On Time',
    action: null
  }
];

export const getFlights = () => {
  return Promise.resolve(MOCK_FLIGHTS);
};
