import { useAppStore } from '../store/appStore';
import { formatAmount } from '../utils/qrParser';

const BANKS: Record<string, string> = {
  HDFC: 'HDFC Bank', SBI: 'State Bank of India', ICICI: 'ICICI Bank',
  AXIS: 'Axis Bank', KOTAK: 'Kotak Mahindra Bank', BOB: 'Bank of Baroda',
  PNB: 'Punjab National Bank', CANARA: 'Canara Bank', UNION: 'Union Bank of India',
  INDUSIND: 'IndusInd Bank', YES: 'YES Bank', IDBI: 'IDBI Bank',
  BOI: 'Bank of India', FEDERAL: 'Federal Bank', IOB: 'Indian Overseas Bank',
};

export default function MainScreen() {
  const { userConfig, transactions, setScreen } = useAppStore();
  const recent = transactions.slice(0, 5);

  return (
    <div className="screen">
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 18, fontWeight: 700 }}>OfflineUPI</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>Offline UPI Payments</p>
        </div>
        <span style={{ fontSize: 10, color: 'var(--success)', background: 'var(--success-bg)', padding: '4px 10px', borderRadius: 12, fontWeight: 600 }}>
          No Internet
        </span>
      </div>

      {/* Bank card */}
      <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(79,125,249,0.15)' }}>
        <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Connected Bank</p>
        <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>{BANKS[userConfig.bank] || userConfig.bank}</p>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
          <span>+91 {userConfig.phoneNumber}</span>
          <span>SIM {userConfig.simSlot + 1}</span>
        </div>
      </div>

      {/* Scan button */}
      <button className="btn-primary" onClick={() => setScreen('scanner')} style={{
        fontSize: 16, fontWeight: 700, padding: '20px 24px', marginBottom: 20,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
        borderRadius: 'var(--radius-xl)',
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
          <path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/>
          <path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>
        </svg>
        Scan to Pay
      </button>

      {/* Limit */}
      <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginBottom: 20 }}>
        USSD limit: ₹5,000 per transaction
      </p>

      {/* Transactions */}
      <div style={{ flex: 1, overflowY: 'auto' }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, marginBottom: 10, color: 'var(--text-secondary)' }}>Recent</h2>
        {recent.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '30px 16px' }}>
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No transactions yet</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {recent.map((tx) => (
              <div key={tx.id} className="card" style={{ padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{tx.payeeName || tx.vpa}</p>
                    <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                      {new Date(tx.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: tx.status === 'success' ? 'var(--success)' : 'var(--danger)' }}>
                    {formatAmount(tx.amount)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ paddingTop: 10 }}>
        <button className="btn-secondary" onClick={() => setScreen('setup')} style={{ padding: '10px 16px', fontSize: 12 }}>Settings</button>
      </div>
    </div>
  );
}
