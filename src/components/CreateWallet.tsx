import React, { useState, useRef, useEffect } from 'react';
import { generateWallet } from '../wallet/generateWallet';
import {
  encryptAndStoreWalletSecrets,
  hasEncryptedWallet,
  removeEncryptedWallet,
} from '../wallet/secureStorage';
import { useToast } from './Toast/ToastContext';
import { Button } from './Button/Button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './Card/Card';
import { Input } from './Input/Input';
import { parseAppError } from '../utils/errorHandler';
import type { GeneratedWallet } from '../wallet/types';
import './CreateWallet.css';

/* Minimalist bespoke inline SVGs — zero emoji rule */
const LockIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const EyeIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const CheckIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ShieldLockIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <circle cx="12" cy="11" r="2" />
    <path d="M12 13v3" />
  </svg>
);

export const copyToClipboard = async (text: string): Promise<boolean> => {
  if (!text) return false;

  // Try modern Clipboard API first
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback for mobile/older browsers or non-secure contexts
  try {
    if (typeof document !== 'undefined') {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      textArea.setAttribute('readonly', '');
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand('copy');
      document.body.removeChild(textArea);
      return successful;
    }
  } catch {
    return false;
  }

  return false;
};

const steps = {
  start: ['CREATE WALLET', 'Сгенерируйте кошелёк TON и секретную фразу из 24 слов.'],
  backup: ['Сохраните фразу', 'Запишите все 24 слова по порядку. С их помощью можно восстановить доступ к кошельку.'],
  verify: ['Проверьте фразу', 'Сверьтесь со своей записью и выберите слова под указанными номерами.'],
  password: ['Задайте пароль', 'Пароль защитит сохранённую на этом устройстве копию кошелька.'],
};

