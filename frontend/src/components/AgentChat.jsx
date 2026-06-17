import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import Spinner from './Spinner';

const AgentChat = () => {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! I\'m the Voyager AI Agent. How can I assist your journey today?' }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState(null);
  const { authAxios } = useAuth();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, error]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsTyping(true);
    setError(null);

    try {
      const res = await authAxios.post('/chat/message', { message: userMsg });
      setMessages(prev => [...prev, { role: 'ai', text: res.data.reply }]);
    } catch (err) {
      setError('Failed to connect to AI service. Please check your connection and try again.');
      setMessages(prev => [...prev, { role: 'ai', text: 'I am having trouble connecting to the AI service. Please try again later.' }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="chat-window" style={{
      position: 'fixed',
      bottom: '30px',
      right: '30px',
      width: '350px',
      zIndex: 2000,
      boxShadow: '0 10px 30px rgba(0,0,0,0.5)'
    }}>
      <div style={{
        padding: '16px',
        background: 'var(--cobalt)',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        fontWeight: 600,
        fontFamily: 'Space Grotesk, sans-serif'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div className="live-badge" style={{ padding: 0 }}>
            <div className="dot" style={{ backgroundColor: '#2ECC71' }}></div>
            <span style={{ fontSize: '0.7rem', color: '#2ECC71' }}>ONLINE</span>
          </div>
          <span>Voyager AI Agent</span>
        </div>
      </div>

      <div ref={scrollRef} style={{
        flex: 1,
        overflowY: 'auto',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        maxHeight: '400px'
      }}>
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'ai' ? 'msg-ai' : 'msg-user'}`} style={{
            alignSelf: m.role === 'ai' ? 'flex-start' : 'flex-end'
          }}>
            {m.text}
          </div>
        ))}
        {isTyping && (
          <div className="msg msg-ai" style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Spinner size='2rem' color='var(--icy)' />
            <span style={{ fontSize: '0.9rem', color: 'var(--icy)' }}>Voyager AI is typing...</span>
          </div>
        )}
        {error && (
          <div className="msg msg-ai" style={{ alignSelf: 'flex-start', backgroundColor: 'rgba(231, 76, 60, 0.2)', border: '1px solid #E74C3C', borderRadius: 'var(--r)', padding: '12px 16px', margin: '8px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ fontSize: '1.2rem' }}>⚠️</div>
              <span style={{ fontSize: '0.85rem', color: '#E74C3C' }}>{error}</span>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} style={{
        padding: '16px',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        gap: '8px'
      }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Ask me anything..."
          style={{ flex: 1, boxSizing: 'border-box' }}
        />
        <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0 16px' }}>
          ↑
        </button>
      </form>
    </div>
  );
};

export default AgentChat;
