"""which characters run through each other, without rendering: python clip.py <script> <first frame> <last> <step>"""
import sys,importlib; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__))); p,a,b,st=sys.argv[1],*map(int,sys.argv[2:5]); sys.argv=[p]
import bpy, motion; from mathutils.bvhtree import BVHTree
m=importlib.import_module(p)
class Stop(Exception): pass
def cfg(*a): raise Stop
m.cfg=cfg
if p=='render':
    import shots; shots.MAGIC=True
def kids(o): 
    for c in o.children: yield c; yield from kids(c)
H={}; PP={}
BL={'sos':'sos','end':'end','canopy':'canopy','room':'room','mayor':'hive','render':'hive'}.get(p)
if BL: bpy.ops.wm.open_mainfile(filepath=m.CACHE+'/'+BL+'.blend')
if p=='mayor': m.build_mayor()
for k in range(a,b,st):
    t=k/30
    try: (getattr(m,'frame_'+p,None) or m.frame)(t,'/tmp/x.png',90,1)
    except Stop: pass
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); T={}
    for R in motion.RIGS.values():
        try: r=R.root; n=r.name
        except ReferenceError: continue
        L=[o for o in kids(r) if o.type=='MESH' and not o.hide_render]
        B=[]
        for o in L:
            e=o.evaluated_get(dg); me=e.data; M=o.matrix_world; V=[M@v.co for v in me.vertices]
            if V: B.append((o.name,BVHTree.FromPolygons(V,[tuple(q.vertices) for q in me.polygons]),[min(v[i] for v in V) for i in range(3)],[max(v[i] for v in V) for i in range(3)]))
        if B: T[n]=B
    N=list(T)
    for i,x in enumerate(N):
        for y in N[i+1:]:
            hit=[(u[0],w[0],len(u[1].overlap(w[1]))) for u in T[x] for w in T[y] if all(u[2][j]<w[3][j] and w[2][j]<u[3][j] for j in range(3))]
            c=sum(h[2] for h in hit)
            if c: H.setdefault((x,y),[]).append((round(t,2),c)); PP.setdefault((x,y),{}); [PP[(x,y)].__setitem__((h[0],h[1]),PP[(x,y)].get((h[0],h[1]),0)+h[2]) for h in hit]
for q,v in H.items(): print('HIT',p,q,len(v),'veces, de',v[0][0],'a',v[-1][0],'max',max(c for _,c in v),v[::max(1,len(v)//6)])
[print('PART',q,sorted(v.items(),key=lambda z:-z[1])[:5]) for q,v in PP.items()]; print('OK',p)
