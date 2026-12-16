#!/usr/bin/env python3
"""HISTORIA : chaîne de production. Usage :
  python3 tools/historia.py ingest <id> <url|video_ref> [voix.mp3]   analyse locale (plans, transcriptions, planche)
  node tools/render_shots.mjs <id> --stills                         une image clé par plan (contrôle)
  python3 tools/historia.py sheet <id>                              planche des images clés
  node tools/render_shots.mjs <id> --mode=preview|final             rendu des plans (cache par plan)
  python3 tools/historia.py assemble <id> preview|final             montage, sous-titres, voix, musique, bruitages
Chaque étape écrit dans productions/<id>/ et saute ce qui existe déjà (--force pour refaire)."""
import sys, os, json, subprocess, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FORCE = '--force' in sys.argv
ARGS = [a for a in sys.argv[1:] if a != '--force']

def sh(*a, **k): return subprocess.run(a, check=True, **k)
def need(path): return FORCE or not os.path.exists(path)
def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())

def transcribe(media, out, lang=None, model='small'):
    """Transcription au mot, en local (faster-whisper). 0 token."""
    if not need(out): return
    import numpy as np
    from faster_whisper import WhisperModel
    pcm = sh('ffmpeg', '-v', 'error', '-i', media, '-ac', '1', '-ar', '16000', '-f', 's16le', '-', capture_output=True).stdout
    a = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    segs, info = WhisperModel(model, device='cpu', compute_type='int8').transcribe(a, language=lang, word_timestamps=True, vad_filter=True)
    res = {'lang': info.language, 'segments': [{'s': round(s.start, 2), 'e': round(s.end, 2), 'text': s.text.strip(),
           'words': [[w.word.strip(), round(w.start, 2), round(w.end, 2)] for w in s.words]} for s in segs]}
    json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1)

