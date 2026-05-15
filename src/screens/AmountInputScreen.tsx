import { useState } from 'react';
import { useAppStore } from '../store/appStore';
import { isValidAmount, formatAmount } from '../utils/qrParser';
import USSDPlugin from '../plugins/ussdPlugin';

export default function AmountInputScreen() {
  const { currentPayment, setCurrentPayment, setScreen, setUssdState, userConfig } = useAppStore();
  const [amount, setAmount] = useState(currentPayment?.amount || '');
  const [error, setError] = useState('');
  const [dialing, setDialing] = useState(false);

  if (!currentPayment) { setScreen('main'); return null; }

  async function handlePay() {
    if (!isValidAmount(amount)) { setError('Enter ₹1 – ₹5,000'); return; }
    setDialing(true);
    setCurrentPayment({ ...currentPayment!, amount });
    setUssdState('DIALING', 'Dialing *99#...');
    setScreen('processing');
    try { await USSDPlugin.dial({ vpa: currentPayment!.vpa, amount, bank: userConfig.bank, simSlot: userConfig.simSlot }); } catch {}
  }

  const quick = ['50', '100', '200', '500', '1000', '2000'];

  return (
    <div className="screen">
      <div style={{ marginBottom: 20 }}>
        <button onClick={() => setScreen('scanner')} style={{
          background: 'none', border: 'none', color: 'var(--accent-saffron)',
          fontSize: 13, cursor: 'pointer', fontFamily: 'Inter', padding: 0, marginBottom: 12,
        }}>Back</button>
        <h1 style={{ fontSize: 18, fontWeight: 700 }}>Enter Amount</h1>
      </div>

      {/* Payee */}
      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Paying to</p>
        <p style={{ fontSize: 16, fontWeight: 700 }}>{currentPayment.payeeName || 'Merchant'}</p>
        <p style={{ fontSize: 12, color: 'var(--accent-saffron)', fontFamily: 'monospace', marginTop: 3 }}>{currentPayment.vpa}</p>
      </div>

      {/* Amount */}
      <div style={{ marginBottom: 16 }}>
        <input className="input-field" type="text" inputMode="decimal" placeholder="0" value={amount}
          onChange={(e) => { setAmount(e.target.value.replace(/[^\d.]/g, '')); setError(''); }} autoFocus
          style={{ fontSize: 32, fontWeight: 800, textAlign: 'center', padding: '18px 20px', letterSpacing: 2 }} />
        {error && <p style={{ color: 'var(--danger)', fontSize: 11, marginTop: 6, textAlign: 'center' }}>{error}</p>}
      </div>

      {/* Quick amounts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginBottom: 20 }}>
        {quick.map(q => (
          <button key={q} onClick={() => { setAmount(q); setError(''); }} style={{
            padding: '9px', borderRadius: 'var(--radius-sm)',
            border: `1px solid ${amount === q ? 'var(--accent-saffron)' : 'var(--border-color-light)'}`,
            background: amount === q ? 'rgba(249,115,22,0.08)' : 'var(--bg-secondary)',
            color: amount === q ? 'var(--accent-saffron)' : 'var(--text-secondary)',
            cursor: 'pointer', fontFamily: 'Inter', fontSize: 13, fontWeight: 600,
          }}>₹{q}</button>
        ))}
      </div>

      <div style={{ flex: 1 }} />

      <button className="btn-primary" onClick={handlePay} disabled={!amount || dialing}
        style={{ fontSize: 16, fontWeight: 700, padding: '18px 24px' }}>
        {dialing ? 'Dialing...' : `Pay ${amount ? formatAmount(amount) : '₹0'}`}
      </button>
    </div>
  );
}
