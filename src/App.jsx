import { useState } from 'react';
import Logo from './components/Logo.jsx';
import CheckMessage from './components/CheckMessage.jsx';
import Quiz from './components/Quiz.jsx';
import About from './components/About.jsx';

const TABS = [
  { id: 'check', label: 'Check Message' },
  { id: 'quiz', label: 'Spot the Scam' },
  { id: 'about', label: 'About' },
];

export default function App() {
  const [tab, setTab] = useState('check');
  return (
    <div className="app">
      <header className="header">
        <Logo />
        <div>
          <h1>FraudLens</h1>
          <p className="tagline">Check before you trust.</p>
        </div>
      </header>
      <nav className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <main>
        {/* Check tab stays mounted so results are kept when switching tabs */}
        <div hidden={tab !== 'check'}><CheckMessage /></div>
        {tab === 'quiz' && <Quiz />}
        {tab === 'about' && <About />}
      </main>
    </div>
  );
}
