import json, math, random
from pathlib import Path
from geometry import Mesh
ROOT=Path(__file__).resolve().parents[1]

def window(m,x,y,z,w,h,side,g,glass='#557d8b',frame='#e6e4d8',lit=False):
    # Recessed reveal, physical frame, inset glass, sill, and mullions.
    # `lit` = one of the few warm windows still on at dawn (emit flag).
    def q(u,v,depth,a,b,t,c,group=g):
        if side=='front': m.box(x+u,y+v,z+depth,a,b,t,c,group)
        elif side=='back': m.box(x-u,y+v,z-depth,a,b,t,c,group)
        elif side=='right': m.box(x+depth,y+v,z-u,t,b,a,c,group)
        else: m.box(x-depth,y+v,z+u,t,b,a,c,group)
    def plane(u,v,depth,a,b,c,group=g):
        cs=[(u-a/2,v),(u+a/2,v),(u+a/2,v+b),(u-a/2,v+b)]
        if side=='front': pts=[(x+cu,y+cv,z+depth) for cu,cv in cs]
        elif side=='back': pts=[(x-cu,y+cv,z-depth) for cu,cv in cs]
        elif side=='right': pts=[(x+depth,y+cv,z-cu) for cu,cv in cs]
        else: pts=[(x-depth,y+cv,z+cu) for cu,cv in cs]
        m.quad(*pts,c,group)
    plane(0,-.03,.012,w+.14,h+.10,'#5d5a4e')                      # dark reveal / shadow gap
    q(0,0,.045,w,h,.07,frame)                                     # frame block
    q(0,.08,.088,w-.16,h-.16,.035,'#e8c98f' if lit else glass,
      f"emit:window:{g}:{x:.2f}:{y:.2f}:{z:.2f}" if lit else f"glass:{g}:{x:.3f}:{y:.3f}:{z:.3f}:{side}")
    q(0,.06,.112,.045,h-.12,.035,frame); q(0,h*.52,.112,w-.12,.045,.035,frame)
    q(0,-.055,.13,w+.16,.07,.26,frame)                            # projecting sill
    plane(0,h+.015,.085,w+.12,.09,frame)                          # header / lintel cap

def building(m,b):
    x,z,w,d,h=(b[k] for k in ('x','z','w','d','h')); c=b['c']; trim=b.get('trim','#68888a'); g=b['id']; low=h<7
    m.bevel(x,0,z,w,h,d,.14,c,g); m.box(x,0,z,w+.12,.25,d+.12,'#aaa99d',g)
    m.box(x,h-.10,z,w+.32,.24,d+.32,trim,g); m.box(x,h+.14,z,w+.12,.24,d+.12,c,g)
    m.box(x,h+.38,z,w*.40,.30,d*.35,'#a6afb0',g)
    m.cylinder(x+w*.28,h+.38,z-d*.22,.42,.75,'#98a4a6',g,10)       # rooftop water tank
    m.box(x-w*.30,h+.38,z+d*.20,.09,1.7,.09,'#72868c',g)           # antenna mast
    accent=['#38616e','#8c5a44','#497179','#6d7a52'][abs(int(x+z))%4]
    m.box(x,h+.72,z+d/2+.10,w*.52,.62,.10,accent,g)                # rooftop sign board
    m.box(x,h+.90,z+d/2+.16,w*.40,.10,.03,'#e4dcc2',g)
    m.box(x-w/2+.45,0,z+d/2+.03,.85,h-.25,.06,accent,g)            # facade accent panel
    m.cylinder(x+w/2-.35,0,z+d/2+.14,.055,h-.3,'#7b8a8e',g,8)      # facade pipe
    if not low:
        levels=max(2,int(h/2.7)); step=h/levels
        for l in range(levels):
            yy=l*step+.58
            for j in range(max(2,int(w/2.3))):
                n=max(2,int(w/2.3)); xx=x-w/2+(j+.5)*w/n
                window(m,xx,yy,z+d/2,min(1.45,w/n-.32),step-.95,'front',g,glass=['#537987','#618a97','#426673'][(j+l)%3])
                window(m,xx,yy,z-d/2,min(1.45,w/n-.32),step-.95,'back',g)
            for side,xx in [('left',x-w/2),('right',x+w/2)]:
                n=max(2,int(d/2.5))
                for j in range(n): window(m,xx,yy,z-d/2+(j+.5)*d/n,min(1.4,d/n-.35),step-.95,side,g)
            if l>0: m.box(x,l*step-.06,z,w+.09,.10,d+.09,trim,g)
            if l>0 and l%2==1:                                     # front balconies + AC units
                for j in range(max(2,int(w/2.3))):
                    n=max(2,int(w/2.3)); xx=x-w/2+(j+.5)*w/n
                    m.box(xx,yy-.16,z+d/2+.42,1.55,.09,.85,'#b9beb4',g)
                    m.box(xx,yy+.42,z+d/2+.82,1.55,.06,.05,trim,g)
                    for dx in [-.72,0,.72]: m.box(xx+dx,yy-.10,z+d/2+.82,.045,.52,.045,trim,g)
                    m.box(xx+.95,yy+.05,z+d/2+.16,.52,.42,.30,'#aeb6b2',g)
    else:
        m.box(x,.18,z+d/2+.04,w-.65,2.45,.15,trim,g)
        n=max(2,int(w/2.4))
        for j in range(n):
            xx=x-w/2+(j+.5)*w/n
            window(m,xx,.35,z+d/2+.10,w/n-.22,2.1,'front',g,'#486f79','#e4dfc8')
        m.box(x,2.74,z+d/2+.48,w+.2,.22,1.25,trim,g); m.box(x,3.05,z+d/2+.10,w-.65,.58,.18,trim,g)
        for xx in [x-w*.44,x+w*.44]: m.box(xx,.1,z+d/2+.76,.11,2.6,.11,'#8e9891',g)
        for xx in [-1,1]: window(m,x+xx*w*.22,3.55,z+d/2,.9,.52,'front',g)
        for side,xx in [('left',x-w/2),('right',x+w/2)]:
            for zz in [-d*.25,d*.25]: window(m,xx,1.05,z+zz,1.45,1.5,side,g)

