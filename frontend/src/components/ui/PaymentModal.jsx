import React, { useState, useEffect } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import {
  PaymentElement,
  Elements,
  useStripe,
  useElements
} from '@stripe/react-stripe-js';
import { useAuth } from '../../context/AuthContext';

const StripeForm = ({ onSucceeded, onCancel }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!stripe || !elements) return;

    setIsProcessing(true);
    setErrorMessage('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/app/booking`,
      },
    });

    if (error) {
      setErrorMessage(error.message);
      setIsProcessing(false);
    } else if (paymentIntent) {
      onSucceeded();
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PaymentElement />
      {errorMessage && <div style={{ color: '#E74C3C', fontSize: '0.85rem', textAlign: 'center' }}>{errorMessage}</div>}
      <button disabled={isProcessing} className="btn btn-primary" style={{ width: '100%' }}>
        {isProcessing ? 'Processing...' : 'Pay Now'}
      </button>
      <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={onCancel}>
        Cancel
      </button>
    </form>
  );
};

const FallbackForm = ({ amount, currency, onSucceeded, onCancel }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
    <div style={{ padding: '16px', background: 'rgba(255,193,7,0.1)', borderRadius: '8px', border: '1px solid rgba(255,193,7,0.3)', fontSize: '0.85rem', color: '#F39C12', textAlign: 'center' }}>
      Demo mode — no real payment will be processed
    </div>
    <button className="btn btn-primary" style={{ width: '100%' }} onClick={onSucceeded}>
      Confirm Payment (Demo)
    </button>
    <button type="button" className="btn btn-ghost" style={{ width: '100%' }} onClick={onCancel}>
      Cancel
    </button>
  </div>
);

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_placeholder');

const PaymentModal = ({ amount, currency = 'USD', onSucceeded, onCancel }) => {
  const { authAxios } = useAuth();
  const [clientSecret, setClientSecret] = useState('');
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchIntent = async () => {
      setLoading(true);
      try {
        const res = await authAxios.post('/payments/create-intent', { amount, currency });
        setClientSecret(res.data.clientSecret);
        setIsFallback(res.data.fallback === true);
      } catch (err) {
        console.error('Payment intent error', err);
        setIsFallback(true);
        setClientSecret('fallback');
      } finally {
        setLoading(false);
      }
    };
    fetchIntent();
  }, [amount, currency, authAxios]);

  const overlay = {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(10, 15, 30, 0.8)', backdropFilter: 'blur(8px)',
    display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 3000
  };

  if (loading) {
    return (
      <div style={overlay}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '450px', textAlign: 'center' }}>
          <p style={{ color: 'var(--icy)' }}>Preparing secure payment...</p>
        </div>
      </div>
    );
  }

  if (!clientSecret) {
    return (
      <div style={overlay}>
        <div className="glass-card" style={{ width: '100%', maxWidth: '450px', textAlign: 'center' }}>
          <p style={{ color: '#E74C3C' }}>Error loading payment gateway.</p>
          <button className="btn btn-ghost" onClick={onCancel}>Close</button>
        </div>
      </div>
    );
  }

  return (
    <div style={overlay}>
      <div className="glass-card" style={{ width: '100%', maxWidth: '450px', textAlign: 'center' }}>
        <h2 className="font-grotesk" style={{ marginBottom: '8px', color: 'var(--icy)' }}>Payment Details</h2>
        <div style={{ marginBottom: '24px', fontSize: '1.2rem', color: 'var(--cobalt)', fontWeight: 600 }}>
          Total: {currency} {amount}
        </div>
        {isFallback ? (
          <FallbackForm amount={amount} currency={currency} onSucceeded={onSucceeded} onCancel={onCancel} />
        ) : (
          <Elements stripe={stripePromise} options={{ clientSecret }}>
            <StripeForm onSucceeded={onSucceeded} onCancel={onCancel} />
          </Elements>
        )}
      </div>
    </div>
  );
};

export default PaymentModal;