function shuffled<T,>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const CreateWallet: React.FC = () => {
  const [step, setStep] = useState<keyof typeof steps>('start');
  const [walletSecrets, setWalletSecrets] = useState<GeneratedWallet | null>(null);
  const words = walletSecrets?.mnemonics ?? [];
  const mnemonic = words.join(' ');
  const [challenge, setChallenge] = useState<{ positions: number[]; choices: string[] }>({ positions: [], choices: [] });
  const [answerIndex, setAnswerIndex] = useState(0);
  const [wrongAnswer, setWrongAnswer] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isPersisted, setIsPersisted] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    if (step !== 'start') heading.current?.focus();
  }, [step]);

  // Local fallback toast for backward compatibility with isolated unit tests
  const [fallbackToast, setFallbackToast] = useState<string | null>(null);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyResetTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = useToast();

  // Check if encrypted wallet is already persisted on initial mount / page refresh
  useEffect(() => {
    if (typeof window !== 'undefined' && hasEncryptedWallet()) {
      setIsPersisted(true);
    }
  }, []);

  const showToastFeedback = (message: string, isSuccess = true, errorObj?: unknown) => {
    if (isSuccess) {
      toast.showSuccess(message, { duration: 4000 });
    } else {
      toast.showError(errorObj ?? message, { message });
    }

    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    setFallbackToast(message);
    toastTimeoutRef.current = setTimeout(() => {
      setFallbackToast(null);
      toastTimeoutRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      if (copyResetTimeoutRef.current) {
        clearTimeout(copyResetTimeoutRef.current);
      }
    };
  }, []);

  const handleGenerate = async () => {
    setIsLoading(true);
    setIsRevealed(false);
    setIsCopied(false);
    setHasViewed(false);
    setPasswordError(null);

    try {
      const wallet = await generateWallet();
      setWalletSecrets(wallet);
      setStep('backup');
    } catch (err: unknown) {
      const parsed = parseAppError(err, 'Failed to generate new wallet');
      showToastFeedback(parsed.userMessage, false, err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyMnemonic = async () => {
    if (!mnemonic) return;
    try {
      const copied = await copyToClipboard(mnemonic);
      if (copied) {
        setIsCopied(true);
        showToastFeedback('Фраза скопирована', true);

        if (copyResetTimeoutRef.current) {
          clearTimeout(copyResetTimeoutRef.current);
        }
        copyResetTimeoutRef.current = setTimeout(() => {
          setIsCopied(false);
          copyResetTimeoutRef.current = null;
        }, 3000);
      } else {
        showToastFeedback('Не удалось скопировать фразу', false);
      }
    } catch (err: unknown) {
      showToastFeedback('Не удалось скопировать фразу', false, err);
    }
  };

  const handleToggleReveal = () => {
    setHasViewed(true);
    setIsRevealed((prev) => !prev);
  };

  const startVerification = () => {
    const positions = shuffled(words.map((_, index) => index)).slice(0, 3).sort((a, b) => a - b);
    const answers = positions.map(index => words[index]);
    const choices = [...new Set([...answers, ...shuffled(words)])].slice(0, 6);
    setChallenge({ positions, choices: shuffled(choices) });
    setAnswerIndex(0);
    setWrongAnswer(false);
    setIsRevealed(false);
    setStep('verify');
  };

  const chooseWord = (word: string) => {
    if (word !== words[challenge.positions[answerIndex]]) {
      setWrongAnswer(true);
      return;
    }
    setWrongAnswer(false);
    if (answerIndex + 1 === challenge.positions.length) setStep('password');
    else setAnswerIndex(answerIndex + 1);
  };

  const handleContinue = async () => {
    if (!mnemonic || !walletSecrets) {
      showToastFeedback('Please generate a wallet first', false);
      return;
    }

    if (!password || password.trim().length === 0) {
      setPasswordError('Введите пароль для шифрования кошелька.');
      return;
    }

    setIsSaving(true);
    setPasswordError(null);

    try {
      await encryptAndStoreWalletSecrets(password, mnemonic, walletSecrets.secretKey);
      if (mounted.current) {
        window.location.hash = 'balance?address=' + encodeURIComponent(walletSecrets.address);
      }
    } catch (err: unknown) {
      const parsed = parseAppError(err, 'Failed to encrypt and store wallet');
      setPasswordError(parsed.userMessage);
      showToastFeedback(parsed.userMessage, false, err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPersistedWallet = () => {
    removeEncryptedWallet();
    setIsPersisted(false);
    setStep('start');
    showToastFeedback('Сохранённый кошелёк удалён с этого устройства.', true);
  };

  return (
    <div className="wallet-container">
      {/* Editorial Brutalist Tape / Ribbon Banner with Marquee */}
      <div className="editorial-ribbon" role="banner" aria-label="Предупреждение о безопасности">
        <div className="editorial-ribbon-track">
          <span className="editorial-ribbon-segment">
            — НЕ ТВОИ КЛЮЧИ — НЕ ТВОИ МОНЕТЫ ✦ ВАШИ МОНЕТЫ — ВАШИ ПРАВИЛА ✦ HEXAGON WALLET ✦ НЕ ТВОИ КЛЮЧИ — НЕ ТВОИ МОНЕТЫ ✦&nbsp;
          </span>
          <span className="editorial-ribbon-segment" aria-hidden="true">
            — НЕ ТВОИ КЛЮЧИ — НЕ ТВОИ МОНЕТЫ ✦ ВАШИ МОНЕТЫ — ВАШИ ПРАВИЛА ✦ HEXAGON WALLET ✦ НЕ ТВОИ КЛЮЧИ — НЕ ТВОИ МОНЕТЫ ✦&nbsp;
          </span>
        </div>
      </div>

      <Card variant="paper" padding="lg" className="wallet-card">
        <CardHeader className="wallet-card-header">
          <div className="wallet-badge-row">
            <span className="wallet-badge">{step === 'start' ? 'WEB3 / БЕЗ ПОСРЕДНИКОВ' : 'ШАГ ' + Object.keys(steps).indexOf(step) + ' ИЗ 3'}</span>
            <span className="wallet-badge-indicator">
              <span className="status-dot"></span> СЕТЬ РАБОТАЕТ
            </span>
          </div>
          <CardTitle ref={heading} tabIndex={-1} as="h2" className="wallet-title text-display">
            {steps[step][0]}
          </CardTitle>
          <CardDescription className="wallet-description">
            {steps[step][1]}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {/* Persisted Wallet Status banner if wallet exists in localStorage */}
          {step === 'start' && isPersisted && (
            <div className="wallet-persisted-banner" data-testid="wallet-persisted-banner">
              <div className="persisted-icon" aria-hidden="true">
                <ShieldLockIcon className="icon-gold" />
              </div>
              <div className="persisted-info">
                <span className="persisted-title">Зашифрованный кошелёк сохранён</span>
                <span className="persisted-desc">
                  Ваш кошелёк зашифрован с помощью AES-256-GCM и сохранён локально.
                </span>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={handleResetPersistedWallet}
                data-testid="reset-wallet-button"
                className="btn-reset-wallet"
              >
                Сбросить
              </Button>
            </div>
          )}

          {step === 'start' && (
            <div className="wallet-section">
              <Button
                type="button"
                variant="primary"
                size="lg"
                fullWidth
                onClick={handleGenerate}
                disabled={isLoading}
                isLoading={isLoading}
                data-testid="generate-button"
                className="btn-generate-main"
              >
                {isLoading ? 'Создаём кошелёк…' : 'Создать кошелёк'}
              </Button>
            </div>
          )}

          {step === 'backup' && (
            <>
              <div className="wallet-section mnemonic-display-section">
                <div className="mnemonic-header-row">
                  <label htmlFor="mnemonic-phrase" className="wallet-label">
                    Фраза восстановления
                  </label>
                  {mnemonic && (
                    <button
                      type="button"
                      className="btn-toggle-reveal"
                      onClick={handleToggleReveal}
                      data-testid="toggle-reveal-button"
                      aria-expanded={isRevealed}
                    >
                      <span className="btn-reveal-icon" aria-hidden="true">
                        {isRevealed ? <EyeOffIcon /> : <EyeIcon />}
                      </span>
                      <span>{isRevealed ? 'Скрыть фразу' : 'Показать фразу'}</span>
                    </button>
                  )}
                </div>


                <div className="mnemonic-container" data-testid="mnemonic-container">
                  {/* Blur-until-confirmed overlay when mnemonic exists but not revealed */}
                  {mnemonic && !isRevealed && (
                    <div
                      className="mnemonic-blur-overlay"
                      data-testid="mnemonic-blur-overlay"
                      onClick={handleToggleReveal}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleToggleReveal()}
                      aria-label="Показать фразу восстановления"
                    >
                      <div className="blur-stamp-badge" aria-hidden="true">
                        <LockIcon className="stamp-icon" />
                        <span>СЕКРЕТНЫЙ ДОСТУП</span>
                      </div>
                      <span className="blur-notice-title">Мнемоническая фраза скрыта</span>
                      <span className="blur-notice-sub">Нажмите, чтобы увидеть 24 слова</span>
                    </div>
                  )}

                  {/* Numbered words grid for high-fidelity polished Figma representation */}
                  {mnemonic && (
                    <div
                      className={`mnemonic-words-grid ${!isRevealed ? 'is-blurred' : 'is-revealed'}`}
                      aria-hidden={!isRevealed}
                      data-testid="mnemonic-words-grid"
                    >
                      {words.map((word, index) => (
                        <div key={index} className="mnemonic-word-chip">
                          <span className="word-index">{index + 1}</span>
                          <span className="word-text text-mono">{word}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Accessible and test-compliant textarea for recovery phrase */}
                  <textarea
                    id="mnemonic-phrase"
                    data-testid="mnemonic-phrase"
                    className={`wallet-textarea text-mono ${mnemonic && !isRevealed ? 'is-blurred' : ''}`}
                    aria-hidden={!isRevealed}
                    tabIndex={isRevealed ? 0 : -1}
                    rows={2}
                    readOnly
                    value={mnemonic}
                    placeholder={isLoading ? 'Generating recovery phrase...' : 'Your 24-word recovery phrase will appear here'}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                  />
                </div>
              </div>

              {/* Section 4: Copy to Clipboard Button with visual feedback */}
              <div className="wallet-section copy-action-section">
                <Button
                  type="button"
                  variant="secondary"
                  fullWidth
                  onClick={handleCopyMnemonic}
                  disabled={!isRevealed}
                  data-testid="copy-button"
                  className={isCopied ? 'btn-copy-success' : ''}
                  leftIcon={isCopied ? <CheckIcon /> : undefined}
                >
                  {isCopied ? 'Скопировано' : 'Скопировать фразу'}
                </Button>
              </div>

              <Button fullWidth size="lg" disabled={!hasViewed} onClick={startVerification}>
                Я записал фразу
              </Button>
            </>
          )}

          {step === 'verify' && (
            <div className="wallet-section">
              <p className="wallet-label" aria-live="polite">
                Выберите слово №{challenge.positions[answerIndex] + 1} ({answerIndex + 1} из {challenge.positions.length})
              </p>
              <div className="wallet-word-choices">
                {challenge.choices.map(word => (
                  <Button key={word} variant="secondary" onClick={() => chooseWord(word)}>{word}</Button>
                ))}
              </div>
              {wrongAnswer && <p role="alert">Слово не совпало. Проверьте номер в своей записи.</p>}
              <Button variant="ghost" onClick={() => setStep('backup')}>Назад к фразе</Button>
            </div>
          )}

          {step === 'password' && (
            <form onSubmit={event => { event.preventDefault(); void handleContinue(); }}>
              <div className="wallet-section password-entry-section">
                <Input id="wallet-encryption-password" data-testid="wallet-encryption-password"
                  type="password" autoComplete="new-password" label="Пароль кошелька" value={password}
                  onChange={event => { setPassword(event.target.value); setPasswordError(null); }}
                  disabled={isSaving} error={Boolean(passwordError)} errorMessage={passwordError ?? undefined}
                />
              </div>
              <Button type="submit" fullWidth size="lg" isLoading={isSaving} className="btn-continue">
                {isSaving ? 'Сохраняем…' : 'Сохранить и открыть баланс'}
              </Button>
              <Button variant="ghost" disabled={isSaving} onClick={startVerification}>Назад к проверке</Button>
            </form>
          )}
        </CardContent>

        <CardFooter className="wallet-card-footer">
          <span className="footer-note text-micro">
            * HEXAGON НЕ ХРАНИТ ВАШИ КЛЮЧИ И НЕ ИМЕЕТ ДОСТУПА К СРЕДСТВАМ
          </span>
        </CardFooter>

        {fallbackToast && (
          <div className="wallet-toast" role="status" aria-live="polite" data-testid="wallet-toast">
            {fallbackToast}
          </div>
        )}
      </Card>
    </div>
  );
};

export default CreateWallet;