def _blob(m,x,y,z,r,c,g,sy=1.12,n=8,rows=5,phase=0):
    # Low-segment faceted foliage cluster (cheaper than Mesh.sphere 10x6).
    # Phase varies the silhouette so repeated clusters never read as clones.
    def p(i,j):
        a=i*2*math.pi/n; b=-math.pi/2+j*math.pi/rows
        wob=1+.075*math.sin(i*2.7+j*1.9+phase)+.045*math.sin(i*4.3-j*2.6+phase*1.7)
        return (x+r*wob*math.cos(b)*math.cos(a),y+r*sy*math.sin(b),z+r*wob*math.cos(b)*math.sin(a))
    for j in range(rows):
        for i in range(n): m.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),c,g)

def _beam(m,p1,p2,r1,r2,c,g,n=7):
    # Tapered tube between two points (branches, twigs, rails).
    ax,ay,az=(p2[0]-p1[0],p2[1]-p1[1],p2[2]-p1[2])
    ln=math.sqrt(ax*ax+ay*ay+az*az)
    if ln<1e-9: return
    ax,ay,az=ax/ln,ay/ln,az/ln
    rx,ry,rz=(0,1,0) if abs(ay)<.9 else (1,0,0)
    ux,uy,uz=ay*rz-az*ry,az*rx-ax*rz,ax*ry-ay*rx
    ul=math.sqrt(ux*ux+uy*uy+uz*uz); ux,uy,uz=ux/ul,uy/ul,uz/ul
    vx,vy,vz=ay*uz-az*uy,az*ux-ax*uz,ax*uy-ay*ux
    rings=[]
    for p,r in [(p1,r1),(p2,r2)]:
        rings.append([(p[0]+r*(math.cos(a)*ux+math.sin(a)*vx),
                       p[1]+r*(math.cos(a)*uy+math.sin(a)*vy),
                       p[2]+r*(math.cos(a)*uz+math.sin(a)*vz))
                      for a in [i*2*math.pi/n for i in range(n)]])
    for i in range(n):
        j=(i+1)%n; m.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i],c,g)

