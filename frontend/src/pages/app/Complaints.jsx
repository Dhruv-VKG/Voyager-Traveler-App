import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

const Complaints = () => {
  const { user, authAxios } = useAuth();
  const [formData, setFormData] = useState({
    category: '',
    details: ''
  });
  const [submitStatus, setSubmitStatus] = useState({ idle: true, success: false, error: false, message: '' });
  const [categories] = useState(['Flight', 'Staff', 'Airport hazard']);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitStatus({ idle: false, success: false, error: false, message: 'Submitting...' });

    try {
      const res = await authAxios.post('/complaints', formData);
      setSubmitStatus({
        idle: true,
        success: true,
        error: false,
        message: `Complaint submitted successfully! Reference ID: ${res.data.caseId}`
      });
      // Reset form after successful submission
      setFormData({ category: '', details: '' });
    } catch (err) {
      console.error('Complaint submission error:', err);
      setSubmitStatus({
        idle: true,
        success: false,
        error: true,
        message: 'Failed to submit complaint. Please try again.'
      });
    }
  };

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto' }}>
      <div className="feature-card">
        <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Submit a Complaint</h2>

        {/* User Info Section (Read-only) */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '24px',
          padding: '16px',
          background: 'var(--glass)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r)'
        }}>
          <div>
            <h3 style={{ color: 'var(--icy)', margin: '0 0 8px 0' }}>Welcome, {user?.firstName}!</h3>
            <p style={{ color: 'var(--slate)', margin: 0 }}>Membership: {user?.tier || 'Silver'}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Category</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleInputChange}
              style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              required
            >
              <option value="">Select Category</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Details</label>
            <textarea
              name="details"
              value={formData.details}
              onChange={handleInputChange}
              rows="6"
              placeholder="Please describe your complaint in detail..."
              required
              style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
            />
          </div>

          <div style={{ gridColumn: '1 / -1', textAlign: 'right' }}>
            <button
              type="submit"
              disabled={submitStatus.idle === false}
              className="btn btn-primary"
              style={{ width: '200px', padding: '12px 24px' }}
            >
              {submitStatus.idle === false ? 'Submitting...' : 'Submit Complaint'}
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

export default Complaints;