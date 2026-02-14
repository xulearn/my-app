"use client";
import React, { useState, useEffect, useMemo } from 'react';
import useMatchmaking from '../matching-mechanism';
import { ChessEngine, Piece, Color, PieceType } from '../../lib/chessEngine';
import Navigation from '../navigation';
import { supabase } from '../../lib/supabase';
import { User } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

const PIECE_NAMES_RED: Record<PieceType, string> = {
  king: '帥',
  advisor: '仕',
  elephant: '相',
  knight: '傌',
  rook: '俥',
  cannon: '炮',
  soldier: '兵',
};

const PIECE_NAMES_BLACK: Record<PieceType, string> = {
  king: '將',
  advisor: '士',
  elephant: '象',
  knight: '馬',
  rook: '車',
  cannon: '包',
  soldier: '卒',
};

const BattleInterface: React.FC = () => {
  const [engine, setEngine] = useState<ChessEngine>(new ChessEngine());
  const [board, setBoard] = useState<Piece[]>([]);
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const [turn, setTurn] = useState<Color>('red');
  const [matched, setMatched] = useState(false);
  const [gameStatus, setGameStatus] = useState<'waiting' | 'playing' | 'checkmate' | 'draw' | 'resigned' | 'finished'>('waiting');
  const [players, setPlayers] = useState<{ red: { id: string, name: string } | null, black: { id: string, name: string } | null }>({ red: null, black: null });
  const [myRole, setMyRole] = useState<Color | null>(null);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isCheck, setIsCheck] = useState(false);
  const [validMoves, setValidMoves] = useState<{ x: number, y: number }[]>([]);
  const [captures, setCaptures] = useState<{ x: number, y: number, type: PieceType, color: Color, id: number }[]>([]);
  const [isShaking, setIsShaking] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user));
  }, []);



  const onMatchFound = React.useCallback((id: string, opponentId: string, opponentName: string, role: 'red' | 'black') => {
    setMatchId(id);
    setMatched(true);
    setGameStatus('playing');
    setMyRole(role);
    setPlayers({
      red: { id: role === 'red' ? user?.id || 'me' : opponentId, name: role === 'red' ? '你 (红方)' : `${opponentName} (红方)` },
      black: { id: role === 'black' ? user?.id || 'me' : opponentId, name: role === 'black' ? '你 (黑方)' : `${opponentName} (黑方)` },
    });
  }, [user]);

  const { waiting, duration, enterQueue, leaveQueue } = useMatchmaking({
    onMatchFound,
  });

  const [resultModal, setResultModal] = useState<{ winner: string | null, type: string } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [incomingDrawOffer, setIncomingDrawOffer] = useState(false);
  // Capture Effect Styles
  const captureEffects: Record<PieceType, { color: string, scale: number, duration: number }> = {
    king: { color: '#ffd700', scale: 2.8, duration: 2500 }, // Majestic Overlord
    rook: { color: '#00e5ff', scale: 2.2, duration: 1500 }, // Lightning General
    cannon: { color: '#ff1155', scale: 2.2, duration: 1500 },
    knight: { color: '#4a332d', scale: 2.0, duration: 1200 },
    elephant: { color: '#3d5a80', scale: 2.0, duration: 1200 },
    advisor: { color: '#8d99ae', scale: 2.0, duration: 1200 },
    soldier: { color: '#ffffff', scale: 1.8, duration: 1000 },
  };

  // Selection Failsafe: Reset selection when turn changes
  useEffect(() => {
    setSelectedPiece(null);
    setValidMoves([]);
  }, [turn]);

  // Robust Independent Capture Cleanup
  useEffect(() => {
    if (captures.length > 0) {
      const timers = captures.map(cap => {
        const effect = captureEffects[cap.type];
        return setTimeout(() => {
          setCaptures(prev => prev.filter(c => c.id !== cap.id));
        }, effect.duration + 200);
      });
      return () => timers.forEach(clearTimeout);
    }
  }, [captures.length]); // Only re-run when length changes

  // Helper to show toasts
  const showToast = (message: string, type: 'error' | 'success' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const saveGameResult = React.useCallback(async (winnerId: string | null, type: string) => {
    if (!matchId || gameStatus === 'finished') return;

    setGameStatus('finished');
    setResultModal({ winner: winnerId === user?.id ? 'You' : (winnerId ? 'Opponent' : null), type });

    await supabase.from('game_history').insert({
      match_id: matchId,
      player_red_id: players.red?.id,
      player_black_id: players.black?.id,
      winner_id: winnerId,
      result_type: type,
    });

    await supabase.from('rooms').update({ status: 'finished' }).eq('id', matchId);
    console.log('[Battle] Game result saved. Status set to finished.');
  }, [matchId, gameStatus, user?.id, players.red?.id, players.black?.id]);

  const handleResign = React.useCallback(() => {
    if (gameStatus !== 'playing') return;
    const opponentId = myRole === 'red' ? players.black?.id : players.red?.id;
    saveGameResult(opponentId || null, 'resignation');

    supabase.channel(`match_${matchId}`).send({
      type: 'broadcast',
      event: 'game_over',
      payload: { winnerId: opponentId, type: 'resignation' },
    });
  }, [gameStatus, myRole, players.black?.id, players.red?.id, matchId, saveGameResult]);

  const handleOfferDraw = React.useCallback(() => {
    if (gameStatus !== 'playing') return;
    showToast('已向对方发起求和申请...', 'info');
    supabase.channel(`match_${matchId}`).send({
      type: 'broadcast',
      event: 'offer_draw',
      payload: { from: user?.id },
    });
  }, [gameStatus, matchId, user?.id]);

  const respondToDraw = React.useCallback((accept: boolean) => {
    setIncomingDrawOffer(false);
    if (accept) {
      saveGameResult(null, 'draw');
      supabase.channel(`match_${matchId}`).send({
        type: 'broadcast',
        event: 'draw_response',
        payload: { accepted: true },
      });
    } else {
      supabase.channel(`match_${matchId}`).send({
        type: 'broadcast',
        event: 'draw_response',
        payload: { accepted: false },
      });
    }
  }, [matchId, saveGameResult]);

  useEffect(() => {
    if (!matchId || !user) return;

    // Critical: Initialize board and turn from engine once
    setBoard([...engine.pieces]);
    setTurn(engine.turn);

    const channel = supabase.channel(`match_${matchId}`);
    channel
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        const { from, to } = payload;
        const piece = engine.getPieceAt(from.x, from.y);
        const targetPiece = engine.getPieceAt(to.x, to.y);

        if (piece) {
          if (targetPiece) {
            setCaptures(prev => [...prev, { x: to.x, y: to.y, type: targetPiece.type, color: targetPiece.color, id: Date.now() }]);
          }
          engine.movePiece(piece, to.x, to.y);
          setBoard([...engine.pieces]);
          setTurn(engine.turn);

          if (myRole && engine.isKingInCheck(myRole)) {
            setIsCheck(true);
            setTimeout(() => setIsCheck(false), 2000);
          }

          const redKing = engine.findKing('red');
          const blackKing = engine.findKing('black');
          if (!redKing || !blackKing) {
            const winnerColor = redKing ? 'red' : 'black';
            const winnerId = players[winnerColor]?.id || null;
            // Delay result modal for King capture VFX
            setTimeout(() => {
              saveGameResult(winnerId, 'checkmate');
            }, 2000);
          }
        }
      })
      .on('broadcast', { event: 'game_over' }, ({ payload }) => {
        setResultModal({ winner: payload.winnerId === user?.id ? 'You' : (payload.winnerId ? 'Opponent' : null), type: payload.type });
        setGameStatus('finished');
      })
      .on('broadcast', { event: 'offer_draw' }, () => {
        setIncomingDrawOffer(true);
      })
      .on('broadcast', { event: 'draw_response' }, ({ payload }) => {
        if (payload.accepted) {
          saveGameResult(null, 'draw');
        } else {
          showToast('对方拒绝了您的求和申请', 'error');
        }
      })
      .subscribe();

    return () => { channel.unsubscribe(); };
  }, [matchId, user, engine, myRole, players, saveGameResult]);

  // Coordinate Projection for Relative POV
  const getX = (engineX: number) => (myRole === 'black' ? 8 - engineX : engineX);
  const getY = (engineY: number) => (myRole === 'black' ? engineY : 9 - engineY);

  // Inverse mapping for clicks
  const getEngineX = (screenX: number) => (myRole === 'black' ? 8 - screenX : screenX);
  const getEngineY = (screenY: number) => (myRole === 'black' ? screenY : 9 - screenY);

  const handleSquareClick = (screenX: number, screenY: number) => {
    if (!matched || gameStatus !== 'playing' || turn !== myRole) return;

    const x = getEngineX(screenX);
    const y = getEngineY(screenY);

    if (selectedPiece) {
      const from = { ...selectedPiece.position };
      const rejectionReason = engine.getMoveRejectionReason(selectedPiece, x, y);

      if (!rejectionReason) {
        const targetPiece = engine.getPieceAt(x, y);
        if (targetPiece) {
          setCaptures(prev => [...prev, { x, y, type: targetPiece.type, color: targetPiece.color, id: Date.now() }]);
          setIsShaking(true);
          setTimeout(() => setIsShaking(false), 500);
        }

        // Immutably move piece and reset state
        engine.movePiece(selectedPiece, x, y);
        // Map to new objects to ensure scaling resets correctly
        setBoard(engine.pieces.map(p => ({ ...p })));
        setTurn(engine.turn);
        setSelectedPiece(null);
        setValidMoves([]);

        // Broadcast move to opponent
        supabase.channel(`match_${matchId}`).send({
          type: 'broadcast',
          event: 'move',
          payload: { from, to: { x, y } },
        });

        // Check for "将军" after move
        if (engine.isKingInCheck(engine.turn)) {
          setIsCheck(true);
          setTimeout(() => setIsCheck(false), 2000);
        }

        // Check for Victory (King Capture)
        const redKing = engine.findKing('red');
        const blackKing = engine.findKing('black');
        if (!redKing || !blackKing) {
          const winnerColor = redKing ? 'red' : 'black';
          const winnerId = players[winnerColor]?.id || null;
          // Delay result modal locally for King capture VFX
          setTimeout(() => {
            saveGameResult(winnerId, 'checkmate');
          }, 2000);
        }
      } else {
        const pieceAt = engine.getPieceAt(x, y);
        if (pieceAt && pieceAt.color === turn) {
          setSelectedPiece(pieceAt);
          // Pre-calculate valid moves for performance
          const moves: { x: number, y: number }[] = [];
          for (let i = 0; i < 90; i++) {
            const ex = i % 9;
            const ey = Math.floor(i / 9);
            if (engine.isValidMove(pieceAt, ex, ey)) moves.push({ x: ex, y: ey });
          }
          setValidMoves(moves);
        } else {
          showToast(rejectionReason, 'error');
          setSelectedPiece(null);
          setValidMoves([]);
        }
      }
    } else {
      const piece = engine.getPieceAt(x, y);
      if (piece && piece.color === turn) {
        setSelectedPiece(piece);
        // Pre-calculate valid moves for performance
        const moves: { x: number, y: number }[] = [];
        for (let i = 0; i < 90; i++) {
          const ex = i % 9;
          const ey = Math.floor(i / 9);
          if (engine.isValidMove(piece, ex, ey)) moves.push({ x: ex, y: ey });
        }
        setValidMoves(moves);
      }
    }
  };

  const renderPiece = (piece: Piece) => {
    const isSelected = selectedPiece?.id === piece.id;
    // Projects engine coordinates to display coordinates
    const sx = getX(piece.position.x);
    const sy = getY(piece.position.y);

    // Map to percentage
    const xPos = (sx / 8) * 100;
    const yPos = (sy / 9) * 100;

    return (
      <div
        key={piece.id}
        onClick={(e) => {
          e.stopPropagation();
          handleSquareClick(sx, sy);
        }}
        className={`absolute z-10 w-[10.5%] h-[9.5%] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] flex items-center justify-center font-bold transition-all duration-300 cursor-pointer select-none
          ${piece.color === 'red'
            ? 'border-[#ff4d4d] bg-gradient-to-br from-[#ff0000] to-[#8b0000] text-white shadow-[0_0_15px_rgba(255,0,0,0.4)]'
            : 'border-[#4deeff] bg-gradient-to-br from-[#00d2ff] to-[#003d4d] text-[#e0ffff] shadow-[0_0_15px_rgba(0,210,255,0.4)]'}
          ${isSelected ? 'scale-125 ring-[6px] ring-white/50 z-20 shadow-[0_0_30px_white]' : 'hover:scale-110'}
          animate-in fade-in zoom-in duration-500`}
        style={{ left: `${xPos}%`, top: `${yPos}%` }}
      >
        <div className="traditional-text text-3xl sm:text-4xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
          {piece.color === 'red' ? PIECE_NAMES_RED[piece.type] : PIECE_NAMES_BLACK[piece.type]}
        </div>
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col items-center justify-center p-2 sm:p-4 bg-background text-foreground overflow-hidden">
      <div className={`max-w-6xl w-full h-full flex flex-col items-center justify-center ${isShaking ? 'shake-board' : ''}`}>
        {/* Result Modal */}
        {resultModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
            <div className="glass-panel p-10 text-center max-w-sm w-full animate-in zoom-in duration-300 border-accent-gold/50">
              <h2 className="traditional-text text-5xl text-accent-gold mb-4">
                {resultModal.winner === 'You' ? '大捷' : (resultModal.winner === 'Opponent' ? '惜败' : '言和')}
              </h2>
              <p className="text-foreground/70 mb-8 uppercase tracking-widest">
                {resultModal.type === 'resignation' ? '对方已认输' : (resultModal.type === 'draw' ? '提议和棋' : '对局结束')}
              </p>
              <button
                onClick={() => window.location.href = '/'}
                className="btn-primary w-full"
              >
                返回大厅
              </button>
            </div>
          </div>
        )}

        {!matched ? (
          <div className="glass-panel p-12 text-center animate-in fade-in zoom-in duration-500 max-w-lg mx-auto">
            <h1 className="traditional-text text-5xl text-accent-gold mb-8">开始对战</h1>
            <p className="mb-4 text-foreground/70">进入匹配队列，寻找志同道合的棋友。</p>

            {waiting && (
              <div className="mb-8 p-4 bg-white/5 rounded-lg border border-white/10">
                <p className="text-accent-gold font-bold text-2xl mb-1">{duration}s</p>
                <p className="text-sm text-foreground/50">正在匹配在线玩家...</p>
                <div className="mt-4 flex justify-center gap-1">
                  <span className="w-2 h-2 bg-accent-gold rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                  <span className="w-2 h-2 bg-accent-gold rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                  <span className="w-2 h-2 bg-accent-gold rounded-full animate-bounce"></span>
                </div>
              </div>
            )}

            <div className="flex justify-center gap-4">
              <button
                onClick={() => user ? enterQueue(user.id) : null}
                disabled={waiting || !user}
                className="btn-primary"
              >
                {!user ? '请先登录' : (waiting ? '继续寻找...' : '开始匹配')}
              </button>
              {waiting && (
                <button
                  onClick={() => leaveQueue()}
                  className="glass-panel px-8 py-3 hover:bg-white/10"
                >
                  取消匹配
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 w-full h-[95vh] animate-in fade-in slide-in-from-bottom-8 duration-700 p-2">
            {/* Game Info - Left */}
            <div className="lg:col-span-1 flex flex-col gap-2 h-full overflow-hidden">
              <div className="glass-panel p-4 flex-1 overflow-auto">
                <h3 className="text-accent-gold font-bold mb-2 flex items-center gap-2 text-sm">
                  <span className="w-2 h-2 rounded-full bg-accent-gold animate-pulse"></span>
                  对局信息
                </h3>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-foreground/50">黑方</span>
                    <span className="font-bold truncate max-w-[100px]">{players.black?.name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-foreground/50">红方</span>
                    <span className="font-bold text-accent-red truncate max-w-[100px]">{players.red?.name}</span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/5 flex justify-between items-center">
                    <span>当前回合</span>
                    <span className={`px-2 py-0.5 rounded font-bold ${turn === 'red' ? 'bg-red-900/40 text-red-500' : 'bg-slate-800 text-slate-200'}`}>
                      {turn === 'red' ? '红方' : '黑方'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="glass-panel p-4 flex flex-col gap-2 shrink-0">
                <button
                  onClick={handleOfferDraw}
                  className="w-full py-2 rounded border border-white/10 hover:bg-white/5 transition-colors text-sm"
                >
                  求和
                </button>
                <button
                  onClick={handleResign}
                  className="w-full py-2 rounded border border-red-900/30 text-red-500 hover:bg-red-900/20 transition-colors text-sm"
                >
                  认输
                </button>
              </div>

              <div className="scale-90 origin-left">
                <Navigation />
              </div>
            </div>

            {/* Chess Board - Middle/Right */}
            <div className="lg:col-span-3 flex flex-col items-center justify-center relative overflow-hidden h-full">
              {/* Check (将军) Notification */}
              {isCheck && (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none">
                  <div className="traditional-text text-9xl text-red-600 animate-ping opacity-75 drop-shadow-[0_0_20px_white]">将</div>
                  <div className="traditional-text text-9xl text-red-600 absolute top-0 left-0 drop-shadow-[0_0_20px_white]">将</div>
                </div>
              )}

              <div
                className="relative bg-[#cda978] border-[8px] border-[#4a2e19] rounded shadow-[0_0_60px_rgba(0,0,0,0.5)] select-none shrink-0"
                style={{
                  height: 'min(90vh, 85vh)',
                  width: 'min(90vw, calc(85vh * 8/9))',
                  padding: '4%',
                  backgroundImage: 'radial-gradient(circle, #e6c596 0%, #cda978 100%)'
                }}
              >
                {/* Inner Board Area for Lines */}
                <div
                  className="relative w-full h-full"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const sx = Math.round(((e.clientX - rect.left) / rect.width) * 8);
                    const sy = Math.round(((e.clientY - rect.top) / rect.height) * 9);
                    if (sx >= 0 && sx <= 8 && sy >= 0 && sy <= 9) {
                      handleSquareClick(sx, sy);
                    }
                  }}
                >
                  {/* Capture Effects Layer */}
                  {captures.map(cap => {
                    const sx = getX(cap.x);
                    const sy = getY(cap.y);
                    const effect = captureEffects[cap.type];
                    return (
                      <div
                        key={`cap-${cap.id}`}
                        className="absolute z-[60] pointer-events-none -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${(sx / 8) * 100}%`,
                          top: `${(sy / 9) * 100}%`,
                        }}
                        onAnimationEnd={() => {
                          setCaptures(prev => prev.filter(c => c.id !== cap.id));
                        }}
                      >
                        <div
                          className={`capture-vfx-${cap.type}`}
                          style={{
                            '--vfx-color': effect.color,
                            '--vfx-scale': effect.scale,
                            animationDuration: `${effect.duration}ms`
                          } as any}
                        />
                      </div>
                    );
                  })}

                  {/* Horizontal Lines */}
                  {Array.from({ length: 10 }).map((_, i) => (
                    <div
                      key={`h-${i}`}
                      className={`absolute left-0 right-0 ${i === 0 || i === 9 || i === 4 || i === 5 ? 'h-[3px]' : 'h-[1.5px]'} bg-[#2c1a0c]/80`}
                      style={{ top: `${(i / 9) * 100}%` }}
                    />
                  ))}
                  {/* Vertical Lines */}
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div
                      key={`v-${i}`}
                      className="absolute top-0 bottom-0 w-0 h-full overflow-visible"
                      style={{ left: `${(i / 8) * 100}%` }}
                    >
                      {/* Only render line halves if split by river, or full if edge */}
                      <div className={`absolute top-0 w-[1.5px] bg-[#2c1a0c]/80 h-[44.44%] ${i === 0 || i === 8 ? 'w-[3px]' : ''}`} />
                      <div className={`absolute bottom-0 w-[1.5px] bg-[#2c1a0c]/80 h-[44.44%] ${i === 0 || i === 8 ? 'w-[3px]' : ''}`} />
                      {/* Render full edges */}
                      {(i === 0 || i === 8) && (
                        <div className="absolute inset-0 w-[3px] bg-[#2c1a0c]/80" />
                      )}
                    </div>
                  ))}

                  {/* River Area */}
                  <div className="absolute top-[44.44%] bottom-[44.44%] left-0 right-0 bg-transparent z-0 flex justify-between items-center px-12 sm:px-24 pointer-events-none">
                    <span className="traditional-text text-4xl sm:text-6xl text-[#2c1a0c]/60">楚 河</span>
                    <span className="traditional-text text-4xl sm:text-6xl text-[#2c1a0c]/60">漢 界</span>
                  </div>

                  {/* Star Points (Decoration) */}
                  {[
                    [1, 2], [7, 2], [0, 3], [2, 3], [4, 3], [6, 3], [8, 3],
                    [1, 7], [7, 7], [0, 6], [2, 6], [4, 6], [6, 6], [8, 6]
                  ].map(([ex, ey]) => {
                    const sx = getX(ex);
                    const sy = getY(ey);
                    return (
                      <div
                        key={`star-${ex}-${ey}`}
                        className="absolute w-2 h-2 bg-[#2c1a0c] -translate-x-1/2 -translate-y-1/2 rotate-45"
                        style={{ left: `${(sx / 8) * 100}%`, top: `${(sy / 9) * 100}%` }}
                      />
                    );
                  })}

                  {/* Palaces (X marks) */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none z-0" viewBox="0 0 8 9" preserveAspectRatio="none">
                    {/* Top Palace Diagonals (Always display top) */}
                    <line x1="3" y1="0" x2="5" y2="2" stroke="#2c1a0c" strokeWidth="0.04" opacity="0.8" />
                    <line x1="5" y1="0" x2="3" y2="2" stroke="#2c1a0c" strokeWidth="0.04" opacity="0.8" />
                    {/* Bottom Palace Diagonals (Always display bottom) */}
                    <line x1="3" y1="7" x2="5" y2="9" stroke="#2c1a0c" strokeWidth="0.04" opacity="0.8" />
                    <line x1="5" y1="7" x2="3" y2="9" stroke="#2c1a0c" strokeWidth="0.04" opacity="0.8" />
                  </svg>

                  {/* Valid Move Highlights - Optimized */}
                  {selectedPiece && validMoves.map(({ x: ex, y: ey }) => {
                    const sx = getX(ex);
                    const sy = getY(ey);
                    return (
                      <div
                        key={`dest-${ex}-${ey}`}
                        onClick={() => handleSquareClick(sx, sy)}
                        className="absolute w-6 h-6 bg-white/30 rounded-full -translate-x-1/2 -translate-y-1/2 z-[5] animate-pulse border-2 border-white/40 cursor-pointer hover:bg-white/50 transition-colors"
                        style={{ left: `${(sx / 8) * 100}%`, top: `${(sy / 9) * 100}%` }}
                      />
                    );
                  })}

                  {/* Pieces */}
                  <div className="absolute inset-0 w-full h-full pointer-events-none">
                    {board.map(renderPiece)}
                  </div>

                  {/* Capture Effects Layer (Spirit Overlord Style) */}
                  {captures.map(cap => {
                    const sx = getX(cap.x);
                    const sy = getY(cap.y);
                    const effect = captureEffects[cap.type];
                    return (
                      <div
                        key={`cap-${cap.id}`}
                        className="absolute pointer-events-none z-50 flex items-center justify-center -translate-x-1/2 -translate-y-1/2"
                        style={{
                          left: `${(sx / 8) * 100}%`,
                          top: `${(sy / 9) * 100}%`,
                          width: '25%',
                          height: '25%',
                        }}
                      >
                        <div
                          className={`capture-vfx-${cap.type} relative flex items-center justify-center`}
                          style={{
                            '--vfx-color': effect.color,
                            '--vfx-scale': effect.scale,
                            '--animation-duration': `${effect.duration}ms`,
                          } as any}
                        >
                          {/* Premium Spirit Phantoms with Ripples & Sparks */}
                          <svg viewBox="0 0 100 120" className="w-48 h-56 fill-current pointer-events-none overflow-visible">
                            <defs>
                              <filter id={`spirit-ripple-${cap.id}`} x="-50%" y="-50%" width="200%" height="200%">
                                <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed={cap.id % 100}>
                                  <animate attributeName="baseFrequency" values="0.04;0.08;0.04" dur="2s" repeatCount="indefinite" />
                                </feTurbulence>
                                <feDisplacementMap in="SourceGraphic" scale="15" />
                                <feGaussianBlur stdDeviation="1.5" />
                              </filter>
                            </defs>

                            {/* Layered Spirit Shapes with Filter */}
                            <g style={{ filter: `url(#spirit-ripple-${cap.id})` }}>
                              {cap.type === 'king' ? (
                                <>
                                  <path d="M50 10 L90 50 L75 110 L25 110 L10 50 Z" />
                                  <path d="M40 30 L60 30 L55 10 L45 10 Z" fill="#fff" opacity="0.6" />
                                  <circle cx="50" cy="55" r="15" fill="none" stroke="#fff" strokeWidth="2" opacity="0.4" />
                                </>
                              ) : (cap.type === 'rook' || cap.type === 'cannon') ? (
                                <>
                                  <path d="M30 20 L70 20 L85 110 L15 110 Z" />
                                  <path d="M10 60 L90 60" stroke="#fff" strokeWidth="4" strokeDasharray="10 5" opacity="0.4" />
                                </>
                              ) : (
                                <path d="M50 20 C80 50 100 80 80 110 C60 130 20 130 0 110 C0 80 20 50 50 20" />
                              )}
                            </g>

                            {/* Rising Soul Sparks */}
                            {[...Array(8)].map((_, i) => (
                              <circle
                                key={i}
                                cx={20 + (i * 12) % 60}
                                cy={80 + (i * 7) % 40}
                                r={1 + (i % 3)}
                                fill={effect.color}
                                className="soul-spark"
                                style={{ animationDelay: `${i * 0.15}s` } as any}
                              />
                            ))}
                          </svg>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div className={`fixed top-20 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl animate-in slide-in-from-top duration-300 font-bold text-white ${toast.type === 'error' ? 'bg-red-600/90' : toast.type === 'success' ? 'bg-green-600/90' : 'bg-blue-600/90'
            }`}>
            {toast.message}
          </div>
        )}

        {/* Incoming Draw Offer Modal */}
        {incomingDrawOffer && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
            <div className="bg-[#1a1a1a] border-2 border-[#4deeff] rounded-2xl p-8 max-w-sm w-full text-center shadow-[0_0_50px_rgba(0,210,255,0.3)] animate-in zoom-in duration-300">
              <h3 className="text-2xl font-bold text-[#4deeff] mb-4">求和申请</h3>
              <p className="text-gray-300 mb-8 text-lg">对方发起了求和申请，是否接受？</p>
              <div className="flex gap-4">
                <button
                  onClick={() => respondToDraw(true)}
                  className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-3 rounded-xl transition-colors"
                >
                  接受
                </button>
                <button
                  onClick={() => respondToDraw(false)}
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-xl transition-colors"
                >
                  拒绝
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Global Style for VFX, Layout and Outlines */}
      <style jsx global>{`
        /* Remove blue focus outlines */
        *:focus { outline: none !important; }
        * { -webkit-tap-highlight-color: transparent !important; }

        @keyframes anime-soul-rise {
          0% { transform: translateY(50px) scale(0.3); opacity: 0; filter: blur(30px) brightness(5); }
          20% { opacity: 1; filter: blur(4px) brightness(2); }
          100% { transform: translateY(-160px) scale(var(--vfx-scale)); opacity: 0; filter: blur(50px) brightness(4); }
        }

        @keyframes anime-spirit-burst {
          0% { transform: scale(0.1) rotate(-10deg); opacity: 0; filter: saturate(8) contrast(2); }
          40% { transform: scale(var(--vfx-scale)) rotate(10deg); opacity: 1; }
          100% { transform: scale(calc(var(--vfx-scale) * 1.5)) rotate(30deg); opacity: 0; filter: blur(25px) hue-rotate(180deg); }
        }

        @keyframes anime-ink-wash {
          0% { transform: scale(0.5); opacity: 0; }
          50% { transform: scale(var(--vfx-scale)); opacity: 0.8; }
          100% { transform: scale(calc(var(--vfx-scale) * 1.2)); opacity: 0; filter: grayscale(1) blur(10px); }
        }

        @keyframes soul-spark-float {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-120px) scale(0); opacity: 0; }
        }

        @keyframes shake {
          0%, 100% { transform: translate(0, 0); }
          10%, 30%, 50%, 70%, 90% { transform: translate(-5px, -5px); }
          20%, 40%, 60%, 80% { transform: translate(5px, 5px); }
        }

        .shake-board {
          animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both;
        }

        .soul-spark {
          animation: soul-spark-float 1.8s ease-out infinite;
        }

        .capture-vfx-king {
          color: #ffaa00;
          filter: drop-shadow(0 0 40px #ffaa00);
          animation: anime-soul-rise var(--animation-duration) cubic-bezier(0.19, 1, 0.22, 1) forwards;
          mix-blend-mode: plus-lighter;
        }
        .capture-vfx-rook, .capture-vfx-cannon {
          color: #00e5ff;
          filter: drop-shadow(0 0 30px #00e5ff);
          animation: anime-spirit-burst var(--animation-duration) cubic-bezier(0.165, 0.84, 0.44, 1) forwards;
          mix-blend-mode: plus-lighter;
        }
        .capture-vfx-knight, .capture-vfx-elephant, .capture-vfx-advisor, .capture-vfx-soldier {
          color: var(--vfx-color);
          filter: drop-shadow(0 0 15px var(--vfx-color));
          animation: anime-ink-wash var(--animation-duration) cubic-bezier(0.4, 0, 0.2, 1) forwards;
          opacity: 0.9;
        }
      `}</style>
    </div>
  );
};

export default BattleInterface;
