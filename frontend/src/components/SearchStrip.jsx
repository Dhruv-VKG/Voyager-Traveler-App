import React, { useState } from 'react';

const SearchStrip = ({ onSearch }) => {
  const [activeTab, setActiveTab] = useState('Flights');
  const [query, setQuery] = useState('');
  const [fields, setFields] = useState({
    from: '',
    to: '',
    date: '',
    pax: '1 Adult, Economy'
  });

  const tabs = ['Flights', 'Hotels', 'Cars'];

  const handleSearch = (e) => {
    e.preventDefault();
    onSearch(query || fields.from || fields.to);
  };

  return (
    <div className="glass-card" style={{
      marginBottom: '32px',
      padding: '16px',
      maxWidth: '1200px',
      margin: '0 auto'
    }}>
      <div style={{ display: 'flex', gap: '12px', marginBottom: '20px' }}>
        {tabs.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`btn btn-sm ${activeTab === tab ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '8px 16px' }}
          >
            {tab}
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} style={{
        display: 'flex',
        gap: '12px',
        alignItems: 'flex-end',
        flexWrap: 'wrap'
      }}>
        <div style={{ flex: 1, minWidth: '200px', textAlign: 'left' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.75rem', color: 'var(--slate)' }}>From</label>
          <input
            type="text"
            placeholder="City or Airport"
            value={fields.from}
            onChange={e => setFields({...fields, from: e.target.value})}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ flex: 1, minWidth: '200px', textAlign: 'left' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.75rem', color: 'var(--slate)' }}>To</label>
          <input
            type="text"
            placeholder="City or Airport"
            value={fields.to}
            onChange={e => setFields({...fields, to: e.target.value})}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ flex: '0 1 150px', textAlign: 'left' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.75rem', color: 'var(--slate)' }}>Date</label>
          <input
            type="date"
            value={fields.date}
            onChange={e => setFields({...fields, date: e.target.value})}
            style={{ width: '100%', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ flex: '0 1 200px', textAlign: 'left' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.75rem', color: 'var(--slate)' }}>Pax / Class</label>
          <select
            value={fields.pax}
            onChange={e => setFields({...fields, pax: e.target.value})}
            style={{ width: '100%', boxSizing: 'border-box' }}
          >
            <option>1 Adult, Economy</option>
            <option>1 Adult, Business</option>
            <option>1 Adult, First</option>
            <option>2 Adults, Economy</option>
          </select>
        </div>

        <button type="submit" className="btn btn-primary" style={{ height: '45px', padding: '0 32px' }}>
          Search
        </button>
      </form>
    </div>
  );
};

export default SearchStrip;
