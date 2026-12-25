# One screw as solid titanium: does bending follow the core alone? Rings of thread on a core, one end held, pure bending or an end moment at the other.
import numpy as np,subprocess,os,re
from concurrent.futures import ThreadPoolExecutor
CCX='/Applications/FreeCAD.app/Contents/Resources/bin/ccx';E=110e3;M=1000.
def run(a):
    name,D,core,p,cone,plain=a;Lth=int(round(24/p))*p;q=8;m=int(round(Lth/p))*q;n=4;t=np.linspace(-1,1,2*n+1)
    cr=lambda y:core/2*(1+.15*(1-2*y/40)) if cone else core/2
    prof=[0,0,0,0,.02,.35,1,.6]  # share of thread depth over one pitch, flank to crest and back
    def rad(y):
        if plain:return cr(y)
        x=(y/p%1)*q;i=int(x)%q;f=x-int(x);return cr(y)+(D/2-cr(y))*(prof[i]*(1-f)+prof[(i+1)%q]*f)
    N=[];ids={};top=[];bot=[]
    for k in range(2*m+1):
        y=Lth*k/(2*m);r=rad(y)
        for i in range(2*n+1):
            for j in range(2*n+1):
                if i%2+j%2+k%2>1:continue
                u,v=r*t[i]*np.sqrt(1-t[j]**2/2),r*t[j]*np.sqrt(1-t[i]**2/2);N.append((u,v,y));ids[i,j,k]=len(N)
                if k==0:bot.append(len(N))
                if k==2*m:top.append(len(N))
    els=[];O=[(0,0,0),(2,0,0),(2,2,0),(0,2,0),(0,0,2),(2,0,2),(2,2,2),(0,2,2),(1,0,0),(2,1,0),(1,2,0),(0,1,0),(1,0,2),(2,1,2),(1,2,2),(0,1,2),(0,0,1),(2,0,1),(2,2,1),(0,2,1)]
    for k in range(0,2*m,2):
        for i in range(0,2*n,2):
            for j in range(0,2*n,2):els.append([ids[i+x,j+y,k+z] for x,y,z in O])
    R=len(N)+1;T=R+1;path=f'run/screw_{re.sub("[^a-z0-9]+","_",name)}';f=["*NODE"]+[f"{i+1},{a:.8g},{b:.8g},{c:.8g}" for i,(a,b,c) in enumerate(N)]+[f"{R},0,0,{Lth}",f"{T},0,0,{Lth}","*ELEMENT,TYPE=C3D20R,ELSET=S"]
    for e,x in enumerate(els):f+=[f"{e+1},"+",".join(map(str,x[:15]))+",",",".join(map(str,x[15:]))]
    f+=["*MATERIAL,NAME=TI","*ELASTIC",f"{E},0.3","*SOLID SECTION,ELSET=S,MATERIAL=TI","*NSET,NSET=BOT"]+[f"{x}," for x in bot]+["*NSET,NSET=TOP"]+[f"{x}," for x in top]+["*NSET,NSET=AX"]+[f"{ids[n,n,k]}," for k in range(0,2*m+1,2)]
    f+=[f"*RIGID BODY,NSET=TOP,REF NODE={R},ROT NODE={T}","*BOUNDARY","BOT,1,3","*STEP","*STATIC","*CLOAD",f"{T},1,{M}","*NODE PRINT,NSET=AX","U","*EL PRINT,ELSET=S","S","*END STEP",""]
    os.makedirs('run',exist_ok=True);open(path+'.inp','w').write("\n".join(f));subprocess.run([CCX,path],capture_output=True,env={**os.environ,'OMP_NUM_THREADS':'2'})
    U={};S={};md=None
    for ln in open(path+'.dat'):
        w=ln.split()
        if 'displacements' in ln:md='u'
        elif 'stresses' in ln:md='s'
        elif w and md=='u':U[int(w[0])]=[float(x) for x in w[1:4]]
        elif w and md=='s':S.setdefault((int(w[0])-1)//(n*n),[]).append(float(w[4]))
    # curvature of the centre line over the middle half
    ks=list(range(0,2*m+1,2));y=np.array([Lth*k/(2*m) for k in ks]);d=np.array([U[ids[n,n,k]][1] for k in ks]);s=(y>=Lth*.25)&(y<=Lth*.75);kap=abs(2*np.polyfit(y[s],d[s],2)[0]);EI=M/kap;deq=(64*EI/(np.pi*E))**.25
    lay=[max(map(abs,S[k])) for k in range(int(m*.25),int(m*.75))];nom=M/(np.pi*core**3/32)
    return name,core,deq,nom,max(lay)
J=[('plain rod, core 4.2',6,4.2,2.6,0,1),('usual, core 4.2, pitch 2.6',6,4.2,2.6,0,0),('thin core 3.6, pitch 2.6',6,3.6,2.6,0,0),('thick core 5.0, pitch 2.6',6,5.0,2.6,0,0),('core 4.2, pitch 1.5',6,4.2,1.5,0,0),('neck, 3.5, core 2.45, pitch 2',3.5,2.45,2.,0,0)]
print('1 Nm end moment, titanium 110 GPa. App: stress = M / (pi x core^3 / 32), stiffness from the core alone\n')
print('screw                            app core  CalculiX equal core  stiffness vs app   app stress  CalculiX highest (thread root)')
with ThreadPoolExecutor(3) as ex:
    for nm,c,d,no,mx in ex.map(run,J):print(f'{nm:32s} {c:6.2f}   {d:6.2f} mm            {100*((d/c)**4-1):+6.1f}%          {no:6.1f}      {mx:6.1f} MPa  x{mx/no:.2f}')
