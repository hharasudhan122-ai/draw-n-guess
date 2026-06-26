import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useRoom } from '@/hooks/useRoom';
import { isMultiplayerConfigured } from '@/lib/supabase';
import { DrawingCanvas } from '@/components/DrawingCanvas';
import { ChatBox } from '@/components/ChatBox';
import { Scoreboard } from '@/components/Scoreboard';
import { TimerBar } from '@/components/TimerBar';
import { WordHintWithStyle } from '@/components/WordHint';
import type { GameConfig } from '@/types/game';

export function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const [search] = useSearchParams();
  const navigate = useNavigate();

  const isHost = search.get('host') === '1';
  const playerId = useMemo(() => sessionStorage.getItem('dng:playerId') ?? '', []);
  const playerName = useMemo(() => sessionStorage.getItem('dng:playerName') ?? 'Player', []);

  const {
    room,
    connected,
    wordChoices,
    amIDrawer,
    amIHost,
    startGame,
    chooseWord,
    addStroke,
    clearCanvas,
    sendChat,
    advanceTurn,
    leaveRoom,
  } = useRoom({ roomCode: code ?? '', playerId, playerName, isHost });

  if (!playerId) {
    return (
      <div className="room-error">
        <p>Missing player info. Head back home to create or join a room.</p>
        <button className="cta" onClick={() => navigate('/')}>Back home</button>
        <style>{errStyle}</style>
      </div>
    );
  }

  if (!isMultiplayerConfigured) {
    return (
      <div className="room-error">
        <p>
          Multiplayer isn't set up yet. Add <code>VITE_SUPABASE_URL</code> and{' '}
          <code>VITE_SUPABASE_ANON_KEY</code> to your <code>.env</code> file — see the README.
        </p>
        <button className="cta" onClick={() => navigate('/')}>Back home</button>
        <style>{errStyle}</style>
      </div>
    );
  }

  if (!connected || !room) {
    return (
      <div className="room-loading">
        <span className="board-tag">CONNECTING…</span>
        <style>{`.room-loading{display:flex;justify-content:center;padding:var(--space-8);}`}</style>
      </div>
    );
  }

  // ─── LOBBY ─────────────────────────────────────────────────────────────────
  if (room.phase === 'lobby') {
    return <LobbyPhase
      room={room}
      playerId={playerId}
      isHost={amIHost}
      onStart={startGame}
      onBack={() => { leaveRoom(); navigate('/'); }}
    />;
  }

  // ─── WORD SELECT ────────────────────────────────────────────────────────────
  if (room.phase === 'word_select') {
    const drawerName = room.players[room.roundInfo?.drawerPlayerId ?? '']?.name ?? '…';
    return (
      <div className="phase-center">
        {amIDrawer ? (
          <div className="word-select-panel">
            <span className="board-tag">YOUR TURN TO DRAW</span>
            <h2>Pick a word to draw</h2>
            <p className="hint">Others will try to guess it — choose wisely!</p>
            <div className="word-choices">
              {wordChoices.map((w) => (
                <button key={w} className="word-choice-btn" onClick={() => chooseWord(w)}>
                  {w}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="word-select-panel">
            <span className="board-tag">ROUND {room.currentRound} / {room.config.rounds}</span>
            <h2>🎨 {drawerName} is picking a word…</h2>
            <p className="hint">Get ready to guess!</p>
            <div className="spinner" />
          </div>
        )}
        <style>{wordSelectStyle}</style>
      </div>
    );
  }

  // ─── FINISHED ──────────────────────────────────────────────────────────────
  if (room.phase === 'finished') {
    return <FinishedPhase room={room} playerId={playerId} onBack={() => { leaveRoom(); navigate('/'); }} />;
  }

  // ─── DRAWING / ROUND_END ────────────────────────────────────────────────────
  const isRoundEnd = room.phase === 'round_end';
  const roundInfo = room.roundInfo;
  const drawerName = roundInfo ? (room.players[roundInfo.drawerPlayerId]?.name ?? '?') : '?';
  const guessedPlayerIds = roundInfo?.guessedBy.map(g => g.playerId) ?? [];
  const myGuessed = guessedPlayerIds.includes(playerId);
  const totalGuessers = Object.keys(room.players).length - 1;
  const drawerLabel = amIDrawer ? 'You' : drawerName;

  return (
    <div className="game-page">
      {/* Header */}
      <div className="game-header">
        <span className="board-tag">ROOM {room.roomCode}</span>
        <span className="round-label">
          Round {room.currentRound}/{room.config.rounds} · {drawerLabel} is drawing
        </span>
        <span className="board-tag">
          {guessedPlayerIds.length}/{totalGuessers} guessed
        </span>
      </div>

      {/* Timer */}
      {room.phase === 'drawing' && (
        <TimerBar
          durationMs={room.config.drawTimeSeconds * 1000}
          resetKey={`${room.currentRound}-${room.currentTurnIndex}`}
          onExpire={() => { if (amIHost) advanceTurn(); }}
        />
      )}

      {/* Word hint */}
      <WordHintWithStyle
        hint={roundInfo?.wordHint ?? ''}
        word={isRoundEnd ? roundInfo?.word : (amIDrawer ? roundInfo?.word : undefined)}
        isDrawer={amIDrawer}
        letterCount={roundInfo?.word ? roundInfo.word.replace(/ /g, '').length : undefined}
      />

      {/* Main area: canvas + chat + scores */}
      <div className="game-main">
        <div className="game-left">
          <DrawingCanvas
            strokes={room.strokes}
            isDrawer={amIDrawer && !isRoundEnd}
            onStroke={addStroke}
            onClear={clearCanvas}
          />
        </div>
        <div className="game-right">
          <Scoreboard
            players={room.players}
            drawerPlayerId={roundInfo?.drawerPlayerId}
            myPlayerId={playerId}
            guessedPlayerIds={guessedPlayerIds}
          />
          <ChatBox
            messages={room.chat}
            myPlayerId={playerId}
            isDrawer={amIDrawer}
            disabled={isRoundEnd || myGuessed}
            myGuessed={myGuessed}
            onSend={sendChat}
          />
        </div>
      </div>

      {/* Round end overlay */}
      {isRoundEnd && (
        <div className="round-end-banner">
          <h3>⏱️ Time's up!</h3>
          <p>The word was <strong>{roundInfo?.word}</strong></p>
          {amIHost && (
            <button className="cta" style={{ marginTop: 'var(--space-3)' }} onClick={advanceTurn}>
              Next turn →
            </button>
          )}
          {!amIHost && <p className="hint">Waiting for host to continue…</p>}
        </div>
      )}

      <style>{gameStyle}</style>
    </div>
  );
}

// ─── FINISHED ───────────────────────────────────────────────────────────────
import type { RoomState } from '@/types/game';

function FinishedPhase({ room, playerId, onBack }: { room: RoomState; playerId: string; onBack: () => void }) {
  const ranked = Object.values(room.players).sort((a, b) => b.score - a.score);
  return (
    <div className="finished">
      <span className="board-tag">🏁 GAME OVER</span>
      <h1>Final Scores</h1>
      <ol className="rank-list">
        {ranked.map((p, i) => (
          <li key={p.id} className={`rank-row ${p.id === playerId ? 'rank-row--me' : ''}`}>
            <span className="rank-pos">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}</span>
            <span className="rank-name">{p.name}{p.id === playerId ? ' (you)' : ''}</span>
            <span className="rank-score">{p.score} pts</span>
          </li>
        ))}
      </ol>
      <button className="cta" onClick={onBack}>Back to Home</button>
      <style>{finishedStyle}</style>
    </div>
  );
}

// ─── LOBBY PHASE ─────────────────────────────────────────────────────────────
function LobbyPhase({
  room, playerId, isHost, onStart, onBack
}: {
  room: RoomState;
  playerId: string;
  isHost: boolean;
  onStart: (c: GameConfig) => void;
  onBack: () => void;
}) {
  const [rounds, setRounds] = useState(3);
  const [drawTime, setDrawTime] = useState(80);
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/room/${room.roomCode}`;

  function copyLink() {
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  const playerCount = Object.keys(room.players).length;

  return (
    <div className="lobby">
      <div className="lobby-header">
        <span className="board-tag">ROOM {room.roomCode}</span>
        <h1>Waiting Room</h1>
        <p className="hint">Share this link so friends can join:</p>
        <button className="share-btn" onClick={copyLink}>
          {copied ? '✓ Copied!' : shareUrl}
        </button>
      </div>

      <div className="lobby-body">
        <div className="lobby-players">
          <h3 className="section-label">Players ({playerCount}/4)</h3>
          <ul className="player-list">
            {Object.values(room.players).map((p) => (
              <li key={p.id} className={`player-item ${p.id === playerId ? 'player-item--me' : ''}`}>
                <span className="player-avatar">{p.name.charAt(0).toUpperCase()}</span>
                <span className="player-name">{p.name}{p.id === playerId ? ' (you)' : ''}</span>
                {p.isHost && <span className="host-badge">HOST</span>}
              </li>
            ))}
            {playerCount < 4 && (
              <li className="player-item player-item--empty">
                <span className="player-avatar" style={{ opacity: 0.3 }}>?</span>
                <span style={{ color: 'var(--slate)', fontSize: 14 }}>Waiting for player…</span>
              </li>
            )}
          </ul>
        </div>

        {isHost ? (
          <div className="host-config">
            <h3 className="section-label">Game Settings</h3>
            <label className="field">
              <span>Rounds (each player draws once per round)</span>
              <div className="num-row">
                {[2, 3, 4, 5].map(r => (
                  <button key={r} className={`num-btn ${rounds === r ? 'num-btn--active' : ''}`} onClick={() => setRounds(r)}>
                    {r}
                  </button>
                ))}
              </div>
            </label>
            <label className="field">
              <span>Draw time per turn (seconds)</span>
              <div className="num-row">
                {[60, 80, 100, 120].map(s => (
                  <button key={s} className={`num-btn ${drawTime === s ? 'num-btn--active' : ''}`} onClick={() => setDrawTime(s)}>
                    {s}s
                  </button>
                ))}
              </div>
            </label>
            <button
              className="cta"
              disabled={playerCount < 2}
              onClick={() => onStart({ rounds, drawTimeSeconds: drawTime })}
              title={playerCount < 2 ? 'Need at least 2 players' : ''}
            >
              {playerCount < 2 ? 'Need 2+ players' : `Start Game (${playerCount} players)`}
            </button>
          </div>
        ) : (
          <p className="hint" style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
            Waiting for the host to start…
          </p>
        )}
      </div>

      <button className="cta cta--secondary" onClick={onBack} style={{ marginTop: 'var(--space-3)' }}>
        Leave
      </button>

      <style>{lobbyStyle}</style>
    </div>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────

const errStyle = `
  .room-error {
    max-width: 480px; margin: 0 auto; padding: var(--space-8) var(--space-5);
    text-align: center; display: flex; flex-direction: column; gap: var(--space-4); align-items: center;
    color: var(--ink);
  }
  .room-error p { background: white; border: 2.5px solid var(--ink); border-radius: var(--radius-md); padding: var(--space-5); box-shadow: var(--shadow-card); font-weight: 700; }
  code { background: var(--sun-light); border: 2px solid var(--ink); padding: 2px 8px; border-radius: var(--radius-sm); font-family: var(--font-mono); font-size: 13px; }
`;

const lobbyStyle = `
  .lobby {
    max-width: 600px; margin: 0 auto; padding: var(--space-6) var(--space-5) var(--space-8);
    display: flex; flex-direction: column; gap: var(--space-5);
  }
  .lobby-header { display: flex; flex-direction: column; gap: var(--space-3); }
  .lobby-header h1 {
    font-size: 38px; font-weight: 900; color: white;
    text-shadow: 4px 4px 0 var(--ink);
  }
  .hint { color: var(--ink); font-size: 14px; font-weight: 700; }
  .share-btn {
    background: var(--sun-light); border: 2.5px dashed var(--grape-mid); color: var(--grape-mid);
    padding: var(--space-3); border-radius: var(--radius-sm);
    font-size: 12px; font-weight: 800; text-align: left; word-break: break-all; cursor: pointer;
    transition: background 0.15s;
  }
  .share-btn:hover { background: var(--grape-light); }
  .lobby-body {
    background: white; border: 2.5px solid var(--ink); border-radius: var(--radius-lg);
    padding: var(--space-5); display: flex; flex-direction: column; gap: var(--space-5);
    box-shadow: var(--shadow-card);
  }
  .section-label {
    font-size: 12px; font-weight: 900; text-transform: uppercase;
    letter-spacing: 0.08em; color: var(--grape-mid); margin-bottom: var(--space-3);
    font-family: var(--font-body);
  }
  .player-list { list-style:none; padding:0; margin:0; display:flex; flex-direction:column; gap:var(--space-2); }
  .player-item {
    display:flex; align-items:center; gap:var(--space-3);
    background: #F8F4FF; border: 2px solid var(--ink);
    border-radius: var(--radius-sm); padding: var(--space-3);
    box-shadow: 2px 2px 0 var(--ink);
  }
  .player-item--me { background: #FFF0FA; border-color: var(--bubblegum); box-shadow: 2px 2px 0 var(--bubblegum); }
  .player-item--empty { border-style: dashed; background: #FAFAFA; box-shadow: none; opacity: 0.55; }
  .player-avatar {
    width: 40px; height: 40px; border-radius: 50%;
    background: linear-gradient(135deg, var(--sky), var(--grape-mid));
    border: 2.5px solid var(--ink); display: flex; align-items: center; justify-content: center;
    font-weight: 900; font-size: 18px; color: white; flex-shrink: 0;
    box-shadow: 2px 2px 0 var(--ink);
  }
  .player-name { flex: 1; font-weight: 800; color: var(--ink); }
  .host-badge {
    font-size: 11px; font-weight: 900; padding: 3px 10px; border-radius: 999px;
    background: var(--sun); color: var(--ink); border: 2px solid var(--ink);
    box-shadow: 1px 1px 0 var(--ink); letter-spacing: 0.06em;
  }
  .host-config { display: flex; flex-direction: column; gap: var(--space-4); }
  .field { display: flex; flex-direction: column; gap: var(--space-2); font-size: 13px; font-weight: 800; color: var(--ink); }
  .field input {
    background: var(--sun-light); border: 2.5px solid var(--ink); color: var(--ink);
    padding: var(--space-3); border-radius: var(--radius-sm);
    font-size: 16px; font-family: var(--font-body); font-weight: 700;
    box-shadow: 2px 2px 0 var(--ink);
  }
  .field input:focus { outline: none; border-color: var(--grape-mid); }
  .num-row { display: flex; gap: var(--space-2); }
  .num-btn {
    flex: 1; background: white; border: 2.5px solid var(--ink);
    color: var(--ink); padding: var(--space-3); border-radius: var(--radius-sm);
    font-weight: 900; font-size: 16px; font-family: var(--font-body);
    box-shadow: 2px 2px 0 var(--ink); transition: transform 0.1s, box-shadow 0.1s;
  }
  .num-btn:hover { transform: translate(-1px,-1px); box-shadow: 3px 3px 0 var(--ink); }
  .num-btn--active { background: var(--sky); color: white; border-color: var(--sky-dark); box-shadow: 2px 2px 0 var(--sky-dark); }
`;

const wordSelectStyle = `
  .phase-center {
    display: flex; justify-content: center; align-items: center; min-height: 80vh; padding: var(--space-5);
  }
  .word-select-panel {
    max-width: 500px; width: 100%; display: flex; flex-direction: column;
    align-items: center; gap: var(--space-5); text-align: center;
  }
  .word-select-panel h2 {
    font-size: 32px; font-weight: 900; color: white;
    text-shadow: 4px 4px 0 var(--ink);
  }
  .hint { color: white; font-size: 15px; font-weight: 800; text-shadow: 1px 1px 0 var(--ink); }
  .word-choices { display: flex; flex-direction: column; gap: var(--space-3); width: 100%; }
  .word-choice-btn {
    background: white; border: 3px solid var(--ink); color: var(--ink);
    padding: var(--space-4) var(--space-5); border-radius: var(--radius-md);
    font-size: 24px; font-weight: 900; font-family: var(--font-display);
    box-shadow: 5px 5px 0 var(--ink); transition: all 0.12s ease; text-transform: capitalize;
  }
  .word-choice-btn:hover { background: var(--sun); transform: translate(-3px,-3px); box-shadow: 8px 8px 0 var(--ink); }
  .word-choice-btn:active { transform: translate(1px,1px); box-shadow: 2px 2px 0 var(--ink); }
  .spinner {
    width: 52px; height: 52px; border: 5px solid rgba(255,255,255,0.35);
    border-top-color: white; border-radius: 50%; animation: spin 0.75s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

const gameStyle = `
  .game-page {
    max-width: 1140px; margin: 0 auto; width: 100%;
    padding: var(--space-4) var(--space-4) var(--space-6);
    display: flex; flex-direction: column; gap: var(--space-3);
  }
  .game-header {
    display: flex; justify-content: space-between; align-items: center;
    gap: var(--space-3); flex-wrap: wrap;
  }
  .round-label {
    font-size: 14px; font-weight: 900; color: white;
    text-shadow: 1px 1px 0 var(--ink);
    background: var(--ocean); border: 2.5px solid var(--ink);
    border-radius: 999px; padding: 5px 16px;
    box-shadow: 2px 2px 0 var(--ink);
  }
  .game-main {
    display: grid; grid-template-columns: 1fr 290px; gap: var(--space-4); align-items: start;
  }
  @media (max-width: 720px) {
    .game-main { grid-template-columns: 1fr; }
    .game-right { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); }
  }
  .game-left  { display: flex; flex-direction: column; gap: var(--space-3); }
  .game-right { display: flex; flex-direction: column; gap: var(--space-3); }
  .round-end-banner {
    background: white; border: 3px solid var(--coral);
    border-radius: var(--radius-lg); padding: var(--space-6); text-align: center;
    display: flex; flex-direction: column; align-items: center; gap: var(--space-2);
    box-shadow: 5px 5px 0 var(--coral);
    animation: banner-in 0.3s ease;
  }
  @keyframes banner-in {
    from { transform: scale(0.95) translateY(8px); opacity: 0.7; }
    to   { transform: scale(1) translateY(0);      opacity: 1;   }
  }
  .round-end-banner h3 { font-size: 26px; font-weight: 900; color: var(--ink); }
  .round-end-banner strong { color: var(--grape); font-size: 1.2em; }
  .round-end-banner .hint { color: #666; font-size: 14px; font-weight: 700; }
`;

const finishedStyle = `
  .finished {
    max-width: 540px; margin: 0 auto; padding: var(--space-7) var(--space-5);
    display: flex; flex-direction: column; align-items: center; gap: var(--space-5); text-align: center;
  }
  .finished h1 { font-size: 44px; font-weight: 900; color: white; text-shadow: 5px 5px 0 var(--ink); }
  .rank-list { list-style: none; padding: 0; margin: 0; width: 100%; display: flex; flex-direction: column; gap: var(--space-3); }
  .rank-row {
    display: flex; align-items: center; gap: var(--space-4);
    background: white; border: 2.5px solid var(--ink);
    padding: var(--space-4); border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
  }
  .rank-row:first-child { background: var(--sun-light); border-color: var(--sun-dark); box-shadow: 4px 4px 0 var(--sun-dark); }
  .rank-row--me { background: var(--bubblegum-light); border-color: var(--bubblegum); box-shadow: 4px 4px 0 var(--bubblegum); }
  .rank-pos { font-size: 26px; width: 36px; text-align: center; }
  .rank-name { flex: 1; font-weight: 900; color: var(--ink); font-size: 16px; }
  .rank-score { font-weight: 900; font-size: 20px; color: var(--grape); }
`;

// Make FinishedPhase accessible from the RoomPage render
export { FinishedPhase };