def tree(m,x,z,scale=1,g='trees'):
    # Layered street tree: low soil pit with stone edging (never a tall
    # planter box), tapered leaning trunk with bark ridges, readable
    # primary/secondary branches, and seventeen small offset foliage
    # clusters in four tiers instead of one giant low-poly lump.  Overall
    # canopy is ~25% narrower than the old five-blob version and has real
    # gaps so branches and sky show through.
    s=scale
    seed=abs(math.sin(x*12.9898+z*78.233))*43758.5453
    frac=lambda k: (seed*(k+1)*.6180339887)%1.0
    lean=(frac(1)-.5)*.10*s; lean_z=(frac(2)-.5)*.08*s
    # Soil pit + segmented stone edging, proportional to the trunk.
    m.cylinder(x,0,z,.46*s,.055*s,'#5e4c38',g,8)
    m.cylinder(x,.045*s,z,.40*s,.025*s,'#6d5942',g,8)
    for i in range(7):
        a=i*2*math.pi/7+frac(3)*.4
        m.box(x+.50*s*math.cos(a),0,z+.50*s*math.sin(a),.30*s,.085*s,.13*s,
              '#a89a81' if i%2 else '#9a8a74',g)
    for i in range(5):                                             # root flares
        a=i*2*math.pi/5+frac(4)
        _beam(m,(x,.16*s,z),(x+.30*s*math.cos(a),.015*s,z+.30*s*math.sin(a)),
              .075*s,.028*s,'#6d5942',g,5)
    # Tapered trunk in stacked, slightly offset sections.
    trunk=[(0,0,.20,.20),(0,.16,.155,.52),(.35,.62,.125,.58),(.7,1.14,.098,.56),(1,1.62,.074,.42)]
    for k in range(len(trunk)-1):
        t0,y0,r0,_=trunk[k]; t1,y1,r1,_=trunk[k+1]
        _beam(m,(x+lean*t0,y0*s,z+lean_z*t0),(x+lean*t1,y1*s,z+lean_z*t1),
              r0*s,r1*s,'#7a654c' if k%2 else '#806c52',g,8)
    for i in range(4):                                             # bark ridges
        a=i*2*math.pi/4+.4
        _beam(m,(x+.155*s*math.cos(a),.10*s,z+.155*s*math.sin(a)),
              (x+lean+.075*s*math.cos(a),1.72*s,z+lean_z+.075*s*math.sin(a)),
              .020*s,.011*s,'#5e4c38',g,4)
    top=(x+lean,1.98*s,z+lean_z)
    # Seventeen clusters: lower skirt / mid / upper / crown tiers.
    tiers=[(5,2.12,.46,.36),(6,2.48,.42,.42),(4,2.82,.30,.38),(2,3.10,.13,.34)]
    greens=['#5f8558','#6b8f60','#74966a','#83a472','#678a5e','#7b9c6c','#557a52']
    clusters=[]; idx=0
    for ti,(count,yy,ring,rr) in enumerate(tiers):
        for j in range(count):
            a=j*2*math.pi/count+ti*.62+frac(5+idx)*.55
            rad=ring*s*(.82+frac(20+idx)*.36)
            cx=x+lean+rad*math.cos(a); cz=z+lean_z+rad*math.sin(a)*.88
            cy=(yy+(frac(40+idx)-.5)*.20)*s
            cr=rr*s*(.86+frac(60+idx)*.30)
            clusters.append((cx,cy,cz,cr,idx)); idx+=1
    # Primary branches from the trunk head into each tier, then twigs.
    for cx,cy,cz,cr,i in clusters:
        if i<11:                                                   # lower/mid tiers
            start_y=(1.42+ (i%5)*.13)*s
            mid=(x+lean+(cx-x-lean)*.52,(start_y+cy)/2+.06*s,z+lean_z+(cz-z-lean_z)*.52)
            _beam(m,(x+lean*.9,start_y,z+lean_z*.9),mid,.052*s,.034*s,'#75604a',g,5)
            _beam(m,mid,(cx,cy-cr*.28,cz),.032*s,.016*s,'#6d5942',g,4)
            if i%2==0:                                             # outer twig
                _beam(m,mid,(cx+(cx-x)*.35,cy+cr*.30,cz+(cz-z)*.35),
                      .018*s,.008*s,'#5e4c38',g,4)
        else:                                                      # upper/crown twigs
            px,py,pz,pr,_=clusters[i-6]
            _beam(m,(px,py,pz),(cx,cy-cr*.25,cz),.020*s,.010*s,'#6d5942',g,4)
    _beam(m,(x+lean,1.80*s,z+lean_z),top,.060*s,.034*s,'#75604a',g,7)
    for cx,cy,cz,cr,i in clusters:
        _blob(m,cx,cy,cz,cr,greens[(i+int(frac(80+i)*3))%len(greens)],g,
              .80+frac(90+i)*.22,6,3,phase=frac(100+i)*6.28)
    # A few darker underside puffs give the canopy depth from street level.
    for cx,cy,cz,cr,i in clusters[::4]:
        _blob(m,cx,cy-cr*.52,cz,cr*.62,'#4f7050',g,.72,5,2,phase=i*1.3)

def lamp(m,x,z,sign=1):
    g='street_lamps'
    m.box(x,0,z,.30,.34,.30,'#57666c',g)                       # base plinth
    m.cylinder(x,.30,z,.085,1.9,'#68777d',g,8)
    m.cylinder(x,2.15,z,.062,1.85,'#71828a',g,8)                   # tapered upper pole
    for i in range(2):                                             # curved arm, stepped
        m.box(x+sign*(.20+i*.34),3.96+i*.07,z,.42,.065,.075,'#68777d',g)
    m.bevel(x+sign*.86,3.98,z,.46,.13,.26,.05,'#4d5c62',g)         # head housing
    m.quad((x+sign*.68,3.97,z-.09),(x+sign*1.04,3.97,z-.09),(x+sign*1.04,3.97,z+.09),(x+sign*.68,3.97,z+.09),'#f2e3b4',f'emit:street:{x}:{z}')  # lens
    m.quad((x-.065,1.05,z+.085),(x+.065,1.05,z+.085),(x+.065,1.27,z+.085),(x-.065,1.27,z+.085),'#46545a',g)  # hatch

