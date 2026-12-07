#!/usr/bin/env python3
"""Kids mode content (9.93.0, LC125): writes data/kids.json.
  1. Learn the rules: 12 lessons, each with a short text for a child and 1-3 board tasks.
  2. The basics: 6 principles, each with a text and 2 "pick the best move" tasks.
  3. Puzzles: mate in one and "win the free piece", generated from random but natural positions and CHECKED here:
     a mate-in-one puzzle has exactly ONE mating move; a free-piece puzzle has exactly one capture that wins a piece worth 3+ for
     nothing (no recapture by anything) and no mate in one on the board. Every task's FEN and solution is checked with python-chess.
Task kinds (read by LC125):
  reach   {fen, piece square, targets: [squares in order]}  move the piece to every star (any legal path, the other side passes)
  eat     {fen, targets}                                     capture every marked enemy piece (the other side passes)
  move    {fen, moves: [uci, ...], explain}                  play one of these moves (a check, a mate, castling, en passant, a promotion)
  choose  {fen, options: [{uci, ok, why}], ...}              tap the best of 2-3 moves (basics)
  puzzle  {fen, moves: [uci], kind}                          the side to move finds the move
  python3 tools/kids_build.py [--write] [--self-test]"""
import json, random, sys, chess

def board(fen):
    b = chess.Board(fen); assert b.is_valid(), fen; return b

def check_reach(t):
    b = board(t['fen']); sq = chess.parse_square(t['from'])
    assert b.piece_at(sq) and b.piece_at(sq).color == b.turn, t
    for s in t['targets']: chess.parse_square(s)
    return True

def check_move(t):
    b = board(t['fen']); legal = {m.uci() for m in b.legal_moves}
    for u in t['moves']: assert u in legal, (t['fen'], u)
    if t.get('need') == 'mate':
        for u in t['moves']:
            c = b.copy(); c.push_uci(u); assert c.is_checkmate(), (t, u)
    if t.get('need') == 'check':
        for u in t['moves']:
            c = b.copy(); c.push_uci(u); assert c.is_check(), (t, u)
    return True

def hangs(b, u):
    c = b.copy(); c.push_uci(u)
    for r in c.legal_moves:
        if not c.is_capture(r): continue
        v = c.piece_at(r.to_square)
        if not v or v.piece_type == chess.PAWN: continue
        d = c.copy(); d.push(r)
        if not any(x.to_square == r.to_square for x in d.legal_moves): return True
    return False

def check_choose(t):
    b = board(t['fen']); legal = {m.uci() for m in b.legal_moves}
    oks = [o for o in t['options'] if o['ok']]
    assert len(oks) == 1, t
    for o in t['options']:
        assert o['uci'] in legal, (t['fen'], o['uci'])
        if 'for free' in o['why'] and not o['ok']: assert hangs(b, o['uci']), ('does not hang', t['fen'], o['uci'])
        if 'Checkmate' in o['why']:
            c = b.copy(); c.push_uci(o['uci']); assert c.is_checkmate(), o
        if o['ok'] and 'Safe' in o['why']: assert not hangs(b, o['uci']), o
    return True

