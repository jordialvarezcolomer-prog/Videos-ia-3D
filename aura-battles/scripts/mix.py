"""quick mixdown of cues.json → out/mix.wav (same placement and gains as Remotion) + level report per section"""
import json,wave,numpy as np
c=json.load(open('src/audio/cues.json'));T=json.load(open('src/timeline.json'));S=48000;x=np.zeros((S*66,2))
for q in c:
    w=wave.open('public/'+q['file']);d=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768;i=q['from']*1600;d=d[:len(x)-i];x[i:i+len(d)]+=d*q['gain']
x=x[:T['duration']*1600];print('peak',abs(x).max())
for n,a,b in [('hook song',0,40),('twerk',40,92),('r1 song',178,250),('robot',250,362),('dog',401,557),('r2 song',596,699),('fail',699,820),('semi song',988,1074),('phonk',1074,1242),('final song',1394,1494),('p1',1530,1626),('p2',1626,1698),('p3',1698,1734),('freeze',1734,1770),('end song',1790,1890)]:
    s=x[a*1600:b*1600];print(f"{n:12s} rms {20*np.log10(np.sqrt((s**2).mean())):6.1f} dB  peak {abs(s).max():.2f}")
w=wave.open('out/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes((np.clip(x*.6,-1,1)*32767).astype('<i2').tobytes())
