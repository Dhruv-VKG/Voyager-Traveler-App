import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import PaymentModal from '../../components/ui/PaymentModal';

const Booking = () => {
  const { user, authAxios } = useAuth();
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [bookingData, setBookingData] = useState({
    tripType: 'one-way',
    from: '',
    to: '',
    departDate: '',
    returnDate: '',
    travelClass: 'Economy',
    passengers: 1,
    amount: 0
  });

  const handleInputChange = (e) => {
    setBookingData({ ...bookingData, [e.target.name]: e.target.value });
  };

  // Simple mock pricing logic
  const calculateAmount = () => {
    let base = 500;
    if (bookingData.travelClass === 'Business') base = 1200;
    if (bookingData.travelClass === 'First') base = 2500;
    const total = base * bookingData.passengers;
    setBookingData(prev => ({ ...prev, amount: total }));
  };

  const handlePaymentSuccess = async () => {
    setIsPaymentOpen(false);
    try {
      const res = await authAxios.post('/booking', {
        ...bookingData,
        paymentStatus: 'Paid'
      });
      alert(`Booking Confirmed! ID: ${res.data.bookingId}`);
    } catch (err) {
      alert('Payment succeeded but booking creation failed. Please contact support.');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="feature-card">
        <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Book Your Journey</h2>

        {/* User Profile Section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '32px',
          padding: '16px',
          background: 'var(--glass)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r)'
        }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--slate)' }}>Full Name</label>
            <span style={{ color: 'var(--icy)', fontWeight: 500 }}>{user?.firstName} {user?.lastName}</span>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--slate)' }}>Phone</label>
            <span style={{ color: 'var(--icy)', fontWeight: 500 }}>{user?.phone || 'N/A'}</span>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--slate)' }}>Membership</label>
            <span className={`status-badge ${user?.tier === 'Platinum' ? 'on-time' : user?.tier === 'Gold' ? 'boarding' : 'delayed'}`}>
              {user?.tier || 'Silver'}
            </span>
          </div>
        </div>

        <form onSubmit={(e) => e.preventDefault()} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Trip Type</label>
            <select name="tripType" value={bookingData.tripType} onChange={handleInputChange} style={{ width: '100%' }}>
              <option value="one-way">One Way</option>
              <option value="return">Return</option>
            </select>
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Travel Class</label>
            <select name="travelClass" value={bookingData.travelClass} onChange={handleInputChange} style={{ width: '100%' }}>
              <option value="Economy">Economy</option>
              <option value="Business">Business</option>
              <option value="First">First</option>
            </select>
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>From</label>
            <input name="from" value={bookingData.from} onChange={handleInputChange} placeholder="City or Airport" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>To</label>
            <input name="to" value={bookingData.to} onChange={handleInputChange} placeholder="City or Airport" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Departure Date</label>
            <input name="departDate" type="date" value={bookingData.departDate} onChange={handleInputChange} style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Return Date</label>
            <input name="returnDate" type="date" value={bookingData.returnDate} onChange={handleInputChange} style={{ width: '100%', boxSizing: 'border-box' }} />
          </div>

          <div style={{ textAlign: 'left' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Passengers</label>
            <input name="passengers" type="number" min="1" value={bookingData.passengers} onChange={handleInputChange} style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ textAlign: 'right', alignSelf: 'end' }}>
            <div style={{ marginBottom: '12px', fontSize: '1.2rem', color: 'var(--icy)', fontWeight: 600 }}>
              Estimated Total: <span style={{ color: 'var(--cobalt)' }}>${bookingData.amount}</span>
            </div>
            <button
              className="btn btn-primary"
              onClick={() => { calculateAmount(); setIsPaymentOpen(true); }}
              style={{ width: '200px' }}
            >
              Continue to Payment
            </button>
          </div>
        </form>
      </div>

      {isPaymentOpen && (
        <PaymentModal
          amount={bookingData.amount}
          onSucceeded={handlePaymentSuccess}
          onCancel={() => setIsPaymentOpen(false)}
        />
      )}
    </div>
  );
};

export default Booking;