# ---------------- 1. the rules ----------------
K = '8/8/8/8/8/8/8/'  # helper for empty ranks
RULES = [
 {'id': 'r-board', 'title': 'The board', 'icon': 'chess-board', 'text': 'A chessboard has 64 squares, light and dark. White always starts. The bottom right square is light: "light on the right". Each player has 16 pieces: 8 pawns, 2 rooks, 2 knights, 2 bishops, a queen and a king.',
  'tasks': [{'kind': 'reach', 'fen': '7k/8/8/8/8/8/8/R6K w - - 0 1', 'from': 'a1', 'targets': ['a8'], 'say': 'Slide the rook all the way up to the star.'}]},
 {'id': 'r-rook', 'title': 'The rook', 'icon': 'chess-rook', 'text': 'The rook moves in straight lines: up, down, left and right, as far as it likes. It cannot jump over pieces.',
  'tasks': [{'kind': 'reach', 'fen': '7k/8/8/8/8/8/8/R6K w - - 0 1', 'from': 'a1', 'targets': ['a5', 'f5', 'f2'], 'say': 'Visit every star with the rook, in order.'},
            {'kind': 'eat', 'fen': '7k/8/1p6/8/8/1R4p1/8/7K w - - 0 1', 'targets': ['b6', 'g3'], 'say': 'Capture both pawns with the rook.'}]},
 {'id': 'r-bishop', 'title': 'The bishop', 'icon': 'chess-bishop', 'text': 'The bishop moves diagonally, as far as it likes. A bishop stays on its own colour the whole game.',
  'tasks': [{'kind': 'reach', 'fen': '7k/8/8/8/8/8/8/2B4K w - - 0 1', 'from': 'c1', 'targets': ['f4', 'd6', 'a3'], 'say': 'Visit every star with the bishop.'},
            {'kind': 'eat', 'fen': '7k/8/8/p3p3/8/2B5/8/7K w - - 0 1', 'targets': ['e5', 'a5'], 'say': 'Capture both pawns with the bishop.'}]},
 {'id': 'r-queen', 'title': 'The queen', 'icon': 'chess-queen', 'text': 'The queen is the strongest piece. She moves like a rook AND like a bishop: straight and diagonal, as far as she likes.',
  'tasks': [{'kind': 'eat', 'fen': '7k/8/1p4p1/8/8/1p1Q4/8/7K w - - 0 1', 'targets': ['b3', 'b6', 'g6'], 'say': 'Capture all three pawns with the queen.'}]},
 {'id': 'r-king', 'title': 'The king', 'icon': 'chess-king', 'text': 'The king moves one square in any direction. He is the most important piece: if your king is trapped, you lose. So keep him safe!',
  'tasks': [{'kind': 'reach', 'fen': 'k7/8/8/8/8/8/8/4K3 w - - 0 1', 'from': 'e1', 'targets': ['e3', 'g4'], 'say': 'Walk the king to the stars, one step at a time.'}]},
 {'id': 'r-knight', 'title': 'The knight', 'icon': 'chess-knight', 'text': 'The knight jumps in an L: two squares one way, then one square to the side. It is the only piece that can jump over others.',
  'tasks': [{'kind': 'reach', 'fen': '7k/8/8/8/8/8/8/1N5K w - - 0 1', 'from': 'b1', 'targets': ['c3', 'e4', 'f6'], 'say': 'Jump to every star with the knight.'},
            {'kind': 'eat', 'fen': '7k/8/8/3p4/8/4N3/8/7K w - - 0 1', 'targets': ['d5'], 'say': 'Jump onto the pawn.'}]},
 {'id': 'r-pawn', 'title': 'The pawn', 'icon': 'chess-pawn', 'text': 'A pawn walks straight forward, one square (two on its very first move). It captures one square diagonally forward. Pawns never go back.',
  'tasks': [{'kind': 'eat', 'fen': '7k/8/8/8/3p4/4P3/8/7K w - - 0 1', 'targets': ['d4'], 'say': 'Capture the black pawn: pawns capture diagonally.'}]},
 {'id': 'r-check', 'title': 'Check', 'icon': 'triangle-exclamation', 'text': 'When a piece attacks the king, that is CHECK. The king must get out of check at once: move away, block, or capture the attacker.',
  'tasks': [{'kind': 'move', 'need': 'check', 'fen': '4k3/8/8/8/8/8/8/R3K3 w - - 0 1', 'moves': ['a1a8'], 'say': 'Give check with the rook.'},
            {'kind': 'move', 'fen': '4k3/8/8/8/8/8/4r3/4K3 w - - 0 1', 'moves': ['e1e2', 'e1d1', 'e1f1'], 'say': 'Your king is in check. Get him safe: take the rook or step away.'}]},
 {'id': 'r-mate', 'title': 'Checkmate', 'icon': 'crown', 'text': 'CHECKMATE means the king is in check and has no way out. That wins the game!',
  'tasks': [{'kind': 'move', 'need': 'mate', 'fen': '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'moves': ['a1a8'], 'say': 'Find checkmate in one move.'},
            {'kind': 'move', 'need': 'mate', 'fen': 'k7/8/1K6/8/8/8/7Q/8 w - - 0 1', 'moves': ['h2h8'], 'say': 'Checkmate with the queen.'}]},
 {'id': 'r-castle', 'title': 'Castling', 'icon': 'chess-rook', 'text': 'Once in a game the king may castle: he steps two squares toward a rook and the rook jumps over him. Only if neither has moved, nothing stands between them, and the king is not in check.',
  'tasks': [{'kind': 'move', 'fen': 'r3k2r/pppqbppp/2np1n2/4p3/2B1P1b1/2NP1N2/PPPQ1PPP/R3K2R w KQkq - 0 1', 'moves': ['e1g1', 'e1c1'], 'say': 'Castle: drag the king two squares toward a rook.'}]},
 {'id': 'r-promote', 'title': 'Promotion', 'icon': 'arrow-up', 'text': 'A pawn that reaches the last row becomes a new piece: almost always a queen!',
  'tasks': [{'kind': 'move', 'fen': '7k/2P5/8/8/8/8/8/K7 w - - 0 1', 'moves': ['c7c8q', 'c7c8r', 'c7c8b', 'c7c8n'], 'say': 'Walk the pawn to the end and make a queen.'}]},
 {'id': 'r-passant', 'title': 'En passant and stalemate', 'icon': 'shoe-prints', 'text': 'En passant: when a pawn jumps two squares and lands next to your pawn, your pawn may capture it as if it moved one square, but only right away. Stalemate: if the side to move has NO legal move and is not in check, the game is a draw.',
  'tasks': [{'kind': 'move', 'fen': '7k/8/8/3pP3/8/8/8/K7 w - d6 0 1', 'moves': ['e5d6'], 'say': 'Black just played d7-d5. Capture en passant!'}]},
]

# ---------------- 2. the basics ----------------
BASICS = [
 {'id': 'b-centre', 'title': 'Take the centre', 'icon': 'bullseye', 'text': 'The four middle squares are the most important. Pieces and pawns there control the whole board. Start with a centre pawn.',
  'tasks': [{'kind': 'choose', 'fen': chess.STARTING_FEN, 'say': 'Which first move takes the centre?', 'options': [
      {'uci': 'e2e4', 'ok': True, 'why': 'Yes! The pawn takes the centre and opens lines for your queen and bishop.'},
      {'uci': 'h2h4', 'ok': False, 'why': 'This pawn on the edge does nothing in the centre.'},
      {'uci': 'b1a3', 'ok': False, 'why': 'A knight on the edge sees only a few squares: "a knight on the rim is dim".'}]}]},
 {'id': 'b-develop', 'title': 'Bring out your pieces', 'icon': 'people-arrows', 'text': 'In the opening, get your knights and bishops out early. Every piece should join the game before you attack.',
  'tasks': [{'kind': 'choose', 'fen': 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'say': 'Which move brings a new piece into the game?', 'options': [
      {'uci': 'g1f3', 'ok': True, 'why': 'Great: the knight comes out and even attacks the pawn on e5.'},
      {'uci': 'a2a3', 'ok': False, 'why': 'A pawn move on the edge does not develop a piece.'},
      {'uci': 'd1h5', 'ok': False, 'why': 'The queen comes out too early and can be chased around.'}]}]},
 {'id': 'b-castle', 'title': 'Keep your king safe', 'icon': 'shield-halved', 'text': 'Castle early: your king hides behind his pawns and your rook joins the game.',
  'tasks': [{'kind': 'choose', 'fen': 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'say': 'Which move keeps your king safest?', 'options': [
      {'uci': 'e1g1', 'ok': True, 'why': 'Castling: the king is safe and the rook is ready.'},
      {'uci': 'e1e2', 'ok': False, 'why': 'Walking the king forward makes him a target.'},
      {'uci': 'h2h4', 'ok': False, 'why': 'This pawn move does not help the king at all.'}]}]},
 {'id': 'b-hang', 'title': 'Don’t give pieces away', 'icon': 'hand', 'text': 'Before you move, ask: can my piece be taken for free? Count who attacks a square and who defends it.',
  'tasks': [{'kind': 'choose', 'fen': 'rnbqkb1r/pppp1ppp/5n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3', 'say': 'Which move is SAFE?', 'options': [
      {'uci': 'b1c3', 'ok': True, 'why': 'Safe: the knight defends e4 and nobody can take it.'},
      {'uci': 'f1a6', 'ok': False, 'why': 'The b7 pawn takes your bishop for free.'},
      {'uci': 'f3d4', 'ok': False, 'why': 'The pawn on e5 takes your knight for free.'}]}]},
 {'id': 'b-free', 'title': 'Take free pieces', 'icon': 'gift', 'text': 'If your opponent leaves a piece unprotected, take it! Always look at what you can capture.',
  'tasks': [{'kind': 'choose', 'fen': 'rnbqkb1r/pppp1ppp/8/4p3/4n3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 4', 'say': 'Black\u2019s knight jumped to e4. What is the best move?', 'options': [
    {'uci': 'c3e4', 'ok': True, 'why': 'Yes! The knight on e4 had no defender: you win a whole piece.'},
    {'uci': 'g1f3', 'ok': False, 'why': 'A nice developing move, but the knight on e4 was free to take.'},
    {'uci': 'd2d3', 'ok': False, 'why': 'This attacks the knight, but you could simply take it right away.'}]}]},
 {'id': 'b-ccthreats', 'title': 'Checks, captures, threats', 'icon': 'eye', 'text': 'Every move, look at three things for BOTH sides: checks, captures and threats. This is how strong players never miss a trick.',
  'tasks': [{'kind': 'choose', 'fen': '6k1/5ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1', 'say': 'Look for a check first. What wins?', 'options': [
      {'uci': 'b1b8', 'ok': True, 'why': 'Checkmate! The pawns block their own king.'},
      {'uci': 'g1f1', 'ok': False, 'why': 'A king move: you missed a check that wins.'},
      {'uci': 'h2h3', 'ok': False, 'why': 'Safe, but the check on b8 wins the game right now.'}]}]},
]

# ---------------- 3. puzzles ----------------
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}

