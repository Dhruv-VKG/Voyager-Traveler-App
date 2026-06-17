import React, { useState, useEffect } from 'react';
import { getFlights } from '../data/flights';
import Spinner from './Spinner';

const FlightBoard = ({ filterQuery = '' }) => {
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    getFlights()
      .then(data => {
        setFlights(data);
        setLoading(false);
        setError(null);
      })
      .catch(err => {
        setError('Failed to load flight data');
        setLoading(false);
        console.error('Error loading flights:', err);
      });
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '200px',
        color: 'var(--slate)'
      }}>
        <Spinner size='3rem' />
        <p style={{ marginTop: '12px', fontSize: '0.9rem' }}>Loading flight operations board...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '200px',
        color: '#E74C3C'
      }}>
        <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem' }}>{error}</p>
        <button
          onClick={() => {
            setLoading(true);
            setError(null);
          }}
          className="btn btn-ghost btn-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  const filteredFlights = flights.filter(f =>
    f.flight.toLowerCase().includes(filterQuery.toLowerCase()) ||
    f.route.from.toLowerCase().includes(filterQuery.toLowerCase()) ||
    f.route.to.toLowerCase().includes(filterQuery.toLowerCase())
  );

  const getBadgeClass = (status) => {
    switch (status) {
      case 'On Time': return 'on-time';
      case 'Boarding': return 'boarding';
      case 'Delayed': return 'delayed';
      case 'Cancelled': return 'cancelled';
      default: return '';
    }
  };

  return (
    <div className="feature-card" style={{ overflowX: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h2 className="font-grotesk" style={{ margin: 0, color: 'var(--icy)' }}>Live Flight Operations</h2>
        <div className="live-badge">
          <div className="dot"></div>
          <span>LIVE</span>
        </div>
      </div>

      <table style={{
        width: '100%',
        borderCollapse: 'collapse',
        color: 'var(--slate)',
        fontSize: '0.9rem',
        textAlign: 'left'
      }}>
        <thead>
          <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--cobalt)', fontWeight: 600 }}>
            <th style={{ padding: '12px' }}>Flight</th>
            <th style={{ padding: '12px' }}>Route</th>
            <th style={{ padding: '12px' }}>Departure</th>
            <th style={{ padding: '12px' }}>Arrival</th>
            <th style={{ padding: '12px' }}>Class</th>
            <th style={{ padding: '12px' }}>Status</th>
            <th style={{ padding: '12px' }}>Action</th>
          </tr>
        </thead>
        <tbody>
          {filteredFlights.map(f => (
            <tr key={f.id} style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.2s ease' }} className="flight-row">
              <td style={{ padding: '12px', color: 'var(--icy)', fontWeight: 500 }}>{f.flight}</td>
              <td style={{ padding: '12px' }}>
                <span style={{ color: 'var(--icy)' }}>{f.route.code}</span>
                <span style={{ fontSize: '0.75rem', marginLeft: '8px', color: 'var(--slate)' }}>({f.route.from} → {f.route.to})</span>
              </td>
              <td style={{ padding: '12px' }}>{f.departure}</td>
              <td style={{ padding: '12px' }}>{f.arrival}</td>
              <td style={{ padding: '12px' }}>{f.travelClass}</td>
              <td style={{ padding: '12px' }}>
                <span className={`status-badge ${getBadgeClass(f.status)}`}>{f.status}</span>
              </td>
              <td style={{ padding: '12px' }}>
                {f.action && <button className="btn btn-ghost btn-sm">{f.action}</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default FlightBoard;
