"""9.125.0: the truth check of the coach. LC83.diagnose explains ~500 real mistakes (tests/coach_truth_run.js) and every sentence it writes
is checked against the board with python-chess: an independent rule book that shares no code with the app. One rule per kind of sentence; a
sentence that no rule recognises counts as an error, so a new sentence in lc83.js needs a new rule here (that is the point).
python3 tests/coach_truth.test.py [--all file.json]   (needs python-chess, node, npm install in tests/)"""
import json, os, random, re, subprocess, sys, tempfile, collections
import chess
V={1:1,2:3,3:3,4:5,5:9,6:100}; NAME={1:'pawn',2:'knight',3:'bishop',4:'rook',5:'queen',6:'king'}; TYPE={v:k for k,v in NAME.items()}
S=r'(?:O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][1-8](?:=[QRBN])?)[+#]?'
P=r'(pawn|knight|bishop|rook|queen|king)'; Q=r'([a-h][1-8])'; LINE=r'((?:\d+\.(?:\.\.)?)?'+S+r'(?: (?:\d+\.(?:\.\.)?)?'+S+r')*)'
sq=chess.parse_square
def flip(b):
    n=b.copy(stack=False); n.turn=not b.turn; n.ep_square=None; return n
def caps(b,t):
    return sorted([m for m in b.generate_legal_captures() if m.to_square==t and not b.is_en_passant(m)], key=lambda m:(V[b.piece_type_at(m.from_square)], 0 if m.promotion in(None,5) else 1))
def see(b,t):
    if not b.piece_at(t): return 0
    c=caps(b,t)
    if not c: return 0
    m=c[0]; v=V[b.piece_type_at(t)]+(8 if m.promotion else 0); n=b.copy(stack=False); n.push(m); return max(0,v-see(n,t))
def gain(b,m):
    v=V[b.piece_type_at(m.to_square)]+(8 if m.promotion else 0); n=b.copy(stack=False); n.push(m); return v-see(n,m.to_square)
def winnable(b,color):
    """squares of `color` that the other side wins if it is its move"""
    n=b if b.turn!=color else flip(b); out={}
    for s,p in n.piece_map().items():
        if p.color!=color or p.piece_type==6: continue
        g=[(gain(n,m),m) for m in caps(n,s)]; g=[x for x in g if x[0]>=1]
        if g: out[s]=max(x[0] for x in g)
    return out
def bal(b,c): return sum((1 if p.color==c else -1)*V[p.piece_type] for p in b.piece_map().values() if p.piece_type!=6)
def passed(b,s):
    p=b.piece_at(s)
    if not p or p.piece_type!=1: return False
    f,r=chess.square_file(s),chess.square_rank(s); d=1 if p.color else -1; rr=r+d
    while 0<=rr<8:
        for ff in (f-1,f,f+1):
            if 0<=ff<8:
                x=b.piece_at(chess.square(ff,rr))
                if x and x.piece_type==1 and x.color!=p.color: return False
        rr+=d
    return True
class Rec:
    def __init__(R,x):
        p=x['p']; R.x=x; R.d=x['d']; R.b0=chess.Board(p['fen']); R.me=R.b0.turn; R.mv=chess.Move.from_uci(p['played']); R.ps=R.b0.san(R.mv)
        R.b1=R.b0.copy(stack=False); R.b1.push(R.mv); R.ref=R.play(R.b1,p.get('reply') or [],12); R.best=R.play(R.b0,p.get('line') or [],12)
        R.prev=None
        if p.get('prev_fen') and p.get('prev'):
            try:
                bp=chess.Board(p['prev_fen']); m=chess.Move.from_uci(p['prev'])
                if m in bp.legal_moves: a=bp.copy(stack=False); s=bp.san(m); a.push(m); R.prev=(bp,m,a,s)
            except Exception: pass
        # older rows hold one move of a line; the coach then plays two moves further, only when EVERY answer still loses something ("For example"). Proven here again, by other code
        R.ex=[]; R.raw=R.best
        for nm,b in (('ref',R.b1),('best',R.b0)):
            L=getattr(R,nm); u=(x['d'] or {}).get(nm+'U') or []
            if len(L)==1 and len(u)==3 and u[0]==L[0][1].uci() and R.sure(L[0][2]): L=R.play(b,u,3); setattr(R,nm,L); R.ex.append(L)
        R.nul=None if R.b0.is_check() else flip(R.b0); R.ev=(p['eval_before'],p['eval_after']); R.mate=p.get('mate_after')
    @staticmethod
    def sure(a):
        o=a.turn; n=0
        for k in list(a.legal_moves):
            t=a.piece_type_at(k.to_square) or (1 if a.is_en_passant(k) else 0); z=a.copy(stack=False); z.push(k); n+=1
            if z.is_game_over() or max(list(winnable(z,o).values())+[0])-(V[t] if t else 0)<1: return False
        return n>0
    @staticmethod
    def play(b,pv,n):
        out=[]; b=b.copy(stack=False)
        for u in pv[:n]:
            m=chess.Move.from_uci(u)
            if m not in b.legal_moves: break
            s=b.san(m); a=b.copy(stack=False); a.push(m); out.append((b,m,a,s)); b=a
            if a.is_game_over(): break
        return out
    def cands(R,san,who=None):
        """every place where a move with this name is really played: the reply line, the better line, their last move, the move itself, and the null-move threat"""
        out=[z for z in R.ref+R.best+([R.prev] if R.prev else [])+[(R.b0,R.mv,R.b1,R.ps)] if z[3]==san]
        for b in (R.nul,flip(R.ref[0][2]) if R.ref and not R.ref[0][2].is_check() else None, flip(R.prev[2]) if R.prev and not R.prev[2].is_check() else None):
            if b is None: continue
            try: m=b.parse_san(san)
            except Exception: continue
            if b.san(m)!=san: continue
            a=b.copy(stack=False); a.push(m); out.append((b,m,a,san))
        return [z for z in out if who is None or z[0].turn==who]
def own(R,w): return R.me if w=='your' else (not R.me)
def at(b,c,t,s): p=b.piece_at(sq(s)); return bool(p and p.color==c and NAME[p.piece_type]==t)
def attacked_by_moved(z,c,t,s,mn=1):
    b,m,a,_=z
    if not at(a,c,t,s) or not a.attacks(m.to_square)&chess.BB_SQUARES[sq(s)]: return False
    if t=='king': return a.is_check()
    n=a if a.turn!=c else flip(a)
    if a.is_check() and a.turn==c: n=flip(a)
    k=[x for x in caps(n,sq(s)) if x.from_square==m.to_square]
    return any(gain(n,x)>=mn for x in k)
def is_winnable(a,c,s,mn=1): return winnable(a,c).get(sq(s),0)>=mn
def hits(z,c,t,s):
    """the piece that moved looks at s, and somebody can win what stands there (a king: it is in check from that piece)"""
    return at(z[2],c,t,s) and bool(z[2].attacks(z[1].to_square)&chess.BB_SQUARES[sq(s)]) and (z[2].is_check() if t=='king' else is_winnable(z[2],c,s))
def items(t):  # "your knight on f6 and your rook on h8"
    return re.findall(r'(your|their) '+P+r' on '+Q,t)
def lst(names):
    W={'a':1,'two':2,'three':3,'four':4}; out=[]
    for w,n in re.findall(r'(a|two|three|four) (pawn|knight|bishop|rook|queen)s?',names): out+=[TYPE[n]]*W[w]
    return sorted(out,reverse=True)
def finish(a,m,cap):
    out=[]
    if not cap: return out
    b=a.copy(stack=False); t=m.to_square
    while see(b,t)>0:
        k=caps(b,t)[0]; out.append((b.turn,b.piece_type_at(t),k.promotion)); b.push(k)
    return out
def deal(steps,me,first):
    L,W=[],[first] if first else []
    def add(c,t,pr):
        (W if c==me else L).append(t)
        if pr: (W if c==me else L).append(5); (L if c==me else W).append(1)
    for b,m,a,s in steps:
        c=b.piece_type_at(m.to_square) or (1 if b.is_en_passant(m) else None)
        if c: add(b.turn,c,None)
        if m.promotion: (W if b.turn==me else L).append(m.promotion); (L if b.turn==me else W).append(1)
    if steps:
        b,m,a,s=steps[-1]
        for c,t,pr in finish(a,m,b.is_capture(m)): add(c,t,pr)
    for same in (lambda x,y:x==y, lambda x,y:{x,y}<={2,3}):
        for x in list(L):
            j=[y for y in W if same(x,y)]
            if j: W.remove(j[0]); L.remove(x)
    return sorted(L,reverse=True),sorted(W,reverse=True)
def cost_ok(R,give,get,line,me,first,flipit=False):
    g,h=lst(give),lst(get or '')
    for n in range(1,len(line)+1):
        L,W=deal(line[:n],me,first)
        if flipit: L,W=W,L
        if L==g and W==h: return True
    return False
def on_line(R,txt,steps):
    toks=re.findall(S,re.sub(r'\d+\.(?:\.\.)?','',txt)); return any([z[3] for z in steps[k:k+len(toks)]]==toks for k in range(0,len(steps)))
def nway(b,s):
    p=b.piece_at(s); n=b if b.turn==p.color else flip(b)
    for m in n.legal_moves:
        if m.from_square!=s: continue
        v=V[n.piece_type_at(m.to_square)] if n.piece_at(m.to_square) else 0; k=n.copy(stack=False); k.push(m)
        if v-see(k,m.to_square)>=0: return False
    return True
def word(v): 
    for t,w in ((900,'completely winning'),(300,'winning'),(150,'clearly better'),(60,'a bit better')):
        if v>=t: return w
    if v>-60: return 'about equal'
    for t,w in ((-150,'a bit worse'),(-300,'clearly worse'),(-900,'losing')):
        if v>t: return w
    return 'lost'
RULES=[]
def rule(rx):
    def w(f): RULES.append((re.compile(rx+r'$'),f)); return f
    return w
