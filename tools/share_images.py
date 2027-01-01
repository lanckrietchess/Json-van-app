#!/usr/bin/env python3
"""9.125.0: the pictures that Instagram, WhatsApp, Discord and Google show with a link (og:image), 1200 x 630.

Before, a link to the app had no picture, no title and no text at all, and the other pages showed the app icon.
The board is the example of the landing page (tools/landing_example.mjs), the photo is Kyenzo's own (assets/images/coach).

    pip install playwright pillow && playwright install chromium
    python3 tools/share_images.py            writes assets/og/<name>.jpg

Instagram keeps a preview for a while: after a change give the address a new ?v= in the pages.
"""
import base64, io, os, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "og")


def b64(path):
    with open(os.path.join(ROOT, path), "rb") as f:
        return base64.b64encode(f.read()).decode()


page = open(os.path.join(ROOT, "index.html"), encoding="utf8").read()
example = page[page.index("<!--@@example"):page.index("<!--@@end example-->")]
defs = re.search(r"<defs>.*?</defs>", example, re.S).group(0)
board = re.search(r'<div class="ex-b".*?</div>', example, re.S).group(0)
both = board.replace(' style="display:none"', "")                       # the red and the green arrow together
quiet = re.sub(r"<g data-ex-ar.*?</g>", "", board, flags=re.S)          # no arrows

START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR"


def from_fen(fen, flip=False):
    """the same board markup with another position (flip = from Black's side)"""
    head, tail = quiet.split("</svg>", 1)[0] + "</svg>", '<svg class="ex-s ex-a" viewBox="0 0 8 8"></svg></div>'
    out = head
    for r, row in enumerate(fen.split(" ")[0].split("/")):
        f = 0
        for c in row:
            if c.isdigit():
                f += int(c)
                continue
            k = ("w" if c.isupper() else "b") + c.upper()
            x, y = (7 - f, 7 - r) if flip else (f, r)
            out += '<i class="ex-p" style="left:%s%%;top:%s%%"><svg viewBox="0 0 45 45"><use href="#ex-%s"/></svg></i>' % (x * 12.5, y * 12.5, k)
            f += 1
    return out + tail


def all_pieces():
    """the symbols of every piece (the example has no white pawn on every file, but it may miss a kind)"""
    app = open(os.path.join(ROOT, "app.html"), encoding="utf8").read()
    src = app[app.index("const PIECE_SVG={"):]
    src = src[:src.index("};")]
    s = ""
    for k, v in re.findall(r"(w[KQRBNP]|b[KQRBNP]):'(<svg.*?</svg>)'", src):
        s += '<symbol id="ex-%s" viewBox="0 0 45 45">%s</symbol>' % (k, re.sub(r"^<svg[^>]*>|</svg>$", "", v))
    return "<defs>" + s + "</defs>"


_g = open(os.path.join(ROOT, "g.html"), encoding="utf8").read()         # LC171: the wrapped box of the gift page
box = '<div style="width:470px;margin:0 auto">' + re.sub(r'<circle id="glow".*?/>', "", re.search(r"<svg viewBox=\"0 0 260 250\".*?</svg>", _g, re.S).group(0)).replace("<svg ", '<svg style="display:block;width:100%;height:auto;overflow:visible" ', 1) + "</div>"

# 9.138.0 (LC200): the Elo race: four ratings that climb, one of them the most
race = ('<svg viewBox="0 0 500 500" style="display:block;width:500px;height:500px;border-radius:18px;background:#0b1220;box-shadow:0 30px 80px rgba(0,0,0,.6);outline:6px solid rgba(251,191,36,.45)">'
        + "".join('<path d="M40 %d H460" stroke="#1e293b" stroke-width="3"/>' % y for y in (110, 200, 290, 380))
        + '<path d="M40 420 L110 405 L170 412 L240 385 L310 392 L380 366 L455 352" fill="none" stroke="#475569" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'
        + '<path d="M40 398 L110 408 L180 372 L250 380 L320 338 L390 330 L455 296" fill="none" stroke="#64748b" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>'
        + '<path d="M40 412 L105 390 L170 398 L235 330 L300 336 L365 240 L420 170" fill="none" stroke="#fbbf24" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/><circle cx="420" cy="170" r="17" fill="#fbbf24"/>'
        + '<g transform="translate(367,38)" fill="#fbbf24"><path d="M22 0h62v36c0 19-13 33-31 33S22 55 22 36z"/><path d="M22 9H4c0 24 7 36 23 38M84 9h18c0 24-7 36-23 38" fill="none" stroke="#fbbf24" stroke-width="8"/><path d="M47 66h12v18H47zM33 84h40v11H33z"/></g></svg>')
