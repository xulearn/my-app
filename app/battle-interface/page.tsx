"use client";
import React, { useState, useEffect } from 'react';
import useMatchmaking from '../matching-mechanism';

// Simplified representation of a chess piece
interface Piece {
  type: string; // e.g., 'soldier', 'cannon', 'horse', etc.
  color: 'red' | 'black';
  position: string; // e.g., 'a1', 'b2'
}

// Initial board setup for Chinese Chess
const initialBoard: Piece[] = [
  { type: 'rook', color: 'red', position: 'a1' },
  { type: 'knight', color: 'red', position: 'b1' },
  { type: 'elephant', color: 'red', position: 'c1' },
  { type: 'advisor', color: 'red', position: 'd1' },
  { type: 'king', color: 'red', position: 'e1' },
  { type: 'advisor', color: 'red', position: 'f1' },
  { type: 'elephant', color: 'red', position: 'g1' },
  { type: 'knight', color: 'red', position: 'h1' },
  { type: 'rook', color: 'red', position: 'i1' },
  { type: 'cannon', color: 'red', position: 'b3' },
  { type: 'cannon', color: 'red', position: 'h3' },
  { type: 'soldier', color: 'red', position: 'a4' },
  { type: 'soldier', color: 'red', position: 'c4' },
  { type: 'soldier', color: 'red', position: 'e4' },
  { type: 'soldier', color: 'red', position: 'g4' },
  { type: 'soldier', color: 'red', position: 'i4' },
  { type: 'rook', color: 'black', position: 'a10' },
  { type: 'knight', color: 'black', position: 'b10' },
  { type: 'elephant', color: 'black', position: 'c10' },
  { type: 'advisor', color: 'black', position: 'd10' },
  { type: 'king', color: 'black', position: 'e10' },
  { type: 'advisor', color: 'black', position: 'f10' },
  { type: 'elephant', color: 'black', position: 'g10' },
  { type: 'knight', color: 'black', position: 'h10' },
  { type: 'rook', color: 'black', position: 'i10' },
  { type: 'cannon', color: 'black', position: 'b8' },
  { type: 'cannon', color: 'black', position: 'h8' },
  { type: 'soldier', color: 'black', position: 'a7' },
  { type: 'soldier', color: 'black', position: 'c7' },
  { type: 'soldier', color: 'black', position: 'e7' },
  { type: 'soldier', color: 'black', position: 'g7' },
  { type: 'soldier', color: 'black', position: 'i7' },
];

const BattleInterface: React.FC = () => {
  const [board, setBoard] = useState<Piece[]>(initialBoard);
  const [selectedPiece, setSelectedPiece] = useState<Piece | null>(null);
  const [turn, setTurn] = useState<'red' | 'black'>('red');
  const [matched, setMatched] = useState(false);
  const [gameStatus, setGameStatus] = useState<'waiting' | 'playing' | 'check' | 'checkmate' | 'draw' | 'resigned'>('waiting');

  // Use matchmaking hook
  const { queue, waiting, enterQueue, leaveQueue } = useMatchmaking({
    onMatchFound: (opponentId: string) => {
      setMatched(true);
      setGameStatus('playing');
      // Additional logic to start the game with opponentId
    },
  });

  // Simplified move validation placeholder
  const isValidMove = (piece: Piece, toPosition: string): boolean => {
    // TODO: Implement full Chinese Chess rules
    return true;
  };

  const handleSquareClick = (position: string) => {
    if (!matched || gameStatus !== 'playing') {
      alert('Please wait for a match before playing.');
      return;
    }

    if (selectedPiece) {
      if (isValidMove(selectedPiece, position)) {
        // Move piece
        setBoard((prevBoard) => {
          const newBoard = prevBoard.map((p) => {
            if (p.position === selectedPiece.position) {
              return { ...p, position };
            }
            // Capture opponent piece
            if (p.position === position) {
              return null as any; // Remove captured piece
            }
            return p;
          }).filter(Boolean) as Piece[];
          return newBoard;
        });
        setSelectedPiece(null);
        setTurn(turn === 'red' ? 'black' : 'red');
        // TODO: Check for check, checkmate, draw, update gameStatus
      } else {
        alert('Invalid move');
      }
    } else {
      // Select piece if it belongs to current player
      const piece = board.find((p) => p.position === position && p.color === turn);
      if (piece) {
        setSelectedPiece(piece);
      }
    }
  };

  const handleEnterQueue = () => {
    // Simulate user ID for demo
    enterQueue('user1');
  };

  const handleLeaveQueue = () => {
    leaveQueue('user1');
  };

  return (
    <div>
      <h2>Chinese Chess Battle</h2>

      {!matched ? (
        <div>
          <button onClick={handleEnterQueue} disabled={waiting}>
            Enter Matchmaking Queue
          </button>
          <button onClick={handleLeaveQueue} disabled={!waiting}>
            Leave Matchmaking Queue
          </button>
          {waiting && <p>Waiting for opponent...</p>}
        </div>
      ) : (
        <>
          <div
            style={{ display: 'grid', gridTemplateColumns: 'repeat(9, 40px)', gridTemplateRows: 'repeat(10, 40px)', gap: '2px' }}
          >
            {Array.from({ length: 90 }).map((_, idx) => {
              const col = String.fromCharCode('a'.charCodeAt(0) + (idx % 9));
              const row = Math.floor(idx / 9) + 1;
              const pos = `${col}${row}`;
              const piece = board.find((p) => p.position === pos);
              return (
                <div
                  key={pos}
                  onClick={() => handleSquareClick(pos)}
                  style={{
                    width: 40,
                    height: 40,
                    border: '1px solid black',
                    backgroundColor: selectedPiece?.position === pos ? 'yellow' : 'white',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  {piece ? `${piece.color[0].toUpperCase()}-${piece.type[0].toUpperCase()}` : ''}
                </div>
              );
            })}
          </div>
          <div>Current turn: {turn}</div>
          <div>Game status: {gameStatus}</div>
        </>
      )}
    </div>
  );
};

export default BattleInterface;