P_=r'(your|their) '+P+r' on '+Q
@rule('('+S+') attacks ((?:your|their) .*?)(, so you have to react|, so they have to react first)?( with check)?( at the same time)?')
def f(R,m,ctx):
    its=items(m[2]); return bool(its) and any(all(hits(z,own(R,w),t,s) for w,t,s in its) and (not m[4] or z[2].is_check()) for z in R.cands(m[1]))
@rule('It attacks ((?:your|their) .*?)( at the same time)?')
def f(R,m,ctx): z=R.best[0]; its=items(m[1]); return bool(its) and all(hits(z,own(R,w),t,s) for w,t,s in its)
@rule('(?:After )?('+S+') attacks '+P_+': ('+S+') would win it( for an? '+P+')?')
def f(R,m,ctx):
    for z in R.cands(m[1],not R.me):
        if not attacked_by_moved(z,own(R,m[2]),m[3],m[4]): continue
        n=flip(z[2]) if z[2].turn==R.me else z[2]
        try: k=n.parse_san(m[5])
        except Exception: continue
        if k.to_square==sq(m[4]) and gain(n,k)>=1: 
            return not m[6] or (n.piece_type_at(k.from_square)==TYPE[m[7]] and see((lambda q:(q.push(k),q)[1])(n.copy(stack=False)),k.to_square)>0)
    return False
@rule('(It|'+S+') uncovers an attack on ((?:your|their) .*?)(, so you have to react)?( at the same time)?')
def f(R,m,ctx):
    zs=[R.best[0]] if m[1]=='It' else R.cands(m[1]); its=items(m[2]); return bool(its) and any(all(is_winnable(z[2],own(R,w),s) for w,t,s in its) and any(opened(z,own(R,w),s) for w,t,s in its) for z in zs)
@rule('('+S+') uncovers (your|their) '+P+' on '+Q+', which now attacks '+P_)
def f(R,m,ctx):
    for b,mv,a,s in R.cands(m[1]):
        if at(a,own(R,m[2]),m[3],m[4]) and at(a,own(R,m[5]),m[6],m[7]) and sq(m[7]) in a.attacks(sq(m[4])) and sq(m[7]) not in b.attacks(sq(m[4])) and is_winnable(a,own(R,m[5]),m[7]): return True
    return False
@rule('('+S+') uncovers (your|their) '+P+' on '+Q+': check')
def f(R,m,ctx): return any(z[2].is_check() and at(z[2],own(R,m[2]),m[3],m[4]) and z[2].checkers()&chess.BB_SQUARES[sq(m[4])] for z in R.cands(m[1]))
@rule('('+S+') does not use that')
def f(R,m,ctx):
    if m[1]!=R.ps: return False
    prev=re.search('('+S+r') attacks their '+P+' on '+Q+', so they have to react first',ctx); 
    return bool(prev) and not is_winnable(R.b1,not R.me,prev[3])
@rule('('+S+') takes your '+P+' on '+Q+'( with check|; you take back|; you take back, but that is a '+P+' for a '+P+'|; you win it back later in the line, but they get the better position)?')
def f(R,m,ctx):
    if not R.ref: return False
    b,mv,a,s=R.ref[0]
    if s!=m[1] or not at(b,R.me,m[2],m[3]) or mv.to_square!=sq(m[3]): return False
    e=m[4] or ''
    if 'with check' in e: return a.is_check()
    if 'you take back' in e:
        if len(R.ref)<2 or R.ref[1][1].to_square!=mv.to_square: return False
        return not m[5] or (TYPE[m[5]]==b.piece_type_at(mv.to_square) and TYPE[m[6]]==b.piece_type_at(mv.from_square))
    if 'win it back' in e: L=R.ref[-1]; k=finish(L[2],L[1],L[0].is_capture(L[1])); return -(bal(L[2],R.me)+sum((1 if c==R.me else -1)*V[t] for c,t,_ in k)-bal(R.b0,R.me))<1
    return True
@rule('(?:That costs you|A few moves later it costs you) (.*?)(?: for (.*))?')
def f(R,m,ctx):
    first=R.b0.piece_type_at(R.mv.to_square) or (1 if R.b0.is_en_passant(R.mv) else None)
    return cost_ok(R,m[1],m[2],R.ref,R.me,first)
@rule('(?:It|('+S+')) wins (.*?)(?: for ([^:]*))?(?:: '+LINE+')?')
def f(R,m,ctx): 
    if m[1] and m[1]!=R.best[0][3]: return False
    return cost_ok(R,m[2],m[3],R.best,R.me,None,True) and (not m[4] or on_line(R,m[4],R.best))
@rule('You could win (.*?)(?: for ([^:]*))?: ('+S+')(?: takes the '+P+' on '+Q+' and nothing takes back)?')
def f(R,m,ctx):
    b,mv,a,s=R.best[0]
    if s!=m[3] or not cost_ok(R,m[1],m[2],R.best[:1],R.me,None,True): return False
    return not m[4] or (at(b,not R.me,m[4],m[5]) and mv.to_square==sq(m[5]) and not caps(a,sq(m[5])))
@rule('You had a line that wins (.*?)(?: for (.*?))?, starting with ('+S+')')
def f(R,m,ctx): return R.best[0][3]==m[3] and cost_ok(R,m[1],m[2],R.best,R.me,None,True)
@rule('You could get a new '+P+': '+LINE)
def f(R,m,ctx): return on_line(R,m[2],R.best) and any(z[1].promotion==TYPE[m[1]] and z[0].turn==R.me for z in R.best)
@rule('('+S+') had just put it there')
def f(R,m,ctx): return bool(R.prev) and R.prev[3]==m[1] and R.prev[1].to_square==R.best[0][1].to_square
@rule('Their last move, ('+S+'), allowed it')
def f(R,m,ctx): return bool(R.prev) and R.prev[3]==m[1] and R.best[0][1].to_square not in winnable(R.prev[0],not R.me)
@rule('('+S+') comes with check(?:, so they choose what happens next|, and their king loses the right to castle: ('+S+')| and leads to mate)?')
def f(R,m,ctx):
    z=[z for z in R.cands(m[1]) if z[2].is_check()]
    if m[2]: o=R.best[1]; return bool(z) and o[3]==m[2] and o[0].piece_type_at(o[1].from_square)==6 and o[0].has_castling_rights(not R.me) and not o[0].is_castling(o[1])
    return bool(z)
@rule('It comes with check(?:, and their king loses the right to castle: ('+S+'))?')
def f(R,m,ctx): return R.best[0][2].is_check() and (not m[1] or (R.best[1][3]==m[1] and R.best[1][0].has_castling_rights(not R.me)))
@rule('Nothing is lost by force here')
def f(R,m,ctx):
    if not R.ref: return True
    L=R.ref[-1]
    if L[2].is_checkmate() and L[0].turn!=R.me: return False
    return R.ev[1]>-9000