def car(m,x,z,col='#cc7957',g='parked_car'):
    # Parked sedan for city/residential sets: solid body, framed greenhouse,
    # round wheels in dark arches. (Hero cars use build.vehicle.)
    paint='paint:'+g
    m.bevel(x,.24,z,1.86,.70,4.02,.20,col,paint)                   # lower body
    m.bevel(x,.88,z+1.28,1.70,.10,1.30,.16,col,paint)              # hood deck
    m.bevel(x,.90,z-1.42,1.72,.10,1.05,.16,col,paint)              # trunk deck
    m.bevel(x,.94,z-.08,1.58,.52,2.10,.20,'#2b363e',g)             # cabin core / frames
    for side in [-1,1]:
        xx=x+side*.80
        m.box(xx,1.00,z+.42,.035,.40,.78,'#4c6a78','glass:'+g)     # front side glass
        m.box(xx,1.00,z-.48,.035,.40,.72,'#435f6e','glass:'+g)     # rear side glass
        m.box(xx,.97,z-.03,.045,.47,.10,'#232d33',g)               # B-pillar
        m.box(x+side*.94,.36,z,.04,.13,2.30,'#2e3a40',g)           # side skirt
        for zz in [-.72,.30]: m.box(x+side*.945,.78,z+zz,.03,.045,.22,'#aeb8b6','metal:handle')
        m.box(x+side*.90,1.00,z+.86,.16,.035,.05,'#232d33',g)      # mirror stalk
        m.bevel(x+side*1.00,1.00,z+.86,.11,.105,.19,.035,col,paint)  # mirror, proportional
        m.box(x+side*1.00,.982,z+.86,.105,.024,.17,'#232d33',g)    # mirror lower cap
        m.box(x+side*1.00,1.018,z+.762,.085,.078,.018,'#a9c6cd','glass:'+g)
    m.quad((x-.72,.98,z+.96),(x+.72,.98,z+.96),(x+.64,1.44,z+.42),(x-.64,1.44,z+.42),'#51707f','glass:'+g)
    m.quad((x+.70,.98,z-1.10),(x-.70,.98,z-1.10),(x-.63,1.44,z-.62),(x+.63,1.44,z-.62),'#476572','glass:'+g)
    m.bevel(x,1.43,z-.10,1.38,.075,1.14,.14,col,paint)             # roof
    for side in [-1,1]:
        for zz in [-1.22,1.22]:
            # dark arch annulus + tyre + hub (axle along X)
            for i in range(14):
                a0,a1=i*2*math.pi/14,(i+1)*2*math.pi/14
                p=lambda a,ax,r:(x+side*ax,.335+r*math.sin(a),z+zz+r*math.cos(a))
                m.quad(p(a0,.945,.34),p(a1,.945,.34),p(a1,.945,.415),p(a0,.945,.415),'#1f282e',g)
                m.quad(p(a0,.82,.335),p(a1,.82,.335),p(a1,.97,.335),p(a0,.97,.335),'#262f35','tire')
                m.tri((x+side*.955,.335,z+zz),p(a0,.955,.238),p(a1,.955,.238),'#1e262c','wheel_barrel')
                m.tri((x+side*.968,.335,z+zz),p(a0,.968,.20),p(a1,.968,.20),'#8fa2a6','metal:hub')
                m.tri((x+side*.976,.335,z+zz),p(a0,.976,.07),p(a1,.976,.07),'#c7d2d2','metal:hub_cap')
    for xx in [-.58,.58]:
        m.bevel(x+xx,.58,z+1.99,.44,.15,.09,.03,'#3a444a',g)       # headlamp housing
        m.bevel(x+xx,.605,z+2.03,.40,.10,.04,.02,'#f4e7c6',f'emit:head:{x}:{z}:{xx}')
        m.bevel(x+xx,.645,z-1.99,.46,.14,.09,.03,'#3a2321',g)      # tail housing
        m.bevel(x+xx,.67,z-2.03,.42,.08,.04,.018,'#a83e34',f'emit:tail:{x}:{z}:{xx}')
        m.box(x+xx,.735,z-2.045,.40,.02,.025,'#cf6a55',f'emit:tail:{x}:{z}:{xx}')
    m.box(x,.52,z+2.02,.72,.16,.05,'#2c383f',g)                    # grille
    m.bevel(x,.32,z+1.98,1.62,.18,.14,.05,col,paint)               # front bumper, painted
    m.bevel(x,.32,z-1.98,1.62,.18,.14,.05,col,paint)               # rear bumper, painted
    m.bevel(x,.20,z-1.97,1.40,.12,.13,.04,'#2e3a40',g)             # rear valance
    m.box(x,.475,z-2.03,.54,.18,.035,'#2c343a',g)                  # plate recess
    m.box(x,.50,z-2.055,.42,.115,.02,'#ddd9c8',g)                  # plate

