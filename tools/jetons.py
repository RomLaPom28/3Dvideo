"""Jetons consommés par la session Claude Code entre deux instants (lit le journal .jsonl de la session).

Usage : python3 tools/jetons.py [début ISO] [fin ISO]   (sans argument : toute la session)
Les jetons « cache » sont le contexte relu à chaque appel : c'est l'essentiel du coût d'une longue session.
"""
import glob, json, os, sys
from datetime import datetime

def parse(t):
    return datetime.fromisoformat(t.replace('Z', '+00:00'))

def main():
    a = parse(sys.argv[1]) if len(sys.argv) > 1 else None
    b = parse(sys.argv[2]) if len(sys.argv) > 2 else None
    files = sorted(glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')), key=os.path.getmtime)
    f = files[-1]
    tot, n, seen = {}, 0, set()
    for line in open(f):
        try:
            d = json.loads(line)
        except Exception:
            continue
        m = d.get('message')
        if not isinstance(m, dict) or 'usage' not in m or 'timestamp' not in d:
            continue
        if m.get('id') in seen:  # un même message peut être journalisé plusieurs fois (blocs successifs)
            continue
        seen.add(m.get('id'))
        t = parse(d['timestamp'])
        if (a and t < a) or (b and t > b):
            continue
        n += 1
        for k, v in m['usage'].items():
            if isinstance(v, (int, float)):
                tot[k] = tot.get(k, 0) + v
    out = {'appels_modele': n, 'entree': tot.get('input_tokens', 0), 'cache_ecrit': tot.get('cache_creation_input_tokens', 0),
           'cache_relu': tot.get('cache_read_input_tokens', 0), 'sortie': tot.get('output_tokens', 0)}
    print(json.dumps(out, ensure_ascii=False))

if __name__ == '__main__':
    main()
