import type { Player } from '@/types/game';

interface Props {
  players: Record<string, Player>;
  drawerPlayerId?: string;
  myPlayerId: string;
  guessedPlayerIds?: string[];
}

export function Scoreboard({ players, drawerPlayerId, myPlayerId, guessedPlayerIds = [] }: Props) {
  const sorted = Object.values(players).sort((a, b) => b.score - a.score);

  return (
    <div className="scoreboard">
      <div className="sb-header">🏆 Scores</div>
      <ul className="sb-list">
        {sorted.map((p, i) => {
          const isDrawer  = p.id === drawerPlayerId;
          const guessed   = guessedPlayerIds.includes(p.id);
          const isMe      = p.id === myPlayerId;
          const medal     = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
          return (
            <li key={p.id} className={`sb-row ${isMe ? 'sb-row--me' : ''}`}>
              <span className="sb-medal">{medal || <span style={{width:20,display:'inline-block'}}/>}</span>
              <span className="sb-icon">{isDrawer ? '🎨' : guessed ? '✅' : '💬'}</span>
              <span className="sb-name">{p.name}{isMe ? ' (you)' : ''}{p.isHost ? ' ⭐' : ''}</span>
              <span className="sb-score">{p.score}</span>
            </li>
          );
        })}
      </ul>
      <style>{`
        .scoreboard {
          background: white;
          border: 2.5px solid var(--ink);
          border-radius: var(--radius-md);
          box-shadow: var(--shadow-card);
          overflow: hidden;
        }
        .sb-header {
          background: var(--grape-mid);
          color: white;
          font-weight: 900;
          font-size: 13px;
          padding: 8px 14px;
          border-bottom: 2px solid var(--ink);
          letter-spacing: 0.03em;
        }
        .sb-list {
          list-style: none;
          padding: var(--space-2);
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .sb-row {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          padding: 7px 10px;
          border-radius: var(--radius-sm);
          background: #F8F4FF;
          border: 1.5px solid transparent;
          transition: background 0.15s;
        }
        .sb-row--me { background: #FFF0FA; border-color: var(--bubblegum); }
        .sb-medal   { font-size: 14px; flex-shrink: 0; }
        .sb-icon    { font-size: 14px; flex-shrink: 0; }
        .sb-name    { flex: 1; font-weight: 800; color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sb-score   {
          font-weight: 900;
          font-size: 14px;
          color: var(--grape);
          background: var(--grape-light);
          border: 1.5px solid var(--grape-mid);
          border-radius: 999px;
          padding: 1px 9px;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}