def city():
    m=Mesh();m.box(0,-.25,-24,112,.2,140,'#a6b497','ground');m.box(0,-.05,-24,11,.05,120,'#4d6067','road');m.box(0,-.048,0,105,.05,9,'#4d6067','road_cross')
    for x in [-6.4,6.4]:
        for z,d in [(-40,70),(17,24)]:
            m.box(x,0,z,1.8,.16,d,'#c7c5b6','sidewalk');m.box(x+(.85 if x<0 else -.85),.08,z,.15,.16,d,'#e2ddd0','curb')
    for z in range(-78,30,4):
        if abs(z)>6:m.box(0,.012,z,.12,.016,2.1,'#e1d8b8','road_marking')
    for z in [-5.6,5.6]:
        for x in np_range(-4.4,4.5,.95):m.box(x,.02,z,.52,.02,1.45,'#eae5d4','crosswalk')
    for b in REG['blocks']:building(m,b)
    # Distant scenery only, never overwrite the canonical IDs.
    rng=random.Random(17)
    for row in range(2):
        for j,x in enumerate([-45,-32,-19,-6,7,20,33,46]):
            h=rng.uniform(13,25);building(m,dict(id=f'scenery_{row}_{j}',x=x,z=-78-row*15,w=9,d=9,h=h,c=['#a6b8bc','#c4bdb1','#9aafb6'][j%3],trim='#85999e'))
    for z in [-63,-52,-39,-22,-12,11,23]:
        for x in [-7.8,7.8]:tree(m,x,z,.75);lamp(m,x-0.7 if x>0 else x+.7,z+4, -1 if x>0 else 1)
    for x,z,c in [(-3.8,-12,'#c16d52'),(3.8,11,'#d5b45f'),(-3.8,-30,'#7496a6')]:car(m,x,z,c)
    return m

def np_range(a,b,s):
    while a<b:yield a;a+=s

