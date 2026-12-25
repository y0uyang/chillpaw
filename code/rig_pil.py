#!/usr/bin/env python3
"""rig_pil.py v3 — PIL mirror of the capsule rig, SUBJECT = dog (limb-clear animal).
Dog geometry: long 2-segment legs (thigh+shin IK), protruding snout + nose dot, floppy ear
capsules, upward wagging tail (phase-driven), yuzu hat kept as project motif.
Two-pass capsule outline/fill = SDF-fusion look approx (see rig.js for the web twin)."""
import math
from PIL import Image, ImageDraw

S = dict(body=(224, 176, 112), leg=(154, 106, 68), ear=(154, 106, 56), snout=(238, 208, 160),
         muzzle=(154, 106, 68), outline=(94, 58, 32), blush=(232, 150, 132), eye=(43, 30, 22),
         nose=(43, 30, 22), yuzu=(242, 201, 76), yuzuLine=(217, 166, 46), leaf=(123, 160, 91))
OUT = 3.0

def sub(a, b): return (a[0] - b[0], a[1] - b[1])
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def mul(a, s): return (a[0] * s, a[1] * s)
def length(a): return math.hypot(*a)
def norm(a):
    l = length(a) or 1
    return (a[0] / l, a[1] / l)
def clamp(v, a, b): return max(a, min(b, v))
def lerp(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def shade(c, d): return tuple(clamp(v + d, 0, 255) for v in c)

def ik(root, foot, l1, l2, bend):
    d = clamp(length(sub(foot, root)), abs(l1 - l2) + 0.01, l1 + l2 - 0.01)
    dr = norm(sub(foot, root))
    a = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    perp = (-dr[1] * bend, dr[0] * bend)
    return add(add(root, mul(dr, a)), mul(perp, h))

def foot_path(p, stride, lift):
    p = p % 1.0
    if p < 0.55:
        t = p / 0.55
        return (stride / 2 - stride * t, 0)
    t = (p - 0.55) / 0.45
    return (-stride / 2 + stride * t, lift * math.sin(math.pi * t))

def pose_walk(t, strike=0.0):
    parts, face = [], dict(eye='open', blush=True)
    stride, lift, freq = 14, 5, 2.2
    ph = t * freq
    bob = math.sin(ph * 4 * math.pi) * 1.7
    bodyY = 24 + bob - strike * 2
    hips = [(-8, bodyY - 8), (2, bodyY - 9), (9, bodyY - 8), (19, bodyY - 9)]
    offs = [0, 0.5, 0.5, 0]
    if strike > 0:
        offs = [0, 0, 0, 0]   # tap：四腿扎稳，只抬一爪
    legs = []
    for i in range(4):
        if strike > 0:
            rest = (hips[i][0], 0.0)
        else:
            fx, fy = foot_path(ph + offs[i], stride, lift)
            rest = (hips[i][0] + fx, fy)
        if i == 0 and strike > 0:
            q = min(1.0, strike * 1.6)   # 抬爪→地面拍击，带弧线
            foot = (rest[0] + (-20 - rest[0]) * q,
                    rest[1] + (3 - rest[1]) * q + math.sin(math.pi * q) * 3)
        else:
            foot = rest
        knee = ik(hips[i], foot, 11, 11, -1 if i < 2 else 1)
        legs.append((hips[i], knee, foot, i))
    for i in (1, 3, 0, 2):
        h, k, f, idx = legs[i]
        far = idx in (1, 3)
        c = shade(S['body'], -18) if far else S['body']
        ra, rb = (5.2, 4.6) if far else (6.0, 5.4)
        parts.append(dict(a=h, b=k, ra=ra, rb=rb - 0.4, c=c))
        parts.append(dict(a=k, b=f, ra=rb - 0.4, rb=rb - 0.6, c=c))
    parts.append(dict(a=(-4, bodyY), b=(8, bodyY), ra=12.5, rb=12, c=S['body']))
    wag = math.sin(ph * math.pi * 3) * 7
    parts.append(dict(a=(12, bodyY + 4), b=(26, bodyY + 16 + wag), ra=3.6, rb=2.2, c=S['body']))
    headC = (-16 - strike * 3, bodyY + 2 - strike * 1.5); headR = 17
    parts.append(dict(a=(-8, bodyY + 5), b=headC, ra=9.5, rb=9.5, c=S['body']))
    parts.append(dict(a=headC, b=headC, ra=headR, rb=headR, c=S['body']))
    parts.append(dict(a=add(headC, (-10, -1)), b=add(headC, (-22, -2)), ra=7.0, rb=5.6, c=S['snout']))
    parts.append(dict(a=add(headC, (3, 15)), b=add(headC, (14, -10)), ra=6.6, rb=5.0, c=S['ear']))   # 垂耳
    face.update(eyeAt=add(headC, (-9, 7)), blushAt=add(headC, (-5, -3)),
                noseAt=add(headC, (-22, -2)), snoutAt=add(headC, (-11, 1)), eye2At=add(headC, (-14, 6)),
                yuzuAt=add(headC, (1 + strike * 2, 12 + math.sin(ph * 4 * math.pi) * 1.2)))
    return dict(parts=parts, face=face)

def pose_sleep(t):
    parts, face = [], dict(eye='closed', blush=True)
    br = math.sin(t * 1.4) * 0.8
    bodyY = 20 + br
    parts.append(dict(a=(-12, bodyY - 6), b=(12, bodyY - 6), ra=4.2, rb=4.2, c=shade(S['body'], -16)))
    parts.append(dict(a=(-11, bodyY), b=(10, bodyY), ra=13.5, rb=13, c=S['body']))
    parts.append(dict(a=(13, bodyY - 4), b=(-4, bodyY - 11), ra=3.4, rb=2.8, c=S['body']))  # 尾绕身前
    parts.append(dict(a=(-6, bodyY - 15), b=(8, bodyY - 15), ra=3.8, rb=3.8, c=S['body']))
    headC = (-13, bodyY + 8)
    parts.append(dict(a=(-8, bodyY + 3), b=headC, ra=8, rb=8, c=S['body']))
    parts.append(dict(a=headC, b=headC, ra=15, rb=15, c=S['body']))
    parts.append(dict(a=add(headC, (-9, -1)), b=add(headC, (-17, -3)), ra=5.6, rb=4.6, c=S['snout']))
    parts.append(dict(a=add(headC, (5, 9)), b=add(headC, (9, -2)), ra=4.2, rb=3.4, c=S['ear']))
    face.update(eyeAt=add(headC, (-8, 5)), blushAt=add(headC, (-4, 0)),
                noseAt=add(headC, (-17, -3)), snoutAt=add(headC, (-10, 1)),
                yuzuAt=add(headC, (1, 12)))
    return dict(parts=parts, face=face)

def pose(state, t):
    if state in ('walk', 'wake'):
        return pose_walk(t)
    if state == 'sleep':
        return pose_sleep(t)
    if state == 'tap':
        return pose_walk(0.15, strike=clamp(t, 0, 1))
    return pose_walk(t)

def render(W, H, st):
    sc = min(W, H) / 150
    ox, oy = W / 2, H * 0.72
    X = lambda p: ox + p[0] * sc
    Y = lambda p: oy - p[1] * sc
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    def capsule(a, b, r, col):
        ax, ay, bx, by = X(a), Y(a), X(b), Y(b)
        rr = r * sc
        d.line([ax, ay, bx, by], fill=col, width=int(round(2 * rr)))
        d.ellipse([ax - rr, ay - rr, ax + rr, ay + rr], fill=col)
        d.ellipse([bx - rr, by - rr, bx + rr, by + rr], fill=col)
    for q in st['parts']:
        capsule(q['a'], q['b'], max(q['ra'], q['rb']) + OUT, S['outline'])
    if 'yuzuAt' in st['face']:
        y = st['face']['yuzuAt']
        d.ellipse([X(y) - 8.4 * sc, Y(y) - 8.4 * sc, X(y) + 8.4 * sc, Y(y) + 8.4 * sc], fill=S['outline'])
    for q in st['parts']:
        capsule(q['a'], q['b'], max(q['ra'], q['rb']), q['c'])
    f = st['face']
    if 'yuzuAt' in f:
        y = f['yuzuAt']
        d.ellipse([X(y) - 7.2 * sc, Y(y) - 7.2 * sc, X(y) + 7.2 * sc, Y(y) + 7.2 * sc], fill=S['yuzu'])
        for a in (-0.7, 0, 0.7):
            d.line([X(y), Y(y), X(y) + math.cos(a) * 6.8 * sc, Y(y) - math.sin(a) * 6.8 * sc],
                   fill=S['yuzuLine'], width=max(1, int(0.8 * sc)))
        for s in (-1, 1):
            cx, cy = X(y) + s * 6 * sc, Y(y) - 6.5 * sc
            pts = []
            for i in range(24):
                th = i / 24 * 2 * math.pi
                ex, ey = 4.2 * math.cos(th), 2.1 * math.sin(th)
                rot = s * 0.7
                pts.append((cx + ex * math.cos(rot) - ey * math.sin(rot), cy + ex * math.sin(rot) + ey * math.cos(rot)))
            d.polygon(pts, fill=S['leaf'])
    if f.get('eye2At') and f.get('eye') == 'open':
        e2 = f['eye2At']
        d.ellipse([X(e2) - 3.2 * sc, Y(e2) - 3.2 * sc, X(e2) + 3.2 * sc, Y(e2) + 3.2 * sc], fill=S['eye'])
    if f.get('snoutAt'):
        m = f['snoutAt']
        d.ellipse([X(m) - 9.5 * sc, Y(m) - 7.5 * sc, X(m) + 9.5 * sc, Y(m) + 7.5 * sc], fill=S['snout'])
    if 'eyeAt' in f:
        e = f['eyeAt']
        if f['eye'] == 'open':
            d.ellipse([X(e) - 1.8 * sc, Y(e) - 1.8 * sc, X(e) + 1.8 * sc, Y(e) + 1.8 * sc], fill=S['eye'])
        else:
            d.line([X(e) - 2.2 * sc, Y(e), X(e) + 2.2 * sc, Y(e)], fill=S['eye'], width=max(1, int(1.5 * sc)))
    if 'noseAt' in f:
        n = f['noseAt']
        d.ellipse([X(n) - 2.2 * sc, Y(n) - 2.0 * sc, X(n) + 2.2 * sc, Y(n) + 2.0 * sc], fill=S['nose'])
    if f.get('blush'):
        b = f['blushAt']
        d.ellipse([X(b) - 2.4 * sc, Y(b) - 2.4 * sc, X(b) + 2.4 * sc, Y(b) + 2.4 * sc], fill=S['blush'])
    return im

if __name__ == '__main__':
    import sys
    state, t = sys.argv[1], float(sys.argv[2])
    out = sys.argv[3] if len(sys.argv) > 3 else 'rig_out.png'
    render(256, 256, pose(state, t)).save(out)
    print('ok', out)