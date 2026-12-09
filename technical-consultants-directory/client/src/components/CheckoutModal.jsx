import React, { useEffect, useMemo, useState } from 'react';
import { CreditCard, Globe, Lock, QrCode, ShieldCheck, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const COUNTRIES = [
  { code: 'US', label: 'United States — Stripe ($ USD)' },
  { code: 'IN', label: 'India — Razorpay (₹ INR)' },
  { code: 'GB', label: 'United Kingdom — Stripe ($ USD)' },
  { code: 'DE', label: 'Germany — Stripe ($ USD)' },
  { code: 'CA', label: 'Canada — Stripe ($ USD)' },
  { code: 'SG', label: 'Singapore — Stripe ($ USD)' }
];

/**
 * Generates a crisp 21x21 QR-style SVG matrix with standard 7x7 finder patterns
 * seeded deterministically from the payment payload string.
 */
function QrCodeSvg({ value }) {
  const size = 21;
  const cells = useMemo(() => {
    const grid = Array.from({ length: size }, () => Array(size).fill(false));

    const drawFinder = (r0, c0) => {
      for (let r = 0; r < 7; r += 1) {
        for (let c = 0; c < 7; c += 1) {
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          grid[r0 + r][c0 + c] = border || inner;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Timing patterns
    for (let i = 8; i < size - 8; i += 1) {
      grid[6][i] = i % 2 === 0;
      grid[i][6] = i % 2 === 0;
    }

    // Deterministic data fill from value hash
    let hash = 2166136261;
    const str = String(value || 'stackbridge-pay');
    for (let i = 0; i < str.length; i += 1) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= size - 8;
        const inBottomLeft = r >= size - 8 && c < 8;
        const inTiming = r === 6 || c === 6;
        if (inTopLeft || inTopRight || inBottomLeft || inTiming) continue;

        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        grid[r][c] = (hash >>> 0) % 10 < 5;
      }
    }
    return grid;
  }, [value]);

  return (
    <svg
      viewBox={`0 0 ${size + 2} ${size + 2}`}
      className="w-36 h-36 bg-white p-2 rounded-md border border-slate-300"
      role="img"
      aria-label="Payment QR Code"
    >
      <rect width={size + 2} height={size + 2} fill="#FFFFFF" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#0F172A" /> : null
        )
      )}
    </svg>
  );
}

export function CheckoutModal({
  open,
  onClose,
  title,
  description,
  purpose,
  amountUsd,
  referenceId = '',
  metadata = {},
  onSuccess
}) {
  const { user, refreshMe } = useAuth();
  const [country, setCountry] = useState(user?.country || 'US');
  const [session, setSession] = useState(null);
  const [payMethod, setPayMethod] = useState('qr'); // 'qr' | 'card' — identical across Stripe & Razorpay
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.country) setCountry(user.country);
  }, [user?.country]);

  useEffect(() => {
    if (!open) return;
    setError('');
    apiFetch('/api/checkout/session', {
      method: 'POST',
      body: JSON.stringify({ country, purpose, amountUsd, metadata })
    })
      .then(setSession)
      .catch((err) => setError(err.message));
  }, [open, country, purpose, amountUsd]);

  if (!open) return null;

  const isIndia = country === 'IN';
  const gatewayName = isIndia ? 'Razorpay' : 'Stripe';
  const qrPayload = session
    ? isIndia
      ? `upi://pay?pa=stackbridge@razorpay&pn=StackBridge&am=${session.displayAmount}&cu=INR&tr=${session.sessionId}`
      : `https://checkout.stripe.com/pay/${session.sessionId}?amount=${session.displayAmount}&currency=USD`
    : 'stackbridge-checkout';

  const handlePay = async (e) => {
    e.preventDefault();
    setProcessing(true);
    setError('');
    try {
      const res = await apiFetch('/api/checkout/verify', {
        method: 'POST',
        body: JSON.stringify({
          country,
          purpose,
          amountUsd,
          referenceId,
          metadata,
          testToken: `${isIndia ? 'rzp' : 'stripe'}_${payMethod}`
        })
      });
      await refreshMe();
      if (onSuccess) await onSuccess(res.payment, res.effectResult);
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="bg-white border border-slate-200 rounded-lg shadow-xl max-w-md w-full overflow-hidden">
        {/* Clean Unified Header */}
        <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-300">Simple & Secure Payment</p>
            <h3 className="text-base font-bold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-300 hover:text-white p-1 rounded"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handlePay} className="p-5 space-y-4">
          {description && <p className="text-xs text-slate-600 leading-relaxed">{description}</p>}

          {/* Step 1: Country & Amount Summary (Identical Flow) */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Globe className="w-3.5 h-3.5 text-blue-700" />
                <span>Your Country</span>
              </span>
              {session && (
                <span className="text-base font-bold text-slate-900">
                  {session.currency === 'INR'
                    ? `₹${session.displayAmount.toLocaleString('en-IN')} INR`
                    : `$${session.displayAmount} USD`}
                </span>
              )}
            </div>

            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full border border-slate-300 bg-white rounded-md px-3 py-2 text-sm text-slate-900"
            >
              {COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>

            {session && (
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span>Provider: <strong className="text-slate-800">{gatewayName}</strong></span>
                <span className="font-mono">{session.publicKey}</span>
              </div>
            )}
          </div>

          {/* Step 2: Identical Payment Method Tabs for BOTH Stripe & Razorpay */}
          <div className="border border-slate-200 rounded-md p-4 space-y-3.5 bg-white">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPayMethod('qr')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-md border ${
                  payMethod === 'qr'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <QrCode className="w-4 h-4" />
                <span>Scan QR Code</span>
              </button>

              <button
                type="button"
                onClick={() => setPayMethod('card')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-md border ${
                  payMethod === 'card'
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                <span>{isIndia ? 'Card / UPI' : 'Card'}</span>
              </button>
            </div>

            {payMethod === 'qr' ? (
              <div className="flex flex-col items-center text-center space-y-2.5 py-2">
                <QrCodeSvg value={qrPayload} />
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-slate-900">
                    {isIndia
                      ? 'Scan with any UPI App (GPay, PhonePe, Paytm)'
                      : 'Scan with Phone Camera or Wallet'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {gatewayName} QR · Click below to confirm test payment
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {isIndia && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      UPI ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      className="w-full border border-slate-300 rounded px-3 py-2 text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Test Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Expiry</label>
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">CVC</label>
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className="w-full border border-slate-300 rounded px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs font-medium px-3 py-2 rounded">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
              <Lock className="w-3.5 h-3.5" />
              Test Mode · No real charge
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={processing || !session}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {processing
                    ? 'Confirming...'
                    : session
                    ? `Pay ${session.currency === 'INR' ? `₹${session.displayAmount}` : `$${session.displayAmount}`} · ${gatewayName}`
                    : 'Loading...'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
