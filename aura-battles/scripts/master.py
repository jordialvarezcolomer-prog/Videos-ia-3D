"""final loudness: python3 scripts/master.py in.wav-or-mp4 out.wav. One fixed gain (so the dances stay louder than the story) and a peak limiter, to -14 LUFS"""
import re, subprocess, sys
def lufs(x, af): return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', x, '-vn', '-af', af+'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
src, out = sys.argv[1:3]; chain = lambda g: f'volume={g:.2f}dB,alimiter=limit=0.82:attack=3:release=80:level=false,'
g = -14 - lufs(src, '')
for _ in range(3): g += -14 - lufs(src, chain(g))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vn', '-af', chain(g).rstrip(','), '-ar', '48000', '-c:a', 'pcm_s16le', out], check=True)
print(f'gain {g:+.1f} dB')
