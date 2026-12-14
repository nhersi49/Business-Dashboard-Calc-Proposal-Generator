import { useState } from 'react'
import arise from './assets/arise_home_logo.png'
import RenoCalc from './components/RenoCalc/RenoCalc'
import Dashboard from './components/Dashboard/Dashboard'
import ProposalGenerator from './components/ProposalGenerator/ProposalGenerator'
import './App.css'

const ACCENT = '#1b75bb'
const MUTED  = '#666'
const BORDER = '#e0e0e0'

export default function App() {
  const [activeTab, setActiveTab] = useState('renocalc')

  const tabs = [
    { id: 'renocalc', label: 'RenoCalc' },
    { id: 'propsalgen',     label: 'Proposal Generator' }, 
    { id: 'dashboard',     label: 'Dashboard' }, 
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#fafaf8', fontFamily: "'Arial', sans-serif" }}>

      {/* ── Header ── */}
      <header style={{ background: 'white', borderBottom: `1px solid ${BORDER}`, padding: '0 32px' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>

          {/* Logo + company name */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '18px 0 0' }}>
            <img src={arise} alt="Arise Home Services" style={{ height: '48px', objectFit: 'contain' }} />
            <div>
              <h1 style={{ fontFamily: "'Arial', serif", fontSize: '22px', fontWeight: 700, margin: 0 }}>
                Arise Home Services LLC
              </h1>
              <p style={{ fontSize: '12px', color: MUTED, margin: 0 }}>Internal tools dashboard</p>
            </div>
          </div>

          {/* Main tab bar */}
          <nav style={{ display: 'flex', gap: '0', marginTop: '16px' }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderBottom: activeTab === tab.id ? `2px solid ${ACCENT}` : '2px solid transparent',
                  padding: '10px 24px',
                  fontSize: '14px',
                  color: activeTab === tab.id ? ACCENT : MUTED,
                  fontWeight: activeTab === tab.id ? 600 : 400,
                  cursor: 'pointer',
                  fontFamily: 'Arial, sans-serif',
                  marginBottom: '-1px',
                  transition: 'all 0.15s',
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* ── Tab content ── */}
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: '28px 32px' }}>
        {activeTab === 'renocalc' && <RenoCalc onOpenProposals={() => setActiveTab('propsalgen')} />}
        {activeTab === 'propsalgen'     && <ProposalGenerator />}
        {activeTab === 'dashboard'     && <Dashboard />}
      </main>

    </div>
  )
}
