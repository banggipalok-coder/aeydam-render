from geometry import Mesh
from vehicle import vehicle
from world import window,house_mesh,tree,lamp,car,_beam,building,room,table
import numpy as np, math, random,json
from pathlib import Path
from numba import njit
R=Path(__file__).resolve().parents[2]; OUT=R/'public/sets'; rng=random.Random(817)
SNOW='#e4f0fa'; ICE='#a3c7dc'
def box(m,x,y,z,w,h,d,c,g='detail'):m.box(x,y,z,w,h,d,c,g)
def snow(m,x,y,z,w,d,h=.10):m.bevel(x,y,z,w,h,d,min(.15,w*.12,d*.12),SNOW,'snow')
def mound(m,x,z,r,y=.01,h=.12):m.sphere(x,y,z,r,SNOW,'snow',h/r)
def ground(m,size=90):
 box(m,0,-.21,0,size,.20,size,'#d3e3ed','snowground')
 for i in range(72):mound(m,rng.uniform(-size/2,size/2),rng.uniform(-size/2,size/2),rng.uniform(.4,1.3),-.035,.07)
def snowhouse(m,x,z,col):
 house_mesh(m,x,z,'house',col)
 for s in [-1,1]:
  m.quad((x-5.55,3.19,z+s*4.46),(x+5.55,3.19,z+s*4.46),(x+5.55,4.73,z),(x-5.55,4.73,z),SNOW,'snowroof')
  for i in range(13):
   xx=x-5.25+i*.85;m.sphere(xx,3.2,z+s*4.45,.42,SNOW,'snow',.24)
   if i%3==0:m.cylinder(xx,2.98,z+s*4.45,.035,.21,ICE,'ice',5)
 snow(m,x+2.4,2.70,z+4.98,3.72,2.25,.11)
 for xx in [-3.2,-.55]:snow(m,x+xx,1.06,z+4.32,1.82,.34,.09)
def stree(m,x,z,s=1):
 tree(m,x,z,s)
 for i in range(8):
  a=i*2.399;rr=(.48 if i<5 else .25)*s;yy=(2.5 if i<5 else 3.0)*s;m.sphere(x+math.cos(a)*rr,yy,z+math.sin(a)*rr,.39*s,SNOW,'snow',.37)
 mound(m,x,z,.65*s,.03,.12*s)
def palm(m,x,z,h=5,ang=.4):
 tip=(x+h*.14,h,z+h*.08)
 for i in range(16):
  a=i/16;b=(i+1)/16;p=(x+h*.14*a*a,h*a,z+h*.08*a*a);q=(x+h*.14*b*b,h*b,z+h*.08*b*b);_beam(m,p,q,.16-.065*a,.16-.065*b,'#927c62','trunk',9);m.cylinder(*[p[0],p[1],p[2]],.165-.065*a,.035,'#6b5e51','ring',9)
 for j in range(10):
  a=j*math.tau/10+ang;L=h*(.48+.08*math.sin(j*2));side=np.array([-math.sin(a),0,math.cos(a)])
  def pt(u):return np.array([tip[0]+math.cos(a)*L*u,tip[1]+L*(.57*math.sin(u*math.pi)-.42*u),tip[2]+math.sin(a)*L*u])
  for k in range(12):
   u=k/12;v=(k+1)/12;p,q=pt(u),pt(v);w=L*.15*math.sin(math.pi*(u+.035));w2=L*.15*math.sin(math.pi*v)
   for s in [-1,1]:
    m.quad(tuple(p),tuple(q),tuple(q+side*s*w2-[0,.12,0]),tuple(p+side*s*w-[0,.08,0]),'#466c57' if j%2 else '#61836a','leaf')
    if (k+j)%4!=0:
     off=np.array([0,.038,0]);m.quad(tuple(p+off),tuple(q+off),tuple(q+side*s*w2*.58+off),tuple(p+side*s*w*.58+off),SNOW,'leafsnow')
   if k%2==0:_beam(m,tuple(p),tuple(q),.022,.014,'#b2c3a3','rib',5)
 for i in range(4):m.sphere(tip[0]+.23*math.cos(i*1.57),h-.15,tip[2]+.23*math.sin(i*1.57),.14,'#76684d','coconut')
def bench(m,x,z):
 for a in [-.65,.65]:box(m,x+a,.02,z,.11,.42,.48,'#425560');box(m,x+a,.4,z-.18,.09,.50,.08,'#425560')
 for i in range(4):box(m,x,.44,z-.18+i*.12,1.55,.055,.11,'#a47a59');box(m,x,.58+i*.10,z-.22,1.55,.085,.055,'#a47a59')
 snow(m,x,.495,z,1.52,.45,.07)
