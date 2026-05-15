import { useState } from 'react';
import { useAppStore } from '../store/appStore';

const BANKS = [
  { id: 'HDFC', name: 'HDFC Bank' }, { id: 'SBI', name: 'State Bank of India' },
  { id: 'ICICI', name: 'ICICI Bank' }, { id: 'AXIS', name: 'Axis Bank' },
  { id: 'KOTAK', name: 'Kotak Mahindra Bank' }, { id: 'BOB', name: 'Bank of Baroda' },
  { id: 'PNB', name: 'Punjab National Bank' }, { id: 'CANARA', name: 'Canara Bank' },
  { id: 'UNION', name: 'Union Bank of India' }, { id: 'INDUSIND', name: 'IndusInd Bank' },
  { id: 'YES', name: 'YES Bank' }, { id: 'IDBI', name: 'IDBI Bank' },
  { id: 'BOI', name: 'Bank of India' }, { id: 'FEDERAL', name: 'Federal Bank' },
  { id: 'IOB', name: 'Indian Overseas Bank' }, { id: 'INDIANBANK', name: 'Indian Bank' },
];

export default function SetupScreen() {
  const { userConfig, setUserConfig, setScreen } = useAppStore();
  const [phone, setPhone] = useState(userConfig.phoneNumber);
  const [bank, setBank] = useState(userConfig.bank);
  const [sim, setSim] = useState(userConfig.simSlot);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function handleSubmit() {
    const errs: Record<string, string> = {};
    if (!phone || !/^\d{10}$/.test(phone)) errs.phone = 'Enter a valid 10-digit number';
    if (!bank) errs.bank = 'Select your bank';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setUserConfig({ phoneNumber: phone, bank, simSlot: sim, isSetupComplete: true });
    setScreen('main');
  }

  return (
    <div className="screen">
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Setup</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>Enter your UPI-registered details</p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20, flex: 1 }}>
        {/* Phone */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>Mobile Number</label>
          <div style={{ position: 'relative' }}>
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 14, fontWeight: 600 }}>+91</span>
            <input className="input-field" type="tel" maxLength={10} placeholder="10-digit number" value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))} style={{ paddingLeft: 50 }} />
          </div>
          {errors.phone && <p style={{ color: 'var(--danger)', fontSize: 11, marginTop: 4 }}>{errors.phone}</p>}
        </div>

        {/* Bank */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>Bank</label>
          <select className="select-field" value={bank} onChange={(e) => setBank(e.target.value)}>
            <option value="">Choose bank...</option>
            {BANKS.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          {errors.bank && <p style={{ color: 'var(--danger)', fontSize: 11, marginTop: 4 }}>{errors.bank}</p>}
        </div>

        {/* SIM */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 6, color: 'var(--text-secondary)' }}>SIM Slot</label>
          <div style={{ display: 'flex', gap: 10 }}>
            {[0, 1].map((s) => (
              <button key={s} onClick={() => setSim(s)} style={{
                flex: 1, padding: '12px', borderRadius: 'var(--radius-md)',
                border: `2px solid ${sim === s ? 'var(--accent-saffron)' : 'var(--border-color-light)'}`,
                background: sim === s ? 'rgba(249,115,22,0.08)' : 'var(--bg-secondary)',
                color: sim === s ? 'var(--accent-saffron)' : 'var(--text-secondary)',
                cursor: 'pointer', fontFamily: 'Inter', fontSize: 14, fontWeight: 600,
              }}>SIM {s + 1}</button>
            ))}
          </div>
        </div>
      </div>

      <div style={{ paddingTop: 20 }}>
        <button className="btn-primary" onClick={handleSubmit} style={{ padding: '16px 24px' }}>Complete Setup</button>
      </div>
    </div>
  );
}