@rule('No single move punishes this|Stockfish needs a few moves to show it')
def f(R,m,ctx): return len(R.ref)>=3 and R.ev[0]-R.ev[1]>=200
@rule('Stockfish answers ('+S+') with ('+S+')')
def f(R,m,ctx): return m[1]==R.ps and R.ref[0][3]==m[2]
@rule("Stockfish's line: "+LINE)
def f(R,m,ctx): return on_line(R,m[1],R.ref) or on_line(R,m[1],R.best)
@rule('('+S+') allows a forced mate(?: in (\\d+))?')
def f(R,m,ctx): return m[1]==R.ps and R.ev[1]<=-9000 and (not m[2] or (abs(R.mate)==int(m[2]) if R.mate is not None else R.ref[-1][2].is_checkmate() and (len(R.ref)+1)//2==int(m[2])))
@rule('It starts with ('+S+')(?:: '+LINE+')?')
def f(R,m,ctx): return R.ref[0][3]==m[1] and (not m[2] or (on_line(R,m[2],R.ref) and R.ref[-1][2].is_checkmate()))
@rule('('+S+') allows ('+S+'): checkmate')
def f(R,m,ctx): return m[1]==R.ps and R.ref[0][3]==m[2] and R.ref[0][2].is_checkmate()
@rule('Your '+P+' on '+Q+' blocked the line of their '+P+' on '+Q)
def f(R,m,ctx): k=R.ref[0][1]; return R.mv.from_square==sq(m[2]) and at(R.b0,R.me,m[1],m[2]) and at(R.b0,not R.me,m[3],m[4]) and k.from_square==sq(m[4]) and bool(chess.between(k.from_square,k.to_square)&chess.BB_SQUARES[sq(m[2])])
@rule('('+S+') (?:opens it|takes that guard away) and allows a forced mate(?: in (\\d+))?(?:: '+LINE+'|, starting with ('+S+'))')
def f(R,m,ctx): return m[1]==R.ps and R.ev[1]<=-9000 and (not m[2] or (abs(R.mate)==int(m[2]) if R.mate is not None else R.ref[-1][2].is_checkmate() and (len(R.ref)+1)//2==int(m[2]))) and (R.ref[0][3]==m[4] if m[4] else on_line(R,m[3],R.ref) and R.ref[-1][2].is_checkmate())
@rule('(?:('+S+') threatened mate, and |The mate was already threatened\\. )?('+S+') does not stop it: ('+S+')')
def f(R,m,ctx):
    if m[2]!=R.ps or R.ref[0][3]!=m[3] or not R.ref[0][2].is_checkmate() or R.nul is None: return False
    k=R.ref[0][1]
    if k not in R.nul.legal_moves: return False
    n=R.nul.copy(stack=False); n.push(k); return n.is_checkmate() and (not m[1] or (R.prev and R.prev[3]==m[1]))
@rule('The mate was already threatened')
def f(R,m,ctx): k=R.ref[0][1]; n=R.nul.copy(stack=False); n.push(k); return n.is_checkmate()
@rule('Your '+P+' on '+Q+' guarded '+Q)
def f(R,m,ctx): return at(R.b0,R.me,m[1],m[2]) and R.mv.from_square==sq(m[2]) and sq(m[3]) in R.b0.attacks(sq(m[2])) and R.ref[0][1].to_square==sq(m[3])
@rule('Your '+P+' on '+Q+' blocked the line')
def f(R,m,ctx): k=R.ref[0][1]; return R.mv.from_square==sq(m[2]) and bool(chess.between(k.from_square,k.to_square)&chess.BB_SQUARES[sq(m[2])])
@rule('('+S+') (?:takes that guard away|opens it), and ('+S+') is mate')
def f(R,m,ctx): return m[1]==R.ps and R.ref[0][3]==m[2] and R.ref[0][2].is_checkmate()
@rule('Your king cannot take the '+P+' on '+Q+': their '+P+' on '+Q+' covers it')
def f(R,m,ctx): a=R.ref[0][2]; k=a.king(R.me); return at(a,not R.me,m[1],m[2]) and at(a,not R.me,m[3],m[4]) and chess.square_distance(k,sq(m[2]))==1 and sq(m[2]) in a.attacks(sq(m[4]))
@rule('(Your|Their) pawns on (.*?) leave the king on '+Q+' no way out')
def f(R,m,ctx):
    c=R.me if m[1]=='Your' else not R.me; z=[z for z in R.ref+R.best if z[2].is_checkmate()]
    return bool(z) and all(at(z[-1][2],c,'pawn',q) and chess.square_distance(sq(q),sq(m[3]))==1 for q in re.findall(Q,m[2])) and z[-1][2].king(c)==sq(m[3])
@rule('(Your|Their) own pieces stand on every square around the king on '+Q)
def f(R,m,ctx):
    c=R.me if m[1]=='Your' else not R.me; z=[z for z in R.ref+R.best if z[2].is_checkmate()][-1][2]; return all(z.color_at(s)==c for s in z.attacks(z.king(c)))
@rule('(?:After '+S+', )?('+S+') leaves '+P_+' under attack without a safe square')
def f(R,m,ctx):
    # and the move named must have DONE it: the piece was not lost already before it (it was not under attack, or it still had a square)
    def lost(b): n=b if b.turn!=own(R,m[2]) else flip(b); return at(b,own(R,m[2]),m[3],m[4]) and is_winnable(n,own(R,m[2]),m[4]) and nway(n,sq(m[4]))
    return any(is_winnable(z[2],own(R,m[2]),m[4]) and at(z[2],own(R,m[2]),m[3],m[4]) and nway(z[2],sq(m[4])) and not lost(z[0]) for z in R.cands(m[1]))
@rule('('+S+') puts your '+P+' on '+Q+', where their '+P+' on '+Q+' takes it: ('+S+')')
def f(R,m,ctx): b,k,a,s=R.ref[0]; return m[1]==R.ps and at(R.b1,R.me,m[2],m[3]) and at(R.b1,not R.me,m[4],m[5]) and s==m[6] and k.from_square==sq(m[5]) and k.to_square==sq(m[3]) and R.mv.to_square==sq(m[3])
@rule('Nothing takes back')
def f(R,m,ctx): b,k,a,s=R.ref[0]; return not caps(a,k.to_square)
@rule('Your '+P+' on '+Q+' guarded your '+P+' on '+Q)
def f(R,m,ctx): return at(R.b0,R.me,m[1],m[2]) and at(R.b0,R.me,m[3],m[4]) and sq(m[4]) in R.b0.attacks(sq(m[2])) and R.mv.from_square==sq(m[2]) and sq(m[4]) not in R.b1.attacks(R.mv.to_square) and (R.nul is None or not is_winnable(R.nul,R.me,m[4]))
@rule('('+S+') (?:takes that guard away|opens that line), and ('+S+') takes it( with check)?')
def f(R,m,ctx): z=R.ref[0]; return m[1]==R.ps and z[3]==m[2] and z[0].is_capture(z[1]) and (not m[3] or z[2].is_check())
@rule('Your '+P+' on '+Q+' stood between their '+P+' on '+Q+' and your '+P+' on '+Q)
def f(R,m,ctx): return at(R.b0,R.me,m[1],m[2]) and at(R.b0,not R.me,m[3],m[4]) and at(R.b0,R.me,m[5],m[6]) and bool(chess.between(sq(m[4]),sq(m[6]))&chess.BB_SQUARES[sq(m[2])]) and R.mv.from_square==sq(m[2])
@rule('Your '+P+' on '+Q+' was blocking (.*?) for their '+P+' on '+Q)
def f(R,m,ctx): k=R.ref[0][1]; return at(R.b0,R.me,m[1],m[2]) and at(R.b0,not R.me,m[4],m[5]) and k.from_square==sq(m[5]) and bool(chess.between(k.from_square,k.to_square)&chess.BB_SQUARES[sq(m[2])])
@rule('('+S+') opens it: ('+S+') comes (with check|in)')
def f(R,m,ctx): return m[1]==R.ps and R.ref[0][3]==m[2] and (m[3]=='in' or R.ref[0][2].is_check())
@rule('Your '+P+' on '+Q+' was already under attack(?: before ('+S+'): ('+S+') would win it(?: for an? '+P+')?)?')
def f(R,m,ctx):
    if not at(R.b0,R.me,m[1],m[2]) or R.nul is None or not is_winnable(R.nul,R.me,m[2]): return False
    if m[3]: return bool(R.prev) and R.prev[3]==m[3] and is_winnable(R.prev[0],R.me,m[2]) and R.nul.parse_san(m[4]).to_square==sq(m[2])
    return True
@rule('('+S+') (attacked|put pressure on) your '+P+' on '+Q)
def f(R,m,ctx):
    if not (bool(R.prev) and R.prev[3]==m[1] and at(R.b0,R.me,m[3],m[4]) and is_winnable(R.nul,R.me,m[4]) and not is_winnable(R.prev[0],R.me,m[4])): return False
    q=sq(m[4]); a0,a1=R.prev[0].attackers(not R.me,q),R.b0.attackers(not R.me,q); g0,g1=R.prev[0].attackers(R.me,q),R.b0.attackers(R.me,q)
    return q in R.b0.attacks(R.prev[1].to_square) if m[2]=='attacked' else set(a1)!=set(a0) or len(g1)<len(g0)   # something really changed on that square
@rule('('+S+') does nothing about it, and ('+S+') takes it')
def f(R,m,ctx): z=R.ref[0]; return m[1]==R.ps and z[3]==m[2] and z[0].is_capture(z[1]) and is_winnable(R.nul,R.me,chess.square_name(z[1].to_square))
@rule('('+S+') does nothing about it$')
def f(R,m,ctx):
    w=re.search(r'your '+P+' on '+Q+r'\. |Your '+P+' on '+Q+' was already under attack',ctx); q=w and (w[2] or w[4])
    return bool(q) and m[1]==R.ps and R.mv.from_square!=sq(q) and at(R.b1,R.me,w[1] or w[3],q) and is_winnable(R.nul,R.me,q) and is_winnable(R.b1,R.me,q)
@rule('('+S+') takes an? '+P+', but their '+P+' on '+Q+' takes back')
def f(R,m,ctx): b,k,a,s=R.ref[0]; return m[1]==R.ps and R.b0.piece_type_at(R.mv.to_square) in (TYPE[m[2]],None) and at(R.b1,not R.me,m[3],m[4]) and k.from_square==sq(m[4]) and k.to_square==R.mv.to_square
@rule('After ('+S+'), ('+S+') takes your '+P+' on '+Q+'( and nothing takes back)?')
def f(R,m,ctx): b,k,a,s=R.ref[0]; return m[1]==R.ps and s==m[2] and at(R.b1,R.me,m[3],m[4]) and k.to_square==sq(m[4]) and (not m[5] or not caps(a,k.to_square))
@rule('After ('+S+') comes '+LINE)
def f(R,m,ctx): return m[1]==R.ps and [z[3] for z in R.ref][:len(re.findall(S,re.sub(r'\d+\.(?:\.\.)?','',m[2])))]==re.findall(S,re.sub(r'\d+\.(?:\.\.)?','',m[2]))
@rule('(?:After '+S+', )?('+S+') forks (.*)')
def f(R,m,ctx): its=items(m[2]); return len(its)>=2 and any(all(attacked_by_moved(z,own(R,w),t,s) for w,t,s in its) and see(z[2],z[1].to_square)==0 for z in R.cands(m[1]))
def opened(z,c,s):
    """a piece that did not move attacks s now and did not before"""
    b,m,a,_=z; return any(x!=m.to_square and b.piece_at(x) and b.color_at(x)!=c and sq(s) in a.attacks(x) and sq(s) not in b.attacks(x) for x in chess.SquareSet(a.occupied_co[not c]))
@rule('(?:After '+S+', )?('+S+') (attacks|uncovers an attack on) (.*?)( with check)?')
def f(R,m,ctx):
    its=items(m[3]); return bool(its) and any(all(is_winnable(z[2],own(R,w),s) or t=='king' and z[2].is_check() for w,t,s in its) and (all(hits(z,own(R,w),t,s) for w,t,s in its) if m[2]=='attacks' else any(opened(z,own(R,w),s) for w,t,s in its)) and (not m[4] or z[2].is_check()) for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+') uncovers (your|their) '+P+' on '+Q+', which now attacks '+P_)
def f(R,m,ctx): return any(at(z[2],own(R,m[2]),m[3],m[4]) and sq(m[7]) in z[2].attacks(sq(m[4])) and is_winnable(z[2],own(R,m[5]),m[7]) for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+') uncovers (your|their) '+P+' on '+Q+': check')
def f(R,m,ctx): return any(z[2].is_check() for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+') takes (your|their) '+P+', the guard of '+P_)
def f(R,m,ctx):
    for b,k,a,s in R.cands(m[1]):
        if b.piece_type_at(k.to_square)==TYPE[m[3]] and at(b,own(R,m[4]),m[5],m[6]) and sq(m[6]) in b.attacks(k.to_square): return True
    return False
@rule('(?:After '+S+', )?('+S+') pulls (your|their) '+P+' away from '+Q+', where it guarded '+P_)
def f(R,m,ctx):
    for L in (R.ref,R.best):
        for i in range(len(L)-1):
            b,k,a,s=L[i]; n=L[i+1]
            if s==m[1] and n[1].from_square==sq(m[4]) and at(a,own(R,m[2]),m[3],m[4]) and sq(m[7]) in a.attacks(sq(m[4])) and sq(m[7]) not in n[2].attacks(n[1].to_square) and at(a,own(R,m[5]),m[6],m[7]) and (a.is_check() or (b.is_capture(k) and n[1].to_square==k.to_square)): return True
    return False
@rule('(?:After '+S+', )?('+S+') comes with check, so there is no time to save '+P_)
def f(R,m,ctx): return any(z[2].is_check() and at(z[2],own(R,m[2]),m[3],m[4]) and is_winnable(flip(z[2]),own(R,m[2]),m[4]) for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+'|It) leaves ((?:your|their) .*?) under attack(?:, so you have to react)?')
def f(R,m,ctx):
    its=items(m[2]); zs=[R.best[0]] if m[1]=='It' else R.cands(m[1]); return bool(its) and any(all(is_winnable(z[2],own(R,w),s) and at(z[2],own(R,w),t,s) for w,t,s in its) for z in zs)
@rule('(?:After '+S+', )?('+S+') leaves (two|three) pieces under attack: (.*)')
def f(R,m,ctx): its=items(m[3]); return len(its)=={'two':2,'three':3}[m[2]] and any(all(is_winnable(z[2],own(R,w),s) and at(z[2],own(R,w),t,s) for w,t,s in its) for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+') pins '+P_+' to the king on '+Q)
def f(R,m,ctx): return any(at(z[2],own(R,m[2]),m[3],m[4]) and z[2].is_pinned(own(R,m[2]),sq(m[4])) and z[2].king(own(R,m[2]))==sq(m[5]) for z in R.cands(m[1]))
@rule('(?:After '+S+', )?('+S+') skewers '+P_+': when it moves, '+P_+' falls')
def f(R,m,ctx):
    for b,k,a,s in R.cands(m[1]):
        c=own(R,m[2])
        if not at(a,c,m[3],m[4]) or not at(a,c,m[6],m[7]): continue
        n=a.copy(stack=False); n.remove_piece_at(sq(m[4])); n.turn=not c; n.ep_square=None
        if any(chess.between(x,sq(m[7]))&chess.BB_SQUARES[sq(m[4])] and sq(m[7]) in n.attacks(x) for x in chess.SquareSet(n.occupied_co[not c])): return True
    return False
@rule('(?:After '+S+', )?(?:the|The) pawn gets through: ('+S+')')
def f(R,m,ctx): return any(z[1].promotion for z in R.cands(m[1]))
@rule('('+S+') counts on ('+S+'), but then ('+S+') comes with check first')
def f(R,m,ctx): L=[z[3] for z in R.ref]; return m[1]==R.ps and any(L[i]==m[3] and L[i-1]==m[2] and R.ref[i][2].is_check() for i in range(1,len(L)))
@rule('('+S+') made ('+S+') possible')
def f(R,m,ctx): return bool(R.prev) and R.prev[3]==m[1] and R.ref[0][3]==m[2]
@rule('('+S+') was already possible before your move')
def f(R,m,ctx): return R.ref[0][3]==m[1] and R.nul is not None and R.ref[0][1] in R.nul.legal_moves
@rule('('+S+') does not stop it: (.*)')
def f(R,m,ctx): return m[1]==R.ps and check(R,m[2],ctx)
@rule('('+S+') gives up castling')
def f(R,m,ctx): return m[1]==R.ps and R.b0.has_castling_rights(R.me) and not R.b1.has_castling_rights(R.me) and not R.b0.is_castling(R.mv)
@rule('('+S+') moves a pawn away from your own king')
def f(R,m,ctx): k=R.b1.king(R.me); return m[1]==R.ps and R.b0.piece_type_at(R.mv.from_square)==1 and chess.square_distance(k,R.mv.from_square)<=2 and abs(chess.square_file(k)-chess.square_file(R.mv.from_square))<=1
def pf(b,c): return collections.Counter(chess.square_file(s) for s in b.pieces(1,c))
@rule('('+S+') doubles your pawns on the ([a-h])-file')
def f(R,m,ctx): i='abcdefgh'.index(m[2]); return m[1]==R.ps and pf(R.b1,R.me)[i]>=2 and pf(R.b1,R.me)[i]>pf(R.b0,R.me)[i]
@rule('('+S+') leaves your ([a-h])-pawn without a neighbour: no pawn can guard it any more')
def f(R,m,ctx): i='abcdefgh'.index(m[2]); c=pf(R.b1,R.me); return m[1]==R.ps and c[i]>0 and not c[i-1] and not c[i+1]
def home(b,c): return len([s for t in (2,3) for s in b.pieces(t,c) if chess.square_rank(s)==(0 if c else 7)])
@rule('('+S+') moves the queen while (\\d+) of your knights and bishops are still at home')
def f(R,m,ctx): return m[1]==R.ps and R.b0.piece_type_at(R.mv.from_square)==5 and home(R.b0,R.me)==int(m[2])
@rule('('+S+') brings no new piece into the game, with (\\d+) knights and bishops still at home')
def f(R,m,ctx): return m[1]==R.ps and home(R.b0,R.me)==int(m[2]) and home(R.b1,R.me)==int(m[2])
@rule("In Stockfish's line they get a passed pawn on "+Q)
def f(R,m,ctx): e=R.ref[-1][2]; return bool(e.piece_at(sq(m[1]))) and e.color_at(sq(m[1]))!=R.me and passed(e,sq(m[1])) and not (R.b0.color_at(sq(m[1]))==(not R.me) and passed(R.b0,sq(m[1])))
@rule("In Stockfish's line your king is pulled out to "+Q)
def f(R,m,ctx): return R.ref[-1][2].king(R.me)==sq(m[1]) and chess.square_rank(sq(m[1]))!=(0 if R.me else 7)
@rule("In Stockfish's line your king has to move \\(("+S+")\\) and can no longer castle")
def f(R,m,ctx): return any(z[3]==m[1] and z[0].turn==R.me and z[0].piece_type_at(z[1].from_square)==6 for z in R.ref) and R.b1.has_castling_rights(R.me) and not R.ref[-1][2].has_castling_rights(R.me)
@rule("In Stockfish's line they give check (\\d+) times: your king gets no rest")
def f(R,m,ctx): return sum(1 for z in R.ref if z[0].turn!=R.me and z[2].is_check())==int(m[1])
@rule('('+S+') takes your king further from the centre than ('+S+')')
def f(R,m,ctx): c=lambda s:max(abs(chess.square_file(s)-3.5),abs(chess.square_rank(s)-3.5)); return m[1]==R.ps and R.best[0][3]==m[2] and c(R.best[0][1].to_square)<c(R.mv.to_square)
@rule('('+S+') puts the rook on the file of the passed pawn on '+Q+', ('+S+') does not')
def f(R,m,ctx): b=R.best[0]; return b[3]==m[1] and passed(b[2],sq(m[2])) and chess.square_file(sq(m[2]))==chess.square_file(b[1].to_square) and m[3]==R.ps
@rule('('+S+') threatens mate: ('+S+')(?:, so .*)?|(?:Now they threaten mate|'+S+' threatens mate): ('+S+')')
def f(R,m,ctx):
    s=m[2] or m[3]
    for z in R.cands(m[1]) if m[1] else ([R.prev] if R.prev else []):
        n=flip(z[2])
        try: k=n.parse_san(s)
        except Exception: continue
        n.push(k)
        if n.is_checkmate(): return True
    return False
@rule('('+S+') gives up an? '+P+'(?: for an? '+P+')?( with check)?, and it works: '+LINE)
def f(R,m,ctx): b,k,a,s=R.ref[0]; return s==m[1] and b.piece_type_at(k.from_square)==TYPE[m[2]] and (not m[3] or b.piece_type_at(k.to_square)==TYPE[m[3]]) and (not m[4] or a.is_check()) and bool(caps(a,k.to_square)) and on_line(R,m[5],R.ref)
# --- the better move
def bz(R,s): return s=='It' or s==R.best[0][3]
@rule('('+S+'|It) brings your '+P+'(?: on '+Q+')? to safety')
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and b.piece_type_at(k.from_square)==TYPE[m[2]] and k.to_square not in winnable(a,R.me) and (not m[3] or k.from_square==sq(m[3])) and k.from_square in winnable(R.nul or R.b0,R.me)
@rule('('+S+'|It) takes the '+P+' and brings your '+P+' out of danger')
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and b.piece_type_at(k.to_square)==TYPE[m[2]] and k.to_square not in winnable(a,R.me)
@rule('('+S+'|It) moves your '+P+' away first')
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and b.piece_type_at(k.from_square)==TYPE[m[2]] and k.to_square not in winnable(a,R.me)
@rule('('+S+'|It) takes the attacker')
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and b.is_capture(k)
@rule('('+S+'|It) guards your '+P+' on '+Q)
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and at(a,R.me,m[2],m[3]) and sq(m[3]) in a.attacks(k.to_square) and sq(m[3]) not in winnable(a,R.me)
@rule('('+S+'|It) closes the line to your '+P+' on '+Q)
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and at(a,R.me,m[2],m[3]) and sq(m[3]) not in winnable(a,R.me)
@rule('After ('+S+') your '+P+' on '+Q+' is safe')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and at(a,R.me,m[2],m[3]) and sq(m[3]) not in winnable(a,R.me)
@rule('('+S+'|It) stops ('+S+')')
def f(R,m,ctx): b,k,a,s=R.best[0]; return bz(R,m[1]) and R.ref[0][3]==m[2] and R.ref[0][1] not in a.legal_moves
@rule('After ('+S+'), ('+S+') is no longer a check')
def f(R,m,ctx): b,k,a,s=R.best[0]; r=R.ref[0]; return s==m[1] and r[2].is_check() and r[1] in a.legal_moves and not a.gives_check(r[1])
@rule('('+S+'|It) brings your king out of the centre')
def f(R,m,ctx): return bz(R,m[1]) and R.b0.is_castling(R.best[0][1])
@rule('('+S+') develops your '+P)
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and b.piece_type_at(k.from_square)==TYPE[m[2]] and chess.square_rank(k.from_square)==(0 if R.me else 7)
@rule('('+S+') takes back on '+Q)
def f(R,m,ctx): return R.best[0][3]==m[1] and bool(R.prev) and R.prev[1].to_square==sq(m[2])==R.best[0][1].to_square and R.b0.is_capture(R.best[0][1])
@rule('('+S+') trades (?:(knight|bishop|rook|queen|pawn)s|your '+P+' for their '+P+')')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and len(R.best)>1 and R.best[1][1].to_square==k.to_square and b.piece_type_at(k.from_square)==TYPE[m[2] or m[3]] and b.piece_type_at(k.to_square) in (TYPE[m[2] or m[4]],None)
@rule('('+S+') takes their '+P+' on '+Q)
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and k.to_square==sq(m[3]) and b.piece_type_at(k.to_square) in (TYPE[m[2]],None)
@rule('('+S+') gets out of the check')
def f(R,m,ctx): return R.b0.is_check() and R.best[0][3]==m[1]
@rule('('+S+') (pushes your passed pawn|makes a passed pawn)')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and passed(a,k.to_square) and passed(b,k.from_square)==(m[2]=='pushes your passed pawn')
@rule('('+S+') brings your king closer to the centre, where it fights in the endgame')
def f(R,m,ctx): c=lambda s:max(abs(chess.square_file(s)-3.5),abs(chess.square_rank(s)-3.5)); b,k,a,s=R.best[0]; return s==m[1] and b.piece_type_at(k.from_square)==6 and c(k.to_square)<c(k.from_square)
@rule('('+S+') puts your rook on the open ([a-h])-file')
def f(R,m,ctx): b,k,a,s=R.best[0]; i='abcdefgh'.index(m[2]); return s==m[1] and b.piece_type_at(k.from_square)==4 and chess.square_file(k.to_square)==i and not pf(a,True)[i] and not pf(a,False)[i]
@rule('('+S+') takes your '+P+' from (\\d+) to (\\d+) squares')
def f(R,m,ctx):
    b,k,a,s=R.best[0]; n=flip(a); return s==m[1] and sum(1 for x in b.legal_moves if x.from_square==k.from_square)==int(m[3]) and sum(1 for x in n.legal_moves if x.from_square==k.to_square)==int(m[4])
@rule('('+S+') goes to the same square with the other '+P+' and leaves your '+P+' on '+Q+' where it is')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and k.to_square==R.mv.to_square and k.from_square!=R.mv.from_square and at(a,R.me,m[3],m[4])
@rule('After ('+S+') they can take nothing of yours')
def f(R,m,ctx): return R.best[0][3]==m[1] and not winnable(R.best[0][2],R.me)
@rule('After ('+S+'), ('+S+') just loses the '+P)
def f(R,m,ctx):
    b,k,a,s=R.best[0]; r=R.ref[0][1]
    if s!=m[1] or r not in a.legal_moves or a.san(r)!=m[2]: return False
    v=V[a.piece_type_at(r.to_square)] if a.piece_at(r.to_square) else 0; n=a.copy(stack=False); n.push(r)
    return n.piece_type_at(r.to_square)==TYPE[m[3]] and see(n,r.to_square)>v
@rule('After ('+S+'), ('+S+') no longer wins your '+P+' on '+Q)
def f(R,m,ctx):
    b,k,a,s=R.best[0]; r=R.ref[0][1]
    if s!=m[1] or r not in a.legal_moves or a.san(r)!=m[2]: return False
    n=a.copy(stack=False); n.push(r); return at(n,R.me,m[3],m[4]) and not is_winnable(flip(n),R.me,m[4]) and is_winnable(flip(R.ref[0][2]),R.me,m[4])
@rule('After ('+S+'), your '+P+' on '+Q+' has a safe square again when they play ('+S+')')
def f(R,m,ctx):
    b,k,a,s=R.best[0]; r=R.ref[0][1]
    if s!=m[1] or r not in a.legal_moves or a.san(r)!=m[4]: return False
    n=a.copy(stack=False); n.push(r); return at(n,R.me,m[2],m[3]) and not nway(n,sq(m[3])) and nway(R.ref[0][2],sq(m[3]))
@rule('In Stockfish\'s line the ([a-h])-file opens: their (rook|queen) stands on '+Q+', your king on '+Q)
def f(R,m,ctx):
    f='abcdefgh'.index(m[1]); no=lambda b:not any(chess.square_file(q)==f for q in b.pieces(1,True)|b.pieces(1,False))
    return any(chess.square_file(q)==f for q in R.b0.pieces(1,R.me)) and m[3][0]==m[1] and abs('abcdefgh'.index(m[4][0])-f)<=1 and any(no(z[2]) and at(z[2],not R.me,m[2],m[3]) and at(z[2],R.me,'king',m[4]) for z in R.ref[:7])
@rule('('+S+') stops the mate')
def f(R,m,ctx): return R.best[0][3]==m[1] and R.ev[0]>-9000
@rule('('+S+') gives your '+P+' for a moment: (?:you get it back with '+LINE+'|after ('+S+'), (.*))')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and b.piece_type_at(k.from_square)==TYPE[m[2]] and bool(caps(a,k.to_square)) and (on_line(R,m[3],R.best) if m[3] else (R.best[1][3]==m[4] and check(R,m[5],ctx)))
@rule('('+S+') gives your '+P+'(?: for their '+P+')? on purpose')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[1] and b.piece_type_at(k.from_square)==TYPE[m[2]] and bool(caps(a,k.to_square))
@rule('The line goes on '+LINE)
def f(R,m,ctx): return on_line(R,m[1],R.best) or on_line(R,m[1],R.ref)
@rule('('+S+') starts a perpetual check: '+LINE+'|That is a draw')
def f(R,m,ctx): return abs(R.ev[0])<=30 and all(z[2].is_check() for z in R.best if z[0].turn==R.me)
@rule('('+S+') (?:starts a forced mate: '+LINE+'|is checkmate|was checkmate|was mate)')
def f(R,m,ctx): return any(z[2].is_checkmate() for z in R.best)
@rule('You had (?:checkmate: ('+S+')|a forced mate(?: in (\\d+))?, starting with ('+S+')(?:: '+LINE+')?)')
def f(R,m,ctx): return R.best[0][3]==(m[1] or m[3]) and (R.ev[0]>=9000 or R.best[-1][2].is_checkmate())
@rule('You had a winning chance: (?:'+LINE+'\\. )?(.*)')
def f(R,m,ctx): return check(R,m[2],ctx)
@rule('You had a winning line: '+LINE)
def f(R,m,ctx): return on_line(R,m[1],R.best) and R.ev[0]>=300 and R.ev[0]-R.ev[1]>=200
@rule('('+S+') starts a run of checks and captures')
def f(R,m,ctx):
    mine=[z for z in R.best if z[0].turn==R.me][:4]; force=lambda z:z[2].is_check() or z[0].is_capture(z[1])
    return R.best[0][3]==m[1] and force(R.best[0]) and sum(1 for z in mine if force(z))>=2 and any(z[2].is_check() for z in mine)
@rule('You had a winning chance: '+LINE)
def f(R,m,ctx): return on_line(R,m[1],R.best)
@rule('After ('+S+'), they play ('+S+')( with check| and take your '+P+'(?: on '+Q+')?| and (?:attack|uncover an attack on) (.*))?')
def f(R,m,ctx):
    b,k,a,s=R.ref[0]
    if m[1]!=R.ps or s!=m[2]: return False
    e=m[3] or ''
    if 'with check' in e: return a.is_check()
    if m[4]: return b.is_capture(k) and (not m[5] or at(b,R.me,m[4],m[5]) and k.to_square==sq(m[5]))
    if m[6]: z=R.ref[0]; return all(is_winnable(a,own(R,w),q) for w,t,q in items(m[6])) and any(hits(z,own(R,w),t,q) if 'and attack ' in e else opened(z,own(R,w),q) for w,t,q in items(m[6]))
    return True
@rule('After ('+S+'), ('+S+') wins material')
def f(R,m,ctx): return m[1]==R.ps and R.ref[0][3]==m[2]
# --- their last move
@rule('('+S+') attacks nothing you can lose at once')
def f(R,m,ctx):
    if not R.prev or R.prev[3]!=m[1] or R.nul is None: return False
    if winnable(R.nul,R.me): return False
    return not any((lambda n:(n.push(k),n.is_checkmate())[1])(R.nul.copy(stack=False)) for k in list(R.nul.legal_moves))
@rule('('+S+') took your '+P+' on '+Q+'( and gives check)?')
def f(R,m,ctx): b,k,a,s=R.prev; return s==m[1] and b.is_capture(k) and k.to_square==sq(m[3]) and b.piece_type_at(k.to_square) in (TYPE[m[2]],None) and (not m[4] or a.is_check())
@rule('('+S+') gives check|You were in check')
def f(R,m,ctx): return R.b0.is_check()
@rule('('+S+') makes ('+S+') possible|Now ('+S+') is possible')
def f(R,m,ctx): s=m[2] or m[3]; k=R.ref[0][1]; return R.nul is not None and k in R.nul.legal_moves and R.nul.san(k)==s
@rule('(?:Now|After ('+S+'),?) ('+S+') would win your '+P+' on '+Q+'(?: for an? '+P+')?')
def f(R,m,ctx): k=R.nul.parse_san(m[2]); return at(R.b0,R.me,m[3],m[4]) and k.to_square==sq(m[4]) and gain(R.nul,k)>=1
@rule('('+S+'), mate, was already their threat before ('+S+')')
def f(R,m,ctx): n=R.nul.copy(stack=False); n.push(n.parse_san(m[1])); p=R.prev[0].copy(stack=False); p.push(p.parse_san(m[1])); return n.is_checkmate() and p.is_checkmate()
# --- the signal
@rule('Their '+P+' on '+Q+' covers '+Q+'(, and it is worth less than your '+P+')?')
def f(R,m,ctx): return at(R.b1,not R.me,m[1],m[2]) and sq(m[3]) in R.b1.attacks(sq(m[2])) and (not m[4] or V[TYPE[m[1]]]<V[TYPE[m[5]]])
@rule('Their '+P+' on '+Q+' attacks your '+P+' on '+Q)
def f(R,m,ctx): return at(R.b0,not R.me,m[1],m[2]) and at(R.b0,R.me,m[3],m[4]) and sq(m[4]) in R.b0.attacks(sq(m[2]))
@rule('Your '+P+' on '+Q+' guards your '+P+' on '+Q)
def f(R,m,ctx): return at(R.b0,R.me,m[1],m[2]) and at(R.b0,R.me,m[3],m[4]) and sq(m[4]) in R.b0.attacks(sq(m[2]))
@rule('Your '+P+' on '+Q+' blocks (?:the line of their '+P+' on '+Q+'|.*? for their '+P+' on '+Q+')')
def f(R,m,ctx): k=R.ref[0][1]; return R.mv.from_square==sq(m[2]) and bool(chess.between(k.from_square,k.to_square)&chess.BB_SQUARES[sq(m[2])])
@rule('Their '+P+' on '+Q+' (can be taken for free|can be won): ('+S+')')
def f(R,m,ctx): b,k,a,s=R.best[0]; return s==m[4] and at(b,not R.me,m[1],m[2]) and k.to_square==sq(m[2]) and (m[3]!='can be taken for free' or not caps(a,k.to_square))
@rule('No capture or check decides this position: compare moves')
def f(R,m,ctx): return True
@rule('On '+Q+' you give (.*?)(?: and get (.*))?')
def f(R,m,ctx):
    k=0   # the whole exchange on that square, as Stockfish plays it out
    while k<len(R.ref) and R.ref[k][1].to_square==sq(m[1]) and R.ref[k][0].is_capture(R.ref[k][1]): k+=1
    return cost_ok(R,m[2],m[3],R.ref[:max(1,k)],R.me,R.b0.piece_type_at(R.mv.to_square)) or m[2]=='more'
@rule('After ('+S+') your '+P+' on '+Q+' can be taken')
def f(R,m,ctx): return m[1]==R.ps and is_winnable(R.b1,R.me,m[3])
@rule('('+S+') is possible after ('+S+')')
def f(R,m,ctx): return R.ref[0][3]==m[1] and m[2]==R.ps
@rule('('+S+') (is mate|is quiet, and it leads to mate|was mate|was one of your checks|was quiet: it threatens a mate they cannot stop)')
def f(R,m,ctx): z=[z for z in R.cands(m[1])]; return bool(z) and (any(x[2].is_checkmate() for x in z) if 'is mate' in m[2] or 'was mate' in m[2] else any(x[2].is_check() for x in z) if 'checks' in m[2] else any(not x[2].is_check() for x in z))
@rule('Nothing stops (?:the pawn on '+Q+' any more|your pawn)')
def f(R,m,ctx): return any(z[1].promotion for z in R.ref[:1]+R.best)
@rule(LINE+'(?: looks good, but ('+S+') comes first)?')
def f(R,m,ctx): return on_line(R,m[1],R.ref) or on_line(R,m[1],R.best)
# --- easy to miss
@rule('('+S+') is no check and no capture(?:, so a scan of their checks and captures does not find it|: it wins because of what it attacks)')
def f(R,m,ctx): return any(not z[2].is_check() and not z[0].is_capture(z[1]) for z in R.cands(m[1]))
@rule('('+S+') goes backwards: those are the moves we look at last')
def f(R,m,ctx): return any((chess.square_rank(z[1].to_square)<chess.square_rank(z[1].from_square))==z[0].turn and chess.square_rank(z[1].to_square)!=chess.square_rank(z[1].from_square) for z in R.cands(m[1]))
@rule('Their '+P+' comes from '+Q+', (\\d) squares away')
def f(R,m,ctx): k=R.ref[0][1]; return k.from_square==sq(m[2]) and chess.square_distance(k.from_square,k.to_square)==int(m[3]) and R.b1.piece_type_at(k.from_square)==TYPE[m[1]]
@rule('The loss comes on move (\\d+) of the line, not at once')
def f(R,m,ctx): return int(m[1])>=3
@rule('After ('+S+') they do not take back: ('+S+') comes first(, with check)?')
def f(R,m,ctx): z=R.ref[0]; return m[1]==R.ps and z[3]==m[2] and R.b0.is_capture(R.mv) and z[1].to_square!=R.mv.to_square and bool(caps(R.b1,R.mv.to_square)) and (not m[3] or z[2].is_check())
@rule('('+S+') can be taken, and it still works: the point comes a move later')
def f(R,m,ctx): z=R.best[0]; return z[3]==m[1] and see(z[2],z[1].to_square)>=2
@rule('Their '+P+' on '+Q+' was pinned to the '+P+', not to the king, so it could still move: ('+S+')')
def f(R,m,ctx): z=R.ref[0]; return z[3]==m[4] and z[1].from_square==sq(m[2]) and any(chess.between(x,y)&chess.BB_SQUARES[sq(m[2])] and sq(m[2]) in R.b1.attacks(x) and R.b1.piece_type_at(y)==TYPE[m[3]] for x in chess.SquareSet(R.b1.occupied_co[R.me]) for y in chess.SquareSet(R.b1.occupied_co[not R.me]))
@rule('You were (.*?); after this move you are (.*)')
def f(R,m,ctx): return word(R.ev[0])==m[1] and word(R.ev[1])==m[2]
# --- the four steps (LC83.explain) and the board facts of the MSPC trainer (LC93)
def threats(R,mn=1): return winnable(R.nul,R.me) if R.nul is not None else {}
def lose(R,t):
    t=t[0].lower()+t[1:]; its=items(t); return bool(its) and all(at(R.b0,own(R,w),k,s) and is_winnable(R.b0,own(R,w),s) for w,k,s in its)
@rule('(Your .*?) can be taken')
def f(R,m,ctx): return lose(R,m[1])
@rule('(Their .*?) can be taken by you')
def f(R,m,ctx): return lose(R,m[1])
@rule('Nothing of yours can be taken right now')
def f(R,m,ctx): return not winnable(R.b0,R.me)
@rule('You are in check: that comes first')
def f(R,m,ctx): return R.b0.is_check()
def sans(t): return re.findall(S,t)
def legal(b,x):
    try: return b.san(b.parse_san(x))==x
    except Exception: return False
@rule('Your checks: ((?:'+S+'(?:, | and )?)+)(?: \\(\\+(\\d+)\\))?')
def f(R,m,ctx):
    L=sans(m[1]); n=sum(1 for k in R.b0.legal_moves if R.b0.gives_check(k)); return bool(L) and all(legal(R.b0,x) and R.b0.gives_check(R.b0.parse_san(x)) for x in L) and (not m[2] or len(L)+int(m[2])==n)
@rule('You have no checks|Your checks: none')
def f(R,m,ctx): return not any(R.b0.gives_check(k) for k in R.b0.legal_moves)
@rule('Captures that win something: (.*)')
def f(R,m,ctx): L=sans(m[1]); return bool(L) and all(legal(R.b0,x) and (R.b0.is_en_passant(R.b0.parse_san(x)) or gain(R.b0,R.b0.parse_san(x))>=1) for x in L)
@rule('No capture wins anything')
def f(R,m,ctx): return not any(R.b0.is_en_passant(k) or gain(R.b0,k)>=1 for k in R.b0.legal_moves if R.b0.is_capture(k))
@rule('Your captures: none')
def f(R,m,ctx): return not any(R.b0.is_capture(k) for k in R.b0.legal_moves)
@rule('Your captures: ((?:'+S+'(?:, | and )?)+)(?: \\(\\+(\\d+)\\))?')
def f(R,m,ctx): L=sans(m[1]); n=sum(1 for k in R.b0.legal_moves if R.b0.is_capture(k)); return bool(L) and all(legal(R.b0,x) and R.b0.is_capture(R.b0.parse_san(x)) for x in L) and (not m[2] or len(L)+int(m[2])==n)
@rule('The move of this case, ('+S+'), is (a check: it is on the list above|a capture: it is on the list above|quiet, but it threatens ('+S+'): an attack, the A of CCA|a quiet move: it only shows up when you compare candidates)')
def f(R,m,ctx):
    k=R.b0.parse_san(m[1]); a=R.b0.copy(stack=False); a.push(k)
    if m[2].startswith('a check'): return a.is_check()
    if m[2].startswith('a capture'): return R.b0.is_capture(k)
    if m[3]:
        n=flip(a); q=n.parse_san(m[3]); z=n.copy(stack=False); z.push(q); return z.is_checkmate() or n.is_capture(q) and gain(n,q)>=2
    return not a.is_check() and not R.b0.is_capture(k)
def diff(R): return bal(R.b0,R.me)
@rule('Material is level')
def f(R,m,ctx): return diff(R)==0
@rule("You are (a pawn|(\\d+) pawns' worth) (up|down)")
def f(R,m,ctx): n=1 if m[1]=='a pawn' else int(m[2]); return diff(R)==(n if m[3]=='up' else -n)
@rule('Passed pawns: (yours on (.*?)|none for you)(?:, theirs on (.*))?')
def f(R,m,ctx):
    get=lambda t:set(re.findall('[a-h][1-8]',t or '')); P0={chess.square_name(s) for s in R.b0.pieces(1,R.me) if passed(R.b0,s)}; P1={chess.square_name(s) for s in R.b0.pieces(1,not R.me) if passed(R.b0,s)}
    return get(m[2])==P0 and get(m[3])==P1
@rule('Their threat now: ('+S+') would (be checkmate|win the '+P+' on '+Q+'(?:, and nothing can take back|: the exchange there wins material| for an? '+P+')?)')
def f(R,m,ctx):
    if R.nul is None: return False
    k=R.nul.parse_san(m[1]); a=R.nul.copy(stack=False); a.push(k)
    if m[2]=='be checkmate': return a.is_checkmate()
    if not at(R.b0,R.me,m[3],m[4]) or k.to_square!=sq(m[4]) or gain(R.nul,k)<1: return False
    if 'take back' in m[2]: return not caps(a,k.to_square)
    return not m[5] or R.nul.piece_type_at(k.from_square)==TYPE[m[5]]
@rule('They threaten nothing concrete right now: no mate and no capture that wins material')
def f(R,m,ctx):
    if R.nul is None: return True
    return not winnable(R.nul,R.me) and not any((lambda n:(n.push(k),n.is_checkmate())[1])(R.nul.copy(stack=False)) for k in list(R.nul.legal_moves))
TAIL='(, and nothing can take back| with a piece worth less|, and the exchange there wins material)'
def turned(b,c): return b if b.turn==c else flip(b)
def taker(a,c,t):
    """the capture on t that wins most for side c, cheapest piece first: (move, board after it) or None"""
    n=turned(a,c); L=[(gain(n,k),-V[n.piece_type_at(k.from_square)],k) for k in caps(n,t)]; L=[x for x in L if x[0]>=1]
    if not L: return None
    k=max(L,key=lambda x:x[:2])[2]; z=n.copy(stack=False); z.push(k); return k,z
def tail(a,c,t,w):
    if not w: return True
    r=taker(a,c,t)
    if not r: return False
    if 'take back' in w: return any(not caps(z,t) for k,z in alltakers(a,c,t))
    if 'worth less' in w: return any(V[a.piece_type_at(k.from_square)]<V[a.piece_type_at(t)] for k,z in alltakers(a,c,t))
    return True
def alltakers(a,c,t):
    n=turned(a,c); o=[]
    for k in caps(n,t):
        if gain(n,k)>=1: z=n.copy(stack=False); z.push(k); o.append((k,z))
    return o
def sees(b,x,t): return bool(b.attacks(sq(x))&chess.BB_SQUARES[sq(t)])
def fact(R,t,z,c):
    """one sentence about the move z = (before, move, after, san), played by side c; "your" is always the reader (R.me)"""
    b,k,a,_=z; o=not c; mine=R.me==c; own='your' if mine else 'their'; opp='their' if mine else 'your'; Pn=lambda w:w+' '+P+' on '+Q; T=chess.square_name(k.to_square); m=None
    def M(rx):
        nonlocal m; m=re.fullmatch(rx,t); return m
    fresh=lambda s_:not is_winnable(b,o,s_); lost=lambda s_:not is_winnable(b,c,s_)
    if M('It took '+Pn(opp)+'( in passing)?'): return (b.is_en_passant(k) and m[1]=='pawn' and at(b,o,'pawn',m[2])) if m[3] else not b.is_en_passant(k) and m[2]==T and at(b,o,m[1],m[2])
    if t=='It gives check: the king has to be dealt with first': return a.is_check() and not a.is_checkmate()
    if t=='It is checkmate': return a.is_checkmate()
    if M('It attacks '+Pn(opp)+TAIL): return at(a,o,m[1],m[2]) and fresh(m[2]) and any(x.from_square==k.to_square for x,_ in alltakers(a,c,sq(m[2]))) and tail(a,c,sq(m[2]),m[3])
    if M('It joins the attack on '+Pn(opp)+': '+Pn(own)+' can take it now(, and nothing can take back)?'):
        return at(a,o,m[1],m[2]) and at(a,c,m[3],m[4]) and m[4]!=T and sees(a,T,m[2]) and fresh(m[2]) and any(x.from_square==sq(m[4]) for x,_ in alltakers(a,c,sq(m[2]))) and tail(a,c,sq(m[2]),m[5])
    if M('It opened a line: '+Pn(own)+' now attacks '+Pn(opp)+TAIL):
        return at(a,c,m[1],m[2]) and at(a,o,m[3],m[4]) and at(b,c,m[1],m[2]) and sees(a,m[2],m[4]) and not sees(b,m[2],m[4]) and k.from_square in chess.SquareSet(chess.between(sq(m[2]),sq(m[4]))) and fresh(m[4]) and any(x.from_square==sq(m[2]) for x,_ in alltakers(a,c,sq(m[4]))) and tail(a,c,sq(m[4]),m[5])
    if M('It took a guard away: '+Pn(own)+' can take '+Pn(opp)+' now(, and nothing can take back)?'):
        return b.is_capture(k) and at(a,c,m[1],m[2]) and at(a,o,m[3],m[4]) and sees(b,T,m[4]) and fresh(m[4]) and any(x.from_square==sq(m[2]) for x,_ in alltakers(a,c,sq(m[4]))) and tail(a,c,sq(m[4]),m[5])
    if M('After it, '+Pn(own)+' can take '+Pn(opp)+'(, and nothing can take back)?'): return at(a,c,m[1],m[2]) and at(a,o,m[3],m[4]) and fresh(m[4]) and any(x.from_square==sq(m[2]) for x,_ in alltakers(a,c,sq(m[4]))) and tail(a,c,sq(m[4]),m[5])
    if M('The '+P+' on '+Q+' now stands where '+Pn(opp)+' can win it'): return m[2]==T and at(a,c,m[1],m[2]) and at(a,o,m[3],m[4]) and any(x.from_square==sq(m[4]) for x,_ in alltakers(a,o,sq(m[2])))
    if M('It stopped guarding '+Pn(own)+', which can be taken now'): return at(a,c,m[1],m[2]) and lost(m[2]) and is_winnable(a,c,m[2]) and bool(b.attacks(k.from_square)&chess.BB_SQUARES[sq(m[2])]) and not sees(a,T,m[2])
    if M('After it, '+Pn(own)+' can be taken'): return at(a,c,m[1],m[2]) and lost(m[2]) and is_winnable(a,c,m[2])
    if M('It pushed a pawn in front of '+own+' own king: the squares around that king are weaker now'):
        K=a.king(c); return b.piece_type_at(k.from_square)==1 and chess.square_file(k.from_square)==chess.square_file(k.to_square) and chess.square_file(K) in (0,1,2,6,7) and chess.square_rank(K)==(0 if c else 7) and abs(chess.square_file(K)-chess.square_file(k.to_square))<=1
    if t=='It is now a passed pawn: no enemy pawn can stop it': return passed(a,k.to_square) and not passed(b,k.from_square)
    fl=lambda x,cs:[q for cc in cs for q in a.pieces(1,cc) if chess.square_file(q)=='abcdefgh'.index(x)]
    if M('There is no pawn of '+own+'s on the ([a-h])-file any more'): return not fl(m[1],[c]) and any(chess.square_file(q)=='abcdefgh'.index(m[1]) for q in b.pieces(1,c))
    if M('It opened the ([a-h])-file: no pawn stands on it any more'): return not fl(m[1],[c,o]) and any(chess.square_file(q)=='abcdefgh'.index(m[1]) for q in b.pieces(1,c))
    if M('It opened a line for '+Pn(own)): return at(a,c,m[1],m[2]) and m[2]!=T and len(a.attacks(sq(m[2])))-len(b.attacks(sq(m[2])))>=3 and k.from_square in a.attacks(sq(m[2]))
    if M(('You' if mine else 'They')+' cover (\\d+) of the squares around '+opp+' king now'):
        n=lambda x:sum(1 for q in chess.SquareSet(chess.BB_KING_ATTACKS[x.king(o)]) if x.is_attacked_by(c,q)); return n(a)==int(m[1]) and n(a)-n(b)>=2
    if M('It develops the '+P): return m[1] in ('knight','bishop') and b.piece_type_at(k.from_square)==TYPE[m[1]] and chess.square_rank(k.from_square)==(0 if c else 7)
    if t=='A quiet move that prepares the blow' or t=='A quiet move': return not a.is_check() and not b.is_capture(k)
    if M('One move, two targets: it hits (.+) at the same time'):
        L=re.findall('the '+P+' on '+Q,m[1]); return len(L)>=2 and all(at(a,o,x,y) and sees(a,T,y) and (x=='king' or is_winnable(a,o,y)) for x,y in L)
    return None
@rule('Their '+P+' went from '+Q+' to '+Q)
def f(R,m,ctx): return bool(R.prev) and R.prev[1].from_square==sq(m[2]) and R.prev[1].to_square==sq(m[3]) and at(R.prev[2],not R.me,m[1],m[3])
@rule('You are in check, so that comes first: every move has to answer it')
def f(R,m,ctx): return R.b0.is_check()
@rule('You can win something right now: their (.*)')
def f(R,m,ctx): L=re.findall(P+' on '+Q,m[1]); W=winnable(R.b0,not R.me); return 1<=len(L)<=4 and all(at(R.b0,not R.me,t,s) and sq(s) in W for t,s in L) and (len(L)==4 or len(W)==len(L))
@rule('No capture of yours wins something right now')
def f(R,m,ctx): return not winnable(R.b0,not R.me)
@rule('They attack something of yours that they can win: your (.*)')
def f(R,m,ctx): L=re.findall(P+' on '+Q,m[1]); W=winnable(R.b0,R.me); return 1<=len(L)<=4 and all(at(R.b0,R.me,t,s) and sq(s) in W for t,s in L)
@rule('Pieces without a guard: (?:theirs (.*?)|none of theirs), (?:yours (.*)|none of yours)')
def f(R,m,ctx):
    for c,x in ((not R.me,m[1]),(R.me,m[2])):
        L=re.findall(P+' on '+Q,x or ''); W=[s for s,q in R.b0.piece_map().items() if q.color==c and q.piece_type not in (1,6) and not R.b0.attackers(c,s)]
        if not all(at(R.b0,c,t,s) and sq(s) in W for t,s in L) or (len(L)<4 and len(L)!=len(W)): return False
    return True
@rule('Squares their king can go to: (\\d+); yours: (\\d+)')
def f(R,m,ctx):
    def room(c): b=turned(R.b0,c); return sum(1 for k in b.legal_moves if b.piece_type_at(k.from_square)==6 and not b.is_castling(k))
    return room(not R.me)==int(m[1]) and room(R.me)==int(m[2])
@rule('The pawn promotes with ('+S+')')
def f(R,m,ctx): return any(z[3]==m[1] and z[1].promotion and z[0].turn==R.me for z in R.best)
@rule('The line ends in mate|The line ends in checkmate')
def f(R,m,ctx): return bool(R.raw) and R.raw[-1][2].is_checkmate()
@rule('The line (wins|gives) (.*?)(?: for (.*?))?(: the point is the position, not the count)?')
def f(R,m,ctx):
    L,W=deal(R.raw,R.me,None); w,l=(m[2],m[3]) if m[1]=='wins' else (m[3],m[2]); v=lambda x:sum(V[q] for q in x)
    return lst(w or '')==W and lst(l or '')==L and ((v(W)>v(L)) if m[1]=='wins' else v(L)>v(W))
@rule('The whole line wins (\\d+) points of material')
def f(R,m,ctx): L,W=deal(R.raw,R.me,None); return sum(V[q] for q in W)-sum(V[q] for q in L)==int(m[1])
@rule('For example: '+LINE)
def f(R,m,ctx):
    g=[q for q in re.findall(S,re.sub(r'\\d+\\.(?:\\.\\.)?','',m[1]))]; return any([z[3] for z in L][:len(g)]==g for L in R.ex+[R.ref,R.best])
# --- the hint in three steps (LC194): the question that finds the move, the piece, the square
BZ=lambda R:R.best[0]
@rule('You are in check|Take that piece, put something in between, or move your king: which one is best\\?')
def f(R,m,ctx): return R.b0.is_check()
@rule('Their king has almost no squares left|Which check takes the last one\\?')
def f(R,m,ctx): return BZ(R)[2].is_checkmate()
@rule('Start with the checks|Which ones do you have, and where does their king go\\?')
def f(R,m,ctx): return BZ(R)[2].is_check()
@rule('Look at what you can take|After each one: what do they take back\\?')
def f(R,m,ctx): return R.b0.is_capture(BZ(R)[1])
@rule('A pawn that arrives is a new queen|Can one of yours arrive\\?')
def f(R,m,ctx): return bool(BZ(R)[1].promotion)
@rule('What did their last move attack\\?')
def f(R,m,ctx): return bool(winnable(R.b0,R.me))
@rule('One of your pieces is in danger')
def f(R,m,ctx): z=BZ(R); W=winnable(R.b0,R.me); X=winnable(z[2],R.me); return bool(W) and any((z[1].to_square if q==z[1].from_square else q) not in X for q in W)
@rule('No check and no capture|The answer is a quiet move|Which of your pieces can do more than it does now\\?')
def f(R,m,ctx): z=BZ(R); return not z[2].is_check() and not R.b0.is_capture(z[1])
@rule('Which move attacks something they cannot guard well\\?')
def f(R,m,ctx): z=BZ(R); return bool(winnable(z[2],not R.me)) or flip(z[2]).is_valid() and any((lambda n:(n.push(k),n.is_checkmate())[1])(flip(z[2]).copy(stack=False)) for k in list(flip(z[2]).legal_moves))
@rule('Look at your own king first|Is it safe where it stands\\?|It is a move with your king|Castle')
def f(R,m,ctx): return R.b0.is_castling(BZ(R)[1])
@rule('It is a move with your '+P+' on '+Q)
def f(R,m,ctx): return at(R.b0,R.me,m[1],m[2]) and BZ(R)[1].from_square==sq(m[2])
@rule('It goes to '+Q+'(, and it is mate|, with check)?')
def f(R,m,ctx): z=BZ(R); return z[1].to_square==sq(m[1]) and (z[2].is_checkmate() if m[2]==', and it is mate' else z[2].is_check() and not z[2].is_checkmate() if m[2] else not z[2].is_check())
def split(t): return [q.strip() for q in re.split(r'\.\s+|\.$',t) if q.strip()]
def check(R,q,ctx):
    q=re.sub(r'\b\d+\.(?:\.\.)?(?=[KQRBN][a-h1-8x]|O-O|[a-h][x1-8])','',q.rstrip('.')); hit=False
    for rx,f in RULES:
        m=rx.match(q)
        if not m: continue
        hit=True
        try:
            if f(R,m,ctx): return True
        except Exception as e: R.err=repr(e)
    return False if hit else None
def run(path,verbose=12):
    data=json.load(open(path)); n=bad=unk=0; B=collections.defaultdict(list); U=collections.Counter(); ex={}
    recs_bad=set()
    for i,x in enumerate(data):
        R=Rec(x)
        for fld in ('error','better','why','say','blind','state','S','P','bM','bS','bP','bC','sol','hint'):
            t=x['d'].get(fld)
            if not t: continue
            for q in ([y.rstrip('.') for y in re.split(r'(?<=[.?]) +',t) if y] if fld=='hint' else split(t)):
                n+=1; R.err=''; z,c=(R.prev,not R.me) if fld=='bM' else (R.best[0] if R.best else None,R.me); v=None
                if fld in('bM','sol') and z:
                    try: v=fact(R,q.rstrip('.'),z,c)
                    except Exception as e: R.err=repr(e); v=False
                    if v is not None: v=bool(v)
                if v is None: v=check(R,q,t)
                if v is True: continue
                recs_bad.add(i)
                if v is None: unk+=1; U[re.sub(S,'S',q)]+=1; ex.setdefault(re.sub(S,'S',q),(fld,q,x['p']['fen']))
                else: bad+=1; B[fld].append((q,x['p']['fen'],R.ps,[z[3] for z in R.ref][:8],[z[3] for z in R.best][:8],R.err))
    print('sentences',n,'false',bad,'not recognised',unk,'positions with a problem',len(recs_bad),'of',len(data))
    if verbose:
        for k,l in B.items():
            print('--',k,len(l)); 
            for z in l[:verbose]: print('   ',z)
        for k,c in U.most_common(verbose*2): print('  ?',c,ex[k])
    return n,bad,unk
HERE=os.path.dirname(os.path.abspath(__file__))
def planted(data,n=160):
    """the checker itself: a wrong square or a wrong piece in a true sentence has to be caught"""
    rnd=random.Random(5); caught=tried=0
    for x in rnd.sample(data,min(n,len(data))):
        R=Rec(x); t=split(x['d']['what'])[0]; sqs=re.findall(r'(?<= on )[a-h][1-8]',t)
        if sqs: a=sqs[0]; b='abcdefgh'[('abcdefgh'.index(a[0])+3)%8]+str((int(a[1])+3)%8+1); w=t.replace(' on '+a,' on '+b,1)
        else:
            m=re.search(r'(queen|rook|bishop|knight)',t)
            if not m: continue
            w=t.replace(m[1],{'queen':'rook','rook':'queen','bishop':'knight','knight':'bishop'}[m[1]],1)
        tried+=1; R.err=''; caught+=check(R,w,x['d']['what']) is not True
    return caught,tried
def planted_facts():
    """the sentence that was wrong until 27 Dec 2026, and others like it: after 1.e4 e5 2.Bc4 Nc6 3.Qh5 the bishop looked at f7 all along"""
    x={'p':{'fen':'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3','side':'b','played':'a7a6','best':'g7g6','line':['g7g6'],'reply':['h5f7'],'prev_fen':'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 2 3','prev':'d1h5','eval_before':20,'eval_after':9000},'d':{}}
    R=Rec(x); f=lambda t:fact(R,t,R.prev,not R.me)
    good=['It joins the attack on your pawn on f7: their bishop on c4 can take it now, and nothing can take back']
    bad=['It opened a line: their bishop on c4 now attacks your pawn on f7, and nothing can take back','It attacks your pawn on f7 with a piece worth less','It attacks your pawn on e5 with a piece worth less','It opened a line for their bishop on f1','They cover 7 of the squares around your king now','It took a guard away: their bishop on c4 can take your pawn on f7 now','It gives check: the king has to be dealt with first','It develops the queen','It joins the attack on your pawn on d7: their bishop on c4 can take it now']
    return sum(f(t) is True for t in good)+sum(f(t) is not True for t in bad),len(good)+len(bad)
if __name__=='__main__':
    src=sys.argv[2] if len(sys.argv)>2 and sys.argv[1]=='--all' else os.path.join(HERE,'fixtures/coach/mistakes.json')
    out=tempfile.mktemp(suffix='.json'); subprocess.run(['node',os.path.join(HERE,'coach_truth_run.js'),src,out],check=True)
    data=json.load(open(out)); os.unlink(out); none=[x['i'] for x in data if not x['d']]; data=[x for x in data if x['d']]
    json.dump(data,open(out,'w')); n,bad,unk=run(out); os.unlink(out)
    causes=sorted({x['d']['id'] for x in data}); c,t=planted(data); c2,t2=planted_facts(); c+=c2; t+=t2
    print('causes',len(causes),', '.join(causes)); print('no explanation for',len(none),'of',len(data)+len(none)); print('planted mistakes caught',c,'of',t)
    ok=not bad and not unk and not none and len(causes)>=20 and c==t
    print('RESULT','ok' if ok else 'FAILED'); sys.exit(0 if ok else 1)
