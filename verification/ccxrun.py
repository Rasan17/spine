# Rebuild each case in CalculiX: rigid vertebrae and screw heads, physical springs, and rods as solid 20-node bricks.
import json,subprocess,os,sys,numpy as np
from concurrent.futures import ThreadPoolExecutor
CCX='/Applications/FreeCAD.app/Contents/Resources/bin/ccx';l=60.
def disc(n,r):  # square grid (2n+1)^2 mapped to a circle
    t=np.linspace(-1,1,2*n+1);return {(i,j):(r*t[i]*np.sqrt(1-t[j]**2/2),r*t[j]*np.sqrt(1-t[i]**2/2)) for i in range(2*n+1) for j in range(2*n+1)}
def rect(n,b,t_):  # flat plate section: u across the thickness, v across the width
    t=np.linspace(-1,1,2*n+1);return {(i,j):(t_/2*t[i],b/2*t[j]) for i in range(2*n+1) for j in range(2*n+1)}
sect=lambda s:disc(3,s['r']) if s['kind']=='rod' else rect(3,s['w'],s['t'])
def deck(o,c,path):
    N=[];members={i:[] for i in range(len(o['P']))};els=[];txt=[];eid=[0];sets=[]
    def node(p,b=None):
        N.append(p);k=len(N)
        if b is not None:members[b].append(k)
        return k
    ref={i:node(p) for i,p in enumerate(o['P'])};rot={i:node(p) for i,p in enumerate(o['P'])}
    rods=[]
    for si,s in enumerate(c['springs']):
        C=np.array(s['c']);R=np.array(s['R']).reshape(3,3);X=[R[:,k] for k in range(3)];D=s['D']
        if s['kind'] in('rod','fplate'):
            A=np.array(o['P'][s['a']]);B=np.array(o['P'][s['b']]);n=3;m=max(6,int(np.linalg.norm(B-A)/3));g=sect(s);ids={}
            for k in range(2*m+1):
                for (i,j),(u,v) in g.items():
                    if (i%2)+(j%2)+(k%2)>1:continue
                    b=s['a'] if k==0 else s['b'] if k==2*m else None
                    ids[i,j,k]=node(A+(B-A)*k/(2*m)+u*X[2]+v*X[0],b)
            E=[]
            for k in range(0,2*m,2):
                for i in range(0,2*n,2):
                    for j in range(0,2*n,2):
                        q=[(0,0,0),(2,0,0),(2,2,0),(0,2,0),(0,0,2),(2,0,2),(2,2,2),(0,2,2),(1,0,0),(2,1,0),(1,2,0),(0,1,0),(1,0,2),(2,1,2),(1,2,2),(0,1,2),(0,0,1),(2,0,1),(2,2,1),(0,2,1)]
                        eid[0]+=1;E.append(eid[0]);a=[ids[i+x,j+y,k+z] for x,y,z in q];txt_el=f"{eid[0]},"+",".join(map(str,a[:15]))+",\n"+",".join(map(str,a[15:]));els.append(('C3D20R',f'ROD{si}',txt_el))
            rods.append((si,E,A,B,X));txt.append(f"*MATERIAL,NAME=M{si}\n*ELASTIC\n{s['E']},0.3\n*SOLID SECTION,ELSET=ROD{si},MATERIAL=M{si}");continue
        txt.append(f"*ORIENTATION,NAME=O{si}\n"+",".join(f"{x:.12g}" for x in [*X[0],*X[1]]))
        def spr(p,dof,k):
            eid[0]+=1;nm=f'S{eid[0]}';a=node(p,s['a']);b=node(p,s['b']);els.append(('SPRING2',nm,f"{eid[0]},{a},{b}"));txt.append(f"*SPRING,ELSET={nm},ORIENTATION=O{si}\n{dof},{dof}\n{k:.10g}")
        k=list(D[:3]);l=max(60.,1.6*np.sqrt(sum(D[3:])/min(D[:3])))   # arm of the spring pairs, long enough to keep every spring positive
        for ax,arm,d in ((0,1,2),(1,2,0),(2,0,1)):   # rotation about ax: a pair of springs in direction d, at +-l along arm
            kr=D[3+ax];kt=kr/(2*l*l);k[d]-=kr/(l*l)
            for sg in (1,-1):spr(C+sg*l*X[arm],d+1,kt)
        if min(k)<=0:raise SystemExit(('negative spring',s['kind'],k))
        for d in range(3):spr(C,d+1,k[d])
    f=["*NODE,NSET=NALL"]+[f"{i+1},{p[0]:.10g},{p[1]:.10g},{p[2]:.10g}" for i,p in enumerate(N)]
    for t,s,e in els:f+= [f"*ELEMENT,TYPE={t},ELSET={s}",e]
    f+=txt
    for b,m in members.items():
        f+=[f"*NSET,NSET=B{b}"]+[f"{x}," for x in m]
        f.append(f"*RIGID BODY,NSET=B{b},REF NODE={ref[b]},ROT NODE={rot[b]}")
    f+=["*NSET,NSET=REFS"]+[f"{x}," for x in [*ref.values(),*rot.values()]]
    f+=["*BOUNDARY",f"{ref[0]},1,3",f"{rot[0]},1,3","*STEP","*STATIC","*CLOAD"]
    for b,w in enumerate(c['F']):
        if b:f+=[f"{ref[b] if k<3 else rot[b]},{k%3+1},{x:.10g}" for k,x in enumerate(w) if x]
    f+=["*NODE PRINT,NSET=REFS","U"]
    for si,E,*_ in rods:f+=[f"*EL PRINT,ELSET=ROD{si}","COORD,S" if False else "S"]
    f+=["*END STEP",""];open(path+'.inp','w').write("\n".join(f));return ref,rot,rods
