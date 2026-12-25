"""quick mixdown of cues.json → out/mix.wav (same placement and gains as Remotion) + level report per section"""
import json,wave,numpy as np
c=json.load(open('src/audio/cues.json'));T=json.load(open('src/timeline.json'));S=48000;K=json.load(open('src/audio/duck.json'));K={k:np.interp(np.arange(S*66)/1600,np.arange(len(v)),v)[:,None] for k,v in K.items()};K['voice']=np.ones((S*66,1));V=np.zeros((S*66,2));x=np.zeros((S*66,2))
for q in c:
    w=wave.open('public/'+q['file']);d=np.frombuffer(w.readframes(w.getnframes()),'<i2').reshape(-1,2)/32768;i=q['from']*1600;d=d[:len(x)-i];d=d*q['gain']*K[q['kind']][i:i+len(d)];x[i:i+len(d)]+=d;V[i:i+len(d)]+=d*(q['kind']=='voice')
x=x[:T["duration"]*1600];V=V[:len(x)];print('peak',abs(x).max())
A=json.load(open('assets/align.json'))['words']
for n in range(1,max(w['line'] for w in A)+1):   # narrator against everything else, line by line
    ws=[w for w in A if w['line']==n];a,b=int(ws[0]['t']*S),int(ws[-1]['end']*S);r=lambda y:20*np.log10(np.sqrt((y[a:b]**2).mean())+1e-9);print(f"{n:2d} voice {r(V):6.1f}  rest {r(x-V):6.1f}  diff {r(V)-r(x-V):5.1f} dB  {' '.join(w['w'] for w in ws)[:44]}")
w=wave.open('out/mix.wav','wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(S);w.writeframes((np.clip(x*.6,-1,1)*32767).astype('<i2').tobytes())
