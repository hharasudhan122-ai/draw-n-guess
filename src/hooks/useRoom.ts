import { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getThreeWords, makeHint, revealHintProgress } from '@/data/words';
import { calcGuesserPoints, calcDrawerPoints } from '@/lib/scoring';
import type {
  BroadcastEvent,
  ChatMessage,
  DrawStroke,
  GameConfig,
  Player,
  RoomState,
} from '@/types/game';

interface UseRoomOptions {
  roomCode: string;
  playerId: string;
  playerName: string;
  isHost: boolean;
}

export function useRoom({ roomCode, playerId, playerName, isHost }: UseRoomOptions) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [connected, setConnected] = useState(false);
  const [wordChoices, setWordChoices] = useState<string[]>([]);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const roomRef = useRef<RoomState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const send = useCallback((event: BroadcastEvent) => {
    channelRef.current?.send({ type: 'broadcast', event: 'msg', payload: event });
  }, []);

  // Host-only: advance to next turn after draw time expires
  const scheduleNextTurn = useCallback((drawTimeSeconds: number) => {
    if (!isHost) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      send({ type: 'next_turn' });
    }, (drawTimeSeconds + 2) * 1000); // +2s buffer for round_end display
  }, [isHost, send]);

  useEffect(() => {
    if (!supabase) return;

    const channel = supabase.channel(`dng:${roomCode}`, {
      config: { broadcast: { self: true } },
    });
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'msg' }, ({ payload }: { payload: BroadcastEvent }) => {
        handleEvent(payload);
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setConnected(true);
          if (isHost) {
            const initial: RoomState = {
              roomCode,
              hostId: playerId,
              config: { rounds: 3, drawTimeSeconds: 80 },
              phase: 'lobby',
              turnOrder: [playerId],
              currentTurnIndex: 0,
              currentRound: 1,
              roundInfo: null,
              strokes: [],
              players: {
                [playerId]: { id: playerId, name: playerName, score: 0, status: 'waiting', isHost: true },
              },
              chat: [],
            };
            setRoom(initial);
          } else {
            send({
              type: 'player_join',
              player: { id: playerId, name: playerName, score: 0, status: 'waiting', isHost: false },
            });
          }
        }
      });

    function handleEvent(event: BroadcastEvent) {
      switch (event.type) {
        case 'player_join': {
          if (!isHost) return;
          setRoom((prev) => {
            if (!prev) return prev;
            const next: RoomState = {
              ...prev,
              players: { ...prev.players, [event.player.id]: event.player },
              turnOrder: [...prev.turnOrder.filter(id => id !== event.player.id), event.player.id],
            };
            send({ type: 'state_sync', state: next });
            return next;
          });
          return;
        }

        case 'player_leave': {
          setRoom((prev) => {
            if (!prev) return prev;
            const players = { ...prev.players };
            delete players[event.playerId];
            const turnOrder = prev.turnOrder.filter(id => id !== event.playerId);
            return { ...prev, players, turnOrder };
          });
          return;
        }

        case 'state_sync': {
          if (!isHost) setRoom(event.state);
          return;
        }

        case 'start_game': {
          setRoom((prev) => {
            if (!prev) return prev;
            // First drawer gets word choices (host sets word_select phase)
            const firstDrawerId = event.turnOrder[0];
            const next: RoomState = {
              ...prev,
              config: event.config,
              phase: 'word_select',
              turnOrder: event.turnOrder,
              currentTurnIndex: 0,
              currentRound: 1,
              strokes: [],
              chat: [],
              roundInfo: {
                drawerPlayerId: firstDrawerId,
                word: '',
                wordHint: '',
                startedAt: null,
                guessedBy: [],
              },
              players: Object.fromEntries(
                Object.entries(prev.players).map(([id, p]) => [id, { ...p, score: 0, status: 'playing' as const }])
              ),
            };
            return next;
          });
          // Give host word choices if they're the first drawer
          const firstDrawerId = event.turnOrder[0];
          if (playerId === firstDrawerId) {
            setWordChoices(getThreeWords());
          }
          return;
        }

        case 'word_chosen': {
          setRoom((prev) => {
            if (!prev || !prev.roundInfo) return prev;
            const next: RoomState = {
              ...prev,
              phase: 'drawing',
              strokes: [],
              roundInfo: {
                ...prev.roundInfo,
                drawerPlayerId: event.drawerId,
                // Host keeps the real word; drawer also needs it locally (set in chooseWord)
                word: (isHost || playerId === event.drawerId) ? event.word : '',
                wordHint: event.wordHint,
                startedAt: Date.now(),
                guessedBy: [],
              },
            };
            return next;
          });
          if (isHost) {
            const cfg = roomRef.current?.config;
            if (cfg) {
              scheduleNextTurn(cfg.drawTimeSeconds);
              // Schedule 3 progressive hint broadcasts at 33%, 55%, 77% of draw time
              const totalMs = cfg.drawTimeSeconds * 1000;
              const hintTimes = [0.33, 0.55, 0.77];
              hintTimes.forEach((ratio, step) => {
                setTimeout(() => {
                  const r = roomRef.current;
                  if (!r || r.phase !== 'drawing' || !r.roundInfo?.word) return;
                  const hint = revealHintProgress(r.roundInfo.word, (step + 1) as 1 | 2 | 3);
                  send({ type: 'hint_update', wordHint: hint });
                }, totalMs * ratio);
              });
            }
          }
          return;
        }

        case 'stroke_add': {
          setRoom((prev) => {
            if (!prev) return prev;
            return { ...prev, strokes: [...prev.strokes, event.stroke] };
          });
          return;
        }

        case 'canvas_clear': {
          setRoom((prev) => {
            if (!prev) return prev;
            return { ...prev, strokes: [] };
          });
          return;
        }

        case 'chat_message': {
          setRoom((prev) => {
            if (!prev) return prev;
            return { ...prev, chat: [...prev.chat.slice(-99), event.message] };
          });
          return;
        }

        case 'guess_attempt': {
          // Everyone receives this and adds it to chat as a normal message first
          const wrongMsg: ChatMessage = {
            playerId: event.playerId,
            playerName: event.playerName,
            text: event.text,
            isCorrect: false,
            ts: event.ts,
          };
          setRoom((prev) => {
            if (!prev) return prev;
            return { ...prev, chat: [...prev.chat.slice(-99), wrongMsg] };
          });

          // Only host validates the guess
          if (!isHost) return;
          const state = roomRef.current;
          if (!state?.roundInfo) return;

          const word = state.roundInfo.word;
          const alreadyGuessed = state.roundInfo.guessedBy.some(g => g.playerId === event.playerId);
          if (alreadyGuessed || !word) return;

          const isCorrect = event.text.trim().toLowerCase() === word.toLowerCase();
          if (!isCorrect) return;

          const elapsed = state.roundInfo.startedAt ? event.ts - state.roundInfo.startedAt : 0;
          const rank = state.roundInfo.guessedBy.length + 1;
          const points = calcGuesserPoints(rank, Object.keys(state.players).length, state.config.drawTimeSeconds, elapsed);

          send({
            type: 'correct_guess',
            playerId: event.playerId,
            playerName: event.playerName,
            timeMs: elapsed,
            points,
          });
          return;
        }

        case 'correct_guess': {
          // Everyone updates scores and replaces the guesser's last wrong chat msg with ✓ Correct!
          setRoom((prev) => {
            if (!prev || !prev.roundInfo) return prev;

            // Replace the guesser's most recent chat entry with correct msg
            const correctedChat = [...prev.chat];
            for (let i = correctedChat.length - 1; i >= 0; i--) {
              if (correctedChat[i].playerId === event.playerId && !correctedChat[i].isCorrect) {
                correctedChat[i] = {
                  ...correctedChat[i],
                  text: `✓ Guessed it! (+${event.points} pts)`,
                  isCorrect: true,
                };
                break;
              }
            }

            const updatedPlayers = {
              ...prev.players,
              [event.playerId]: {
                ...prev.players[event.playerId],
                score: prev.players[event.playerId].score + event.points,
              },
            };
            const updatedRound = {
              ...prev.roundInfo,
              guessedBy: [...prev.roundInfo.guessedBy, {
                playerId: event.playerId,
                timeMs: event.timeMs,
                points: event.points,
              }],
            };
            return { ...prev, players: updatedPlayers, roundInfo: updatedRound, chat: correctedChat };
          });

          // Host: check if all guessers are done
          if (!isHost) return;
          setRoom((prev) => {
            if (!prev || !prev.roundInfo) return prev;
            const guessersCount = Object.keys(prev.players).length - 1;
            if (prev.roundInfo.guessedBy.length >= guessersCount && guessersCount > 0) {
              if (timerRef.current) clearTimeout(timerRef.current);
              setTimeout(() => send({ type: 'next_turn' }), 2000);
            }
            send({ type: 'state_sync', state: prev });
            return prev;
          });
          return;
        }

        case 'hint_update': {
          setRoom((prev) => {
            if (!prev || !prev.roundInfo) return prev;
            return { ...prev, roundInfo: { ...prev.roundInfo, wordHint: event.wordHint } };
          });
          return;
        }

        case 'next_turn': {
          if (!isHost) return;
          if (timerRef.current) clearTimeout(timerRef.current);

          setRoom((prev) => {
            if (!prev) return prev;

            // Award drawer points
            let updatedPlayers = { ...prev.players };
            if (prev.roundInfo) {
              const { drawerPlayerId, guessedBy } = prev.roundInfo;
              const guessers = Object.keys(prev.players).length - 1;
              const drawerPts = calcDrawerPoints(guessedBy.length, guessers);
              if (drawerPts > 0 && updatedPlayers[drawerPlayerId]) {
                updatedPlayers = {
                  ...updatedPlayers,
                  [drawerPlayerId]: {
                    ...updatedPlayers[drawerPlayerId],
                    score: updatedPlayers[drawerPlayerId].score + drawerPts,
                  },
                };
              }
            }

            // Advance turn
            const nextTurnIndex = prev.currentTurnIndex + 1;
            const totalTurns = prev.turnOrder.length * prev.config.rounds;
            const absoluteTurn = prev.currentRound * prev.turnOrder.length + prev.currentTurnIndex;

            if (absoluteTurn + 1 >= totalTurns) {
              // Game over
              const next: RoomState = {
                ...prev,
                phase: 'finished',
                players: updatedPlayers,
              };
              send({ type: 'state_sync', state: next });
              return next;
            }

            // Next drawer
            const newTurnIndex = nextTurnIndex % prev.turnOrder.length;
            const newRound = newTurnIndex === 0 ? prev.currentRound + 1 : prev.currentRound;
            const newDrawerId = prev.turnOrder[newTurnIndex];

            const next: RoomState = {
              ...prev,
              phase: 'round_end',
              players: updatedPlayers,
              currentTurnIndex: newTurnIndex,
              currentRound: newRound,
              roundInfo: {
                ...prev.roundInfo!,
                // reveal word in round_end
              },
            };
            send({ type: 'state_sync', state: next });

            // After a brief pause, go to word_select for next drawer
            setTimeout(() => {
              setRoom((p) => {
                if (!p) return p;
                const n: RoomState = {
                  ...p,
                  phase: 'word_select',
                  strokes: [],
                  roundInfo: {
                    drawerPlayerId: newDrawerId,
                    word: '',
                    wordHint: '',
                    startedAt: null,
                    guessedBy: [],
                  },
                };
                send({ type: 'state_sync', state: n });
                return n;
              });
              // Send word choices only to the drawer (host picks for them if they ARE host,
              // otherwise host broadcasts word_select and drawer will request via state_sync)
              if (playerId === newDrawerId) {
                setWordChoices(getThreeWords());
              }
            }, 4000);

            return next;
          });
          return;
        }

        case 'game_over': {
          setRoom((prev) => prev ? { ...prev, phase: 'finished' } : prev);
          return;
        }
      }
    }

    return () => {
      channel.unsubscribe();
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode]);

  // After state_sync in word_select, non-host drawer needs word choices
  useEffect(() => {
    if (!room) return;
    if (room.phase !== 'word_select') return;
    if (room.roundInfo?.drawerPlayerId !== playerId) return;
    if (wordChoices.length === 0) {
      setWordChoices(getThreeWords());
    }
  }, [room?.phase, room?.roundInfo?.drawerPlayerId]);

  // ─── Public API ─────────────────────────────────────────────────────────────

  const startGame = useCallback((config: GameConfig) => {
    const state = roomRef.current;
    if (!state) return;
    const turnOrder = Object.keys(state.players);
    // shuffle
    turnOrder.sort(() => Math.random() - 0.5);
    send({ type: 'start_game', config, turnOrder });
  }, [send]);

  const chooseWord = useCallback((word: string) => {
    setWordChoices([]);
    send({
      type: 'word_chosen',
      word,
      wordHint: makeHint(word),
      drawerId: playerId,
    });
    // Drawer also stores the real word locally
    setRoom((prev) => {
      if (!prev || !prev.roundInfo) return prev;
      return {
        ...prev,
        phase: 'drawing',
        strokes: [],
        roundInfo: {
          ...prev.roundInfo,
          word,
          wordHint: makeHint(word),
          startedAt: Date.now(),
          guessedBy: [],
        },
      };
    });
  }, [send, playerId]);

  const addStroke = useCallback((stroke: DrawStroke) => {
    send({ type: 'stroke_add', stroke });
  }, [send]);

  const clearCanvas = useCallback(() => {
    send({ type: 'canvas_clear' });
  }, [send]);

  const sendChat = useCallback((text: string) => {
    const state = roomRef.current;
    if (!state || state.phase !== 'drawing') return;

    const isDrawer = state.roundInfo?.drawerPlayerId === playerId;
    if (isDrawer) return;

    const trimmed = text.trim();
    if (!trimmed) return;

    const alreadyGuessed = state.roundInfo?.guessedBy.some(g => g.playerId === playerId);
    if (alreadyGuessed) return;

    // Send guess to host for validation — host knows the word, guessers don't
    send({
      type: 'guess_attempt',
      playerId,
      playerName: state.players[playerId]?.name ?? playerName,
      text: trimmed,
      ts: Date.now(),
    });
  }, [send, playerId, playerName]);

  const advanceTurn = useCallback(() => {
    send({ type: 'next_turn' });
  }, [send]);

  const leaveRoom = useCallback(() => {
    send({ type: 'player_leave', playerId });
  }, [send, playerId]);

  const amIDrawer = room?.roundInfo?.drawerPlayerId === playerId;
  const amIHost = isHost;

  return {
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
  };
}
