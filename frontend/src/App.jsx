import { useState } from 'react'
import Chat from './components/Chat.jsx'
import Analytics from './components/Analytics.jsx'
import Upload from './components/Upload.jsx'

const TABS = [
  { id: 0, icon: '💬', label: 'Ask Anything' },
  { id: 1, icon: '📊', label: 'Analytics'   },
  { id: 2, icon: '📤', label: 'Upload Docs' },
]

export default function App() {
  const [tab, setTab] = useState(0)

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Header ── */}
      <header style={{
        background: 'linear-gradient(135deg, #4f46e5 0%, #6c63ff 50%, #8b5cf6 100%)',
        padding: '0 1.5rem',
        position: 'sticky', top: 0, zIndex: 200,
        boxShadow: '0 2px 20px rgba(79,70,229,.35)',
      }}>
        <div style={{
          maxWidth: 1180, margin: '0 auto',
          display: 'flex', alignItems: 'center', gap: '1.5rem',
          height: 58,
        }}>
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'rgba(255,255,255,.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.2rem', backdropFilter: 'blur(8px)',
            }}>🎓</div>
            <div>
              <div style={{ color: '#fff', fontWeight: 800, fontSize: '.95rem', lineHeight: 1.1 }}>
                Campus Mentor
              </div>
              <div style={{ color: 'rgba(255,255,255,.6)', fontSize: '.65rem', letterSpacing: '.04em' }}>
                AI STUDY BUDDY
              </div>
            </div>
          </div>

          {/* Nav tabs */}
          <nav style={{ display: 'flex', gap: 2, flex: 1, justifyContent: 'center' }}>
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 18px', border: 'none', borderRadius: 99,
                  cursor: 'pointer', fontSize: '.82rem', fontWeight: 600,
                  transition: 'all .18s',
                  background: tab === t.id ? 'rgba(255,255,255,.22)' : 'transparent',
                  color: tab === t.id ? '#fff' : 'rgba(255,255,255,.6)',
                  backdropFilter: tab === t.id ? 'blur(8px)' : 'none',
                  boxShadow: tab === t.id ? 'inset 0 0 0 1px rgba(255,255,255,.25)' : 'none',
                }}
              >
                <span style={{ fontSize: '.9rem' }}>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </nav>

          {/* Right badge */}
          <div style={{
            flexShrink: 0,
            background: 'rgba(255,255,255,.15)',
            border: '1px solid rgba(255,255,255,.25)',
            borderRadius: 99, padding: '3px 12px',
            fontSize: '.68rem', color: 'rgba(255,255,255,.8)',
            fontWeight: 600, letterSpacing: '.04em',
            backdropFilter: 'blur(8px)',
          }}>
            RAG · Hybrid Search
          </div>
        </div>
      </header>

      {/* ── Page ── */}
      <main style={{ flex: 1, maxWidth: 1180, width: '100%', margin: '0 auto', padding: '1.5rem' }}>
        {tab === 0 && <Chat />}
        {tab === 1 && <Analytics />}
        {tab === 2 && <Upload />}
      </main>
    </div>
  )
}
