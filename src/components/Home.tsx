import { Card } from './Card';
import './Home.css';

const tools = [
  {
    page: 'create',
    title: 'Создать кошелёк',
    hint: 'Новый адрес и фраза восстановления',
    heading: 'Где хранятся ключи',
    description: 'Браузер создаёт ключи и фразу восстановления из 24 слов. После проверки фразы вы задаёте пароль. Он защищает копию ключей на этом устройстве.',
  },
  {
    page: 'balance',
    title: 'Проверить баланс',
    hint: 'По публичному адресу TON',
    heading: 'Откуда берётся баланс',
    description: 'По публичному адресу кошелёк запрашивает баланс в тестовой сети TON. На странице баланса сумма обновляется каждые 30 секунд.',
  },
  {
    page: 'send',
    title: 'Отправить TON',
    hint: 'Перевод по адресу получателя',
    heading: 'Как проходит перевод',
    description: 'Кошелёк проверяет формат адреса и сумму. Перед отправкой тестовых TON вы ещё раз видите адрес получателя и сумму перевода и можете подтвердить или отменить операцию.',
  },
];

export function Home() {
  return (
    <>
      <div className="home-dateline site-width">
        <span>Веб3 / Без посредников</span>
        <span>Hexagon · 2026</span>
      </div>
      <section className="home-hero site-width" aria-labelledby="home-title">
        <div className="home-hero-copy">
          <p className="home-kicker">Ваши монеты. Ваши правила.</p>
          <h1 id="home-title" className="home-title">
            <span className="home-title-line">Крипта</span>
            <span className="home-title-line"><span className="home-title-accent">без</span> галстука</span>
          </h1>
          <p className="home-intro">
            Создайте кошелёк в браузере, проверьте баланс и отправьте TON по адресу получателя.
          </p>
          <div className="home-hero-actions">
            <a className="home-cta" href="#create">
              Создать кошелёк <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        <div className="home-hero-visual">
          <span className="home-preview-caption" lang="en">your keys!</span>
          <Card variant="dark" padding="none" className="home-preview">
            <div className="home-preview-header">
              <span className="home-preview-brand">
                <span className="home-preview-emblem" aria-hidden="true" />
                Hexagon Wallet
              </span>
              <span className="home-preview-network">TON Testnet</span>
            </div>
            <div className="home-preview-body">
              <h2 id="home-wallet-actions-title">Ключи от вашего кошелька</h2>
              <p className="home-preview-figure">24 <span>слова</span></p>
              <p className="home-preview-description">Фраза восстановления при создании кошелька</p>
              <span className="home-preview-rule" aria-hidden="true" />
              <p className="home-preview-footnote">Создаются в вашем браузере</p>
            </div>
            <nav className="home-wallet-links" aria-labelledby="home-wallet-actions-title">
              {tools.map(({ page, title, hint }, index) => (
                <a key={page} href={`#${page}`} aria-label={`${title} — ${hint}`}>
                  <span className="home-wallet-link-mark" aria-hidden="true">{['+', '↗', '→'][index]}</span>
                  <span className="home-wallet-link-title">{title}</span>
                </a>
              ))}
            </nav>
          </Card>
          <span className="home-network-note">
            <strong>Testnet</strong>
            <span>Тестовые TON</span>
          </span>
          <span className="home-preview-annotation">Всё в одном месте <span aria-hidden="true">↙</span></span>
        </div>

        <div className="home-hero-notes">
          <p><span aria-hidden="true">*</span> Ключи создаются в вашем браузере</p>
          <a className="home-text-link" href="#wallet-tools">
            Листать газету <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <div className="home-ribbon">
        <div className="home-ribbon-inner">
          <span aria-hidden="true">Не твои ключи — не твои монеты <span>✦</span></span>
          <span>Не твои ключи — не твои монеты</span>
          <span aria-hidden="true"><span>✦</span> Не твои ключи — не твои монеты</span>
        </div>
      </div>

      <section className="home-tools site-width" id="wallet-tools" tabIndex={-1} aria-labelledby="home-tools-title">
        <div className="home-tools-heading">
          <span>Внутри выпуска</span>
          <h2 id="home-tools-title">Как работает кошелёк</h2>
        </div>
        <ul className="home-tool-list">
          {tools.map(({ page, heading, description }) => (
            <li key={page}>
              <h3>{heading}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>

      <footer className="home-footer">
        <div className="home-footer-inner site-width">
          <strong>Hexagon Wallet</strong>
          <span>Учебный проект. Операции проходят в сети TON Testnet.</span>
        </div>
      </footer>
    </>
  );
}
