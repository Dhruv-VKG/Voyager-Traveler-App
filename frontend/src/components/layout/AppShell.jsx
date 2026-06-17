import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const AppShell = () => {
  const { user, logout } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const tabs = [
    { name: 'Dashboard', path: '/app' },
    { name: 'Booking', path: '/app/booking' },
    { name: 'Claims', path: '/app/claims' },
    { name: 'Currency', path: '/app/currency' },
    { name: 'Baggage', path: '/app/baggage' },
    { name: 'Complaints', path: '/app/complaints' },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--navy)' }}>
      <nav className="glass-card" style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 24px',
        height: '70px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="live-badge" style={{ padding: 0 }}>
            <div className="dot"></div>
            <span style={{ fontWeight: 700, fontSize: '1.2rem', color: 'white', marginLeft: '8px' }}>VOYAGER</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '20px' }}>
          {/* Mobile menu button */}
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            style={{
              display: 'none',
              background: 'transparent',
              border: 'none',
              color: 'var(--slate)',
              fontSize: '1.5rem',
              cursor: 'pointer',
              padding: 0
            }}
          >
            ☰
          </button>

          {/* Desktop tabs */}
          <div style={{ display: isMenuOpen ? 'none' : 'flex', gap: '20px' }}>
            {tabs.map(tab => (
              <NavLink
                key={tab.path}
                to={tab.path}
                style={({ isActive }) => ({
                  color: isActive ? 'var(--cobalt)' : 'var(--slate)',
                  textDecoration: 'none',
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  transition: 'color 0.3s ease'
                })}
              >
                {tab.name}
              </NavLink>
            ))}
          </div>

          {/* Mobile menu */}
          {isMenuOpen && (
            <div style={{
              position: 'absolute',
              top: '70px',
              left: 0,
              right: 0,
              background: 'var(--navy-card)',
              border: '1px solid var(--border)',
              padding: '16px'
            }}>
              {tabs.map(tab => (
                <NavLink
                  key={tab.path}
                  to={tab.path}
                  style={{
                    display: 'block',
                    padding: '12px 0',
                    color: 'var(--icy)',
                    textDecoration: 'none',
                    borderBottom: '1px solid var(--border)'
                  }}
                >
                  {tab.name}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {user ? (
            <>
              <span style={{ color: 'var(--icy)', fontSize: '0.9rem', fontWeight: 600 }}>
                {user.firstName || user.email?.split('@')[0] || 'User'}
              </span>
              {user.tier && (
                <span className="status-badge" style={{
                  backgroundColor: user.tier === 'Platinum'
                    ? 'rgba(255, 215, 0, 0.2)'
                    : user.tier === 'Gold'
                      ? 'rgba(255, 179, 71, 0.2)'
                      : 'rgba(128, 128, 128, 0.2)',
                  color: user.tier === 'Platinum'
                    ? '#FFD700'
                    : user.tier === 'Gold'
                      ? '#FFB347'
                      : '#808080',
                  fontSize: '0.7rem',
                  padding: '2px 8px',
                  marginLeft: '8px'
                }}>
                  {user.tier}
                </span>
              )}
            </>
          ) : (
            <span style={{ color: 'var(--slate)', fontSize: '0.8rem' }}>Guest User</span>
          )}
          <button className="btn btn-ghost btn-sm" onClick={logout}>Logout</button>
        </div>
      </nav>

      <main style={{
        paddingTop: '90px',
        paddingLeft: '24px',
        paddingRight: '24px',
        paddingBottom: '40px',
        '@media (max-width: 768px)': {
          paddingTop: '80px',
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingBottom: '24px'
        }
      }}>
        <Outlet />
      </main>

      <style>{`
        @media (max-width: 768px) {
          nav {
            height: 60px;
            padding: 0 16px;
          }

          .live-badge span {
            font-size: 1rem;
          }

          nav button[onClick*="setIsMenuOpen"] {
            display: block !important;
          }

          div[style*="display: isMenuOpen ? 'none' : 'flex'"] {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default AppShell;
