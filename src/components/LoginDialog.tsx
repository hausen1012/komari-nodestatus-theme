import { useEffect, useRef, useState, type FormEvent } from 'react';
import { t } from '../lib/core';

interface Props {
  onClose: () => void;
  onLogin: (username: string, password: string, code?: string) => Promise<{ ok: boolean; message: string }>;
}

export default function LoginDialog({ onClose, onLogin }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const userRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    document.body.classList.add('ss-lock');
    const timer = setTimeout(() => userRef.current?.focus(), 30);
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      document.body.classList.remove('ss-lock');
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const submit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    const res = await onLogin(username, password, code).catch(() => ({ ok: false, message: '' }));
    if (!res.ok) {
      setBusy(false);
      setError(res.message && !/^HTTP \d+$/.test(res.message) ? res.message : t('loginFailed'));
    }
  };

  return (
    <div className="ss-modal" id="ss-login-modal" onClick={(ev) => { if (ev.target === ev.currentTarget) onClose(); }}>
      <div className="ss-modal-panel ss-login-panel" role="dialog" aria-modal="true" aria-labelledby="ss-login-title">
        <div className="ss-d-head">
          <div className="ss-d-title">
            <h2 id="ss-login-title">{t('loginTitle')}</h2>
            <p>{t('loginDesc')}</p>
          </div>
          <button className="ss-d-close" type="button" aria-label={t('loginClose')} onClick={onClose}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <form className="ss-login-form" onSubmit={submit} autoComplete="on">
          <label className="ss-login-field">
            <span>{t('username')}</span>
            <input
              ref={userRef}
              name="username"
              type="text"
              value={username}
              onChange={(ev) => setUsername(ev.target.value)}
              autoComplete="username"
              spellCheck={false}
              required
            />
          </label>
          <label className="ss-login-field">
            <span>{t('password')}</span>
            <input
              name="password"
              type="password"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label className="ss-login-field">
            <span>{t('twoFactor')}</span>
            <input
              name="2fa_code"
              type="text"
              value={code}
              onChange={(ev) => setCode(ev.target.value.replace(/\s+/g, ''))}
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={10}
            />
            <small>{t('twoFactorHint')}</small>
          </label>

          {error ? <p className="ss-login-err" role="alert">{error}</p> : null}

          <button className="ss-login-submit" type="submit" disabled={busy}>
            {busy ? t('loginBusy') : t('loginSubmit')}
          </button>
        </form>
      </div>
    </div>
  );
}
