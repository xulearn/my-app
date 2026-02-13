export type Color = 'red' | 'black';
export type PieceType = 'rook' | 'knight' | 'elephant' | 'advisor' | 'king' | 'cannon' | 'soldier';

export interface Piece {
    id: string;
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
        const redCoords: [PieceType, number][] = [
            ['rook', 0], ['knight', 1], ['elephant', 2], ['advisor', 3],
            ['king', 4], ['advisor', 5], ['elephant', 6], ['knight', 7], ['rook', 8]
        ];
        redCoords.forEach(([type, x], i) => {
            pieces.push({ id: `red_${type}_${i}`, type, color: 'red', position: { x, y: 0 } });
        });
        pieces.push({ id: 'red_cannon_1', type: 'cannon', color: 'red', position: { x: 1, y: 2 } });
        pieces.push({ id: 'red_cannon_2', type: 'cannon', color: 'red', position: { x: 7, y: 2 } });
        [0, 2, 4, 6, 8].forEach((x, i) => {
            pieces.push({ id: `red_soldier_${i}`, type: 'soldier', color: 'red', position: { x, y: 3 } });
        });

        // Black pieces (top)
        const blackCoords: [PieceType, number][] = [
            ['rook', 0], ['knight', 1], ['elephant', 2], ['advisor', 3],
            ['king', 4], ['advisor', 5], ['elephant', 6], ['knight', 7], ['rook', 8]
        ];
        blackCoords.forEach(([type, x], i) => {
            pieces.push({ id: `black_${type}_${i}`, type, color: 'black', position: { x, y: 9 } });
        });
        pieces.push({ id: 'black_cannon_1', type: 'cannon', color: 'black', position: { x: 1, y: 7 } });
        pieces.push({ id: 'black_cannon_2', type: 'cannon', color: 'black', position: { x: 7, y: 7 } });
        [0, 2, 4, 6, 8].forEach((x, i) => {
            pieces.push({ id: `black_soldier_${i}`, type: 'soldier', color: 'black', position: { x, y: 6 } });
        });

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

    isKingInCheck(color: Color): boolean {
        const king = this.findKing(color);
        if (!king) return false;

        const opponentColor = color === 'red' ? 'black' : 'red';
        const opponentPieces = this.pieces.filter(p => p.color === opponentColor);

        for (const p of opponentPieces) {
            if (this.isValidMove(p, king.position.x, king.position.y)) {
                return true;
            }
        }
        return false;
    }

    findKing(color: Color): Piece | undefined {
        return this.pieces.find(p => p.type === 'king' && p.color === color);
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
