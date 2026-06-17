import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';

const Currency = () => {
  const { user, authAxios } = useAuth();
  const [rates, setRates] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [baseCurrency, setBaseCurrency] = useState('USD');
  const [targetCurrency, setTargetCurrency] = useState('EUR');
  const [amount, setAmount] = useState('');
  const [recipient, setRecipient] = useState('');
  const [transferResult, setTransferResult] = useState(null);
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState(null);

  // Fetch exchange rates on mount and when base currency changes
  useEffect(() => {
    const fetchRates = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await authAxios.get(`/currency/rates`, {
          params: { base: baseCurrency },
        });
        // Extract just the rates object from the response
        setRates(res.data.rates);
      } catch (err) {
        console.error('Failed to fetch rates:', err);
        setError('Failed to load exchange rates');
      } finally {
        setLoading(false);
      }
    };
    fetchRates();
  }, [baseCurrency, authAxios]);

  const handleTransfer = async (e) => {
    e.preventDefault();
    setTransferLoading(true);
    setTransferError(null);
    setTransferResult(null);

    try {
      const res = await authAxios.post(`/currency/transfer`, {
        amount: parseFloat(amount),
        currency: targetCurrency,
        recipient: recipient || `${user.firstName} ${user.lastName}`,
      });
      setTransferResult(res.data);
    } catch (err) {
      console.error('Transfer failed:', err);
      setTransferError('Failed to initiate transfer');
    } finally {
      setTransferLoading(false);
    }
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '40px' }}>Loading exchange rates...</div>;
  }

  if (error) {
    return <div style={{ textAlign: 'center', padding: '40px', color: '#E74C3C' }}>{error}</div>;
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ color: 'var(--icy)', marginBottom: '8px' }}>Live Currency + Transfer</h2>
          <p style={{ color: 'var(--slate)', margin: 0 }}>Real-time exchange rates and secure money transfer</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="live-badge" style={{ padding: 0 }}>
              <div className="dot" style={{ backgroundColor: '#2ECC71' }}></div>
              <span style={{ fontSize: '0.7rem', color: '#2ECC71' }}>LIVE</span>
            </div>
            <span style={{ fontSize: '0.9rem', color: 'var(--icy)' }}>(Rates update in real-time)</span>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div style={{ background: 'var(--glass)', padding: '24px', borderRadius: 'var(--r)', marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ color: 'var(--icy)', margin: '0 0 8px 0' }}>Welcome, {user?.firstName}!</h3>
            <p style={{ color: 'var(--slate)', margin: 0 }}>Membership: {user?.tier || 'Silver'}</p>
          </div>
        </div>
      </div>

      {/* Rates Table */}
      <div style={{ marginBottom: '32px' }}>
        <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Exchange Rates (1 {baseCurrency} =)</h3>
        {rates ? (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', padding: '12px', color: 'var(--slate)' }}>Currency</th>
                <th style={{ textAlign: 'left', padding: '12px', color: 'var(--slate)' }}>Rate</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(rates).map(([currency, rate]) => (
                <tr key={currency} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px', color: 'var(--icy)' }}>{currency}</td>
                  <td style={{ padding: '12px', color: 'var(--cobalt)' }}>{rate.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No rates available</p>
        )}
      </div>

      {/* Transfer Form */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Send Money via QR Code</h3>
        <form onSubmit={handleTransfer} style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--slate)' }}>Amount</label>
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
              style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--slate)' }}>Currency</label>
            <select
              value={targetCurrency}
              onChange={(e) => setTargetCurrency(e.target.value)}
              style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
            >
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="JPY">JPY</option>
              <option value="CAD">CAD</option>
              <option value="AUD">AUD</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', color: 'var(--slate)' }}>Recipient (Optional)</label>
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="Enter recipient name"
              style={{ width: '100%', padding: '12px', borderRadius: 'var(--r)', border: '1px solid var(--border)' }}
            />
          </div>

          <button
            type="submit"
            disabled={transferLoading || !amount}
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px' }}
          >
            {transferLoading ? 'Processing...' : 'Generate QR Code'}
          </button>
        </form>
      </div>

      {/* Transfer Result */}
      {transferResult && (
        <div style={{
          background: 'var(--glass)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--r)',
          padding: '24px',
          marginBottom: '24px'
        }}>
          <h3 style={{ color: 'var(--icy)', marginBottom: '16px' }}>Payment Initiated</h3>
          <p style={{ color: 'var(--slate)', marginBottom: '16px' }}>
            {transferResult.message}
          </p>
          <div style={{ textAlign: 'center' }}>
            <img
              src={transferResult.qrCode}
              alt="QR Code for payment"
              style={{ width: '150px', height: '150px', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}
            />
            <p style={{ marginTop: '12px', fontSize: '0.9rem', color: 'var(--slate)' }}>
              Scan the QR code with your wallet app to complete the payment of {amount} {targetCurrency}
            </p>
          </div>
          {transferResult.paymentInfo && (
            <div style={{ marginTop: '16px', padding: '12px', background: 'var(--glass)', border: '1px solid var(--border)', borderRadius: 'var(--r)' }}>
              <h4 style={{ color: 'var(--icy)', marginBottom: '8px' }}>Payment Details</h4>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Amount:</strong> {transferResult.paymentInfo.amount} {transferResult.paymentInfo.currency}
              </p>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Recipient:</strong> {transferResult.paymentInfo.recipient}
              </p>
              <p style={{ color: 'var(--slate)', margin: '4px 0' }}>
                <strong>Timestamp:</strong> {new Date(transferResult.paymentInfo.timestamp).toLocaleString()}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Currency;