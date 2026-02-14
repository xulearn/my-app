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

    isKingInCheck(color: Color, overridePieces?: Piece[]): boolean {
        const currentPieces = overridePieces || this.pieces;
        const king = currentPieces.find(p => p.type === 'king' && p.color === color);
        if (!king) return false;

        const opponentColor = color === 'red' ? 'black' : 'red';
        const opponentPieces = currentPieces.filter(p => p.color === opponentColor);

        // Standard check: Can any opponent piece move to king's position?
        for (const p of opponentPieces) {
            if (this.isValidMove(p, king.position.x, king.position.y, currentPieces, true)) {
                return true;
            }
        }

        // King Face-to-Face rule: Kings cannot face each other directly
        if (this.areKingsFacing(currentPieces)) {
            // If they are facing, the king whose turn it just became is effectively under "check" 
            // from the other king. However, we usually handle this as an invalidating move.
            return true;
        }

        return false;
    }

    areKingsFacing(pieces: Piece[]): boolean {
        const redKing = pieces.find(p => p.type === 'king' && p.color === 'red');
        const blackKing = pieces.find(p => p.type === 'king' && p.color === 'black');
        if (!redKing || !blackKing) return false;

        if (redKing.position.x !== blackKing.position.x) return false;

        const x = redKing.position.x;
        const start = Math.min(redKing.position.y, blackKing.position.y) + 1;
        const end = Math.max(redKing.position.y, blackKing.position.y);

        for (let y = start; y < end; y++) {
            if (pieces.find(p => p.position.x === x && p.position.y === y)) return false;
        }
        return true;
    }

    isValidMove(piece: Piece, toX: number, toY: number, overridePieces?: Piece[], skipCheckDetection = false): boolean {
        return this.getMoveRejectionReason(piece, toX, toY, overridePieces, skipCheckDetection) === null;
    }

    getMoveRejectionReason(piece: Piece, toX: number, toY: number, overridePieces?: Piece[], skipCheckDetection = false): string | null {
        const currentPieces = overridePieces || this.pieces;
        if (toX < 0 || toX > 8 || toY < 0 || toY > 9) return "越过棋盘边界";
        const targetPiece = currentPieces.find(p => p.position.x === toX && p.position.y === toY);
        if (targetPiece && targetPiece.color === piece.color) return "该位置已有己方棋子";

        const dx = Math.abs(toX - piece.position.x);
        const dy = Math.abs(toY - piece.position.y);
        const sy = toY - piece.position.y;
        const sx = toX - piece.position.x;

        let basicValid = false;

        switch (piece.type) {
            case 'king':
                if (toX < 3 || toX > 5) return "帅/将不能离开九宫";
                if (piece.color === 'red' && toY > 2) return "帅不能离开九宫";
                if (piece.color === 'black' && toY < 7) return "将不能离开九宫";
                if (!((dx === 1 && dy === 0) || (dx === 0 && dy === 1))) return "帅/将只能走直线";
                basicValid = true;
                break;

            case 'advisor':
                if (toX < 3 || toX > 5) return "士不能离开九宫";
                if (piece.color === 'red' && toY > 2) return "士不能离开九宫";
                if (piece.color === 'black' && toY < 7) return "士不能离开九宫";
                if (!(dx === 1 && dy === 1)) return "士只能沿斜线行进";
                basicValid = true;
                break;

            case 'elephant':
                if (piece.color === 'red' && toY > 4) return "相不能过河";
                if (piece.color === 'black' && toY < 5) return "象不能过河";
                if (dx !== 2 || dy !== 2) return "相/象只能走田字格";
                const eyeX = (piece.position.x + toX) / 2;
                const eyeY = (piece.position.y + toY) / 2;
                if (currentPieces.find(p => p.position.x === eyeX && p.position.y === eyeY)) return "相/象眼被塞住了";
                basicValid = true;
                break;

            case 'knight':
                if (!((dx === 1 && dy === 2) || (dx === 2 && dy === 1))) return "马走日字格";
                let legX = piece.position.x;
                let legY = piece.position.y;
                if (dy === 2) legY += (toY - piece.position.y) / 2;
                else legX += (toX - piece.position.x) / 2;
                if (currentPieces.find(p => p.position.x === legX && p.position.y === legY)) return "马腿被别住了";
                basicValid = true;
                break;

            case 'rook':
                if (dx !== 0 && dy !== 0) return "车只能走直线";
                if (this.countPiecesInBetween(piece.position.x, piece.position.y, toX, toY, currentPieces) !== 0) return "车路径上有障碍";
                basicValid = true;
                break;

            case 'cannon':
                if (dx !== 0 && dy !== 0) return "炮只能走直线";
                const count = this.countPiecesInBetween(piece.position.x, piece.position.y, toX, toY, currentPieces);
                if (targetPiece) {
                    if (count !== 1) return "炮打翻山，需要一个炮架";
                } else {
                    if (count !== 0) return "炮移动路径上有障碍";
                }
                basicValid = true;
                break;

            case 'soldier':
                const forwardDirection = piece.color === 'red' ? 1 : -1;
                const isForward = sy === forwardDirection && dx === 0;
                const crossedRiver = piece.color === 'red' ? piece.position.y > 4 : piece.position.y < 5;
                const isSideways = crossedRiver && dy === 0 && dx === 1;

                if (!isForward && !isSideways) {
                    if (sy === -forwardDirection) return "兵/卒不能后退";
                    if (!crossedRiver && dx !== 0) return "兵/卒未过河不能左右移动";
                    return "兵/卒每次只能走一格"; // Catch-all for other invalid soldier moves
                }
                basicValid = true;
                break;
        }

        if (!basicValid) return "无效移动";

        // Relaxed King Safety: Allow moving into check to enable actual King captures (金红爆裂 VFX)
        /* 
        if (!skipCheckDetection) {
            const nextPieces = currentPieces
                .filter(p => p.position.x !== toX || p.position.y !== toY)
                .map(p => p === piece ? { ...p, position: { x: toX, y: toY } } : p);

            if (this.isRedundantCheck(piece.color, nextPieces)) {
                if (this.areKingsFacing(nextPieces)) return "将帅不能面对面";
                return "此走法会导致己方被将军";
            }
        }
        */

        return null;
    }

    // Helper to check if a specific color's king is in check (standalone)
    private isRedundantCheck(color: Color, pieces: Piece[]): boolean {
        const king = pieces.find(p => p.type === 'king' && p.color === color);
        if (!king) return false;

        const opponentColor = color === 'red' ? 'black' : 'red';
        const opponentPieces = pieces.filter(p => p.color === opponentColor);

        for (const p of opponentPieces) {
            if (this.isValidMove(p, king.position.x, king.position.y, pieces, true)) {
                return true;
            }
        }

        if (this.areKingsFacing(pieces)) return true;

        return false;
    }

    findKing(color: Color, pieces?: Piece[]): Piece | undefined {
        const currentPieces = pieces || this.pieces;
        return currentPieces.find(p => p.type === 'king' && p.color === color);
    }

    countPiecesInBetween(x1: number, y1: number, x2: number, y2: number, pieces?: Piece[]): number {
        const currentPieces = pieces || this.pieces;
        let count = 0;
        if (x1 === x2) {
            const start = Math.min(y1, y2) + 1;
            const end = Math.max(y1, y2);
            for (let y = start; y < end; y++) {
                if (currentPieces.find(p => p.position.x === x1 && p.position.y === y)) count++;
            }
        } else if (y1 === y2) {
            const start = Math.min(x1, x2) + 1;
            const end = Math.max(x1, x2);
            for (let x = start; x < end; x++) {
                if (currentPieces.find(p => p.position.x === x && p.position.y === y1)) count++;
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
