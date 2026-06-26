export type PlayerStatus = 'waiting' | 'playing' | 'finished';

export interface Player {
  id: string;
  name: string;
  score: number;
  status: PlayerStatus;
  isHost: boolean;
}

export type RoomPhase =
  | 'lobby'
  | 'word_select'   // drawer picks a word
  | 'drawing'       // drawer draws, guessers guess
  | 'round_end'     // brief results between turns
  | 'finished';

export interface DrawStroke {
  points: [number, number][];
  color: string;
  width: number;
  tool: 'pen' | 'eraser' | 'fill';
}

export interface ChatMessage {
  playerId: string;
  playerName: string;
  text: string;
  isCorrect?: boolean;
  ts: number;
}

export interface RoundInfo {
  drawerPlayerId: string;
  word: string;           // hidden from guessers; revealed at round_end
  wordHint: string;       // underscores e.g. "_ _ _ _ _ _"
  startedAt: number | null;
  guessedBy: { playerId: string; timeMs: number; points: number }[];
}

export interface RoomConfig {
  rounds: number;   // how many complete rotations (each player draws once = 1 rotation)
  drawTimeSeconds: number;
}

export interface RoomState {
  roomCode: string;
  hostId: string;
  config: RoomConfig;
  phase: RoomPhase;
  // turn tracking
  turnOrder: string[];        // player ids in order
  currentTurnIndex: number;   // index into turnOrder
  currentRound: number;       // 1-based round number
  roundInfo: RoundInfo | null;
  // strokes are broadcast incrementally; this is the full list for late-joiners
  strokes: DrawStroke[];
  players: Record<string, Player>;
  chat: ChatMessage[];
}

export interface GameConfig {
  rounds: number;
  drawTimeSeconds: number;
}

// Broadcast events
export type BroadcastEvent =
  | { type: 'player_join'; player: Player }
  | { type: 'player_leave'; playerId: string }
  | { type: 'state_sync'; state: RoomState }
  | { type: 'start_game'; config: GameConfig; turnOrder: string[] }
  | { type: 'word_chosen'; word: string; wordHint: string; drawerId: string }
  | { type: 'stroke_add'; stroke: DrawStroke }
  | { type: 'canvas_clear' }
  | { type: 'chat_message'; message: ChatMessage }
  | { type: 'guess_attempt'; playerId: string; playerName: string; text: string; ts: number }
  | { type: 'correct_guess'; playerId: string; playerName: string; timeMs: number; points: number }
  | { type: 'hint_update'; wordHint: string }
  | { type: 'next_turn' }
  | { type: 'game_over' };
