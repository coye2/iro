"""Turn vetted Openclipart pages into public/library.js.

Steps (run from this folder):
  1. python3 collect.py          -> ids.json   (coloring page IDs from Openclipart search/tags)
  2. download raw/<id>.svg        (curl -L https://openclipart.org/download/<id>)
  3. python3 analyze.py          -> stats.json, passed.json (auto checks: black/white line art, enough closed areas)
  4. look at every passed page by eye; add any you reject to rejected_ids.txt
  5. python3 build_catalog.py    -> ../../public/library.js
Then: node build.mjs (repo root) so worker.js picks up the new allow-list.
"""
import json, re, os
from collections import Counter
st = json.load(open('stats.json')); ok = json.load(open('passed.json')); ids = json.load(open('ids.json'))
rejected = {l.strip() for l in open('rejected_ids.txt') if l.strip() and not l.startswith('#')}
CAT = [('animals', r'cat|kitt|dog|pupp|bear|panda|bird|owl|eagle|chicken|hen|rooster|duck|horse|pony|cow|pig|sheep|goat|lion|tiger|elephant|giraffe|zebra|monkey|rabbit|bunny|mouse|fox|deer|kangaroo|hippo|penguin|parrot|ant|bee|butterfly|insect|bug|snail|frog|turtle|alligator|crocodile|lizard|snake|camel|mammoth|seal|emu|ostrich|goose|swan|squirrel|animal|reindeer|unicorn'),
 ('ocean', r'fish|octopus|whale|shark|dolphin|jellyfish|crab|starfish|sea|ocean|clam|shell|eel|mermaid|beach|island'),
 ('dinosaurs', r'dino|rex|saur'), ('space', r'space|astronaut|rocket|planet|moon|star|shuttle|ozone|alien|satellite'),
 ('vehicles', r'car|truck|bus|train|plane|airplane|jet|ship|boat|sail|bike|bicycle|scooter|wagon|fire-?engine|ambulance|police|tractor|zeppelin|vehicle|helicopter|kayak'),
 ('food', r'ice-?cream|cake|cupcake|fruit|apple|banana|pear|cherry|food|sandwich|pizza|fries|egg|cheese|bread|jelly|candy|cookie|rice|soup|tea|cup|mug|kettle|pie|vegetable|carrot|pumpkin'),
 ('seasonal', r'christmas|xmas|santa|snow|winter|easter|halloween|valentine|holiday|present|gift|st-?patrick|leprechaun|shamrock|clover|birthday'),
 ('letters', r'alphabet|letter|number|abc|digit|count'),
 ('nature', r'flower|rose|tree|leaf|leaves|plant|sun|cloud|rain|weather|garden|mushroom|forest|thistle|lily|daisy|tulip|nature|rainbow|fire'),
 ('patterns', r'mandala|pattern|celtic|knot|stained|glass|geometric|tile|square|hexagon|design|ornament|abstract'),
 ('fantasy', r'fairy|princess|prince|castle|king|queen|crown|dragon|wizard|magic|robot|monster|elf|alice|hatter')]
def cat(slug): return next((c for c, p in CAT if re.search(p, slug)), 'everyday')
def title(slug):
    s = re.sub(r'-by-[a-z0-9-]+$', '', slug)
    s = re.sub(r'(^|-)(coloring|colouring|colorable|book|page|pages|line|art|lineart|outline|black|white|bw|for|kids|children|version|vector|clip|clipart|drawing|printable|sheet|\d+)(?=-|$)', '-', s)
    s = re.sub(r'-+', ' ', s).strip()
    return (s[:1].upper() + s[1:]) if s else 'Picture'
rows = []
for i in sorted(ok, key=int):
    if i in rejected: continue
    v = st[i]; r = v['regions']
    level = 1 if r <= 12 else 2 if r <= 40 else 3
    svg = os.path.getsize(f'raw/{i}.svg') < 700000
    rows.append([int(i), title(ids[i]), cat(ids[i]), level, round(v['w'] / max(1, v['h']), 3), 1 if svg else 0])
print(len(rows), Counter(r[2] for r in rows), Counter(r[3] for r in rows))
js = '// Extra coloring pages streamed from Openclipart (public domain, CC0). Hand-checked for kids.\n// [openclipart id, title, category, level, aspect ratio, use svg]\nwindow.IRO_LIBRARY = ' + json.dumps(rows, separators=(',', ':'), ensure_ascii=False) + ';\n'
open('../../public/library.js', 'w').write(js)
