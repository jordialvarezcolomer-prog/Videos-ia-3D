#!/usr/bin/env python3
"""
Forced alignment of a known script against the user's voice files (pocketsphinx, offline).

  python3 tools/audio/align.py <script.md> <out/align.json> <block1.mp3> <block2.mp3> ...

* script.md: numbered lines `N. [tag] [x s] text`, grouped in blocks (`### 01_HOOK` …). The audio files are given
  in the SAME order as the blocks (one file per block). The files are aligned one by one (robust against drift) and
  their offsets accumulate exactly like `ffmpeg concat` in voice.flac.
* Output: {duration, words:[{line, w, t, end}]} with times on the concatenated timeline.
* Words missing from the dictionary get a hand-made pronunciation (EXTRA below); add yours when a new episode needs one.
"""
import json, re, subprocess, sys, tempfile, os
from pocketsphinx import Decoder, get_model_path

EXTRA = {  # ARPAbet for words the en-us dictionary lacks
    'mogged': 'M AA G D', 'practised': 'P R AE K T IH S T', 'backflip': 'B AE K F L IH P', 'billionaire': 'B IH L Y AH N EH R', 'grandmas': 'G R AE M AA Z',
    'gorm': 'G AO R M',
    'cartload': 'K AA R T L OW D',
    'jawline': 'JH AO L AY N', 'mourners': 'M AO R N ER Z', 'neighbour': 'N EY B ER', 'hus': 'HH AH S', 'petryk': 'P EH T R IH K', 'sahur': 'S AH HH UW R', 'mewing': 'M Y UW IH NG', 'tung': 'T AH NG', 'sigma': 'S IH G M AH', 'npc': 'EH N P IY S IY',
    'potter': 'P AA T ER',
    'beaters': 'B IY T ER Z',
    'beavers': 'B IY V ER Z',
    'chasers': 'CH EY S ER Z',
    'snitch': 'S N IH CH',
    'patronum': 'P AH T R OW N AH M',
    'expecto': 'EH K S P EH K T OW',
    'protego': 'P R OW T EY G OW',
    'expelliarmus': 'EH K S P EH L IY AA R M AH S',
    'kedavra': 'K AH D AE V R AH',
    'avada': 'AH V AA D AH',
    'voldemort': 'V OW L D AH M AO R',
    'firebolt': 'F AY ER B OW L T',
    'snape': 'S N EY P',
    'dumbledore': 'D AH M B AH L D AO R',
    'hagrid': 'HH AE G R IH D',
    'weasley': 'W IY Z L IY',
    'granger': 'G R EY N JH ER',
    'hermione': 'HH ER M AY AH N IY',
    'hufflepuff': 'HH AH F AH L P AH F',
    'ravenclaw': 'R EY V AH N K L AO',
    'slytherin': 'S L IH DH ER IH N',
    'gryffindor': 'G R IH F IH N D AO R',
    'bludgers': 'B L AH JH ER Z',
    'quaffle': 'K W AA F AH L',
    'quidditch': 'K W IH D IH CH',
    'hogwarts': 'HH AO G W AO R T S',
    'colosseums': 'K AA L AH S IY AH M Z', 'capoeira': 'K AA P OW EY R AH', 'samba': 'S AA M B AH',
    'flipflops': 'F L IH P F L AA P S', 'floodlights': 'F L AH D L AY T S', 'argentina': 'AA R JH AH N T IY N AH',
    'netherlands': 'N EH DH ER L AH N D Z', 'tongs': 'T AO NG Z', 'mummy': 'M AH M IY', 'pyramids': 'P IH R AH M IH D Z',
    'bandages': 'B AE N D IH JH IH Z', 'concedes': 'K AH N S IY D Z', 'unbelievable': 'AH N B IH L IY V AH B AH L', 'offside': 'AO F S AY D', 'trembles': 'T R EH M B AH L Z', 'petryk': 'P EH T R IH K', 'kobe': 'K OW B IY', 'gianna': 'JH IY AA N AH', 'jota': 'ZH OW T AH', 'diogo': 'D IY OW G OW', 'maradona': 'M AA R AH D OW N AH', 'avicii': 'AH V IY CH IY', 'hawking': 'HH AO K IH NG', 'mamba': 'M AA M B AH', "liverpool's": 'L IH V ER P UW L Z', 'moonwalk': 'M UW N W AO K', 'thriller': 'TH R IH L ER', 'bryant': 'B R AY AH N T',  'huus': 'HH UW Z', 'cabbages': 'K AE B IH JH IH Z', 'dop': 'D AA P', 'sahur': 'S AH HH UH R', 'skibidi': 'S K IH B IH D IY', 'ohio': 'OW HH AY OW', 'palmer': 'P AA M ER',
}

def parse(script):
    blocks, cur = [], None
    for l in open(script, encoding='utf8'):
        l = l.rstrip('\n')
        if l.startswith('### '): cur = {'name': l[4:].strip(), 'lines': []}; blocks.append(cur); continue
        m = re.match(r'^(\d+)\.\s+(?:\[[^\]]*\]\s*)*(?:\[[\d.]+ s\]\s*)?(.*)$', l)
        if m and cur is not None: cur['lines'].append((int(m.group(1)), m.group(2).strip()))
    return blocks

