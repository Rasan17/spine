# Independent large-movement solution: finite rotations, load follows the bent column (energy form)
import json,numpy as np
from scipy.linalg import lu_factor,lu_solve
def ex(w):
    t=np.linalg.norm(w,axis=-1)[...,None,None];z=np.zeros(w.shape[:-1]);K=np.stack([z,-w[...,2],w[...,1],w[...,2],z,-w[...,0],-w[...,1],w[...,0],z],-1).reshape(*w.shape[:-1],3,3)
    s=np.where(t<1e-7,1-t*t/6,np.sin(t)/np.where(t==0,1,t));c=np.where(t<1e-7,.5-t*t/24,(1-np.cos(t))/np.where(t==0,1,t*t));return np.eye(3)+s*K+c*K@K
def lg(R):
    c=np.clip((np.trace(R,axis1=-2,axis2=-1)-1)/2,-1,1);t=np.arccos(c);k=np.where(t<1e-5,.5+t*t/12,t/(2*np.sin(np.where(t<1e-5,1,t))));return k[...,None]*np.stack([R[...,2,1]-R[...,1,2],R[...,0,2]-R[...,2,0],R[...,1,0]-R[...,0,1]],-1)
def solve(m,Pn,M,big=True):
    P=np.array(m['P']);n=len(P);sp=m['sp'];a=np.array([s['a'] for s in sp]);b=np.array([s['b'] for s in sp]);C=np.array([s['c'] for s in sp]);Rs=np.array([s['R'] for s in sp]).reshape(-1,3,3);D=np.array([s['D'] for s in sp]);e0=np.array([s['e0'] for s in sp]);Rt=np.swapaxes(Rs,1,2)
    ca=C-P[a];cb=C-P[b];vs=m['vs'];top=m['n']-1
    def rel(xa,xb):
        Ra=ex(xa[...,3:]);Rb=ex(xb[...,3:]);Ta=np.swapaxes(Ra,-1,-2);d=(P[b]+xb[...,:3]-P[a]-xa[...,:3])+(Rb@cb[...,None])[...,0]-(Ra@ca[...,None])[...,0]
        return np.concatenate([(Rt@(Ta@d[...,None]))[...,0],(Rt@lg(Ta@Rb)[...,None])[...,0]],-1)
    h=1e-5
    def jac(x):
        xa,xb=x[a],x[b];J=np.zeros((len(a),6,12))
        for k in range(12):
            d=np.zeros(6);d[k%6]=h;J[:,:,k]=((rel(xa+d,xb)-rel(xa-d,xb)) if k<6 else (rel(xa,xb+d)-rel(xa,xb-d)))/(2*h)
        return rel(xa,xb),J
    tr=[];x=np.zeros((n,6));idx=np.stack([np.r_[6*i:6*i+6] for i in range(n)])
    for it in range(700):
        e,J=jac(x);K=np.zeros((6*n,6*n));g=np.zeros(6*n)
        for s in range(len(a)):
            ix=np.r_[idx[a[s]],idx[b[s]]];K[np.ix_(ix,ix)]+=J[s].T@(D[s][:,None]*J[s]);g[ix]+=J[s].T@(D[s]*(e[s]-e0[s]))
        Q=P+x[:,:3] if big else P
        for i,j in zip(vs[:-1],vs[1:]):
            d=Q[j]-Q[i];u=d/np.linalg.norm(d);g[6*j:6*j+3]+=Pn*u;g[6*i:6*i+3]-=Pn*u
            if big:
                G=Pn*(np.eye(3)-np.outer(u,u))/np.linalg.norm(d)
                for p,q,s in((i,i,1),(j,j,1),(i,j,-1),(j,i,-1)):K[6*p:6*p+3,6*q:6*q+3]+=s*G
        g[6*top+3]-=M
        dx=np.linalg.solve(K[6:,6:],-g[6:]);x[1:]+=dx.reshape(-1,6)
        tr.append(np.abs(dx).max())
        if tr[-1]<1e-6 or not big:break
    else:
        print('no conv',[f'{q:.1e}' for q in tr[::6]]);return None
    return x
def cobb(m,x,big=True):
    lo,hi=m['z'];R=[ (ex(x[i,3:]) )@np.array(m['R0'][i]).reshape(3,3) for i in(lo,hi)];z=R[0].T@R[1][:,2];return np.degrees(np.arctan2(-z[1],z[2]))
for o in json.load(open('nl.json')):
    t=o['name'].ljust(12)
    if 'reduce' in o:
        m=o['reduce'];x=solve(m,0,0);t+=f"corrected angle: studio {o['cobb']['red']:6.2f}  large-movement {cobb(m,x) if x is not None else float('nan'):6.2f} | "
    m=o['load'];L=solve(m,o['Pn'],o['M'],False);x=solve(m,o['Pn'],o['M']);z=np.zeros_like(x) if x is not None else 0
    s=o['cobb']['load']-o['cobb']['red'];t+=f"settling: studio {s:5.2f}  "+(f"large {cobb(m,x)-cobb(m,z):5.2f}" if x is not None else 'large DID NOT CONVERGE')
    x=solve(m,0,7500);t+=f" | flexion 7.5 Nm: studio {o['flex']:6.2f}  large {cobb(m,x)-cobb(m,np.zeros_like(x)):6.2f}" if x is not None else ''
    print(t)
