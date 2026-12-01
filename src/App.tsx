import React, { useEffect, useRef, useState } from 'react';
import logo from '../assets/images/logo.png';
import { CreateWallet } from './components/CreateWallet';
import { CheckBalance } from './components/CheckBalance';
import { Home } from './components/Home';
import { SendTransaction } from './components/SendTransaction';
import { ToastProvider } from './components/Toast';
import './App.css';

const pages = {
  home: { label: 'Главная', Component: Home },
  create: { label: 'Создать кошелёк', Component: CreateWallet },
  balance: { label: 'Проверить баланс', Component: CheckBalance },
  send: { label: 'Отправить TON', Component: SendTransaction },
};

type Page = keyof typeof pages;

function getPage(route: string): Page {
  const [hash] = route.split('?');
  return Object.hasOwn(pages, hash) ? (hash as Page) : 'home';
}

export const AppContent: React.FC = () => {
  const [route, setRoute] = useState(() => window.location.hash.slice(1));
  const page = getPage(route);
  const balanceAddress = new URLSearchParams(route.split('?')[1]).get('address') ?? '';
  const mainRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const menuToggleRef = useRef<HTMLElement>(null);
  const previousPage = useRef(page);
  const { Component } = pages[page];

  useEffect(() => {
    const updatePage = () => {
      if (menuRef.current) menuRef.current.open = false;
      setRoute(window.location.hash.slice(1));
    };
    window.addEventListener('hashchange', updatePage);
    return () => window.removeEventListener('hashchange', updatePage);
  }, []);

  useEffect(() => {
    if (previousPage.current === page) return;
    previousPage.current = page;

    const section = document.getElementById(window.location.hash.slice(1));
    (section ?? mainRef.current)?.focus({ preventScroll: true });
    if (section) {
      section.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
    }
  }, [page]);

  return (
    <div className={`app-container${page === 'home' ? ' app-home' : ''}`}>
      <header className="site-header">
        <div className="site-header-inner site-width">
          <a className="site-brand" href="#home" aria-label="Hexagon Wallet — главная">
            <img className="site-logo" src={logo} width="4000" height="2000" alt="" />
            <img className="site-logo site-logo-accent" src={logo} width="4000" height="2000" alt="" />
          </a>
          <div className="site-edition">
            <span>Кошелёк для TON</span>
            <strong>Учебный выпуск</strong>
          </div>
          <span className="site-network">TON Testnet</span>
          <details
            className="site-menu"
            ref={menuRef}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.preventDefault();
                event.currentTarget.open = false;
                menuToggleRef.current?.focus();
              }
            }}
          >
            <summary ref={menuToggleRef}>
              Меню <span className="site-menu-icon" aria-hidden="true" />
            </summary>
            <nav className="site-navigation" aria-label="Навигация по кошельку">
              {Object.entries(pages).map(([key, { label }]) => (
                <a
                  key={key}
                  href={`#${key}`}
                  aria-current={page === key ? 'page' : undefined}
                  onClick={() => {
                    if (menuRef.current) menuRef.current.open = false;
                    menuToggleRef.current?.focus();
                  }}
                >
                  {label}
                </a>
              ))}
            </nav>
          </details>
        </div>
      </header>

      <main className={page === 'home' ? 'home-content' : 'tab-content'} ref={mainRef} tabIndex={-1}>
        {page === 'balance' ? <CheckBalance key={balanceAddress} initialAddress={balanceAddress} /> : <Component />}
      </main>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
};

export default App;