def street():
 m=Mesh();ground(m,100);box(m,0,-.015,0,7.8,.025,84,'#425a69','road')
 for s in [-1,1]:
  box(m,s*4.7,.01,0,1.55,.15,84,'#9aadb8');snow(m,s*4.8,.16,0,1.4,84,.08)
  for i in range(8):
   z=13-i*7;stree(m,s*6.4,z,1.15);lamp(m,s*4.7,z,1 if s>0 else -1)
   if i%2==0:bench(m,s*5.7,z-2)
  for i in range(4):snowhouse(m,s*12.3,11-i*13,['#b86e57','#7c9fa2','#d2bc91','#9caba6'][(i+(s>0))%4])
  for i in range(4):
   z=-15-i*10;h=13+(i*7)%17;x=s*(22+i%2*4);building(m,dict(x=x,z=z,w=8,d=8,h=h,c=['#7e9aaf','#8d9a9d','#b5a68f'][i%3],id=f'tower{s}{i}'));snow(m,x,h+.39,z,7.8,7.8,.12)
  for i in range(28):mound(m,s*(3.5+.15*math.sin(i)),15-i*2.2,.53,.035,.17)
  for i in range(70):box(m,s*(1.4+.08*math.sin(i)),.018,18-i*.76,.23,.005,.56,'#90a4ac')
 # Accumulated slush is evaluated in the raster shader in world coordinates.
 for i in range(20):box(m,0,.038,-37+i*3.7,.12,.015,1.8,'#e3cc88')
 for x,z,c in [(-2.8,-8,'#bc7462'),(2.65,-18,'#708ca9'),(-2.8,-30,'#c7b6a0')]:vehicle(m,x,z,c);snow(m,x,1.51,z-.1,1.31,1.06,.08)
 return m
def monas():
 m=Mesh();ground(m,140)
 for y,w,h in [(0,21,.28),(.28,18,.32),(.6,14,.6),(1.2,10,.6)]:box(m,0,y,-2,w,h,w,'#a5b7c2');snow(m,0,y+h,-2,w-.1,w-.1,.05)
 box(m,0,1.8,-2,5.1,1.2,5.1,'#e3dbcb');P=[(-2.55,-2.55),(2.55,-2.55),(2.55,2.55),(-2.55,2.55)];Q=[(-4.2,-4.2),(4.2,-4.2),(4.2,4.2),(-4.2,4.2)]
 for i in range(4):
  j=(i+1)%4;m.quad((P[i][0],3,-2+P[i][1]),(P[j][0],3,-2+P[j][1]),(Q[j][0],4.2,-2+Q[j][1]),(Q[i][0],4.2,-2+Q[i][1]),'#e6ded0','cup')
 box(m,0,4.2,-2,8.4,.28,8.4,'#eee7d9');snow(m,0,4.48,-2,8.3,8.3,.08)
 P=[(-1.17,-1.17),(1.17,-1.17),(1.17,1.17),(-1.17,1.17)];Q=[(-.7,-.7),(.7,-.7),(.7,.7),(-.7,.7)]
 for i in range(4):
  j=(i+1)%4;m.quad((P[i][0],4.5,-2+P[i][1]),(P[j][0],4.5,-2+P[j][1]),(Q[j][0],22,-2+Q[j][1]),(Q[i][0],22,-2+Q[i][1]),['#eee8dc','#c9d3d5','#dbddda','#e9e4d8'][i],'shaft')
 box(m,0,22,-2,2.1,.32,2.1,'#c9bb93');box(m,0,22.32,-2,1.5,.28,1.5,'#b69a5c')
 for i in range(7):
  a=i*2.399;m.sphere(.4*math.cos(a),23.1+.24*math.sin(i),-2+.4*math.sin(a),.42,'#d7aa48','metal:flame',1.9);_beam(m,(.4*math.cos(a),23,-2+.4*math.sin(a)),(.38*math.cos(a)+.2,24.5-.2*(i%3),-2+.35*math.sin(a)),.27,.018,'#f0c765','metal:flame',7)
 for x in [-13,-9,9,13]:
  for z in [8,-3,-14]:stree(m,x,z,1.1);lamp(m,x,z,1)
 for i in range(8):
  x=-38+i*10;h=8+(i*7)%15;building(m,dict(x=x,z=-36,w=7,d=7,h=h,c=['#8d9ca7','#6c8899','#a4a9a5'][i%3],id=f'far{i}'))
 return m
