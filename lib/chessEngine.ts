export type Color = 'red' | 'black';
export type PieceType = 'rook' | 'knight' | 'elephant' | 'advisor' | 'king' | 'cannon' | 'soldier';

export interface Piece {
    type: PieceType;
    color: Color;
    position: { x: number; y: number }; // 0-8 for x, 0-9 for y
}

export class ChessEngine {
    pieces: Piece[];
    turn: Color;

    constructor(initialPieces?: Piece[]) {
        this.pieces = initialPieces || this.getInitialBoard();
        this.turn = 'red';
    }

    getInitialBoard(): Piece[] {
        const pieces: Piece[] = [];
        // Red pieces (bottom)
        const redY = [0, 1, 2, 3];
        pieces.push({ type: 'rook', color: 'red', position: { x: 0, y: 0 } });
        pieces.push({ type: 'knight', color: 'red', position: { x: 1, y: 0 } });
        pieces.push({ type: 'elephant', color: 'red', position: { x: 2, y: 0 } });
        pieces.push({ type: 'advisor', color: 'red', position: { x: 3, y: 0 } });
        pieces.push({ type: 'king', color: 'red', position: { x: 4, y: 0 } });
        pieces.push({ type: 'advisor', color: 'red', position: { x: 5, y: 0 } });
        pieces.push({ type: 'elephant', color: 'red', position: { x: 6, y: 0 } });
        pieces.push({ type: 'knight', color: 'red', position: { x: 7, y: 0 } });
        pieces.push({ type: 'rook', color: 'red', position: { x: 8, y: 0 } });
        pieces.push({ type: 'cannon', color: 'red', position: { x: 1, y: 2 } });
        pieces.push({ type: 'cannon', color: 'red', position: { x: 7, y: 2 } });
        for (let i = 0; i < 9; i += 2) pieces.push({ type: 'soldier', color: 'red', position: { x: i, y: 3 } });

        // Black pieces (top)
        pieces.push({ type: 'rook', color: 'black', position: { x: 0, y: 9 } });
        pieces.push({ type: 'knight', color: 'black', position: { x: 1, y: 9 } });
        pieces.push({ type: 'elephant', color: 'black', position: { x: 2, y: 9 } });
        pieces.push({ type: 'advisor', color: 'black', position: { x: 3, y: 9 } });
        pieces.push({ type: 'king', color: 'black', position: { x: 4, y: 9 } });
        pieces.push({ type: 'advisor', color: 'black', position: { x: 5, y: 9 } });
        pieces.push({ type: 'elephant', color: 'black', position: { x: 6, y: 9 } });
        pieces.push({ type: 'knight', color: 'black', position: { x: 7, y: 9 } });
        pieces.push({ type: 'rook', color: 'black', position: { x: 8, y: 9 } });
        pieces.push({ type: 'cannon', color: 'black', position: { x: 1, y: 7 } });
        pieces.push({ type: 'cannon', color: 'black', position: { x: 7, y: 7 } });
        for (let i = 0; i < 9; i += 2) pieces.push({ type: 'soldier', color: 'black', position: { x: i, y: 6 } });

        return pieces;
    }

    getPieceAt(x: number, y: number): Piece | undefined {
        return this.pieces.find(p => p.position.x === x && p.position.y === y);
    }

    isValidMove(piece: Piece, toX: number, toY: number): boolean {
        if (toX < 0 || toX > 8 || toY < 0 || toY > 9) return false;
        const targetPiece = this.getPieceAt(toX, toY);
        if (targetPiece && targetPiece.color === piece.color) return false;

        const dx = Math.abs(toX - piece.position.x);
        const dy = Math.abs(toY - piece.position.y);

        switch (piece.type) {
            case 'king':
                // Within palace (3x3), one step horiz or vert
                if (toX < 3 || toX > 5) return false;
                if (piece.color === 'red' && toY > 2) return false;
                if (piece.color === 'black' && toY < 7) return false;
                return (dx === 1 && dy === 0) || (dx === 0 && dy === 1);

            case 'advisor':
                // Within palace, one step diagonally
                if (toX < 3 || toX > 5) return false;
                if (piece.color === 'red' && toY > 2) return false;
                if (piece.color === 'black' && toY < 7) return false;
                return dx === 1 && dy === 1;

            case 'elephant':
                // Two steps diagonally, cannot cross river, cannot be blocked (eye)
                if (piece.color === 'red' && toY > 4) return false;
                if (piece.color === 'black' && toY < 5) return false;
                if (dx !== 2 || dy !== 2) return false;
                const eyeX = (piece.position.x + toX) / 2;
                const eyeY = (piece.position.y + toY) / 2;
                if (this.getPieceAt(eyeX, eyeY)) return false;
                return true;

            case 'knight':
                // L-shape, cannot be blocked (leg)
                if (!((dx === 1 && dy === 2) || (dx === 2 && dy === 1))) return false;
                let legX = piece.position.x;
                let legY = piece.position.y;
                if (dy === 2) legY += (toY - piece.position.y) / 2;
                else legX += (toX - piece.position.x) / 2;
                if (this.getPieceAt(legX, legY)) return false;
                return true;

            case 'rook':
                // Any distance horiz or vert, no pieces in between
                if (dx !== 0 && dy !== 0) return false;
                return this.countPiecesInBetween(piece.position.x, piece.position.y, toX, toY) === 0;

            case 'cannon':
                // Horiz or vert. No piece in between if moving. One piece in between if capturing.
                if (dx !== 0 && dy !== 0) return false;
                const count = this.countPiecesInBetween(piece.position.x, piece.position.y, toX, toY);
                if (targetPiece) return count === 1;
                return count === 0;

            case 'soldier':
                // One step forward. If crossed river, can move sideways.
                const forward = piece.color === 'red' ? 1 : -1;
                if (dy === forward && dx === 0) return true;
                const crossedRiver = piece.color === 'red' ? piece.position.y > 4 : piece.position.y < 5;
                if (crossedRiver && dy === 0 && dx === 1) return true;
                return false;
        }
        return false;
    }

    countPiecesInBetween(x1: number, y1: number, x2: number, y2: number): number {
        let count = 0;
        if (x1 === x2) {
            const start = Math.min(y1, y2) + 1;
            const end = Math.max(y1, y2);
            for (let y = start; y < end; y++) {
                if (this.getPieceAt(x1, y)) count++;
            }
        } else if (y1 === y2) {
            const start = Math.min(x1, x2) + 1;
            const end = Math.max(x1, x2);
            for (let x = start; x < end; x++) {
                if (this.getPieceAt(x, y1)) count++;
            }
        }
        return count;
    }

    movePiece(piece: Piece, toX: number, toY: number): boolean {
        if (!this.isValidMove(piece, toX, toY)) return false;

        this.pieces = this.pieces.filter(p => p.position.x !== toX || p.position.y !== toY);
        const movedPiece = this.pieces.find(p => p === piece);
        if (movedPiece) {
            movedPiece.position = { x: toX, y: toY };
        }
        this.turn = this.turn === 'red' ? 'black' : 'red';
        return true;
    }
}
