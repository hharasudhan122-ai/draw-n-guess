import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateRoomCode, generatePlayerId } from '@/lib/roomCode';

export function HomePage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');

  function hostRoom() {
    const code = generateRoomCode();
    const pid  = generatePlayerId();
    const pname = name.trim() || 'Artist';
    sessionStorage.setItem('dng:playerId',    pid);
    sessionStorage.setItem('dng:playerName',  pname);
    navigate(`/room/${code}?host=1`);
  }

  return (
    <div className="home">

      {/* ── Floating emoji decorations ── */}
      <span className="deco" style={{ top:'6%',  left:'3%',  fontSize:44, animationDelay:'0s'   }}>✏️</span>
      <span className="deco" style={{ top:'4%',  right:'4%', fontSize:32, animationDelay:'1.1s' }}>⭐</span>
      <span className="deco" style={{ top:'38%', left:'1%',  fontSize:36, animationDelay:'2.0s' }}>⚡</span>
      <span className="deco" style={{ bottom:'18%', left:'3%', fontSize:40, animationDelay:'0.7s'}}>💡</span>
      <span className="deco" style={{ bottom:'10%', right:'3%',fontSize:48, animationDelay:'1.6s'}}>❓</span>
      <span className="deco" style={{ top:'55%', right:'2%', fontSize:30, animationDelay:'2.5s' }}>🔺</span>

      {/* ── Hero ── */}
      <header className="hero">
        <div className="hero-row">
          <div className="speech-bubble sb-pink">
            <span>Draw</span><span className="sb-sub">it!</span>
          </div>

          <div className="logo-cloud">
            <p className="logo-draw">DRAW</p>
            <p className="logo-and">— &amp; —</p>
            <p className="logo-guess">GUESS</p>
          </div>

          <div className="speech-bubble sb-sky">
            <span>Guess</span><span className="sb-sub">it!</span>
          </div>
        </div>

        <div className="hero-tagline">
          ✏️ Draw it &nbsp;·&nbsp; 💬 Guess it &nbsp;·&nbsp; 🏆 Win it!
        </div>
      </header>

      {/* ── Action cards ── */}
      <div className="cards-row">
        {/* Create */}
        <div className="card card--yellow">
          <div className="card-accent" style={{ background: 'var(--sun-dark)' }} />
          <h2 className="card-title">🎮 Create Room</h2>
          <p className="card-hint">Pick a name, create your room and share the code!</p>
          <label className="field">
            <span>Your nickname</span>
            <input
              type="text"
              placeholder="e.g. Picasso 🎨"
              value={name}
              maxLength={20}
              onChange={e => setName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && hostRoom()}
            />
          </label>
          <button className="cta cta--pink" onClick={hostRoom}>
            🚀 Create Room
          </button>
        </div>

        {/* Join */}
        <div className="card card--sky">
          <div className="card-accent" style={{ background: 'var(--sky-dark)' }} />
          <h2 className="card-title">🔗 Join Room</h2>
          <JoinRoomForm playerName={name} />
        </div>
      </div>

      {/* ── How to play ── */}
      <div className="card card--purple">
        <div className="card-accent" style={{ background: 'var(--grape)' }} />
        <h2 className="card-title">📖 How to Play</h2>
        <ol className="how-list">
          <li>🏠 Create a room and share the 6-letter code with friends.</li>
          <li>🖊️ The drawer secretly picks a word from 3 choices.</li>
          <li>🎨 Draw clues on the canvas — no letters allowed!</li>
          <li>💬 Type your guesses in chat — faster = more points!</li>
          <li>💡 Hints appear as time runs out to help guessers.</li>
          <li>🔄 Players take turns drawing until all rounds are done.</li>
          <li>🏆 Highest score wins the crown!</li>
        </ol>
      </div>

      <style>{`
        .home {
          max-width: 700px;
          margin: 0 auto;
          padding: var(--space-6) var(--space-5) var(--space-8);
          display: flex;
          flex-direction: column;
          gap: var(--space-5);
          position: relative;
        }

        /* ── Floating deco ── */
        .deco {
          position: fixed;
          opacity: 0.22;
          pointer-events: none;
          animation: float 4s ease-in-out infinite;
          z-index: 0;
          user-select: none;
        }
        @keyframes float {
          0%,100% { transform: translateY(0)    rotate(-5deg); }
          50%      { transform: translateY(-14px) rotate(5deg); }
        }

        /* ── Hero ── */
        .hero { display: flex; flex-direction: column; align-items: center; gap: var(--space-4); text-align: center; }
        .hero-row { display: flex; align-items: center; justify-content: center; gap: var(--space-4); flex-wrap: wrap; }

        /* Speech bubbles */
        .speech-bubble {
          display: flex;
          flex-direction: column;
          align-items: center;
          border-radius: 999px;
          border: 3px solid var(--ink);
          padding: 10px 22px;
          box-shadow: 4px 4px 0 var(--ink);
          font-family: var(--font-display);
          font-weight: 900;
          font-size: 22px;
          color: white;
          line-height: 1.1;
        }
        .sb-pink { background: var(--bubblegum); }
        .sb-sky  { background: var(--sky); }
        .sb-sub  { font-size: 14px; font-weight: 700; letter-spacing: 0.04em; }

        /* Logo cloud */
        .logo-cloud {
          background: white;
          border: 3.5px solid var(--ink);
          border-radius: var(--radius-lg);
          padding: var(--space-4) var(--space-7);
          box-shadow: 7px 7px 0 var(--ink);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
          min-width: 240px;
        }
        .logo-draw {
          font-family: var(--font-display);
          font-size: clamp(48px, 13vw, 82px);
          font-weight: 900;
          color: var(--ink);
          line-height: 1;
          text-shadow: 3px 3px 0 var(--sky);
          letter-spacing: -0.03em;
        }
        .logo-and {
          font-family: var(--font-body);
          font-size: 16px;
          font-weight: 900;
          color: var(--bubblegum);
          letter-spacing: 0.12em;
          margin: -2px 0;
        }
        .logo-guess {
          font-family: var(--font-display);
          font-size: clamp(48px, 13vw, 82px);
          font-weight: 900;
          color: var(--grape);
          line-height: 1;
          text-shadow: 3px 3px 0 var(--sun-dark);
          letter-spacing: -0.03em;
        }

        .hero-tagline {
          background: var(--ink);
          color: white;
          font-weight: 800;
          font-size: 15px;
          border-radius: 999px;
          padding: 8px 24px;
          letter-spacing: 0.02em;
          box-shadow: 3px 3px 0 rgba(0,0,0,0.3);
        }

        /* ── Cards ── */
        .cards-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: var(--space-4);
        }
        @media (max-width: 560px) { .cards-row { grid-template-columns: 1fr; } }

        .card {
          background: white;
          border: 3px solid var(--ink);
          border-radius: var(--radius-lg);
          padding: var(--space-5);
          display: flex;
          flex-direction: column;
          gap: var(--space-4);
          box-shadow: var(--shadow-card);
          position: relative;
          overflow: hidden;
        }
        .card-accent {
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 7px;
          border-radius: var(--radius-lg) var(--radius-lg) 0 0;
        }
        .card-title {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 900;
          color: var(--ink);
          margin-top: 4px;
        }
        .card-hint { color: #555; font-size: 14px; font-weight: 700; }

        /* ── Fields ── */
        .field { display: flex; flex-direction: column; gap: var(--space-2); font-size: 13px; font-weight: 800; color: var(--ink); }
        .field input {
          background: var(--sun-light);
          border: 2.5px solid var(--ink);
          color: var(--ink);
          padding: var(--space-3) var(--space-3);
          border-radius: var(--radius-sm);
          font-size: 16px;
          font-family: var(--font-body);
          font-weight: 700;
          box-shadow: 2px 2px 0 var(--ink);
          transition: border-color 0.1s;
        }
        .field input:focus { outline: none; border-color: var(--grape-mid); box-shadow: 2px 2px 0 var(--grape-mid); }
        .field input::placeholder { color: #AAA; font-weight: 600; }

        .cta--pink { background: var(--bubblegum); color: white; }

        /* ── How to ── */
        .how-list {
          padding-left: 22px;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 8px;
          font-size: 14px;
          font-weight: 700;
          color: var(--ink);
          line-height: 1.6;
        }
      `}</style>
    </div>
  );
}