def mates_in_one(b):
    out = []
    for m in b.legal_moves:
        b.push(m)
        if b.is_checkmate(): out.append(m.uci())
        b.pop()
    return out

def free_wins(b):
    """captures of a piece worth 3+ that nothing can take back"""
    out = []
    for m in b.legal_moves:
        if not b.is_capture(m) or b.is_en_passant(m): continue
        v = b.piece_at(m.to_square)
        if not v or VAL[v.piece_type] < 3: continue
        b.push(m)
        back = any(r.to_square == m.to_square for r in b.legal_moves)
        b.pop()
        if not back: out.append(m.uci())
    return out

def random_position(rng, plies):
    b = chess.Board()
    for _ in range(plies):
        ms = list(b.legal_moves)
        if not ms: return None
        caps = [m for m in ms if b.is_capture(m)]
        m = rng.choice(caps) if caps and rng.random() < 0.35 else rng.choice(ms)
        b.push(m)
        if b.is_game_over(): return None
    return b

def gen_puzzles(n_mate=60, n_free=60, seed=7):
    rng = random.Random(seed); mates, frees, seen = [], [], set()
    tries = 0
    while (len(mates) < n_mate or len(frees) < n_free) and tries < 400000:
        tries += 1
        b = random_position(rng, rng.randint(14, 60))
        if not b or b.is_check(): continue
        key = b.board_fen() + (' w' if b.turn else ' b')
        if key in seen: continue
        mi = mates_in_one(b)
        if len(mi) == 1 and len(mates) < n_mate:
            # natural: at least 12 pieces, not every piece already gone
            if len(b.piece_map()) >= 10:
                seen.add(key); mates.append({'kind': 'mate', 'fen': b.fen(), 'moves': mi}); continue
        if not mi and len(frees) < n_free:
            fw = free_wins(b)
            if len(fw) == 1 and len(b.piece_map()) >= 12:
                seen.add(key); frees.append({'kind': 'free', 'fen': b.fen(), 'moves': fw})
    out = []
    for i, p in enumerate(mates): p['id'] = 'km-%03d' % i; out.append(p)
    for i, p in enumerate(frees): p['id'] = 'kf-%03d' % i; out.append(p)
    # mix: free piece first (easier), then mates, alternating
    mix = []
    for a, b2 in zip(frees, mates): mix += [a, b2]
    mix += frees[len(mates):] + mates[len(frees):]
    return mix