def house_mesh(m,x,z,g='house',color='#e7d6b5'):
    # Deterministic per-house variation (same anchor/size as baseline).
    seed=int(abs(x*7+z*3))%4
    trim=['#f0e4c9','#dfe4d2','#e8d3b8','#d8e2e0'][seed]
    roof=['#9e6752','#8a5f4e','#a5715a','#7e5a4c'][seed]
    shutter=['#5f7a6d','#6d7f8c','#7a6650','#66755e'][seed]
    m.box(x,0,z,10.4,.34,8.2,'#9b9584',g)                          # foundation plinth
    m.box(x,.30,z,10.4,2.8,8.2,color,g)
    for i in range(6):                                             # front siding shadow lines
        yy=.62+i*.44; m.quad((x-5.21,yy,z+4.115),(x+5.21,yy,z+4.115),(x+5.21,yy+.035,z+4.115),(x-5.21,yy+.035,z+4.115),'#b7a98f',g)
    for sx in [-5.14,5.14]:                                        # corner boards
        m.box(x+sx,.30,z+4.06,.20,2.8,.20,trim,g); m.box(x+sx,.30,z-4.06,.20,2.8,.20,trim,g)
    m.gable(x,3.1,z,11.0,8.8,1.5,roof,g);m.box(x,3.02,z,11.0,.16,8.8,'#b88061',g)
    for sgn in [1,-1]:                                             # shingle rows following slope
        for i in range(5):
            zz=sgn*(4.05-i*.82); yy=3.22+i*.285
            m.quad((x-5.45,yy,z+zz),(x+5.45,yy,z+zz),(x+5.45,yy+.05,z+zz-sgn*.30),(x-5.45,yy+.05,z+zz-sgn*.30),
                   '#8a5a46' if i%2 else '#96654e',g)
        m.box(x,3.0,z+sgn*4.42,11.05,.14,.10,'#6e5648',g)          # fascia / gutter
    m.box(x,4.56,z,11.05,.12,.20,'#755242',g)                      # ridge cap
    for sx in [-5.48,5.48]:                                        # gable vent louvers
        for i in range(3): m.box(x+sx,3.55+i*.17,z,.06,.07,.62,'#5d4c3e',g)
    for j,xx in enumerate([-3.2,-.55]):
        window(m,x+xx,1.12,z+4.1,1.75,1.25,'front',g,lit=(seed==1 and j==0))
        for sx in [-1.12,1.12]:                                    # shutters with slats
            m.box(x+xx+sx,1.10,z+4.16,.42,1.30,.06,shutter,g)
            for i in range(3):
                yy=1.28+i*.36; m.quad((x+xx+sx-.17,yy,z+4.20),(x+xx+sx+.17,yy,z+4.20),(x+xx+sx+.17,yy+.04,z+4.20),(x+xx+sx-.17,yy+.04,z+4.20),'#4c5a52',g)
        m.box(x+xx,.86,z+4.30,1.85,.20,.34,'#8a6f52',g)           # flower box
        for dx in [-.5,.05,.58]: _blob(m,x+xx+dx,1.06,z+4.32,.19,'#6d8f5e',g,1.0,6,3)
    if seed in (0,2):                                              # dormer on front slope
        dx=-1.9 if seed==0 else 1.4
        m.box(x+dx,3.28,z+3.05,1.35,1.05,1.15,color,g)
        m.gable(x+dx,4.30,z+3.05,1.55,1.35,.45,roof,g)
        window(m,x+dx,3.48,z+3.63,.78,.68,'front',g)
    if seed in (1,3):                                              # chimney + cap + flue
        m.box(x-3.8,3.1,z-1.6,.66,1.55,.66,'#a08b76',g)
        m.box(x-3.8,4.62,z-1.6,.82,.13,.82,'#7e6956',g)
        m.cylinder(x-3.8,4.72,z-1.6,.16,.22,'#5d5044',g,8)
    if seed==3:                                                    # bay window bump-out
        m.bevel(x-3.2,.30,z+4.45,2.3,2.05,.85,.18,color,g)
        window(m,x-3.2,.95,z+4.88,1.55,1.15,'front',g)
        m.box(x-3.2,2.38,z+4.45,2.5,.13,1.05,roof,g)
    # Front door: frame, panel mouldings, knob, kick plate, step.
    m.box(x+2.65,.16,z+4.17,1.23,2.3,.15,trim,g);m.box(x+2.65,.2,z+4.26,1.05,2.17,.1,'#77614c',g)
    for yy in [.55,1.45]: m.box(x+2.65,yy,z+4.325,.72,.68,.035,'#68533f',g)
    m.box(x+2.65,.24,z+4.325,.95,.16,.03,'#a89a7c','metal:door')
    m.box(x+2.98,1.16,z+4.36,.09,.09,.09,'#e2c58a','metal:door')
    m.box(x+2.02,1.95,z+4.30,.30,.42,.04,'#4c5a5e',g)              # house-number plaque
    m.box(x+2.4,.0,z+5.02,3.4,.20,2.02,'#cbbba3',g);m.box(x+2.4,2.52,z+4.98,3.65,.18,2.2,'#a46d51',g)
    for i in range(5):                                             # porch-roof stripes
        xx=x+.57+i*.72; m.quad((xx,2.705,z+3.88),(xx+.36,2.705,z+3.88),(xx+.36,2.705,z+6.08),(xx,2.705,z+6.08),'#96654e',g)
    for xx in [1.0,3.85]:
        m.box(x+xx,.20,z+5.82,.16,2.32,.16,trim,g)
        m.box(x+xx,.20,z+5.82,.30,.18,.30,'#a28c73',g)             # post base
    for cx,ww in [(1.45,.95),(3.55,.75)]:                          # porch rails, gap at steps
        m.box(x+cx,.80,z+5.90,ww,.07,.07,trim,g)
        for i in range(3): m.box(x+cx-ww/2+.12+i*(ww-.24)/2,.20,z+5.90,.05,.60,.05,trim,g)
    for side,xx in [('left',x-5.2),('right',x+5.2)]:
        sgn=1 if side=='right' else -1
        for i in range(6):                                         # side siding shadow lines
            yy=.62+i*.44
            m.quad((xx+sgn*.012,yy,z-4.05),(xx+sgn*.012,yy,z+4.05),(xx+sgn*.012,yy+.035,z+4.05),(xx+sgn*.012,yy+.035,z-4.05),'#b7a98f',g)
        m.box(xx+sgn*.03,2.86,z,.07,.14,8.2,trim,g)                # eaves trim band
        m.box(xx+sgn*.02,.34,z,.05,.30,8.2,shutter,g)              # plinth accent band
        window(m,xx,1.15,z-1,1.75,1.35,side,g)
        m.box(xx+sgn*.22,.28,z+1.9,.42,.62,.78,'#aeb6b2',g)        # AC unit
        m.box(xx+sgn*.45,.40,z+1.9,.04,.40,.62,'#77827e',g)
        m.cylinder(xx+sgn*.10,.30,z-3.4,.045,2.55,'#82776b',g,8)   # downpipe
    m.box(x+2.4,2.43,z+4.60,.30,.10,.24,'#ead7ab',f'emit:porch:{g}')
    # Front-yard dressing: path slabs, mailbox, hedge, garden edge.
    for i in range(3): m.box(x+2.65,.015,z+6.35+i*.62,1.05,.05,.48,'#c4bba6',g)
    m.box(x+4.35,0,z+6.15,.09,.95,.09,'#6d5b47',g)
    m.bevel(x+4.35,.92,z+6.15,.34,.30,.55,.08,'#54686e',g)
    m.box(x+4.54,1.02,z+6.15,.03,.20,.05,'#b65b47',g)              # mailbox flag
    for dx in [-4.4,-3.6,-2.8,4.6]:
        _blob(m,x+dx,.42,z+4.75,.46,'#6d8f5e',g,.85,6,3)
    m.box(x-3.6,0,z+4.78,2.6,.14,.55,'#a89a81',g)

