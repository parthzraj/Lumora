import { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store/appStore';
import { parseUPIQR } from '../utils/qrParser';
import { Html5Qrcode } from 'html5-qrcode';

export default function ScannerScreen() {
  const { setScreen, setCurrentPayment } = useAppStore();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const [error, setError] = useState('');
  const hasScanned = useRef(false);

  useEffect(() => {
    startScanner();
    return () => { stopScanner(); };
  }, []);

  async function startScanner() {
    try {
      const scanner = new Html5Qrcode('qr-reader', /* verbose= */ false);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
          disableFlip: false,
        },
        onScanSuccess,
        () => {} // ignore scan failures (no QR in frame)
      );
    } catch (err: any) {
      console.error('Scanner start error:', err);
      setError(
        err?.message?.includes('NotAllowed')
          ? 'Camera permission denied. Please grant camera access.'
          : 'Could not start camera. Make sure no other app is using it.'
      );
    }
  }

  function onScanSuccess(decodedText: string) {
    // Prevent double-scan
    if (hasScanned.current) return;

    const upiData = parseUPIQR(decodedText);
    if (upiData) {
      hasScanned.current = true;
      stopScanner();
      setCurrentPayment({
        vpa: upiData.vpa,
        payeeName: upiData.payeeName,
        amount: upiData.amount,
        note: upiData.note,
        currency: upiData.currency,
      });
      setScreen('amount');
    } else {
      // Not a UPI QR — show brief warning but keep scanning
      setError('Not a UPI QR code. Point at a UPI payment QR.');
      setTimeout(() => setError(''), 2000);
    }
  }

  async function stopScanner() {
    try {
      if (scannerRef.current) {
        const state = scannerRef.current.getState();
        // 2 = SCANNING
        if (state === 2) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
        scannerRef.current = null;
      }
    } catch {
      // ignore cleanup errors
    }
  }

  function handleBack() {
    hasScanned.current = true; // prevent scan during teardown
    stopScanner();
    setScreen('main');
  }

  return (
    <div className="screen" style={{ padding: 0, position: 'relative', background: '#000' }}>
      {/* Top bar */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
        padding: '16px 20px',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0.8), transparent)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <button
          onClick={handleBack}
          style={{
            width: 40, height: 40, borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'rgba(0,0,0,0.4)', color: '#fff',
            fontSize: 18, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          ←
        </button>
        <h2 style={{ color: '#fff', fontSize: 16, fontWeight: 600 }}>
          Scan UPI QR Code
        </h2>
      </div>

      {/* QR Scanner container — html5-qrcode renders the camera feed inside this div */}
      <div
        id="qr-reader"
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
        }}
      />

      {/* Error message overlay */}
      {error && (
        <div style={{
          position: 'absolute', top: 80, left: 20, right: 20, zIndex: 20,
          background: 'rgba(239, 68, 68, 0.9)',
          borderRadius: 'var(--radius-md)', padding: '12px 16px',
          textAlign: 'center',
        }}>
          <p style={{ color: '#fff', fontSize: 13, fontWeight: 500 }}>{error}</p>
        </div>
      )}

      {/* Bottom instructions */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, zIndex: 10,
        padding: '40px 20px 30px',
        background: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
        textAlign: 'center',
      }}>
        <p style={{ color: '#fff', fontSize: 14, fontWeight: 500 }}>
          Point at any UPI QR code
        </p>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 4 }}>
          Works with PhonePe, Google Pay, Paytm, BHIM & all UPI QRs
        </p>
      </div>

      {/* Hide html5-qrcode's default UI elements */}
      <style>{`
        #qr-reader video {
          width: 100% !important;
          height: 100% !important;
          object-fit: cover !important;
          border: none !important;
        }
        #qr-reader {
          border: none !important;
        }
        #qr-reader__scan_region {
          min-height: 100vh !important;
        }
        #qr-reader__scan_region video {
          border-radius: 0 !important;
        }
        /* Hide the built-in scan region border */
        #qr-reader__scan_region img {
          display: none !important;
        }
        /* Hide header text and other default elements */
        #qr-reader__header_message,
        #qr-reader__dashboard,
        #qr-reader__dashboard_section,
        #qr-reader__dashboard_section_csr,
        #qr-reader__dashboard_section_swaplink,
        #qr-reader__dashboard_section_fsr,
        #qr-reader__status_span {
          display: none !important;
        }
      `}</style>
    </div>
  );
}
