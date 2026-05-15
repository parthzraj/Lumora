import { useAppStore } from '../store/appStore';

export default function SuccessScreen() {
  const { currentPayment, resetPayment, setScreen } = useAppStore();

  function done() { resetPayment(); setScreen('main'); }

  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      {/* Check circle */}
      <div style={{
        width: 72, height: 72, borderRadius: '50%',
        background: 'var(--success)', display: 'flex',
        alignItems: 'center', justifyContent: 'center',
        marginBottom: 20,
      }}>
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 6 }}>Payment Successful</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 28 }}>Money sent via USSD</p>

      {currentPayment && (
        <div className="card" style={{ width: '100%', maxWidth: 320, marginBottom: 28, borderColor: 'rgba(16,185,129,0.2)' }}>
          <p style={{ fontSize: 28, fontWeight: 800, color: 'var(--success)', textAlign: 'center', marginBottom: 14 }}>
            ₹{currentPayment.amount}
          </p>
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>To</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{currentPayment.payeeName || 'Merchant'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>UPI ID</span>
              <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--accent-saffron)' }}>{currentPayment.vpa}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Via</span>
              <span style={{ fontSize: 12 }}>USSD *99#</span>
            </div>
          </div>
        </div>
      )}

      <div style={{ width: '100%', maxWidth: 320 }}>
        <button className="btn-primary" onClick={done} style={{ padding: '14px 24px' }}>Done</button>
      </div>
    </div>
  );
}