def pcm(path):
    with tempfile.NamedTemporaryFile(suffix='.raw', delete=False) as t: raw = t.name
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-ac', '1', '-ar', '16000', '-f', 's16le', raw], check=True)
    data = open(raw, 'rb').read(); os.remove(raw); return data

def dur(path):  # decoded length (what ffmpeg concat really yields), not the container's header duration
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-f', 'null', '-'], capture_output=True, text=True).stderr
    t = re.findall(r'time=(\d+):(\d+):([\d.]+)', out)[-1]
    return int(t[0]) * 3600 + int(t[1]) * 60 + float(t[2])

def silences(path, db=-35, d=0.12):
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', path, '-af', f'silencedetect=n={db}dB:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    return list(zip(st, en))

def clean(w): return re.sub(r"[^a-z']", '', w.lower().replace('-', ''))

def main(script, out, files):
    blocks = parse(script)
    assert len(blocks) == len(files), f'{len(blocks)} blocks in the script but {len(files)} audio files'
    model = get_model_path()
    words, offset = [], 0.0
    for blk, f in zip(blocks, files):
        toks = []   # (line, word, cleaned)
        for n, text in blk['lines']:
            for w in text.split():
                for part in w.split('-'):   # "thirty-two" -> two spoken words
                    c = clean(part)
                    if c: toks.append((n, part, c))
        raw, sg, used = pcm(f), None, len(toks)
        def run(n, beam):
            d = Decoder(hmm=f'{model}/en-us/en-us', dict=f'{model}/en-us/cmudict-en-us.dict', loglevel='FATAL',
                        beam=beam, wbeam=max(beam ** 0.75, 1e-300), pbeam=beam, maxhmmpf=-1)
            for c in sorted({t[2] for t in toks[:n]}):
                if d.lookup_word(c) is None:
                    if c not in EXTRA: raise SystemExit(f'no pronunciation for "{c}": add it to EXTRA in tools/audio/align.py')
                    d.add_word(c, EXTRA[c], True)
            d.set_align_text(' '.join(t[2] for t in toks[:n]))
            d.start_utt(); d.process_raw(raw, False, True); d.end_utt()
            sg = d.seg()
            if sg is None: return None
            return [(x.word, x.start_frame, x.end_frame) for x in sg]   # consume while the decoder is alive
        while used > 3 and sg is None:   # fast speech needs a wide beam; if the whole text has no path, align the longest prefix that has one
            for beam in (1e-120, 1e-200):
                sg = run(used, beam)
                if sg is not None: break
            if sg is None: used -= 1
        if sg is None: raise SystemExit(f'{blk["name"]}: alignment failed (audio/text mismatch?)')
        al = [(w, a / 100.0, (e + 1) / 100.0) for w, a, e in sg
              if w not in ('<sil>', '[NOISE]', '<s>', '</s>', '(NULL)')]
        if used < len(toks): al = al[:-2]   # the last words of a truncated alignment are stretched: re-spread them with the rest
        total = dur(f)
        if len(al) < len(toks):   # the aligner drops the last words when they are squeezed at the very end: place them by the silences between lines
            rest = toks[len(al):]
            t0 = al[-1][2] if al else 0.0
            t1 = max(t0 + 0.2 * len(rest), total - 0.05)
            lines = sorted({t[0] for t in rest}); first_partial = rest[0][0] in {t[0] for t in toks[:len(al)]}
            gaps = [g for g in silences(f) if t0 + 0.05 < (g[0] + g[1]) / 2 < t1 - 0.05]
            # chunks of speech between gaps; a partial first line continues the chunk we are already in
            cuts = [t0] + [(g[0] + g[1]) / 2 for g in gaps] + [t1]
            nchunk = len(cuts) - 1
            if nchunk == len(lines):
                for li, (c0, c1) in zip(lines, zip(cuts, cuts[1:])):
                    ws = [t for t in rest if t[0] == li]; wts = [len(t[2]) + 1 for t in ws]; k = (c1 - c0) / sum(wts); cur = c0
                    for t, wt in zip(ws, wts): al.append((t[2], cur, cur + wt * k)); cur += wt * k
                mode = f'{nchunk} lines placed by silences'
            else:
                wts = [len(t[2]) + 1 for t in rest]; k = (t1 - t0) / sum(wts); cur = t0
                for t, wt in zip(rest, wts): al.append((t[2], cur, cur + wt * k)); cur += wt * k
                mode = f'spread evenly ({nchunk} chunks vs {len(lines)} lines)'
            print(f'NOTE {blk["name"]}: {len(rest)} trailing words over {t0:.2f}-{t1:.2f}s, {mode}', file=sys.stderr)
        for (n, w, c), (aw, t0, t1) in zip(toks, al): words.append({'line': n, 'w': w, 't': round(offset + t0, 2), 'end': round(offset + t1, 2)})
        offset += total
    # words are contiguous in the video: each caption holds until the next word starts (set in the episode); clamp ends
    json.dump({'duration': round(offset, 3), 'words': words}, open(out, 'w'), indent=0)
    print(f'{len(words)} words, {offset:.2f} s → {out}')

if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
