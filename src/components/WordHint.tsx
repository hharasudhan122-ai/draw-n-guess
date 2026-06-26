interface Props {
  hint: string;
  word?: string;
  isDrawer: boolean;
  letterCount?: number;
}

export function WordHintWithStyle({ hint, word, isDrawer, letterCount }: Props) {
  const showWord = !!word;

  const renderLetterBoxes = (source: string, isRevealed: boolean) =>
    source.split('').map((c, i) =>
      c === ' ' ? (
        <span key={i} className="wh-space" />
      ) : (
        <span key={i} className={`wh-letter ${isRevealed ? 'wh-letter--revealed' : ''}`}>
          {c}
        </span>
      )
    );

  const renderHintBoxes = () => {
    const chars = hint ? hint.split(' ') : [];
    if (chars.length === 0) {
      const count = letterCount ?? 5;
      return Array.from({ length: count }, (_, i) => (
        <span key={i} className="wh-letter" />
      ));
    }
    return chars.map((c, i) => {
      if (c === '') return <span key={i} className="wh-space" />;
      const isHinted = c !== '_';
      return (
        <span key={i} className={`wh-letter ${isHinted ? 'wh-letter--hint' : ''}`}>
          {isHinted ? c : ''}
        </span>
      );
    });
  };

  if (showWord && isDrawer) {
    return (
      <div className="word-hint word-hint--drawer">
        <span className="wh-label">🎨 Your secret word</span>
        <div className="wh-letters">{renderLetterBoxes(word!, true)}</div>
        <style>{style}</style>
      </div>
    );
  }

  if (showWord && !isDrawer) {
    return (
      <div className="word-hint word-hint--revealed">
        <span className="wh-label">✅ The word was</span>
        <div className="wh-letters">{renderLetterBoxes(word!, true)}</div>
        <style>{style}</style>
      </div>
    );
  }

  return (
    <div className="word-hint">
      <span className="wh-label">
        {isDrawer ? '🎨 Others are guessing your drawing!' : '🔤 Guess the word!'}
      </span>
      <div className="wh-letters">{renderHintBoxes()}</div>
      <style>{style}</style>
    </div>
  );
}

const style = `
  .word-hint {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-5);
    background: white;
    border: 2.5px solid var(--ink);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-card);
  }
  .wh-label {
    font-size: 12px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: var(--grape-mid);
    font-family: var(--font-body);
  }
  .wh-letters {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: center;
    align-items: flex-end;
  }
  .wh-space { width: 18px; display: inline-block; }
  .wh-letter {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: clamp(22px, 4vw, 34px);
    height: clamp(30px, 5vw, 44px);
    border-bottom: 3.5px solid var(--ink);
    font-family: var(--font-display);
    font-size: clamp(16px, 3vw, 24px);
    font-weight: 900;
    color: var(--ink);
    text-transform: uppercase;
    transition: color 0.2s, border-color 0.2s;
  }
  .wh-letter--hint {
    color: var(--sun-dark);
    border-color: var(--sun-dark);
    animation: hint-bounce 0.35s cubic-bezier(.36,.07,.19,.97) both;
  }
  .wh-letter--revealed {
    color: var(--lime-dark);
    border-color: var(--lime-dark);
    animation: hint-bounce 0.25s ease both;
  }
  @keyframes hint-bounce {
    0%   { transform: scale(1.5) translateY(-4px); }
    60%  { transform: scale(0.9); }
    100% { transform: scale(1); }
  }
  .word-hint--drawer  { border-color: var(--grape-mid); background: var(--grape-light); }
  .word-hint--revealed{ border-color: var(--lime-dark); background: #ECFDF5; }
`;
