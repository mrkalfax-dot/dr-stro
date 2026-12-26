# Sürüm numarasını bütün dosyalarda birden değiştirir: python3 tools/surum.py 118
import re, sys, pathlib
n = str(int(sys.argv[1])); K = pathlib.Path(__file__).resolve().parent.parent
for f, d in (('main.js', r"(VER = 'v)\d+"), ('main.js', r"(\.js\?v=)\d+"), ('engine.js', r"(\.js\?v=)\d+"), ('ui.js', r"(\.js\?v=)\d+"), ('hand.js', r"(\.js\?v=)\d+"), ('index.html', r"((?:style\.css|main\.js)\?v=)\d+"), ('sw.js', r"(taarruz-r)\d+")):
    s = (K / f).read_text(); t, c = re.subn(d, lambda m: m.group(1) + n, s); assert c, (f, d); (K / f).write_text(t)
print('sürüm', n)
