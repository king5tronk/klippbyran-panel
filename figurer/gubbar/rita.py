"""Ritar agenternas gubbar, pixel för pixel, på ett rutnät av 32 x 32. Kör: python rita.py
Varje gubbe blir två filer: <namn>.png som står stilla och <namn>-jobbar.png som rör sig (två rutor)."""
from pathlib import Path
from PIL import Image

N, HAR = 32, Path(__file__).parent
KANT = (24, 18, 32)
HUD = {"ljus": (246, 200, 160), "mellan": (214, 154, 108), "mork": (146, 92, 62), "rosa": (250, 208, 184)}
VIT, SVART, ROD, GUL = (240, 240, 236), (44, 40, 56), (214, 52, 64), (250, 196, 62)


def ton(f, k):
    return tuple(max(0, min(255, round(c * k))) for c in f)


class Duk:
    def __init__(self):
        self.p = {}

    def r(self, x, y, b, h, f, skugga=True):
        """Ruta med mörkare högerkant och nederkant och ljus överkant."""
        for j in range(h):
            for i in range(b):
                k = 1.0
                if skugga and b > 2 and i == b - 1 or skugga and h > 3 and j == h - 1:
                    k = .78
                elif skugga and h > 3 and j == 0 and b > 2:
                    k = 1.12
                self.p[x + i, y + j] = ton(f, k)

    def s(self, f, *punkter):
        for x, y in punkter:
            self.p[x, y] = f

    def bort(self, *punkter):
        for q in punkter:
            self.p.pop(q, None)

    def bild(self):
        im = Image.new("RGBA", (N, N))
        for (x, y) in self.p:                                    # kontur runt allt som är ritat
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = x + dx, y + dy
                if q not in self.p and 0 <= q[0] < N and 0 <= q[1] < N:
                    im.putpixel(q, KANT + (255,))
        for (x, y), f in self.p.items():
            if 0 <= x < N and 0 <= y < N:
                im.putpixel((x, y), f + (255,))
        return im.resize((N * 4, N * 4), Image.NEAREST)


def kropp(d, u, hud, troja, byxor, skor=SVART, arm=None):
    """u är 0 i vila och 1 i den andra rutan: huvudet sjunker en pixel och höger arm lyfts."""
    h, arm = HUD[hud], arm or troja
    d.r(12, 25, 3, 3, byxor); d.r(17, 25, 3, 3, byxor)
    d.r(11, 28, 4, 1, skor, False); d.r(17, 28, 4, 1, skor, False)
    d.r(11, 17, 10, 8, troja)
    d.r(8, 18, 3, 4, arm); d.r(8, 22, 3, 2, h, False)
    if u:
        d.r(21, 15, 3, 4, arm); d.r(21, 13, 3, 2, h, False)
    else:
        d.r(21, 18, 3, 4, arm); d.r(21, 22, 3, 2, h, False)
    d.r(10, 6 + u, 12, 11, h)
    d.bort((10, 6 + u), (21, 6 + u), (10, 16 + u), (21, 16 + u))
    d.s(ton(h, .88), (9, 11 + u), (9, 12 + u), (22, 11 + u), (22, 12 + u))
    for x in (13, 18):
        d.s(VIT, (x, 10 + u), (x + 1, 10 + u), (x, 11 + u), (x + 1, 11 + u), (x, 12 + u), (x + 1, 12 + u)); d.s(KANT, (x + 1, 11 + u), (x + 1, 12 + u))
    d.s(ton(h, .8), (16, 12 + u), (16, 13 + u))
    d.s((236, 140, 128), (11, 13 + u), (12, 13 + u), (20, 13 + u), (21, 13 + u))


def mun(d, u, *px, f=(120, 44, 52)):
    d.s(f, *[(x, y + u) for x, y in px])


