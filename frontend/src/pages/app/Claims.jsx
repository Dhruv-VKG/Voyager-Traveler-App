import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const Claims = () => {
  const { user, authAxios } = useAuth();
  const [formData, setFormData] = useState({
    title: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
    frequentFlyerNumber: '',
    area: '',
    pnr: '',
    flightNumber: '',
    flightDate: '',
    sectorFrom: '',
    sectorTo: '',
    details: ''
  });
  const [submitStatus, setSubmitStatus] = useState({ idle: true, success: false, error: false, message: '' });
  const [areaOptions] = useState(['Pre-flight', 'Delays', 'Flight Cancellation']);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitStatus({ idle: false, success: false, error: false, message: 'Submitting...' });

    try {
      const res = await authAxios.post('/claims', {
        ...formData,
        title: formData.title || `${user?.firstName} ${user?.lastName}`
      });
      setSubmitStatus({
        idle: true,
        success: true,
        error: false,
        message: `Claim submitted successfully! Case ID: ${res.data.caseId}. ${res.data.compensation.notes}`
      });
    } catch (err) {
      console.error('Claim submission error:', err);
      setSubmitStatus({
        idle: true,
        success: false,
        error: true,
        message: 'Failed to submit claim. Please try again.'
      });
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div className="feature-card">
        <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Submit a Claim</h2>

        {/* User Profile Section (Read-only) */}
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

        <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Frequent Flyer Number</label>
            <input name="frequentFlyerNumber" value={formData.frequentFlyerNumber} onChange={handleInputChange} placeholder="Optional" style={{ width: '100%', boxSizing: 'border-box' }} />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Area</label>
            <select name="area" value={formData.area} onChange={handleInputChange} style={{ width: '100%' }}>
              <option value="">Select Area</option>
              {areaOptions.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>PNR (Booking Reference)</label>
            <input name="pnr" value={formData.pnr} onChange={handleInputChange} placeholder="e.g., AB12CD" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Flight Number</label>
            <input name="flightNumber" value={formData.flightNumber} onChange={handleInputChange} placeholder="e.g., XX123" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Flight Date</label>
            <input name="flightDate" type="date" value={formData.flightDate} onChange={handleInputChange} style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Sector From (Origin)</label>
            <input name="sectorFrom" value={formData.sectorFrom} onChange={handleInputChange} placeholder="e.g., JFK" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Sector To (Destination)</label>
            <input name="sectorTo" value={formData.sectorTo} onChange={handleInputChange} placeholder="e.g., LAX" style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Claim Details</label>
            <textarea name="details" value={formData.details} onChange={handleInputChange} rows="4" placeholder="Describe the issue in detail..." style={{ width: '100%', boxSizing: 'border-box' }} required />
          </div>

          <div style={{ gridColumn: '1 / -1', textAlign: 'right' }}>
            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '200px', padding: '12px 24px' }}
              disabled={submitStatus.idle === false}
            >
              {submitStatus.idle === false ? 'Submitting...' : 'Submit Claim'}
            </button>
          </div>
        </form>

        {/* Submission Status */}
        {submitStatus.success && (
          <div style={{ marginTop: '24px', padding: '16px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
            <p style={{ color: 'var(--icy)', fontSize: '1rem', marginBottom: '8px' }}>
              {submitStatus.message}
            </p>
          </div>
        )}
        {submitStatus.error && (
          <div style={{ marginTop: '24px', padding: '16px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
            <p style={{ color: '#E74C3C', fontSize: '1rem', marginBottom: '8px' }}>
              {submitStatus.message}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Claims;