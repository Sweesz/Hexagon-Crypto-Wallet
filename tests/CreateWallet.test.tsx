// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { webcrypto } from 'node:crypto';
import { App } from '../src/App';
import * as balanceModule from '../src/wallet/getBalance';
import { CreateWallet, copyToClipboard } from '../src/components/CreateWallet';
import {
  hasEncryptedWallet,
  ENCRYPTED_WALLET_STORAGE_KEY,
  decryptStoredWalletSecrets,
  encryptAndStoreWalletSecrets,
} from '../src/wallet/secureStorage';

// Fix cross-realm TypedArray issue in jsdom environment for tweetnacl / @ton/crypto
if (typeof Uint8Array !== 'undefined') {
  Object.defineProperty(Uint8Array, Symbol.hasInstance, {
    value: (inst: unknown) =>
      inst != null &&
      (Object.prototype.toString.call(inst) === '[object Uint8Array]' ||
        Uint8Array.prototype.isPrototypeOf(inst as object)),
    configurable: true,
  });
}

describe('CreateWallet component', () => {
  beforeEach(() => {
    vi.stubGlobal('crypto', webcrypto);
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('walks through backup, verification and local encryption before fetching the new balance', async () => {
    window.history.replaceState(null, '', '#create');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const getBalance = vi.spyOn(balanceModule, 'getBalance').mockResolvedValue(0n);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<App />);

    expect(screen.queryByTestId('mnemonic-phrase')).toBeNull();
    const generate = screen.getByTestId('generate-button') as HTMLButtonElement;
    fireEvent.click(generate);
    expect(generate.disabled).toBe(true);
    const phrase = await screen.findByTestId('mnemonic-phrase') as HTMLTextAreaElement;
    const mnemonic = phrase.value;
    const words = mnemonic.split(' ');
    expect(words).toHaveLength(24);
    const next = screen.getByRole('button', { name: 'Я записал фразу' }) as HTMLButtonElement;
    expect(next.disabled).toBe(true);
    fireEvent.click(screen.getByTestId('toggle-reveal-button'));
    expect(screen.queryByTestId('mnemonic-blur-overlay')).toBeNull();
    fireEvent.click(screen.getByTestId('copy-button'));
    await screen.findByText('Скопировано');
    expect(writeText).toHaveBeenCalledWith(mnemonic);
    fireEvent.click(next);

    expect(screen.queryByTestId('mnemonic-phrase')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Назад к фразе' }));
    expect(screen.getByTestId('mnemonic-blur-overlay')).toBeDefined();
    expect((screen.getByTestId('mnemonic-phrase') as HTMLTextAreaElement).value).toBe(mnemonic);
    fireEvent.click(screen.getByRole('button', { name: 'Я записал фразу' }));

    for (let i = 0; i < 3; i++) {
      const prompt = screen.getByText(/Выберите слово №/).textContent!;
      const position = Number(prompt.match(/№(\d+)/)![1]);
      const answer = words[position - 1];
      if (i === 0) {
        const wrong = screen.getAllByRole('button').find(button =>
          words.includes(button.textContent!) && button.textContent !== answer
        )!;
        fireEvent.click(wrong);
        expect(screen.getByRole('alert').textContent).toContain('Слово не совпало');
        expect(screen.queryByTestId('wallet-encryption-password')).toBeNull();
      }
      fireEvent.click(screen.getByRole('button', { name: answer, exact: true }));
    }

    const save = screen.getByRole('button', { name: 'Сохранить и открыть баланс' });
    fireEvent.click(save);
    expect(screen.getByText('Введите пароль для шифрования кошелька.')).toBeDefined();
    expect(hasEncryptedWallet()).toBe(false);
    expect(getBalance).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Пароль кошелька'), { target: { value: 'test-password' } });
    fireEvent.click(save);
    await screen.findByTestId('balance-display', {}, { timeout: 5000 });
    const address = (screen.getByLabelText('TON Address:') as HTMLInputElement).value;
    const { mnemonicToPrivateKey } = await import('@ton/crypto');
    const { WalletContractV4 } = await import('@ton/ton');
    const { publicKey } = await mnemonicToPrivateKey(words);
    expect(address).toBe(WalletContractV4.create({ workchain: 0, publicKey }).address.toString({
      testOnly: true, bounceable: false, urlSafe: true,
    }));
    expect(getBalance).toHaveBeenCalledWith(address);
    expect(screen.getByTestId('empty-balance-state')).toBeDefined();
    expect((await decryptStoredWalletSecrets('test-password')).mnemonic).toBe(mnemonic);
    expect(localStorage.getItem(ENCRYPTED_WALLET_STORAGE_KEY)).not.toContain(mnemonic);
    expect(window.location.hash).toBe('#balance?address=' + address);
  });

  it('falls back to execCommand when clipboard access fails', async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockRejectedValue(new Error()) } });
    document.execCommand = vi.fn().mockReturnValue(true);
    expect(await copyToClipboard('example')).toBe(true);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
  });

  it('detects persisted wallet on refresh and allows reset (AC 4)', async () => {
    // Seed encrypted wallet in localStorage before rendering (simulating refreshed browser)
    await encryptAndStoreWalletSecrets(
      'TestPassword123',
      'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about',
      new Uint8Array(32).fill(1)
    );

    expect(hasEncryptedWallet()).toBe(true);

    render(<CreateWallet />);

    // Persisted banner should be visible
    const persistedBanner = screen.getByTestId('wallet-persisted-banner');
    expect(persistedBanner).toBeDefined();
    expect(persistedBanner.textContent).toContain('Зашифрованный кошелёк сохранён');

    // Reset button clears persisted wallet
    const resetBtn = screen.getByTestId('reset-wallet-button');
    fireEvent.click(resetBtn);

    expect(hasEncryptedWallet()).toBe(false);
    expect(screen.queryByTestId('wallet-persisted-banner')).toBeNull();
  });
});