def beach():
 m=Mesh();box(m,0,-.22,6,100,.20,44,'#e2eaf0','snowground');box(m,0,-.29,-39,130,.25,48,'#40869d','road')
 for i in range(11):
  z=-16-i*2.2
  for j in range(32):
   x=-48+j*3;zz=z+.45*math.sin(j*.61+i);m.quad((x,.005,zz),(x+3,.005,zz+.25),(x+3,.005,zz+.48),(x,.005,zz+.25),'#b8dae1' if i%3==0 else '#6fa8b8','foam')
 for x,z,h,a in [(-5,1,5.2,.4),(4,-3,6,1.4),(-10,-7,4.4,.6),(11,5,6.6,1.8),(14,-10,5.5,2),(-17,8,5.8,.8)]:palm(m,x,z,h,a)
 for s in [-1,1]:
  x=s*2.65;z=-9
  for i in range(7):
   w=2.2-i*.20;d=2.2-i*.18;yy=.45+i*.57;box(m,x+s*i*.08,yy,z,w,.57,d,'#7f7770' if i%2 else '#998b7c');snow(m,x+s*i*.08,yy+.57,z,w+.14,d+.14,.07)
   for k in range(3):box(m,x+s*i*.08+(k-1)*w*.26,yy+.08,z+d/2+.035,w*.15,.36,.06,'#655e58')
   box(m,x+s*i*.08,yy+.48,z,w+.22,.095,d+.22,'#82796c')
  box(m,x,0,z,2.65,.45,2.6,'#958a80');snow(m,x,.45,z,2.65,2.6,.05)
 for i in range(7):box(m,0,.015,4-i*1.4,1.75,.055,1,'#b5b1a5')
 return m
def park():
 m=Mesh();ground(m,60)
 for x,z in [(-4,-1),(4,-3),(-6,-8),(5,-10),(-9,-13),(10,-14)]:stree(m,x,z,1.4)
 for x in [-4.4,4.4]:bench(m,x,-4);lamp(m,x,-7,1)
 for i in range(4):snowhouse(m,-16+i*11,-20,['#c59578','#8eaaa7','#c1af8b','#9a8e82'][i])
 for y,r in [(.48,.62),(1.24,.48),(1.90,.36)]:m.sphere(-2.1,y,-.7,r,SNOW,'snowman')
 for x in [-2.22,-1.98]:m.sphere(x,1.96,-.38,.045,'#252e39','eyes')
 _beam(m,(-2.1,1.86,-.37),(-2.1,1.83,-.06),.065,.005,'#d88749','nose',8)
 for y in [1.07,1.27,1.48]:m.sphere(-2.1,y,-.28,.046,'#394550','buttons')
 m.cylinder(-2.1,2.2,-.7,.40,.065,'#3a4656','hat',20);m.cylinder(-2.1,2.265,-.7,.25,.33,'#3a4656','hat',20)
 for s in [-1,1]:_beam(m,(-2.1+s*.42,1.3,-.7),(-2.1+s*.89,1.65,-.68),.038,.018,'#795f47','arm',7)
 return m
def farm(banana=False):
 m=Mesh();ground(m,60)
 for j in range(8):
  z=5-j*3.1;box(m,0,-.008,z,25,.025,2.6,'#8a9481');snow(m,0,.017,z,24.9,2.52,.045)
  for i in range(12):
   x=-11.5+i*2.05
   if banana:
    if j%2 or i%2:continue
    h=1.75+.22*math.sin(i+j);_beam(m,(x,.045,z),(x+.12,h,z),.09,.06,'#75865a','stem',8)
    for k in range(6):
     a=k*math.tau/6+.2;L=1.4+.2*math.sin(k);p=np.array([x+.12,h,z]);v=np.array([math.cos(a),0,math.sin(a)]);side=np.array([-math.sin(a),0,math.cos(a)])
     for u in range(7):
      f=u/7;g=(u+1)/7;p1=p+v*L*f+[0,.32*math.sin(f*math.pi)-.8*f*f,0];p2=p+v*L*g+[0,.32*math.sin(g*math.pi)-.8*g*g,0];w=.24*math.sin(f*math.pi);w2=.24*math.sin(g*math.pi)
      m.quad(tuple(p1-side*w),tuple(p1+side*w),tuple(p2+side*w2),tuple(p2-side*w2),'#788b56' if (k+u)%2 else '#a1a16a','leaf');off=np.array([0,.026,0]);m.quad(tuple(p1+off-side*w*.65),tuple(p1+off+side*w*.65),tuple(p2+off+side*w2*.65),tuple(p2+off-side*w2*.65),SNOW,'leafsnow')
   else:
    for k in range(7):
     a=k*2.399;xx=x+.12*math.cos(a);zz=z+.12*math.sin(a);h=.53+.14*math.sin(i+j+k);end=(xx+.17*math.cos(a),h,zz+.17*math.sin(a));_beam(m,(xx,.045,zz),end,.013,.008,'#8a8c58','rice',5)
     for l in range(3):m.bevel(end[0]+l*.022*math.cos(a),h-l*.036,end[2]+l*.022*math.sin(a),.035,.065,.035,.008,'#b7a36c','grain')
 for x in [-12,12]:
  for z in [-25,-13,8]:stree(m,x,z,1.5)
 snowhouse(m,0,-28,'#bfaa8b');return m
