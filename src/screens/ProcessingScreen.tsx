import { useEffect, useRef } from 'react';
import { useAppStore } from '../store/appStore';
import USSDPlugin from '../plugins/ussdPlugin';

const STATE_LABELS: Record<string, string> = {
  DIALING: 'Dialing *99#',
  MENU_1: 'Selecting Send Money',
  SELECTING_UPI: 'Choosing UPI ID option',
  ENTERING_VPA: 'Entering recipient UPI ID',
  ENTERING_AMOUNT: 'Entering payment amount',
  ENTERING_REMARK: 'Skipping remark',
  PIN_SCREEN: 'Enter your UPI PIN on the USSD dialog now',
  WAITING_FOR_PIN: 'Waiting for PIN entry',
};

const STEP_KEYS = ['DIALING', 'MENU_1', 'SELECTING_UPI', 'ENTERING_VPA', 'ENTERING_AMOUNT', 'ENTERING_REMARK', 'PIN_SCREEN'];
const ALL_STATES = [...STEP_KEYS, 'WAITING_FOR_PIN', 'SUCCESS', 'FAILED'];

export default function ProcessingScreen() {
  const { currentPayment, ussdState, setUssdState, setScreen, setErrorMessage, addTransaction } = useAppStore();
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pollRef = useRef<ReturnType<typeof setInterval>>(undefined);

  useEffect(() => {
    // Poll native USSD state every 1.5 seconds
    pollRef.current = setInterval(async () => {
      try {
        const result = await USSDPlugin.getUssdState();
        if (result.state && result.state !== 'IDLE') {
          setUssdState(result.state as any, result.message);
          if (result.state === 'SUCCESS') {
            handleSuccess();
          } else if (result.state === 'FAILED') {
            handleFailure(result.message || 'Transaction failed');
          }
        }
      } catch {
        // Plugin not available
      }
    }, 500);

    // 90 second timeout
    timeoutRef.current = setTimeout(() => {
      handleFailure('Transaction timed out. The USSD session may have expired.');
    }, 90000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  function handleSuccess() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (pollRef.current) clearInterval(pollRef.current);
    if (currentPayment) {
      addTransaction({
        id: Date.now().toString(),
        vpa: currentPayment.vpa,
        payeeName: currentPayment.payeeName,
        amount: currentPayment.amount,
        status: 'success',
        timestamp: Date.now(),
      });
    }
    setScreen('success');
  }

  function handleFailure(msg: string) {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (pollRef.current) clearInterval(pollRef.current);
    setErrorMessage(msg);
    if (currentPayment) {
      addTransaction({
        id: Date.now().toString(),
        vpa: currentPayment.vpa,
        payeeName: currentPayment.payeeName,
        amount: currentPayment.amount,
        status: 'failed',
        timestamp: Date.now(),
        errorMessage: msg,
      });
    }
    setScreen('failure');
  }

  const isPinStep = ussdState === 'PIN_SCREEN' || ussdState === 'WAITING_FOR_PIN';
  const currentIdx = ALL_STATES.indexOf(ussdState);

  return (
    <div className="screen" style={{ alignItems: 'center', justifyContent: 'center' }}>
      {/* Spinner or PIN indicator */}
      <div style={{ marginBottom: 24 }}>
        {isPinStep ? (
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: '#f59e0b', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            margin: '0 auto',
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
        ) : (
          <div style={{
            width: 48, height: 48, margin: '0 auto',
            border: '3px solid #e5e7eb',
            borderTopColor: 'var(--accent-saffron, #f97316)',
            borderRadius: '50%',
          }} className="animate-spin" />
        )}
      </div>

      <h1 style={{ fontSize: 18, fontWeight: 700, marginBottom: 6, textAlign: 'center' }}>
        {isPinStep ? 'Enter UPI PIN' : 'Processing Payment'}
      </h1>
      <p style={{
        color: isPinStep ? '#f59e0b' : 'var(--text-secondary)',
        fontSize: 13, textAlign: 'center', maxWidth: 280,
        margin: '0 auto 28px', lineHeight: 1.5,
      }}>
        {isPinStep
          ? 'Type your PIN directly on the USSD dialog. We never see your PIN.'
          : 'USSD transaction in progress. Please wait...'}
      </p>

      {/* Payment details */}
      {currentPayment && (
        <div className="card" style={{ width: '100%', maxWidth: 320, marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>To</span>
            <span style={{ fontSize: 13, fontWeight: 600 }}>{currentPayment.payeeName || currentPayment.vpa}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>UPI ID</span>
            <span style={{ fontSize: 12, fontFamily: 'monospace', color: 'var(--accent-saffron)' }}>{currentPayment.vpa}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Amount</span>
            <span style={{ fontSize: 15, fontWeight: 700 }}>₹{currentPayment.amount}</span>
          </div>
        </div>
      )}

      {/* Step progress */}
      <div style={{ width: '100%', maxWidth: 320 }}>
        {STEP_KEYS.map((step, i) => {
          const stepIdx = ALL_STATES.indexOf(step);
          const done = currentIdx > stepIdx;
          const active = currentIdx === stepIdx;
          return (
            <div key={step} style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '5px 0', fontSize: 12,
            }}>
              <div style={{
                width: 18, height: 18, borderRadius: '50%', flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 9, fontWeight: 700, color: '#fff',
                background: done ? 'var(--success)' : active ? 'var(--accent-saffron, #f97316)' : 'var(--bg-secondary)',
                border: active ? '2px solid var(--accent-saffron, #f97316)' : '1px solid var(--border-color)',
              }}>
                {done ? '✓' : i + 1}
              </div>
              <span style={{
                color: done ? 'var(--success)' : active ? 'var(--text-primary)' : 'var(--text-muted)',
                fontWeight: active ? 600 : 400,
              }}>
                {STATE_LABELS[step] || step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