def run(a):
    i,o,c=a;p=f'run/c{i}_{c["nm"]}';ref,rot,rods=deck(o,c,p)
    r=subprocess.run([CCX,p],capture_output=True,text=True,env={**os.environ,'OMP_NUM_THREADS':'2'})
    U={};S={}
    mode=None
    for ln in open(p+'.dat'):
        w=ln.split()
        if 'displacements' in ln:mode='u';continue
        if 'stresses' in ln:mode='s';continue
        if not w:continue
        if mode=='u':U[int(w[0])]=[float(x) for x in w[1:4]]
        if mode=='s':S.setdefault(int(w[0]),[]).append([float(x) for x in w[2:8]])
    if not U:return i,c['nm'],None,r.stdout[-600:]
    n=len(o['P']);u=np.array([U[ref[b]]+U[rot[b]] for b in range(n)]);js=np.array([0]*6+c['u']).reshape(n,6)
    # rod bending from the solid's own stresses: axial force N is the mean axial stress of each layer of bricks
    rodc=[]
    for si,E,A,B,X in rods:
        d=X[1];s=c['springs'][si];ax=lambda q:(np.array([[q[0],q[3],q[4]],[q[3],q[1],q[5]],[q[4],q[5],q[2]]])@d)@d
        g=1/np.sqrt(3);nl=len(E)//9;lay=[]
        disc_=sect(s)
        for k in (nl//3,nl-1-nl//3):
            P=[];Y=[]
            for e in range(9):
                i0,j0=2*(e//3),2*(e%3)
                for ip,q in enumerate(S[E[k*9+e]]):
                    xi,et=(-g,g)[ip%2],(-g,g)[(ip//2)%2];ze=(-g,g)[ip//4]
                    # quadratic serendipity map of the brick face
                    N8=[(-(1-xi)*(1-et)*(1+xi+et)/4,0,0),(-(1+xi)*(1-et)*(1-xi+et)/4,2,0),(-(1+xi)*(1+et)*(1-xi-et)/4,2,2),(-(1-xi)*(1+et)*(1+xi-et)/4,0,2),((1-xi**2)*(1-et)/2,1,0),((1+xi)*(1-et**2)/2,2,1),((1-xi**2)*(1+et)/2,1,2),((1-xi)*(1-et**2)/2,0,1)]
                    uu=sum(w*disc_[i0+a,j0+b][0] for w,a,b in N8);vv=sum(w*disc_[i0+a,j0+b][1] for w,a,b in N8)
                    z=(k+.5+ze/2)/nl-.5;P.append([1,uu,vv,uu*z,vv*z]);Y.append(ax(q))
            lay.append((P,Y))
        P=sum((a for a,_ in lay),[]);Y=sum((b for _,b in lay),[]);co=np.linalg.lstsq(np.array(P),np.array(Y),rcond=None)[0]
        q=s['q']
        if s['kind']=='fplate':
            fe=max(abs(co[1]+t*co[3])*s['t']/2 for t in(-.5,.5))+max(abs(co[2]+t*co[4])*s['w']/2 for t in(-.5,.5))+abs(co[0]);m1,m2=(max(abs(q[a]+e*q[f]*s['Ln']/2*g_) for e in(-1,1)) for a,f,g_ in((3,2,1),(5,0,-1)))
            rodc.append((m1/(s['w']*s['t']**2/6)+m2/(s['t']*s['w']**2/6)+abs(q[1])/(s['w']*s['t']),fe));continue
        fe=max(abs(co[0])+s['r']*np.hypot(co[1]+t*co[3],co[2]+t*co[4]) for t in(-.5,.5));I=np.pi*s['r']**4/4;Aa=np.pi*s['r']**2;js_=max(np.hypot(q[3]+e*q[2]*s['Ln']/2,q[5]-e*q[0]*s['Ln']/2) for e in(-1,1))*s['r']/I+abs(q[1])/Aa
        rodc.append((js_,fe))
    lo,hi=o['zone'];rel=lambda w:np.linalg.norm(w[hi,3:]-w[lo,3:])*57.29578
    sc=[]
    for s in c['springs']:
        if s['kind'] not in('screw','joint'):continue
        R=np.array(s['R']).reshape(3,3);C=np.array(s['c']);m=lambda w:np.r_[R.T@((w[s['b'],:3]+np.cross(w[s['b'],3:],C-np.array(o['P'][s['b']])))-(w[s['a'],:3]+np.cross(w[s['a'],3:],C-np.array(o['P'][s['a']])))),R.T@(w[s['b'],3:]-w[s['a'],3:])]
        a,b=np.array(s['D'])*m(js),np.array(s['D'])*m(u);sc.append((np.hypot(a[3],a[4]),np.hypot(b[3],b[4])))
    return i,c['nm'],(rel(js),rel(u),rodc,sc),''
if __name__=='__main__':
    os.makedirs('run',exist_ok=True);D=json.load(open('cases.json'));jobs=[(i,o,c) for i,o in enumerate(D) for c in o['cases']]
    if len(sys.argv)>1:jobs=jobs[:int(sys.argv[1])]
    with ThreadPoolExecutor(5) as ex:res=list(ex.map(run,jobs))
    json.dump(res,open('res.json','w'));cur=None
    for i,nm,v,err in res:
        if cur!=i:print('\n'+D[i]['name']);cur=i
        if v is None:print(nm,'FAILED',err);continue
        a,b,rc,sc=v;rmax=max(rc,default=(0,0));smax=max(sc,default=(0,0));pc=lambda x,y:f"{100*(x-y)/y:+.2f}%" if abs(y)>1e-3*max(1,abs(x)) else '-'
        print(f"  {nm:6s} motion studio {a:8.4f} ccx {b:8.4f} {pc(a,b):>8s} | peak rod or plate stress {rmax[0]:7.1f} {rmax[1]:7.1f} MPa {pc(*rmax):>8s} | peak screw moment {smax[0]/1000:6.2f} {smax[1]/1000:6.2f} Nm {pc(*smax):>8s}")