def check_all(doc):
    for L in doc['rules']:
        for t in L['tasks']:
            {'reach': check_reach, 'eat': lambda t: board(t['fen']) and all(board(t['fen']).piece_at(chess.parse_square(s)) for s in t['targets']), 'move': check_move}[t['kind']](t)
    for L in doc['basics']:
        for t in L['tasks']: check_choose(t)
    for p in doc['puzzles']:
        b = board(p['fen'])
        if p['kind'] == 'mate': assert mates_in_one(b) == p['moves'], p
        else: assert free_wins(b) == p['moves'] and not mates_in_one(b), p
    return True

def build():
    return {'v': 1, 'built_by': 'tools/kids_build.py', 'rules': RULES, 'basics': BASICS, 'puzzles': gen_puzzles(),
            'bot': {'levels': [100, 200, 300, 400, 500]}, 'milestone': {'bot': 500, 'wins': 3, 'of': 5}}

if __name__ == '__main__':
    if '--self-test' in sys.argv:
        b = board('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1'); assert mates_in_one(b) == ['a1a8']
        b = board('rnbqkb1r/pppp1ppp/8/4p3/4n3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 4'); assert free_wins(b) == ['c3e4'], free_wins(b)
        doc = {'rules': RULES, 'basics': BASICS, 'puzzles': gen_puzzles(4, 4, 3)}; check_all(doc)
        print('self-test ok'); sys.exit(0)
    doc = build(); check_all(doc)
    print('rules', len(doc['rules']), 'basics', len(doc['basics']), 'puzzles', len(doc['puzzles']))
    if '--write' in sys.argv:
        json.dump(doc, open('data/kids.json', 'w'), separators=(',', ':')); print('wrote data/kids.json')