def residential():
    m=Mesh();m.box(0,-.21,2,65,.2,44,'#9bac87','ground');m.box(0,0,10,70,.04,5.7,'#566568','street');m.box(0,.04,6.6,70,.1,1.0,'#cfc9b5','sidewalk')
    house_mesh(m,0,0);house_mesh(m,-13.5,0,'neighbor_a','#d3d7c2');house_mesh(m,13.5,0,'neighbor_b','#d9bc9e')
    for x in [-7,6.4,19,-20]:tree(m,x,4.9,.8)
    for x in [-5.2,5.2]:m.box(x,0,4.5,.22,.95,.24,'#d6c5a9','fence')
    for x in np_range(-28,30,3.0):m.box(x,.05,10,1.55,.012,.10,'#e1d8bd','road_markings')
    car(m,8,10,'#7f9aa1');return m

def room(m,w,d,h,wall='#e0d9cb',floor='#b9b6a9',tile=.8):
    m.box(0,-.16,0,w,.15,d,floor,'floor');m.box(0,0,-d/2,w,h,.18,wall,'back_wall');m.box(-w/2,0,0,.18,h,d,wall,'left_wall');m.box(w/2,0,0,.18,h,d,wall,'right_wall');m.box(0,h,0,w,.14,d,'#e7e2d8','ceiling')
    for x in np_range(-w/2,w/2,tile):m.box(x,.002,0,.012,.008,d,'#a7a89e','grout')
    for z in np_range(-d/2,d/2,tile):m.box(0,.002,z,w,.008,.012,'#a7a89e','grout')
    m.box(0,.015,-d/2+.12,w,.11,.07,'#a29f94','baseboard')

def table(m,x,z,w,d,h,c,g):
    m.bevel(x,h-.09,z,w,.10,d,.04,c,g)
    for a in [-1,1]:
        for b in [-1,1]:m.box(x+a*(w/2-.11),0,z+b*(d/2-.11),.09,h-.10,.09,'#8c795e',g)

def bedroom():
    m=Mesh();room(m,5.1,4.9,2.85,'#e0d7c6','#c6c1b1',.65)
    window(m,-.9,1.18,-2.35,1.85,1.15,'front','window','#8eb3bc','#f1ece0');m.box(-.9,2.46,-2.27,2.2,.05,.08,'#857764','curtain_rail')
    for x in [-1.88,.08]:m.box(x,1.03,-2.21,.24,1.45,.12,'#879f9a','curtains')
    m.bevel(-1.43,.08,-.55,1.42,.42,2.05,.06,'#a17f5e','bed');m.bevel(-1.43,.5,-.55,1.42,.20,2.02,.07,'#efebdc','mattress');m.bevel(-1.43,.7,-.18,1.41,.08,1.35,.05,'#779b92','duvet');m.bevel(-1.43,.70,-1.28,1.15,.15,.42,.08,'#f5eee0','pillow');m.box(-1.43,.12,-1.64,1.5,.94,.10,'#a58665','headboard')
    table(m,1.33,-1.78,1.62,.62,.78,'#b79972','desk');m.box(1.34,.78,-1.83,.46,.035,.32,'#374956','laptop');m.box(1.34,.81,-1.99,.46,.31,.03,'#253846','laptop');m.box(1.34,.85,-1.967,.39,.23,.013,'#77a9b5','emit:screen:laptop');m.box(.72,.79,-1.65,.18,.025,.30,'#586b75','phone');
    for i in range(3):m.box(1.89,.78+i*.05,-1.63,.27,.048,.21,['#9b6b59','#89987c','#c8b273'][i],'books')
    table(m,1.35,-.90,.46,.46,.47,'#a78a6b','chair');m.box(1.35,.47,-.68,.46,.42,.06,'#a78a6b','chair');m.box(1.95,0,.85,.85,2.1,.75,'#b89c79','wardrobe');m.box(1.95,.16,1.24,.70,1.82,.06,'#cfb795','wardrobe_door');m.box(2.16,1.02,1.28,.07,.18,.05,'#81745f','wardrobe_handle')
    m.box(-.1,.014,.95,1.4,.018,1.25,'#a59e8c','rug');
    m.box(.95,1.65,-2.24,.65,.65,.05,'#a88b70','wall_art');m.box(.95,1.71,-2.20,.53,.53,.04,'#efe4c9','wall_art');m.box(.95,1.81,-2.17,.32,.23,.03,'#8ba29d','wall_art');return m

