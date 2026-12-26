#!/usr/bin/env python3
"""The Maia networks (https://github.com/CSSLab/maia-chess, GPL-3.0) as small files for the browser (9.138.0, LC201): maia/m1100.bin ... m1900.bin, read by maia/worker.js.
A network is 64 filters x 6 blocks with squeeze-and-excitation and a convolution policy head; the value head is left out. Batch normalisation is folded into the weights, and every
weight is one byte with one scale per output channel: the first choice stays the same in 97 of 100 positions.
Run: python3 tools/maia_convert.py <folder with maia-1100.pb.gz ... maia-1900.pb.gz>"""
import gzip, os, struct, sys
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def fields(b):
    i = 0
    def num():
        nonlocal i
        v = s = 0
        while True:
            c = b[i]; i += 1; v |= (c & 127) << s; s += 7
            if c < 128: return v
    while i < len(b):
        k = num(); w = k & 7
        if w == 0: v = num()
        elif w == 2: n = num(); v = b[i:i + n]; i += n
        else: n = 4 if w == 5 else 8; v = b[i:i + n]; i += n
        yield k >> 3, v
def layer(b):
    d = dict(fields(b)); lo, hi = struct.unpack('<f', d[1])[0], struct.unpack('<f', d[2])[0]
    return lo + np.frombuffer(d[3], dtype='<u2').astype(np.float64) / 65535 * (hi - lo)
def conv(b, inp, out):
    d = {f: layer(v) for f, v in fields(b)}; w = d[1].reshape(out, inp * 9); bias = d.get(2, np.zeros(out))
    if 3 in d: s = d.get(5, np.ones(out)) / np.sqrt(d[4] + 1e-5); w = w * s[:, None]; bias = d.get(6, np.zeros(out)) - d[3] * s
    return w, bias
def layers(path):
    W = [v for f, v in fields(gzip.open(path).read()) if f == 10][0]; L = list(fields(W)); one = lambda k: [v for f, v in L if f == k]; out = [conv(one(1)[0], 112, 64)]
    for r in one(2):
        d = dict(fields(r)); se = {f: layer(v) for f, v in fields(d[3])}
        out += [conv(d[1], 64, 64), conv(d[2], 64, 64), (se[1].reshape(8, 64), se[2]), (se[3].reshape(128, 8), se[4])]
    return out + [conv(one(11)[0], 64, 64), conv(one(3)[0], 64, 80)]
def pack(L):
    """'LCM1', then all scales and biases (float32), then all weights (int8), layer by layer"""
    F, B = [], []
    for w, b in L:
        m = np.abs(w).max(1); m[m == 0] = 1; F += [m / 127, b]; B.append(np.round(w / m[:, None] * 127).astype(np.int8))
    return b'LCM1' + np.concatenate([x.ravel() for x in F]).astype('<f4').tobytes() + b''.join(x.tobytes() for x in B)
if __name__ == '__main__':
    for r in (1100, 1300, 1500, 1700, 1900):
        d = pack(layers(os.path.join(sys.argv[1], 'maia-%d.pb.gz' % r))); open(os.path.join(ROOT, 'maia', 'm%d.bin' % r), 'wb').write(d); print(r, len(d))
