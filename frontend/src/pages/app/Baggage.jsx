import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';

const Baggage = () => {
  const { user, authAxios } = useAuth();
  const [step, setStep] = useState('eligibility'); // eligibility, registration, tracking, claimed
  const [eligibilityData, setEligibilityData] = useState(null);
  const [registrationData, setRegistrationData] = useState({
    pnr: '',
    flightNumber: '',
    flightDate: '',
    weight: '',
    dimensions: '',
    description: '',
    pin: ''
  });
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(null);
  const [baggageId, setBaggageId] = useState(null);
  const [baggagePin, setBaggagePin] = useState(null);
  const [statusData, setStatusData] = useState(null);
  const [statusError, setStatusError] = useState(null);
  const [claimPin, setClaimPin] = useState('');
  const [claimError, setClaimError] = useState(null);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const statusIntervalRef = useRef(null);

  // Eligibility check
  const checkEligibility = async () => {
    setLoading(true);
    setRegistrationError(null);
    setRegistrationSuccess(null);
    try {
      const res = await authAxios.get('/baggage/eligibility', {
        params: {
          pnr: registrationData.pnr,
          flightNumber: registrationData.flightNumber,
          flightDate: registrationData.flightDate
        }
      });
      setEligibilityData(res.data);
      setStep('registration');
    } catch (err) {
      console.error('Eligibility check failed:', err);
      setRegistrationError('Failed to check eligibility. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Register baggage
  const registerBaggage = async (e) => {
    e.preventDefault();
    setLoading(true);
    setRegistrationError(null);
    setRegistrationSuccess(null);
    try {
      const res = await authAxios.post('/baggage/register', registrationData);
      const id = res.data.baggageId;
      setRegistrationSuccess(res.data);
      setBaggageId(id);
      setBaggagePin(res.data.pin);
      setStep('tracking');
      startStatusPolling(id);
    } catch (err) {
      console.error('Registration failed:', err);
      setRegistrationError('Failed to register baggage. Please check details and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Status polling — receives the ID directly to avoid stale-closure issues
  const startStatusPolling = (id) => {
    if (statusIntervalRef.current) clearInterval(statusIntervalRef.current);
    statusIntervalRef.current = setInterval(async () => {
      try {
        const res = await authAxios.get(`/baggage/${id}/status`);
        setStatusData(res.data);
        if (res.data.status === 'Claimed') {
          clearInterval(statusIntervalRef.current);
          statusIntervalRef.current = null;
          setStep('claimed');
          setClaimSuccess(true);
        }
      } catch (err) {
        console.error('Status polling error:', err);
        setStatusError('Failed to update status');
      }
    }, 5000);
  };

  const stopStatusPolling = () => {
    if (statusIntervalRef.current) {
      clearInterval(statusIntervalRef.current);
      statusIntervalRef.current = null;
    }
  };

  // Claim baggage
  const claimBaggage = async () => {
    setLoading(true);
    setClaimError(null);
    setClaimSuccess(false);
    try {
      await authAxios.post(`/baggage/${baggageId}/claim`, { pin: claimPin });
      setClaimSuccess(true);
      setStep('claimed');
      // Update status data to reflect claimed
      const res = await authAxios.get(`/baggage/${baggageId}/status`);
      setStatusData(res.data);
    } catch (err) {
      console.error('Claim failed:', err);
      setClaimError('Invalid PIN or baggage not found. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopStatusPolling();
    };
  }, []);

  // Reset to eligibility
  const resetToEligibility = () => {
    stopStatusPolling();
    setStep('eligibility');
    setEligibilityData(null);
    setRegistrationData({
      pnr: '',
      flightNumber: '',
      flightDate: '',
      weight: '',
      dimensions: '',
      description: '',
      pin: ''
    });
    setRegistrationError(null);
    setRegistrationSuccess(null);
    setBaggageId(null);
    setBaggagePin(null);
    setStatusData(null);
    setStatusError(null);
    setClaimPin('');
    setClaimError(null);
    setClaimSuccess(false);
  };

  if (step === 'eligibility') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="feature-card">
          <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Baggage Transport Eligibility</h2>

          {/* User Info */}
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

          <form onSubmit={(e) => { e.preventDefault(); checkEligibility(); }} style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>PNR (Booking Reference)</label>
              <input
                name="pnr"
                value={registrationData.pnr}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, pnr: e.target.value }))}
                placeholder="e.g., AB12CD"
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Flight Number</label>
              <input
                name="flightNumber"
                value={registrationData.flightNumber}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, flightNumber: e.target.value }))}
                placeholder="e.g., XX123"
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Flight Date</label>
              <input
                name="flightDate"
                type="date"
                value={registrationData.flightDate}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, flightDate: e.target.value }))}
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '200px', padding: '12px 24px' }}
            >
              {loading ? 'Checking...' : 'Check Eligibility'}
            </button>
          </form>

          {eligibilityData && (
            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: 'var(--glass)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r)'
            }}>
              <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Eligibility Result</h3>
              <p style={{ color: eligibilityData.eligible ? 'var(--icy)' : '#E74C3C', marginBottom: '12px' }}>
                {eligibilityData.eligible ? '✅ Eligible' : '❌ Not Eligible'}
              </p>
              <p style={{ color: 'var(--slate)', marginBottom: '8px' }}>
                <strong>Reason:</strong> {eligibilityData.reason}
              </p>
              {eligibilityData.eligible && (
                <>
                  <p style={{ color: 'var(--slate)', marginBottom: '8px' }}>
                    <strong>Weight Limit:</strong> {eligibilityData.weightLimitKg}kg
                  </p>
                  <p style={{ color: 'var(--slate)', marginBottom: '8px' }}>
                    <strong>Flight:</strong> {eligibilityData.flight.number} on {new Date(eligibilityData.flight.date).toLocaleDateString()} ({eligibilityData.flight.status})
                  </p>
                  <p style={{ color: 'var(--slate)', marginBottom: '8px' }}>
                    <strong>Passenger:</strong> {eligibilityData.passenger.name} ({eligibilityData.passenger.tier})
                  </p>
                </>
              )}
            </div>
          )}

          {registrationError && (
            <div style={{ marginTop: '16px', padding: '12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)', color: '#E74C3C' }}>
              {registrationError}
            </div>
          )}
          {registrationSuccess && (
            <div style={{ marginTop: '16px', padding: '12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)', color: 'var(--icy)' }}>
              {registrationSuccess.message}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (step === 'registration') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="feature-card">
          <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Register Baggage</h2>

          {/* Eligibility Summary */}
          {eligibilityData && (
            <div style={{
              marginBottom: '24px',
              padding: '16px',
              background: 'var(--glass)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r)'
            }}>
              <h3 style={{ color: 'var(--icy)', marginBottom: '12px' }}>Eligibility Summary</h3>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Passenger:</strong> {eligibilityData.passenger.name} ({eligibilityData.passenger.tier})
              </p>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Flight:</strong> {eligibilityData.flight.number} on {new Date(eligibilityData.flight.date).toLocaleDateString()}
              </p>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Weight Limit:</strong> {eligibilityData.weightLimitKg}kg
              </p>
            </div>
          )}

          <form onSubmit={registerBaggage} style={{ display: 'grid', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Weight (kg)</label>
              <input
                name="weight"
                type="number"
                min="0.1"
                step="0.1"
                value={registrationData.weight}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, weight: e.target.value }))}
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Dimensions (LxWxH in cm)</label>
              <input
                name="dimensions"
                value={registrationData.dimensions}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, dimensions: e.target.value }))}
                placeholder="e.g., 55x35x25"
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>Description</label>
              <input
                name="description"
                value={registrationData.description}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="e.g., Black suitcase, fragile items inside"
                required
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: 'var(--slate)' }}>PIN (Optional — leave blank to auto-generate a 6-digit PIN)</label>
              <input
                name="pin"
                type="text"
                maxLength="6"
                value={registrationData.pin}
                onChange={(e) => setRegistrationData(prev => ({ ...prev, pin: e.target.value }))}
                placeholder="6-digit PIN (optional)"
                style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary"
              style={{ width: '200px', padding: '12px 24px' }}
            >
              {loading ? 'Registering...' : 'Register Baggage'}
            </button>
          </form>

          {registrationError && (
            <div style={{ marginTop: '16px', padding: '12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)', color: '#E74C3C' }}>
              {registrationError}
            </div>
          )}
          {registrationSuccess && (
            <div style={{ marginTop: '24px', padding: '24px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
              <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Baggage Registered Successfully!</h3>
              <p style={{ color: 'var(--slate)', marginBottom: '16px' }}>
                <strong>Baggage ID:</strong> {baggageId}
              </p>
              <p style={{ color: 'var(--slate)', marginBottom: '16px' }}>
                <strong>PIN:</strong> {baggagePin} <span style={{ fontSize: '0.85rem', color: '#E74C3C' }}> (Save this PIN - you will need it to claim your baggage)</span>
              </p>
              <p style={{ color: 'var(--slate)', marginBottom: '16px' }}>
                Your baggage is now checked in. You can track its status below.
              </p>
              <button
                onClick={() => setStep('tracking')}
                className="btn btn-ghost"
                style={{ width: '200px', padding: '12px 24px' }}
              >
                Go to Tracking
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (step === 'tracking') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="feature-card">
          <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Baggage Tracking</h2>

          {/* Baggage Info */}
          <div style={{
            marginBottom: '24px',
            padding: '16px',
            background: 'var(--glass)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r)'
          }}>
            <h3 style={{ color: 'var(--icy)', marginBottom: '12px' }}>Baggage Details</h3>
            <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
              <strong>Baggage ID:</strong> {baggageId}
            </p>
            <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
              <strong>Flight:</strong> {registrationData.flightNumber} on {new Date(registrationData.flightDate).toLocaleDateString()}
            </p>
            <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
              <strong>Weight:</strong> {registrationData.weight}kg
            </p>
            <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
              <strong>Dimensions:</strong> {registrationData.dimensions} cm
            </p>
            <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
              <strong>Description:</strong> {registrationData.description}
            </p>
          </div>

          {/* Status Display */}
          {statusData ? (
            <div style={{
              marginBottom: '24px',
              padding: '16px',
              background: 'var(--glass)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r)'
            }}>
              <h3 style={{ color: 'var(--icy)', marginBottom: '12px' }}>Current Status</h3>
              <p style={{
                color: statusData.status === 'Checked-in' ? '#F39C12' :
                       statusData.status === 'Loaded' ? '#3498DB' :
                       statusData.status === 'Arrived' ? '#2ECC71' :
                       statusData.status === 'Claimed' ? '#9B59B6' : 'var(--slate)',
                marginBottom: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                fontSize: '1.1rem'
              }}>
                {statusData.status}
              </p>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Last Update:</strong> {new Date(statusData.trackingEvents[statusData.trackingEvents.length - 1]?.timestamp || Date.now()).toLocaleTimeString()}
              </p>
              {statusData.trackingEvents && statusData.trackingEvents.length > 0 && (
                <div style={{ marginTop: '12px' }}>
                  <h4 style={{ color: 'var(--icy)', marginBottom: '8px' }}>Tracking History</h4>
                  {statusData.trackingEvents.map((event, index) => (
                    <div key={index} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: index < statusData.trackingEvents.length - 1 ? '1px solid var(--border)' : 'none'
                    }}>
                      <span style={{ color: 'var(--slate)' }}>{new Date(event.timestamp).toLocaleString()}</span>
                      <span style={{
                        color: event.status === 'Checked-in' ? '#F39C12' :
                               event.status === 'Loaded' ? '#3498DB' :
                               event.status === 'Arrived' ? '#2ECC71' :
                               event.status === 'Claimed' ? '#9B59B6' : 'var(--slate)',
                        fontWeight: 500
                      }}>
                        {event.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '24px', color: 'var(--slate)' }}>
              Loading status...
            </div>
          )}

          {/* Claim Section */}
          {!claimSuccess && (
            <div style={{
              marginTop: '24px',
              padding: '16px',
              background: 'var(--glass)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--r)'
            }}>
              <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Claim Baggage</h3>
              <p style={{ color: 'var(--slate)', marginBottom: '12px' }}>
                To claim your baggage upon arrival, please enter the PIN provided during registration.
              </p>
              <form onSubmit={(e) => { e.preventDefault(); claimBaggage(); }} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  maxLength="6"
                  value={claimPin}
                  onChange={(e) => setClaimPin(e.target.value)}
                  placeholder="Enter 6-digit PIN"
                  required
                  style={{
                    flex: 1,
                    padding: '12px',
                    borderRadius: 'var(--r)',
                    border: '1px solid var(--border)'
                  }}
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                  style={{ padding: '12px 24px' }}
                >
                  {loading ? 'Claiming...' : 'Claim Baggage'}
                </button>
              </form>
              {claimError && (
                <div style={{ marginTop: '12px', padding: '8px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)', color: '#E74C3C' }}>
                  {claimError}
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div style={{ marginTop: '24px', textAlign: 'center' }}>
            <button
              onClick={() => {
                stopStatusPolling();
                resetToEligibility();
              }}
              className="btn btn-ghost"
              style={{ padding: '12px 24px', marginRight: '12px' }}
            >
              Register Another Baggage
            </button>
            {!claimSuccess && (
              <button
                onClick={() => setStep('registration')}
                className="btn btn-ghost"
              >
                Edit Baggage Details
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (step === 'claimed') {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto' }}>
        <div className="feature-card">
          <h2 className="font-grotesk" style={{ marginBottom: '24px', color: 'var(--icy)' }}>Baggage Claimed</h2>

          <div style={{
            textAlign: 'center',
            padding: '40px',
            background: 'var(--glass)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r)'
          }}>
            <div style={{ fontSize: '48px', marginBottom: '24px' }}>✅</div>
            <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Baggage Successfully Claimed!</h3>
            <p style={{ color: 'var(--slate)', marginBottom: '24px' }}>
              Your baggage with ID <strong>{baggageId}</strong> has been claimed at <strong>{new Date(statusData?.claimedAt || Date.now()).toLocaleString()}</strong>.
            </p>
            <p style={{ color: 'var(--slate)', marginBottom: '24px' }}>
              Thank you for using Voyager Baggage Transport.
            </p>
            <button
              onClick={() => {
                stopStatusPolling();
                resetToEligibility();
              }}
              className="btn btn-primary"
              style={{ padding: '12px 24px' }}
            >
              Register Another Baggage
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default Baggage;