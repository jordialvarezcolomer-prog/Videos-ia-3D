"""QA: finds corrupted / black / duplicated frames.  python3 scripts/check.py video.mp4"""
import subprocess,sys,numpy as np
W,H=108,192;p=subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-vf',f'scale={W}:{H}:flags=area','-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout
v=np.frombuffer(p,np.uint8).reshape(-1,H,W).astype(float);n=len(v)
d=lambda a,b:abs(a-b).mean()
bad=[i for i in range(1,n-1) if d(v[i],v[i-1])>14 and d(v[i],v[i+1])>14 and d(v[i-1],v[i+1])<.62*min(d(v[i],v[i-1]),d(v[i],v[i+1]))]
tile=[i for i in range(n) if min(abs(v[i][s:]-v[i][:-s]).mean() for s in range(24,60))<9]
print(n,'frames | outliers',bad,'| tiled',tile,'| dark',[i for i in range(n) if v[i].mean()<25],'| repeated',[i for i in range(1,n) if d(v[i],v[i-1])<.01])
