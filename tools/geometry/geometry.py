"""Procedural, named triangle meshes, Y up, metres. No external assets."""
import numpy as np
from collections import defaultdict

def rgb(c):
    if isinstance(c,str): return tuple(int(c[i:i+2],16) for i in (1,3,5))
    return tuple(c)
class Mesh:
    def __init__(self): self.groups=defaultdict(list)
    def tri(self,a,b,c,col,group): self.groups[group].append((a,b,c,rgb(col)))
    def quad(self,a,b,c,d,col,group): self.tri(a,b,c,col,group); self.tri(a,c,d,col,group)
    def box(self,x,y,z,w,h,d,c,g):
        # y is bottom, x,z centre
        a,b=x-w/2,x+w/2; u,v=z-d/2,z+d/2; t=y+h
        self.quad((a,y,v),(b,y,v),(b,t,v),(a,t,v),c,g)
        self.quad((b,y,u),(a,y,u),(a,t,u),(b,t,u),c,g)
        self.quad((b,y,v),(b,y,u),(b,t,u),(b,t,v),c,g)
        self.quad((a,y,u),(a,y,v),(a,t,v),(a,t,u),c,g)
        self.quad((a,t,v),(b,t,v),(b,t,u),(a,t,u),c,g)
        self.quad((a,y,u),(b,y,u),(b,y,v),(a,y,v),c,g)
    def prism(self,pts,y,h,c,g):
        # pts ordered counterclockwise in x/z plane; top normal may flip, renderer uses abs-facing.
        for i,(x,z) in enumerate(pts):
            X,Z=pts[(i+1)%len(pts)]; self.quad((x,y,z),(X,y,Z),(X,y+h,Z),(x,y+h,z),c,g)
        for i in range(1,len(pts)-1):
            a,b,d=pts[0],pts[i],pts[i+1]; self.tri((a[0],y+h,a[1]),(d[0],y+h,d[1]),(b[0],y+h,b[1]),c,g)
    def bevel(self,x,y,z,w,h,d,r,c,g):
        r=min(r,w*.24,d*.24); a,b=x-w/2,x+w/2; u,v=z-d/2,z+d/2
        self.prism([(a+r,u),(b-r,u),(b,u+r),(b,v-r),(b-r,v),(a+r,v),(a,v-r),(a,u+r)],y,h,c,g)
    def gable(self,x,y,z,w,d,h,c,g):
        a,b=x-w/2,x+w/2; u,v=z-d/2,z+d/2
        self.quad((a,y,u),(b,y,u),(b,y+h,z),(a,y+h,z),c,g)
        self.quad((b,y,v),(a,y,v),(a,y+h,z),(b,y+h,z),c,g)
        self.tri((a,y,v),(a,y,u),(a,y+h,z),c,g); self.tri((b,y,u),(b,y,v),(b,y+h,z),c,g)
    def cylinder(self,x,y,z,r,h,c,g,n=10):
        self.prism([(x+r*np.cos(i*2*np.pi/n),z+r*np.sin(i*2*np.pi/n)) for i in range(n)],y,h,c,g)
    def sphere(self,x,y,z,r,c,g,sy=1):
        n=10;m=6
        def p(i,j):
            a=i*2*np.pi/n; b=-np.pi/2+j*np.pi/m
            return (x+r*np.cos(b)*np.cos(a),y+r*sy*np.sin(b),z+r*np.cos(b)*np.sin(a))
        for j in range(m):
            for i in range(n): self.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c,g)
    def arrays(self):
        data=[t for ts in self.groups.values() for t in ts]; return np.asarray([t[:3] for t in data],np.float32),np.asarray([t[3] for t in data],np.float32)