def power():
 m=Mesh();ground(m,65);box(m,0,0,-4,17,.12,16,'#99a7ac');snow(m,0,.12,-4,16.8,15.8,.06)
 for x in [-5,0,5]:
  z=-5
  for s in [-1,1]:_beam(m,(x+s*.78,.12,z),(x+s*.15,8,z),.11,.09,'#627581','metal:pylon',6)
  for j in range(8):
   y=j+.5;w=.78-.63*y/8;_beam(m,(x-w,y,z),(x+w,y+.9,z),.055,.05,'#788b94','metal:brace',5);_beam(m,(x+w,y,z),(x-w,y+.9,z),.055,.05,'#788b94','metal:brace',5)
  for y in [5.7,7.1]:
   box(m,x,y,z,3,.1,.13,'#81939c','metal:arm')
   for a in [-1.2,1.2]:
    for j in range(5):m.cylinder(x+a,y-.12-j*.075,z,.12,.042,'#e1e4db','insulator',10)
  box(m,x,.16,-1,2.3,1.7,1.6,'#627d81');snow(m,x,1.86,-1,2.4,1.7,.09)
  for j in range(11):box(m,x-1+j*.20,.27,-.13,.09,1.45,.13,'#4a646b')
  for a in [-.65,0,.65]:m.cylinder(x+a,1.86,-1,.13,.45,'#c6d3ce','insulator',12)
 for y in [5.3,6.7]:
  for x0 in [-5,0]:
   for a in [-1.2,1.2]:
    for j in range(15):
     u=j/15;v=(j+1)/15;_beam(m,(x0+a+u*5,y-.42*math.sin(math.pi*u),-5),(x0+a+v*5,y-.42*math.sin(math.pi*v),-5),.022,.022,'#333e49','cable',5)
 return m
def roomcold():
 m=Mesh();room(m,5.6,5.5,3.05,'#c2b09a','#ad9e8b',.55);m.groups.pop('back_wall',None)
 # Wall with a physical opening, framing and sill. Outdoor house visible beyond the window.
 for x,y,w,h in [(-2.49,0,.62,3.05),(1.65,0,2.3,3.05),(-.85,0,2.66,1.06),(-.85,2.57,2.66,.48)]:box(m,x,y,-2.75,w,h,.18,'#bda994','back_wall')
 for x in [-2.17,.47,-.85]:box(m,x,1.02,-2.63,.085,1.59,.20,'#e5d6bd','frame')
 for y in [1.02,1.78,2.57]:box(m,-.85,y,-2.63,2.73,.085,.20,'#e5d6bd','frame')
 box(m,-.85,.99,-2.48,2.9,.075,.34,'#d3c0a5','sill')
 # Left sash slides open in shot 02. Only narrow frost on glass, leaving view visible.
 for xx in [-2.06,-.92]:box(m,xx,1.12,-2.50,.075,1.37,.075,'#e2d1b6','sash')
 for yy in [1.12,1.78,2.42]:box(m,-1.49,yy,-2.50,1.21,.055,.075,'#e2d1b6','sash')
 box(m,-.96,1.72,-2.43,.04,.18,.07,'#a28a6d','sash')
 box(m,-.85,-.21,-12,26,.20,22,'#dce9f2','snowground');snowhouse(m,-.6,-13,'#a58c74');stree(m,-4.5,-7.7,1.1);stree(m,3.8,-9,1.4)
 # distant sky card only behind geometry outside the window, with a true aperture.
 box(m,0,0,-26,45,19,.05,'#a7c7d9','skywall')
 for x in [-2.23,.53]:
  for j in range(5):box(m,x+j*.075,1,-2.43+math.sin(j)*.035,.075,1.74,.10,'#83a2a0' if j%2 else '#658d90')
 m.bevel(1.25,.12,-1.75,1.9,.50,.95,.10,'#a77e62','sofa');m.bevel(1.25,.57,-2.08,1.9,.72,.31,.09,'#b19477','sofa')
 for x in [.43,2.08]:m.bevel(x,.49,-1.74,.25,.39,.94,.09,'#a98b70','armrest')
 m.bevel(1.2,.61,-1.62,.84,.07,.60,.08,'#7b9eae','blanket');table(m,1.35,0,.95,.75,.43,'#bda17d','table');m.cylinder(1.15,.43,.05,.095,.13,'#e8e2d0','cup',15)
 m.bevel(-1.75,.02,.15,.62,.80,.36,.05,'#57626b','heater');box(m,-1.75,.17,.343,.52,.57,.02,'#333e47')
 for i in range(7):box(m,-1.75,.20+i*.075,.36,.47,.022,.02,'#dba36b','emit:heater')
 box(m,0,.012,1.1,2.2,.012,1.65,'#7a8c8e');return m