function JoinRoomForm({ playerName }: { playerName: string }) {
  const navigate = useNavigate();
  const [code, setCode]         = useState('');
  const [localName, setLocalName] = useState('');

  function join() {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    const pid   = generatePlayerId();
    const pname = (playerName || localName).trim() || 'Player';
    sessionStorage.setItem('dng:playerId',   pid);
    sessionStorage.setItem('dng:playerName', pname);
    navigate(`/room/${clean}`);
  }

  return (
    <div className="join-form">
      {!playerName && (
        <label className="field">
          <span>Your nickname</span>
          <input
            type="text"
            placeholder="e.g. Leonardo 🖌️"
            value={localName}
            onChange={e => setLocalName(e.target.value)}
            maxLength={20}
          />
        </label>
      )}
      <label className="field">
        <span>Room code</span>
        <input
          type="text"
          placeholder="ABC123"
          value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && join()}
          maxLength={6}
          style={{ letterSpacing:'0.2em', textTransform:'uppercase', fontSize:'22px' }}
        />
      </label>
      <button className="cta cta--sky" onClick={join} disabled={!code.trim()}>
        🎮 Join Game
      </button>
      <style>{`
        .join-form { display:flex; flex-direction:column; gap:var(--space-3); }
        .cta--sky   { background:var(--sky); color:white; }
      `}</style>
    </div>
  );
}