CARDS = {
    "gift": dict(k="Pro as a gift", t="For the chess player in your life.", s="You pay once and get a card with a secret link. Their time only starts when they unwrap it.", b=box, gold=1),
    "g": dict(k="Lanckriet Chess", t="There is a gift for you.", s="Tap to unwrap it.", b=box, gold=1),
    "review": dict(k="Free game review", t="The move that lost your last game, explained.", s="Type your Chess.com or Lichess name. My coach shows you what went wrong and how to see it next time.", b=both),
    "newyear": dict(k="New Year sale · until 10 January", t="Full Pro: first month €9.99", s="Then €39 a month until you cancel. Not happy in 14 days? All your money back.", b=both, gold=1),
    "lifetime": dict(k="Lanckriet Chess Pro", t="All of Pro. You pay once.", s="Every course, every level, and a training schedule made from your own games. Not happy in 14 days? All your money back.", b=both, gold=1),
    "for": dict(k="Somebody asked you something", t="Would you give me this?", s="I want to get good at chess, and this is the training I would love to have.", b=box, gold=1),
    "puzzle": dict(k="A puzzle from a real game", t="I missed this move. Do you see it?", s="Find it on the board. Ten seconds, or ten minutes.", b=quiet),
    "race": dict(k="The Elo race", t="Who gains the most Elo wins free Pro.", s="Join with your Chess.com or Lichess name and play your rated games. Free, and there is always a next race.", b=race, gold=1),
    "pro": dict(k="Lanckriet Chess Pro", t="Start with one month.", s="Every course, every level, and coaching on the games you play. Not happy in 14 days? All your money back.", b=both, gold=1),
    "kids": dict(k="Lanckriet Chess Kids", t="Screen time that teaches them to think.", s="The rules, the basics, puzzles and a friendly bot. You see how it goes.", b=from_fen("8/8/2k5/8/3Q4/8/4K3/8")),
    "seniors": dict(k="Calm mode", t="Chess for later life.", s="Big pieces, slow steps, and a movement break between games.", b=from_fen(START)),
    "clubs": dict(k="For clubs and coaches", t="Every student trains on their own mistakes.", s="The thinking system, the courses and a review of every game. One link per club.", b=both),
    "compare": dict(k="Next to Chess.com", t="Which one do you need?", s="Play there. Find out here why you lose. Also: when you should not pay me.", b=both),
    "creators": dict(k="For coaches and creators", t="Film one chess lesson. Post it everywhere.", s="Instagram, YouTube and TikTok, now or at the time you choose. Your players wait in one inbox.", b=both),
}