@njit(cache=True)
def depth_atlas(tris,size):
 out=np.full((size,size),-1e6,np.float32)
 for t in tris:
  ax,ay,az=t[0];bx,by,bz=t[1];cx,cy,cz=t[2];den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if abs(den)<1e-8:continue
  for y in range(max(0,int(math.floor(min(ay,by,cy)))),min(size-1,int(math.ceil(max(ay,by,cy))))+1):
   for x in range(max(0,int(math.floor(min(ax,bx,cx)))),min(size-1,int(math.ceil(max(ax,bx,cx))))+1):
    a=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den;b=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den;c=1-a-b
    if a>=0 and b>=0 and c>=0:
     z=a*az+b*bz+c*cz
     if z>out[y,x]:out[y,x]=z
 return out
def export(n,m,shadow=True):
 chunks=[]; ranges=[]; offset=0
 for g,ts in m.groups.items():
  a=np.array([t[:3] for t in ts],np.float32);c=np.array([t[3] for t in ts],np.float32)/255;norm=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);l=np.linalg.norm(norm,axis=1);ok=l>1e-7;flag=1 if g.startswith('emit:') else -1 if g.startswith(('glass:','far_glass')) else -2 if g.startswith('paint:') else -3 if g in ('road','floor') else -4 if g.startswith('metal:') else -5 if g in ('snow','snowroof','snowground','slush','leafsnow','ice','frost') else 0;chunks.append(np.concatenate([a[ok].reshape(-1,9),c[ok],norm[ok]/l[ok,None],np.full((sum(ok),1),flag,np.float32)],1)); count=int(sum(ok));
  if g in ('leaf','leafsnow','rib','foam','rice','grain','sash'):ranges.append(dict(group=g,start=offset,count=count))
  offset+=count
 arr=np.concatenate(chunks).astype('<f4');arr.tofile(OUT/(n+'.bin'));(OUT/(n+'.motion.json')).write_text(json.dumps(ranges))
 if shadow:
  sun=np.array([-.57,.72,.49],np.float32);sun/=np.linalg.norm(sun);r=np.cross([0,1,0],sun);r/=np.linalg.norm(r);u=np.cross(sun,r);p=arr[:,:9].reshape(-1,3,3)@np.stack([r,u,sun],1).astype(np.float32);lo=p[:,:,:2].min((0,1))-1;hi=p[:,:,:2].max((0,1))+1;size=1536;scale=(size-2)/(hi-lo);p[:,:,:2]=(p[:,:,:2]-lo)*scale+1;depth_atlas(p,size).astype('<f4').tofile(OUT/(n+'.shadow'));(OUT/(n+'.json')).write_text(json.dumps(dict(size=size,r=r.tolist(),u=u.tolist(),sun=sun.tolist(),lo=lo.tolist(),scale=scale.tolist())))
 print(n,len(arr),flush=True);return dict(name=n,triangles=len(arr),shadow=shadow)
if __name__=='__main__':
 report=[export(n,f(),sh) for n,f,sh in [('street',street,True),('monas',monas,True),('beach',beach,True),('park',park,True),('rice',lambda:farm(False),True),('banana',lambda:farm(True),True),('power',power,True),('roomcold',roomcold,False)]]
 m=Mesh();vehicle(m,0,0,'#b96c52');snow(m,0,1.51,-.1,1.31,1.06,.065);report.append(export('movingcar',m,False));(OUT/'manifest.json').write_text(json.dumps(report,indent=2))