def cuts(video, thr=0.3):
    err = subprocess.run(['ffmpeg', '-i', video, '-vf', f"select='gt(scene,{thr})',showinfo", '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return [float(l.split('pts_time:')[1].split()[0]) for l in err.splitlines() if 'showinfo' in l and 'pts_time:' in l]

def ingest(pid, src, voice=None):
    d = os.path.join(ROOT, 'productions', pid); os.makedirs(d, exist_ok=True)
    ref = os.path.join(d, 'ref.mp4')  # non versionnée (droits)
    if need(ref):
        if src.startswith('http'): sh('yt-dlp', '-q', '-f', 'h264_540p_580051-0/h264_540p_371738-0/b[vcodec^=avc1]/b', '-o', ref, src)
        else: shutil.copy(src, ref)
    if voice:
        ext = os.path.splitext(voice)[1]
        vdst = os.path.join(d, 'voice' + ext)
        if need(vdst): shutil.copy(voice, vdst)
        transcribe(vdst, os.path.join(d, 'voice_words.json'))
    transcribe(ref, os.path.join(d, 'ref_transcript.json'))
    tsv = os.path.join(d, 'ref_shots.tsv')
    if need(tsv):
        T = dur(ref); c = [0.0] + cuts(ref) + [T]
        shots = [(a, b) for a, b in zip(c, c[1:]) if b - a >= 0.25]  # flashs < 0,25 s fusionnés au plan suivant
        tr = json.load(open(os.path.join(d, 'ref_transcript.json')))
        words = [w for s in tr['segments'] for w in s['words']]
        with open(tsv, 'w') as f:
            f.write('n\tdebut\tfin\tduree\tparoles\n')
            for i, (a, b) in enumerate(shots):
                txt = ' '.join(w[0] for w in words if a - 0.1 <= (w[1] + w[2]) / 2 < b)
                f.write(f'{i}\t{a:.2f}\t{b:.2f}\t{b-a:.2f}\t{txt}\n')
        mids = [(a + b) / 2 for a, b in shots]
        expr = '+'.join(f'eq(n,{int(m*30)})' for m in mids)
        rows = (len(mids) + 9) // 10
        sh('ffmpeg', '-v', 'error', '-i', ref, '-vf', f"select='{expr}',scale=120:-1,drawtext=text='%{{n}}':x=4:y=4:fontsize=18:fontcolor=yellow:box=1:boxcolor=black,tile=10x{rows}",
           '-frames:v', '1', '-vsync', '0', '-y', os.path.join(d, 'ref_sheet.jpg'))
    print('ingest OK :', d)

# ---------- Sous-titres (style de la référence : un mot à la fois, gras, mots clés en jaune) ----------
def ass_time(t): t = max(0, t); return f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"
def words_for_subs(d, story=None):
    vw = json.load(open(os.path.join(d, (story or {}).get('words', 'voice_words.json'))))
    out = []
    for w, a, b in [w for s in vw['segments'] for w in s['words']]:
        if out and (w.startswith("'") or w.startswith('-') or out[-1][0].endswith("'")): out[-1][0] += w; out[-1][2] = b; continue
        out.append([w, a, b])
    return out
def make_ass(d, story):
    if not os.path.exists(os.path.join(d, story.get('words', 'voice_words.json'))):
        open(os.path.join(d, 'subs.ass'), 'w').write('[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Mot,Poppins ExtraBold,136,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,10,4,5,40,40,0,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'); return
    return make_ass_words(d, story)
def make_ass_words(d, story):
    kw = [k.lower() for k in story.get('keywords', [])]
    S0 = story.get('start', 0)  # extrait : la vidéo commence à S0 secondes de la voix
    W = [[w, a - S0, b - S0] for w, a, b in words_for_subs(d, story) if S0 - 0.05 <= a < story['end']]
    hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Mot,Poppins ExtraBold,136,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,10,4,5,40,40,0,1
Style: Tag,Poppins Black,84,&H00F3EFE6,&H00FFFFFF,&H000F1012,&HD80F1012,0,0,0,0,100,100,2,0,3,22,0,8,40,40,150,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    for i, (w, a, b) in enumerate(W):
        nxt = W[i + 1][1] if i + 1 < len(W) else b + 0.6
        end = min(nxt, a + max(0.9, b - a + 0.3))
        txt = w.strip(',.;:!?«»"')
        if not txt: continue
        key = txt.lower().strip("'") in kw or any(txt.lower().endswith(k) and len(k) > 3 for k in kw)
        col = r'\c&H3CD2FF&' if key else ''
        ev.append(f"Dialogue: 1,{ass_time(a)},{ass_time(end)},Mot,,0,0,0,,{{\\pos(540,1310)\\fscx78\\fscy78\\t(0,90,\\fscx112\\fscy112)\\t(90,170,\\fscx100\\fscy100){col}}}{txt}")
    shots = story['shots']
    for i, s in enumerate(shots):
        if s.get('tag'):
            t1 = (shots[i + 1]['t'] if i + 1 < len(shots) else story['end']) - S0
            ev.append(f"Dialogue: 2,{ass_time(s['t'] - S0 + 0.05)},{ass_time(t1)},Tag,,0,0,0,,{{\\fad(120,0)}}{s['tag']}")
    open(os.path.join(d, 'subs.ass'), 'w').write(hdr + '\n'.join(ev) + '\n')

# ---------- Bruitages légers synthétisés (aucune alarme, aucun son reconnaissable) ----------
def make_sfx(d, story, sr=48000):
    import numpy as np
    S0 = story.get('start', 0); T = story['end'] - S0; out = np.zeros(int(T * sr) + sr); rng = np.random.default_rng(7)
    def add(t, x, g):
        i = int((t - S0) * sr)
        if i < 0: return
        n = min(len(x), len(out) - i); out[i:i + n] += g * x[:n]
    def whoosh(dur=0.45):
        n = int(dur * sr); x = rng.standard_normal(n); env = np.sin(np.linspace(0, np.pi, n)) ** 2
        k = np.ones(40) / 40; x = np.convolve(x, k, 'same') - np.convolve(x, np.ones(400) / 400, 'same')
        return x * env / (np.abs(x).max() + 1e-9)
    def boom(dur=1.6):
        t = np.arange(int(dur * sr)) / sr; return np.sin(2 * np.pi * (48 - 10 * t) * t) * np.exp(-t * 2.6) * np.minimum(1, t * 60)
    def rumble(dur=2.2):
        n = int(dur * sr); x = np.convolve(rng.standard_normal(n), np.ones(600) / 600, 'same'); x /= np.abs(x).max() + 1e-9
        return x * np.sin(np.linspace(0, np.pi, n))
    def tick():
        t = np.arange(int(0.08 * sr)) / sr; return np.sin(2 * np.pi * 1400 * t) * np.exp(-t * 70)
    shots = story['shots']; prev = None
    for s in shots:
        for fx in s.get('sfx', []):
            if fx == 'boom': add(s['t'], boom(), 0.55)
            if fx == 'rumble': add(s['t'] + 0.2, rumble(), 0.35)
            if fx == 'tick': add(s['t'] + 0.02, tick(), 0.18)
        if prev and s['set'] != prev and s['set'] != 'salle': add(s['t'] - 0.22, whoosh(), 0.09)
        prev = s['set']
    import wave
    pcm = (np.clip(out, -1, 1) * 32767).astype('<i2')
    with wave.open(os.path.join(d, 'sfx.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())

def assemble(pid, mode='preview'):
    d = os.path.join(ROOT, 'productions', pid); story = json.load(open(os.path.join(d, 'story.json')))
    make_ass(d, story); make_sfx(d, story)
    lst = os.path.join(d, 'cache', mode, 'list.txt'); out = os.path.join(d, 'out'); os.makedirs(out, exist_ok=True)
    dst = os.path.join(out, f'{pid}_{mode}.mp4'); S0 = story.get('start', 0); T = story['end'] - S0
    fonts = os.path.join(ROOT, 'library', 'fonts'); ass = os.path.join(d, 'subs.ass')
    mus_db = story.get('music_db', -17)
    # 1. mixage audio (voix + musique sous la voix + bruitages), puis loudness en deux passes : −14 LUFS exacts
    mix = os.path.join(out, f'{pid}_mix.wav')
    # voix et musique facultatives (production sans voix : rythme de la référence, bruitages seuls)
    ins, parts, lab = [], [], []
    if story.get('voice') and os.path.exists(os.path.join(d, story['voice'])):
        ins.append(os.path.join(d, story['voice'])); parts.append(f"[{len(ins)-1}:a]atrim=start={S0},asetpts=PTS-STARTPTS,aresample=48000,volume=1.0[vo]"); lab.append('[vo]')
    if story.get('music') and os.path.exists(os.path.join(d, story['music'])):
        ins.append(os.path.join(d, story['music'])); parts.append(f"[{len(ins)-1}:a]aresample=48000,volume={mus_db}dB,afade=t=in:d=0.6,afade=t=out:st={T-2.5}:d=2.5[mu]"); lab.append('[mu]')
    ins.append(os.path.join(d, 'sfx.wav')); parts.append(f"[{len(ins)-1}:a]aresample=48000[fx]"); lab.append('[fx]')
    fa = ';'.join(parts) + ';' + ''.join(lab) + f"amix=inputs={len(lab)}:normalize=0:duration=longest,atrim=0:{T}"
    sh('ffmpeg', '-v', 'error', '-y', *[x for i in ins for x in ('-i', i)], '-filter_complex', fa, '-ac', '2', mix)
    m = subprocess.run(['ffmpeg', '-i', mix, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
    ln = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
          f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    # 2. image : plans + sous-titres + fondu final ; son : mix normalisé
    if j['input_i'] == '-inf': ln = 'anull'  # piste muette (ni voix ni bruitage) : rien à normaliser
    fc = f"[0:v]ass={ass}:fontsdir={fonts},fade=t=out:st={T-1.0}:d=1.0[v];[1:a]{ln},aresample=48000[a]"
    sh('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-i', mix,
       '-filter_complex', fc, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '18' if mode == 'final' else '24', '-preset', 'medium', '-pix_fmt', 'yuv420p',
       '-c:a', 'aac', '-b:a', '192k', '-t', str(T), '-movflags', '+faststart', dst)
    print('assemblage OK :', dst)

def words(pid):
    """Production sans voix : sous-titres mot à mot tirés du champ « texte » de chaque plan, répartis sur la durée du plan
    au prorata de la longueur des mots (écrit text_words.json, même format que voice_words.json)."""
    d = os.path.join(ROOT, 'productions', pid); story = json.load(open(os.path.join(d, 'story.json'))); sh_ = story['shots']
    segs = []
    for i, s in enumerate(sh_):
        if not s.get('texte'): continue
        t0, t1 = s['t'] + 0.08, (sh_[i + 1]['t'] if i + 1 < len(sh_) else story['end']) - 0.05
        ws = s['texte'].split(); L = sum(len(w) + 2 for w in ws); t = t0; out = []
        for w in ws: dt = (t1 - t0) * (len(w) + 2) / L; out.append([w, round(t, 2), round(t + dt * 0.9, 2)]); t += dt
        segs.append({'s': out[0][1], 'e': out[-1][2], 'text': s['texte'], 'words': out})
    json.dump({'lang': 'fr', 'segments': segs}, open(os.path.join(d, 'text_words.json'), 'w'), ensure_ascii=False, indent=1)
    print('text_words.json :', sum(len(x['words']) for x in segs), 'mots')

def sheet(pid, kind='stills', cols=10, w=150):
    """Planche de contrôle : une image par plan, numérotée (lecture par Claude : ~3 k tokens)."""
    d = os.path.join(ROOT, 'productions', pid); story = json.load(open(os.path.join(d, 'story.json')))
    files = sorted(f for f in os.listdir(os.path.join(d, 'cache', kind)) if f.endswith('.jpg'))
    lst = os.path.join(d, 'cache', kind, 'sheet.txt')
    with open(lst, 'w') as f:
        for x in files: f.write(f"file '{os.path.join(d, 'cache', kind, x)}'\nduration 1\n")
    cols, w = int(cols), int(w); rows = (len(files) + cols - 1) // cols
    dst = os.path.join(d, 'out', f'{pid}_planche.jpg'); os.makedirs(os.path.dirname(dst), exist_ok=True)
    sh('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-vf',
       f"scale={w}:-1,drawtext=text='%{{eif\\:n+1\\:d}}':x=4:y=4:fontsize={w//7}:fontcolor=yellow:box=1:boxcolor=black@0.7,tile={cols}x{rows}:padding=2", '-frames:v', '1', '-q:v', '3', dst)
    print(dst)

if __name__ == '__main__':
    cmd = ARGS[0] if ARGS else ''
    if cmd == 'ingest': ingest(*ARGS[1:])
    elif cmd == 'assemble': assemble(*ARGS[1:])
    elif cmd == 'sheet': sheet(*ARGS[1:])
    elif cmd == 'words': words(*ARGS[1:])
    else: print(__doc__)
