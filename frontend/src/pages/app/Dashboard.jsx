import React, { useState } from 'react';
import FlightBoard from '../../components/FlightBoard';
import SearchStrip from '../../components/SearchStrip';
import AgentChat from '../../components/AgentChat';

const Dashboard = () => {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
      {/* Summary Stat Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
        gap: '20px',
        marginBottom: '32px'
      }}>
        <div className="feature-card" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--slate)', fontSize: '0.85rem', marginBottom: '8px' }}>Active Bookings</div>
          <div className="font-grotesk" style={{ fontSize: '2rem', color: 'var(--icy)', fontWeight: 700 }}>03</div>
        </div>
        <div className="feature-card" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--slate)', fontSize: '0.85rem', marginBottom: '8px' }}>Open Claims</div>
          <div className="font-grotesk" style={{ fontSize: '2rem', color: 'var(--icy)', fontWeight: 700 }}>01</div>
        </div>
        <div className="feature-card" style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--slate)', fontSize: '0.85rem', marginBottom: '8px' }}>Flights Tracked</div>
          <div className="font-grotesk" style={{ fontSize: '2rem', color: 'var(--icy)', fontWeight: 700 }}>12</div>
        </div>
      </div>

      {/* Search Strip */}
      <SearchStrip onSearch={setSearchQuery} />

      {/* Main Content */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '32px' }}>
        <FlightBoard filterQuery={searchQuery} />
      </div>

      {/* Floating Chat */}
      <AgentChat />
    </div>
  );
};

export default Dashboard;
