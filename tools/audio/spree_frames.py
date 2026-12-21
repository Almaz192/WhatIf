"""What If 12: the frames of every purchase in the spree, the same formulas as app/src/videos/midnight/spree.ts (keep both in step)."""
S9A, S9B, S9C = 773, 814, 844
def TVT(i, j): return S9A + 6 + i * 4.4 + (2 - j) * 1.6
def RIDET(i): return S9B + 2 + abs(i - 3) * 3.2
HIT = S9C + 9
def COUCHT(i): return HIT if i == 1 else HIT + 5 + i
def EXTRAT(i): return HIT + 9 + 2 * i
ROLL0 = HIT + 18