# LC187: the free lessons Kyenzo sends in a chat. The picture is the first position, the title is its question
_l = dict(k="Free lesson · 5 minutes")
CARDS.update({
    "learn": dict(k="Free lessons", t="What holds you back the most?", s="Six short lessons. Pick one, and solve something you could not solve five minutes ago.", b=from_fen("3r1r2/2q2n1k/p2Np1pp/1p1b4/6Q1/P1P3RP/1P3PPB/6K1")),
    "learn-start": dict(k="One question", t="How is your chess going, from\u00a01\u00a0to\u00a010?", s="Tell me what holds you back. Five minutes later you can do something you could not do before. Free.", b=both),
    "learn-think": dict(_l, t="Black just took your rook. What do you play?", s="Learn the four questions I ask on every move, then solve three positions alone.", b=from_fen("3r1r2/2q2n1k/p2Np1pp/1p1b4/6Q1/P1P3RP/1P3PPB/6K1")),
    "learn-openings": dict(_l, t="One picture, three openings.", s="Build my opening from memory: once with White, once with Black.", b=from_fen("r1bq1rk1/pp3ppp/2nbpn2/2pp4/3P4/2PBPN2/PP1N1PPP/R1BQ1RK1")),
    "learn-plans": dict(_l, t="No checks, no captures. What now?", s="Two questions that give you a plan in every quiet position.", b=from_fen("r1bq1rk1/pp3ppp/2n1pn2/2bp4/8/2PBPN2/PP1N1PPP/R1BQ1RK1")),
    "learn-endgames": dict(k="Free lesson · 6 minutes", t="You’re Black. Do you take the pawn?", s="Three pictures that win endgames without counting.", b=from_fen("8/8/k3p3/8/1K3p2/4P3/8/8", True)),
    "learn-review": dict(_l, t="I was winning. One move later it was over.", s="Review a lost game with three questions, then do it with your own.", b=from_fen("r2q1rk1/pp1nbppp/5n2/3pp1N1/7Q/8/PPPP1PPP/RNB1K2R", True)),
    "learn-time": dict(_l, t="No time to train? Start here.", s="One mistake, one opening, one endgame. That is a whole training.", b=from_fen("r6k/3BrQpp/p2p4/1pp3q1/3bP3/7P/PP4P1/R4R1K")),
})

CSS = """*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;background:radial-gradient(900px 600px at 78% 0,rgba(56,189,248,.28),transparent 62%),radial-gradient(700px 500px at 0 100%,rgba(251,191,36,.16),transparent 60%),#0f172a;color:#f8fafc;font-family:Inter,system-ui,sans-serif;display:grid;grid-template-columns:1fr 500px;gap:44px;padding:56px 60px;align-items:center;overflow:hidden}
.k{color:#fbbf24;font-weight:800;font-size:25px;letter-spacing:.02em;margin:0 0 16px}h1{margin:0 0 20px;font-size:62px;line-height:1.06;letter-spacing:-.025em;font-weight:800}p.s{margin:0 0 34px;color:#cbd5e1;font-size:27px;line-height:1.38}
.who{display:flex;align-items:center;gap:18px;font-size:25px}.who img{width:84px;height:84px;border-radius:50%;border:3px solid #38bdf8;object-fit:cover}.who b{display:block;font-size:27px}.who span{color:#94a3b8}
.ex-b{position:relative;width:500px;height:500px;border-radius:18px;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.6);outline:6px solid rgba(56,189,248,.35)}.ex-s{position:absolute;inset:0;width:100%;height:100%}.ex-p{position:absolute;width:12.5%;height:12.5%}.ex-p svg{width:100%;height:100%;display:block}"""


def main():
    os.makedirs(OUT, exist_ok=True)
    face = "data:image/png;base64," + b64("assets/images/coach/happy/happy_1.png")
    only = sys.argv[1:]                                                 # python3 tools/share_images.py pro = just that one
    with sync_playwright() as p:
        br = p.chromium.launch()
        pg = br.new_page(viewport={"width": 1200, "height": 630})
        for name, c in CARDS.items():
            if only and name not in only:
                continue
            pg.set_content('<!doctype html><meta charset="utf-8"><style>%s</style><svg width="0" height="0" style="position:absolute">%s</svg><div><p class="k">%s</p><h1>%s</h1><p class="s">%s</p>'
                           '<div class="who"><img src="%s" alt=""><div><b>Kyenzo · Lanckriet Chess</b><span>Chess coach, from 304 to 2105 Elo</span></div></div></div>%s'
                           % (CSS, all_pieces(), c["k"], c["t"], c["s"], face, c["b"]))
            pg.wait_for_timeout(250)
            im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB")
            f = os.path.join(OUT, name + ".jpg")
            im.save(f, quality=84, optimize=True, progressive=True)
            print(name, im.size, os.path.getsize(f) // 1024, "KB")
        br.close()


if __name__ == "__main__":
    sys.exit(main())
