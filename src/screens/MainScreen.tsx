import { useAppStore } from '../store/appStore';
import { formatAmount } from '../utils/qrParser';

const BANKS: Record<string, string> = {
  HDFC: 'HDFC Bank', SBI: 'State Bank of India', ICICI: 'ICICI Bank',
  AXIS: 'Axis Bank', KOTAK: 'Kotak Mahindra Bank', BOB: 'Bank of Baroda',
  PNB: 'Punjab National Bank', CANARA: 'Canara Bank', UNION: 'Union Bank of India',
  INDUSIND: 'IndusInd Bank', YES: 'YES Bank', IDBI: 'IDBI Bank',
  BOI: 'Bank of India', FEDERAL: 'Federal Bank', IOB: 'Indian Overseas Bank',
  INDIANBANK: 'Indian Bank',
};

const QUICK_ACTIONS = [
  { icon: '📥', label: 'Receive\nMoney', color: '#059669' },
  { icon: '📱', label: 'Mobile\nRecharge', color: '#7c3aed' },
  { icon: '💡', label: 'Bill\nPayments', color: '#2563eb' },
  { icon: '🏦', label: 'Bank\nBalance', color: '#0891b2' },
];

const SERVICES = [
  { icon: '🏥', label: 'Health Insurance', desc: 'Protect your family', color: '#dc2626' },
  { icon: '🚗', label: 'Car Insurance', desc: 'Renew & save up to 80%', color: '#2563eb' },
  { icon: '🏠', label: 'Home Loan', desc: 'Low interest rates', color: '#7c3aed' },
  { icon: '💳', label: 'Credit Score', desc: 'Check for free', color: '#059669' },
];

export default function MainScreen() {
  const { userConfig, transactions, setScreen } = useAppStore();
  const recent = transactions.slice(0, 3);

  return (
    <div className="screen" style={{ gap: 0 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>OfflineUPI</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: 2 }}>Pay without internet via USSD</p>
        </div>
        <button onClick={() => setScreen('setup')} style={{
          width: 36, height: 36, borderRadius: '50%', border: '1px solid var(--border-color)',
          background: 'var(--bg-secondary)', cursor: 'pointer', fontSize: 16,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>⚙️</button>
      </div>

      {/* Bank card */}
      <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(249,115,22,0.12)', background: 'linear-gradient(135deg, #fff7ed 0%, #ffffff 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Connected Bank</p>
            <p style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>{BANKS[userConfig.bank] || userConfig.bank}</p>
            <div style={{ display: 'flex', gap: 16, fontSize: 11, color: 'var(--text-secondary)' }}>
              <span>+91 {userConfig.phoneNumber}</span>
              <span>SIM {userConfig.simSlot + 1}</span>
            </div>
          </div>
          <span style={{ fontSize: 24 }}>🏦</span>
        </div>
      </div>

      {/* Scan button */}
      <button className="btn-primary" onClick={() => setScreen('scanner')} style={{
        fontSize: 16, fontWeight: 700, padding: '18px 24px', marginBottom: 16,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
        borderRadius: 'var(--radius-xl)',
      }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round">
          <path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/>
          <path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>
        </svg>
        Scan & Pay
      </button>

      {/* Quick Actions Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 16 }}>
        {QUICK_ACTIONS.map((action) => (
          <button key={action.label} style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
            padding: '14px 4px', borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)', background: 'var(--bg-card)',
            cursor: 'pointer', transition: 'all 0.2s ease',
            boxShadow: 'var(--shadow-card)',
          }}>
            <span style={{ fontSize: 22 }}>{action.icon}</span>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-secondary)', textAlign: 'center', lineHeight: 1.3, whiteSpace: 'pre-line' }}>
              {action.label}
            </span>
          </button>
        ))}
      </div>

      {/* Services */}
      <div style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>Explore Services</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {SERVICES.map((svc) => (
            <div key={svc.label} className="card" style={{ padding: '14px', cursor: 'pointer' }}>
              <span style={{ fontSize: 24, display: 'block', marginBottom: 6 }}>{svc.icon}</span>
              <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 2, color: 'var(--text-primary)' }}>{svc.label}</p>
              <p style={{ fontSize: 10, color: 'var(--text-muted)', lineHeight: 1.3 }}>{svc.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Transactions */}
      <div style={{ flex: 1, overflowY: 'auto', minHeight: 0 }}>
        <h2 style={{ fontSize: 13, fontWeight: 700, marginBottom: 8, color: 'var(--text-secondary)' }}>Recent Transactions</h2>
        {recent.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
            <p style={{ fontSize: 20, marginBottom: 6 }}>📋</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>No transactions yet</p>
            <p style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>Scan a QR code to make your first payment</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {recent.map((tx) => (
              <div key={tx.id} className="card" style={{ padding: '12px 14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{
                      width: 32, height: 32, borderRadius: '50%', display: 'flex',
                      alignItems: 'center', justifyContent: 'center', fontSize: 14,
                      background: tx.status === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
                    }}>
                      {tx.status === 'success' ? '✓' : '✕'}
                    </span>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600 }}>{tx.payeeName || tx.vpa}</p>
                      <p style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                        {new Date(tx.timestamp).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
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

      {/* USSD limit footer */}
      <p style={{ fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', paddingTop: 8 }}>
        USSD limit: ₹5,000 per transaction
      </p>
    </div>
  );
}