def supermarket():
    m=Mesh();room(m,13,10,4.1,'#d6dfd5','#c0c8bd',1)
    colors=['#b26f51','#d9b260','#72938a','#779db0','#b3a2c4','#e1d1ad']
    for i,x in enumerate([-4.2,-1.45,1.45,4.2]):
        g=f'shelf_{i}';m.box(x,.08,-.35,.95,1.85,5.6,'#819691',g);m.box(x,1.94,-.35,1.06,.12,5.78,'#557e79',g)
        for y in [.22,.72,1.22,1.72]:
            m.box(x,y,-.35,1.32,.085,5.72,'#c5d5ce',g)
            for j,z in enumerate(np_range(-2.95,2.4,.34)):
                for s in [-1,1]:m.bevel(x+s*.51,y+.09,z,.24,.32,.24,.025,colors[(j+i+int(y*10)+s)%len(colors)],g)
    m.box(-4.8,0,3.65,2.0,.9,.85,'#71958d','checkout');m.box(-4.8,.92,3.65,2.10,.12,.92,'#e3d9bf','checkout');m.box(-4.8,1.04,3.65,.42,.32,.16,'#354b54','register')
    for x in [-4,-1.3,1.3,4]:m.box(x,3.94,0,1.8,.1,6,'#f0eee0',f'emit:ceiling:{x}')
    for x in [-4.3,-2.15,0,2.15,4.3]:
        m.box(x,.05,-4.47,1.96,2.25,.86,'#8da4a3','coolers');m.box(x,2.3,-4.42,1.96,.28,.86,'#557e79','coolers');window(m,x,.28,-4.02,1.78,1.89,'front','coolers','#648a94','#c2d1cd')
        for y in [.72,1.16,1.6]:m.box(x,y,-3.93,1.55,.04,.04,'#a5c5c6','coolers')
    return m

def lab():
    m=Mesh();room(m,11,9,3.65,'#becbd0','#aebdc2',.9)
    for i,x in enumerate([-3.9,-1.3,1.3,3.9]):
        g=f'lab_bench_{i}';m.box(x,.08,-3.55,2.25,.87,.82,'#8c9da6',g);m.box(x,.95,-3.55,2.42,.12,.96,'#e6ece8',g)
        for j in [-.6,.6]:m.box(x+j,.15,-3.11,1.0,.67,.07,'#c3cfd0',g);m.box(x+j,.63,-3.04,.32,.06,.07,'#657984',g)
        m.box(x,1.08,-3.55,.12,.30,.14,'#374d5b',g);m.box(x,1.35,-3.55,.84,.56,.12,'#314650',g);m.box(x,1.40,-3.47,.72,.44,.03,'#7aafb8',f'emit:screen:{g}')
    for x in [-3.3,3.3]:
        g='echo_pod_left' if x<0 else 'echo_pod_right';m.bevel(x,.0,.2,2.5,.22,3.75,.18,'#688a99',g);m.bevel(x,.22,.2,2.2,.38,3.25,.17,'#b4c7cb',g);m.bevel(x,.60,.2,1.64,.2,2.8,.12,'#6e98a4',g);m.bevel(x,.80,-.7,1.5,.15,.80,.15,'#e4ece7',g)
        for xx in [-.91,.91]:m.box(x+xx,.62,.2,.10,.15,2.65,'#76c5c5',f'emit:pod:{g}')
    for x in [-2.5,2.5]:m.box(x,3.48,-.1,1.8,.1,6.8,'#eaf0eb',f'emit:ceiling:{x}')
    for x in [-3.6,0,3.6]:
        m.box(x,2.35,-4.36,2.1,.68,.12,'#81949e','wall_panels');m.box(x,2.43,-4.28,1.9,.51,.06,'#45616f','wall_panels');m.box(x,2.56,-4.23,1.65,.045,.03,'#80c0c0',f'emit:panel:{x}')
    return m

BUILDERS={'city':city,'residential':residential,'bedroom':bedroom,'supermarket':supermarket,'lab':lab}