def orkestrator(d, u):
    kropp(d, u, "ljus", (52, 74, 140), (40, 46, 84))
    d.r(14, 17, 4, 5, VIT, False); d.s(ROD, (14, 17 + u), (15, 18), (16, 18), (17, 17 + u)); d.s(GUL, (15, 23), (15, 21))
    g = (206, 210, 222); d.r(10, 4 + u, 12, 3, g); d.r(9, 6 + u, 2, 5, g); d.r(21, 6 + u, 2, 5, g); d.s(g, (11, 3 + u), (13, 3 + u), (16, 3 + u), (19, 3 + u))
    d.s(ton(g, .8), (13, 14 + u), (14, 14 + u), (17, 14 + u), (18, 14 + u)); mun(d, u, (15, 15), (16, 15))
    if u:
        d.s(VIT, *[(24 + i, 12 - i) for i in range(6)])
    else:
        d.s(VIT, *[(24 + i, 22 - i // 2) for i in range(6)])


def spanare(d, u):
    rock = (196, 148, 86); kropp(d, u, "mellan", rock, (92, 70, 56))
    d.r(11, 23, 10, 3, rock); d.s(ton(rock, .6), *[(16, y) for y in range(18, 26)], (13, 18), (14, 19), (19, 18), (18, 19)); d.r(11, 21, 10, 1, (110, 74, 44), False); d.s(GUL, (16, 21))
    hatt = (150, 104, 62); d.r(11, 2 + u, 10, 4, hatt); d.r(11, 5 + u, 10, 1, ROD, False); d.r(8, 6 + u, 16, 2, hatt)
    mun(d, u, (15, 15), (16, 15), (17, 14))
    y = 6 if u else 15
    d.r(22, y + 6, 2, 3, (120, 80, 50), False)
    d.r(22, y, 6, 6, (150, 220, 240), False); d.bort((22, y), (27, y), (22, y + 5), (27, y + 5)); d.s(GUL, *[(x, y) for x in range(23, 27)], *[(x, y + 5) for x in range(23, 27)], *[(22, y + j) for j in range(1, 5)], *[(27, y + j) for j in range(1, 5)]); d.s(VIT, (24, y + 1), (23, y + 2))


def manus(d, u):
    kropp(d, u, "ljus", (72, 158, 104), (70, 82, 128))
    d.s(ton((72, 158, 104), .7), *[(x, y) for y in (19, 22) for x in range(12, 20, 2)])
    h = (178, 84, 44); d.r(10, 3 + u, 12, 4, h); d.r(9, 5 + u, 2, 6, h); d.r(21, 5 + u, 2, 4, h); d.s(h, (11, 2 + u), (14, 2 + u), (15, 2 + u), (18, 2 + u), (12, 7 + u), (13, 7 + u), (17, 7 + u))
    b = (60, 48, 80)
    for x in (12, 17):
        d.s(b, *[(x + i, 9 + u) for i in range(4)], *[(x + i, 13 + u) for i in range(4)], (x, 10 + u), (x, 11 + u), (x, 12 + u), (x + 3, 10 + u), (x + 3, 11 + u), (x + 3, 12 + u))
    mun(d, u, (15, 15), (16, 15))
    d.r(3, 17, 6, 8, (250, 240, 214)); d.s((130, 120, 140), *[(x, y) for y in (19, 21, 23) for x in range(4, 8 if y < 23 else 6)])
    y = 13 if u else 22
    d.s((120, 190, 246), *[(24 + i // 2, y - i) for i in range(1, 9)], *[(25 + i // 2, y - i) for i in range(3, 9)]); d.s(VIT, (24, y), (28, y - 8))


def bild(d, u):
    kropp(d, u, "mork", VIT, (66, 104, 170))
    for y in (18, 20, 22):
        d.r(11, y, 10, 1, (62, 120, 206), False); d.r(8, min(y, 20), 3, 1, (62, 120, 206), False)
    h = (52, 34, 38); d.r(10, 6 + u, 12, 2, h); d.r(9, 7 + u, 2, 7, h); d.r(21, 7 + u, 2, 7, h)
    d.r(9, 3 + u, 13, 3, ROD); d.r(8, 5 + u, 12, 2, ROD, False); d.s(ROD, (15, 2 + u))
    mun(d, u, (14, 14), (15, 15), (16, 15), (17, 14))
    d.r(3, 19, 7, 6, (206, 156, 100)); d.bort((3, 19), (9, 24), (3, 24)); d.s(ROD, (5, 20)); d.s(GUL, (7, 20)); d.s((70, 170, 230), (4, 22)); d.s((90, 200, 110), (6, 23))
    y = 12 if u else 21
    d.s((170, 110, 60), *[(24, y - i) for i in range(5)]); d.s((190, 190, 200), (24, y - 5)); d.s(GUL, (24, y - 6), (24, y - 7), (25, y - 6))


def animator(d, u):
    t = (146, 88, 206); kropp(d, u, "rosa", t, (62, 66, 90))
    d.r(13, 21, 6, 3, ton(t, .8), False); d.s(VIT, (14, 18), (14, 19), (17, 18), (17, 19))
    h = (52, 190, 196); d.r(10, 3 + u, 12, 5, h); d.s(h, (12, 8 + u), (13, 8 + u), (17, 8 + u), (18, 8 + u), (19, 8 + u), (13, 2 + u), (17, 2 + u), (18, 2 + u))
    d.r(11, 2 + u, 10, 1, SVART, False); d.r(8, 9 + u, 3, 5, GUL); d.r(21, 9 + u, 3, 5, GUL); d.s(SVART, (10, 3 + u), (9, 4 + u), (9, 5 + u), (9, 6 + u), (9, 7 + u), (9, 8 + u), (21, 3 + u), (22, 4 + u), (22, 5 + u), (22, 6 + u), (22, 7 + u), (22, 8 + u))
    mun(d, u, (15, 15), (16, 15), (17, 15), f=VIT)
    y = 4 if u else 14                                             # en 3D-kub svävar över handen
    k = (255, 150, 60); d.r(25, y + 2, 3, 5, k, False); d.r(28, y + 2, 3, 5, ton(k, .68), False); d.s(ton(k, 1.35), *[(x, y + 1) for x in range(25, 31)], *[(x, y) for x in range(26, 30)])


def granskare(d, u):
    kropp(d, u, "mellan", VIT, (60, 80, 100))
    d.r(11, 23, 10, 3, VIT); d.r(15, 17, 2, 6, (90, 170, 190), False); d.s((170, 176, 190), *[(16, y) for y in range(23, 26)], (13, 18), (18, 18)); d.s(ROD, (19, 20)); d.s((60, 90, 200), (18, 20))
    h = (124, 116, 136); d.r(10, 4 + u, 12, 4, h); d.r(9, 6 + u, 2, 6, h); d.r(21, 6 + u, 2, 6, h); d.r(14, 1 + u, 4, 3, h)
    d.s(KANT, (12, 9 + u), (13, 9 + u), (14, 10 + u), (19, 9 + u), (20, 9 + u), (18, 10 + u)); mun(d, u, (14, 15), (15, 14), (16, 14), (17, 14), (18, 15))
    y = 5 if u else 15
    d.r(23, y, 7, 9, (170, 116, 66)); d.r(24, y + 1, 5, 7, VIT, False); d.s((190, 196, 206), (25, y), (26, y), (27, y)); d.s((40, 160, 80), (24, y + 4), (25, y + 5), (26, y + 4), (27, y + 3), (28, y + 2))


def publicerare(d, u):
    t = (240, 128, 48); kropp(d, u, "mork", t, (52, 64, 110), VIT)
    d.r(11, 20, 10, 1, GUL, False); d.r(8, 20, 3, 1, GUL, False)
    k = (56, 150, 226); d.r(10, 3 + u, 12, 4, k); d.r(9, 7 + u, 15, 1, ton(k, .75), False); d.s(VIT, (15, 4 + u), (16, 4 + u), (15, 5 + u), (16, 5 + u)); d.s((40, 28, 34), (10, 8 + u), (21, 8 + u), (10, 9 + u), (21, 9 + u))
    d.r(14, 14 + u, 4, 2, (120, 44, 52), False); d.s(VIT, (14, 14 + u), (15, 14 + u), (16, 14 + u), (17, 14 + u))
    y = 10 if u else 19
    d.r(23, y, 3, 4, VIT, False); d.r(26, y - 1, 2, 6, ROD, False); d.r(28, y - 2, 2, 8, ROD, False); d.r(30, y - 3, 1, 10, VIT, False)


def analytiker(d, u):
    kropp(d, u, "rosa", (196, 222, 246), (92, 74, 62))
    d.s(ROD, (15, 17), (16, 17), (15, 18), (16, 18), (15, 19), (16, 19), (15, 20), (16, 20), (15, 21), (16, 21), (15, 22))
    h = (238, 198, 92); d.r(10, 3 + u, 12, 4, h); d.r(9, 5 + u, 2, 4, h); d.r(21, 5 + u, 2, 4, h); d.s(h, (11, 7 + u), (12, 7 + u), (13, 7 + u), (14, 7 + u), (15, 7 + u)); d.s(ton(h, .7), (17, 4 + u), (17, 5 + u), (17, 6 + u))
    mun(d, u, (15, 15), (16, 15), (17, 14))
    y = 3 if u else 13                                             # en tavla med staplar som växer
    d.r(22, y, 9, 10, (30, 44, 66), False); d.s((230, 234, 240), *[(x, y) for x in range(22, 31)], *[(x, y + 9) for x in range(22, 31)], *[(22, y + j) for j in range(10)], *[(30, y + j) for j in range(10)])
    for x, hh, f in ((24, 2 + u, ROD), (26, 4 + u, GUL), (28, 6 + u, (80, 210, 130))):
        d.s(f, *[(x, y + 8 - j) for j in range(hh)])


def tittare(d, u):
    kropp(d, u, "ljus", (222, 70, 120), (60, 70, 120))
    d.r(13, 18, 6, 4, GUL, False); d.s((222, 70, 120), (15, 18), (15, 19), (16, 19), (15, 20), (16, 20), (15, 21))
    h = (72, 44, 40); d.r(9, 3 + u, 14, 5, h); d.r(8, 6 + u, 2, 11, h); d.r(22, 6 + u, 2, 11, h); d.s(h, (12, 2 + u), (15, 2 + u), (18, 2 + u))
    d.r(11, 9 + u, 10, 1, VIT, False); d.r(11, 10 + u, 10, 3, VIT, False); d.r(12, 10 + u, 3, 3, (230, 50, 60), False); d.r(17, 10 + u, 3, 3, (50, 190, 230), False); d.s(VIT, (12, 10 + u), (17, 10 + u))
    d.r(15, 15 + u, 2, 1 + u, (120, 44, 52), False)
    d.r(2, 19, 7, 7, VIT, False)                                    # popcorn
    for x in (3, 5, 7):
        d.r(x, 19, 1, 7, ROD, False)
    d.s((255, 232, 150), *[(x, 18) for x in range(2, 9)], (3, 17), (5, 17), (6, 17), (4, 16) if u else (4, 17)); d.s(VIT, (2, 18), (4, 18), (7, 18))
    if u:
        d.s((255, 232, 150), (19, 15), (20, 15), (20, 14))


GUBBAR = {"orkestrator": orkestrator, "spanare": spanare, "manusforfattare": manus, "bildmakare": bild, "animator": animator, "granskare": granskare,
          "publicerare": publicerare, "analytiker": analytiker, "tittaranalytiker": tittare}

if __name__ == "__main__":
    for namn, rita in GUBBAR.items():
        rutor = []
        for u in (0, 1):
            d = Duk()
            rita(d, u)
            rutor.append(d.bild())
        rutor[0].save(HAR / f"{namn}.png")
        rutor[0].save(HAR / f"{namn}-jobbar.png", save_all=True, append_images=rutor[1:], duration=420, loop=0, disposal=1)
