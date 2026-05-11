import { useAppStore } from '../store/appStore';

export default function FailureScreen() {
  const { currentPayment, errorMessage, setScreen, resetPayment } = useAppStore();

  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      {/* X circle */}
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        background: 'var(--danger)', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 20,
      }}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </div>

      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Payment Failed</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 16, maxWidth: 300 }}>
        {errorMessage || 'Transaction could not be completed'}
      </p>

      {/* Safety note */}
      <div className="card" style={{ marginBottom: 24, maxWidth: 320, width: '100%', borderColor: 'rgba(16,185,129,0.2)' }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--success)', marginBottom: 2 }}>No money was debited</p>
        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>USSD transactions are atomic. If it fails, nothing leaves your account.</p>
      </div>

      {currentPayment && (
        <div className="card" style={{ width: '100%', maxWidth: 320, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>To</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{currentPayment.payeeName || currentPayment.vpa}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Amount</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>₹{currentPayment.amount}</span>
          </div>
        </div>
      )}

      <div style={{ width: '100%', maxWidth: 320, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button className="btn-primary" onClick={() => { resetPayment(); setScreen('scanner'); }} style={{ padding: '14px 24px' }}>Try Again</button>
        <button className="btn-secondary" onClick={() => { resetPayment(); setScreen('main'); }} style={{ padding: '12px 24px' }}>Home</button>
      </div>
    </div>
  );
}
