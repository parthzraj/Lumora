import { useEffect, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { Camera } from '@capacitor/camera';
import USSDPlugin from '../plugins/ussdPlugin';

const PERMISSIONS = [
  {
    key: 'camera' as const,
    title: 'Camera Access',
    desc: 'Scan UPI QR codes',
  },
  {
    key: 'phone' as const,
    title: 'Phone Calls',
    desc: 'Dial USSD *99# for payments',
  },
  {
    key: 'accessibility' as const,
    title: 'Accessibility Service',
    desc: 'Auto-fill USSD payment menus',
  },
];

export default function PermissionsScreen() {
  const { permissions, setPermission, setScreen, userConfig } = useAppStore();
  const [checking, setChecking] = useState(false);
  const granted = Object.values(permissions).filter(Boolean).length;
  const allGranted = granted === 3;

  useEffect(() => { checkAll(); }, []);

  async function checkAll() {
    setChecking(true);
    try { const r = await Camera.checkPermissions(); setPermission('camera', r.camera === 'granted'); } catch {}
    try { const r = await USSDPlugin.checkCallPermission(); setPermission('phone', r.granted); } catch {}
    try { const r = await USSDPlugin.checkAccessibilityEnabled(); setPermission('accessibility', r.enabled); } catch {}
    setChecking(false);
  }

  async function grantCamera() {
    try { const r = await Camera.requestPermissions({ permissions: ['camera'] }); setPermission('camera', r.camera === 'granted'); } catch {}
  }
  async function grantPhone() {
    try { const r = await USSDPlugin.requestCallPermission(); setPermission('phone', r.granted); } catch {}
  }
  async function openAccessibility() {
    try { await USSDPlugin.openAccessibilitySettings(); } catch {}
  }

  return (
    <div className="screen">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Permissions</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          OfflineUPI needs these to process payments via USSD.
        </p>
      </div>

      {/* Progress */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Progress</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: allGranted ? 'var(--success)' : 'var(--accent-saffron)' }}>
            {granted}/3
          </span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${(granted / 3) * 100}%` }} />
        </div>
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
        {PERMISSIONS.map((p) => {
          const ok = permissions[p.key];
          return (
            <div key={p.key} className="card" style={{
              borderColor: ok ? 'rgba(16,185,129,0.3)' : undefined,
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: ok ? 0 : 12 }}>
                <div>
                  <h3 style={{ fontSize: 14, fontWeight: 600 }}>{p.title}</h3>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{p.desc}</p>
                </div>
                {ok && <span className="badge badge-success">Granted</span>}
              </div>
              {!ok && (
                p.key === 'accessibility' ? (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn-primary" onClick={openAccessibility} style={{ padding: '10px 16px', fontSize: 13, flex: 1 }}>Open Settings</button>
                    <button className="btn-secondary" onClick={checkAll} style={{ padding: '10px 16px', fontSize: 13, flex: 1 }}>{checking ? '...' : 'Check'}</button>
                  </div>
                ) : (
                  <button className="btn-primary" onClick={p.key === 'camera' ? grantCamera : grantPhone} style={{ padding: '10px 16px', fontSize: 13 }}>
                    Grant
                  </button>
                )
              )}
            </div>
          );
        })}
      </div>

      <div style={{ paddingTop: 16 }}>
        <button className="btn-primary" disabled={!allGranted}
          onClick={() => setScreen(userConfig.isSetupComplete ? 'main' : 'setup')}
          style={{ padding: '16px 24px' }}>
          {allGranted ? 'Continue' : `${3 - granted} remaining`}
        </button>
      </div>
    </div>
  );
}
