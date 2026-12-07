import math
def box(m,x,y,z,w,h,d,c,g='detail'):m.box(x,y,z,w,h,d,c,g)
def bevel(m,x,y,z,w,h,d,r,c,g='detail'):m.bevel(x,y,z,w,h,d,r,c,g)
def cyl(m,x,y,z,r,h,c,g='detail',n=16):m.cylinder(x,y,z,r,h,c,g,n)
def rotate_new(m,counts,x,z,angle):
    co,si=math.cos(angle),math.sin(angle)
    def rot(a):
        dx,dz=a[0]-x,a[2]-z;return (x+co*dx+si*dz,a[1],z-si*dx+co*dz)
    for name,ts in m.groups.items():
        start=counts.get(name,0)
        for j in range(start,len(ts)):
            a,b,c,col=ts[j];ts[j]=(rot(a),rot(b),rot(c),col)

def beam(m,p1,p2,w,d,c,g):
    # Oriented box between two points (pillars, column, wipers, belts...).
    import numpy as _np
    a=_np.array(p2,float)-_np.array(p1,float); ln=_np.linalg.norm(a)
    if ln<1e-9: return
    a=a/ln; ref=_np.array([0,1,0],float) if abs(a[1])<.9 else _np.array([1,0,0],float)
    u=_np.cross(a,ref); u/=max(_np.linalg.norm(u),1e-9); v=_np.cross(a,u)
    P=[_np.array(p1,float),_np.array(p2,float)]; cor=[]
    for p in P:
        cor.append([tuple(p+u*(w/2)*su+v*(d/2)*sv) for su,sv in [(1,1),(1,-1),(-1,-1),(-1,1)]])
    for i in range(4):
        j=(i+1)%4; m.quad(cor[0][i],cor[0][j],cor[1][j],cor[1][i],c,g)
    m.quad(cor[0][3],cor[0][2],cor[0][1],cor[0][0],c,g)
    m.quad(cor[1][0],cor[1][1],cor[1][2],cor[1][3],c,g)
def disc(m,cx,cy,cz,r,col,g,axis='z',n=14):
    for i in range(n):
        a0,a1=i*2*math.pi/n,(i+1)*2*math.pi/n
        def p(a):
            if axis=='z': return (cx+r*math.cos(a),cy+r*math.sin(a),cz)
            if axis=='x': return (cx,cy+r*math.sin(a),cz+r*math.cos(a))
            return (cx+r*math.cos(a),cy,cz+r*math.sin(a))
        m.tri((cx,cy,cz),p(a0),p(a1),col,g)
def annulus(m,cx,cy,cz,r0,r1,col,g,axis='x',n=18,a_lo=0,a_hi=2*math.pi):
    for i in range(n):
        a0=a_lo+(a_hi-a_lo)*i/n; a1=a_lo+(a_hi-a_lo)*(i+1)/n
        def p(a,r):
            if axis=='x': return (cx,cy+r*math.sin(a),cz+r*math.cos(a))
            if axis=='z': return (cx+r*math.cos(a),cy+r*math.sin(a),cz)
            return (cx+r*math.cos(a),cy,cz+r*math.sin(a))
        m.quad(p(a0,r0),p(a1,r0),p(a1,r1),p(a0,r1),col,g)

def vehicle(m,x,z,col='#b84839',g='car'):
    counts={k:len(v) for k,v in m.groups.items()}
    # v3.3 sedan: 10-station lofted body (hood/trunk decks, shoulder crease,
    # rocker), framed greenhouse with split side glass, arched wheels.
    # Local axes: +z = nose, x = width. Rotated to world at the end.
    paint='paint:'+g; glass='glass:'+g; dark='#222b31'; trim='#39464e'
    stations=[ # z, halfwidth, bottom, shoulder, deck(top centre)
        (-2.04,.76,.36,.70,.83),(-1.92,.90,.26,.83,.90),(-1.45,.95,.24,.90,.94),
        (-.80,.96,.23,.94,.96),(0,.96,.23,.95,.97),(.80,.96,.23,.94,.96),
        (1.25,.95,.24,.89,.92),(1.62,.93,.25,.82,.87),(1.92,.88,.28,.72,.79),
        (2.05,.74,.35,.62,.71)]
    def section(zz,w,bot,sh,top):
        pts=[(-.78*w,bot),(-.96*w,bot+.12),(-w,.44),(-.99*w,sh-.20),(-.955*w,sh),
             (-.80*w,top),(.80*w,top),(.955*w,sh),(.99*w,sh-.20),(w,.44),
             (.96*w,bot+.12),(.78*w,bot)]
        return [(x+dx,y,z+zz) for dx,y in pts]
    rings=[section(*s) for s in stations]
    for j in range(len(rings)-1):
        for k in range(12):
            m.quad(rings[j][k],rings[j][(k+1)%12],rings[j+1][(k+1)%12],rings[j+1][k],col,paint)
    for end,zz in [(rings[0],-2.04),(rings[-1],2.05)]:              # end caps
        cy=sum(p[1] for p in end)/12
        for k in range(12): m.tri((x,cy,z+zz),end[k],end[(k+1)%12],col,paint)
    box(m,x,.10,z,1.52,.17,3.72,'#1d252b','underbody')
    # Hood / trunk shut-lines and centre creases following the deck slope.
    for sx in [-1,1]:
        beam(m,(x+sx*.60,.965,z+1.02),(x+sx*.53,.795,z+1.90),.018,.012,dark,'hood_seam')
        beam(m,(x+sx*.62,.945,z-1.30),(x+sx*.55,.845,z-1.96),.018,.012,dark,'trunk_seam')
        beam(m,(x+sx*.20,.975,z+1.05),(x+sx*.17,.815,z+1.88),.03,.01,trim,'hood_crease')
    # ---- Greenhouse: dark core, glass insets, painted pillars/roof ----
    # Profile A(cowl) B(roof front) C(roof rear) D(trunk): (z,y,halfwidth)
    A,B,C,D=(1.04,.95,.80),(.40,1.45,.67),(-.74,1.45,.67),(-1.30,.95,.79)
    def side_x(y,off=0): return .80-(y-.95)*.26+off
    for sgn in [-1,1]:
        def sp(zy,off=0): return (x+sgn*side_x(zy[1],off),zy[1],z+zy[0])
        prof=[(A[0],A[1]),(B[0],B[1]),(C[0],C[1]),(D[0],D[1])]
        m.quad(sp(prof[0]),sp(prof[1]),sp(prof[2]),sp(prof[3]),'#2e3a42','cabin_frame')
        # C-pillar (painted, wide) under the quarter glass edge
        m.quad(sp((-1.28,.96),.004),sp((-.80,1.43),.004),sp((-.68,1.43),.004),sp((-.68,.96),.004),col,paint)
        wins=[[(0.94,1.01),(0.50,1.375),(0.07,1.375),(0.07,1.01)],          # front door glass
              [(-0.03,1.01),(-0.03,1.375),(-0.62,1.375),(-0.62,1.01)],      # rear door glass
              [(-0.72,1.01),(-0.72,1.345),(-1.06,1.09),(-1.12,1.01)]]       # quarter glass
        for wpts in wins:
            m.quad(*[sp(p,.009) for p in wpts],'#6d8f9c',glass)
        m.quad(sp((.07,.99),.013),sp((.07,1.40),.013),sp((-.03,1.40),.013),sp((-.03,.99),.013),dark,'b_pillar')
        m.quad(sp((1.04,.95),.013),sp((.40,1.45),.013),sp((.50,1.45),.013),sp((.96,1.00),.013),col,paint)  # A-pillar
        beam(m,sp((.98,.985),.012),sp((-1.22,.985),.012),.035,.03,'#9fb2b5','metal:window_trim')
        beam(m,sp((.42,1.435),.012),sp((-.72,1.435),.012),.038,.026,col,paint)  # roof rail, slim
    # Windshield + rear glass with dark frit border behind the pane.
    m.quad((x-.80,.95,z+1.045),(x+.80,.95,z+1.045),(x+.67,1.455,z+.40),(x-.67,1.455,z+.40),dark,'frit')
    m.quad((x-.74,.99,z+1.055),(x+.74,.99,z+1.055),(x+.62,1.42,z+.43),(x-.62,1.42,z+.43),'#7496a5',glass)
    m.quad((x+.79,.95,z-1.305),(x-.79,.95,z-1.305),(x-.67,1.455,z-.74),(x+.67,1.455,z-.74),dark,'frit')
    m.quad((x+.72,.99,z-1.315),(x-.72,.99,z-1.315),(x-.61,1.42,z-.77),(x+.61,1.42,z-.77),'#6d8f9c',glass)
    for i in range(3):                                              # rear defroster: faint, sparse
        t=.28+i*.24; yy=.99+t*.43; zz=-1.315+t*.545
        box(m,x,yy,z+zz,1.08-t*.14,.005,.005,'#5d7a86','defroster')
    box(m,x,1.40,z-.80,.52,.035,.03,'#c25a4a','emit:brake')
    for sx in [-1,1]:                                               # wipers parked at cowl
        beam(m,(x+sx*.10,1.005,z+1.07),(x+sx*.58,1.03,z+1.045),.035,.018,dark,'wiper')
        beam(m,(x+sx*.10,1.00,z+1.065),(x+sx*.30,1.015,z+1.055),.02,.014,trim,'wiper_arm')
    # Crowned roof panel, sunroof, shark-fin antenna.
    xs=[-.67,-.45,-.20,0,.20,.45,.67]
    for i in range(len(xs)-1):
        def ry(xx): return 1.452+.034*(1-(xx/.67)**2)
        m.quad((x+xs[i],ry(xs[i]),z+.42),(x+xs[i+1],ry(xs[i+1]),z+.42),
               (x+xs[i+1],ry(xs[i+1]),z-.76),(x+xs[i],ry(xs[i]),z-.76),col,paint)
    box(m,x,1.478,z-.15,.70,.014,.54,dark,'sunroof_frame')
    box(m,x,1.486,z-.15,.62,.012,.46,'#4a6572',glass)
    m.tri((x,1.47,z-.70),(x,1.47,z-.52),(x,1.58,z-.64),col,paint)
    box(m,x,1.47,z-.61,.035,.10,.20,col,paint)
    # ---- Sides: seams, handles, crease, skirt, mirrors, fuel flap ----
    for sgn in [-1,1]:
        xx=x+sgn*.958
        for zz in [.90,-.01,-.92]: box(m,xx,.37,z+zz,.014,.56,.020,dark,'door_seam')
        box(m,xx,.365,z-.01,.014,.03,1.56,dark,'door_seam')
        for zz in [.20,-.70]: box(m,x+sgn*.965,.845,z+zz,.03,.045,.24,'#c3cdcb','metal:handle')
        box(m,x+sgn*.962,.665,z-.02,.014,.016,1.70,'#6e443c','character_line')
        box(m,x+sgn*.94,.19,z,0.06,.13,1.72,dark,'side_skirt')
        box(m,x+sgn*.965,.78,z+.98,.025,.05,.13,'#e8d9a8','emit:repeater')
        beam(m,(x+sgn*.82,1.00,z+.92),(x+sgn*.97,1.035,z+.90),.032,.045,dark,'mirror_stalk')
        bevel(m,x+sgn*1.00,1.005,z+.90,.11,.10,.19,.035,col,paint)
        box(m,x+sgn*1.00,.985,z+.90,.105,.025,.17,dark,'mirror_cap')
        box(m,x+sgn*1.00,1.02,z+.80,.085,.075,.018,'#a9c6cd',glass)
        box(m,x+sgn*1.058,1.015,z+.90,.016,.022,.13,'#f0dfae','emit:mirror_indicator')
    disc(m,x-.962,.80,z-1.52,.072,'#8a5546','fuel_flap',axis='x',n=12)
    # ---- Wheels in arches ----
    for sgn in [-1,1]:
        for zz in [-1.22,1.22]:
            cz=z+zz
            annulus(m,x+sgn*.952,.335,cz,.335,.425,'#1c242a','wheel_arch',axis='x',n=16,a_lo=-.35,a_hi=math.pi+.35)
            annulus(m,x+sgn*.962,.335,cz,.415,.45,col,paint,axis='x',n=14,a_lo=-.15,a_hi=math.pi+.15)
            for i in range(20):
                a0,a1=i*2*math.pi/20,(i+1)*2*math.pi/20
                p=lambda a,ax,r:(x+sgn*ax,.335+r*math.sin(a),cz+r*math.cos(a))
                m.quad(p(a0,.79,.335),p(a1,.79,.335),p(a1,.955,.335),p(a0,.955,.335),'#242e34','tire')
                m.quad(p(a0,.955,.335),p(a1,.955,.335),p(a1,.968,.238),p(a0,.968,.238),'#313d44','tire')
            # Dark inner barrel OUTBOARD of the body loft (x~.95) so spoke
            # gaps read as shadow/brake, never red bodywork behind the wheel.
            disc(m,x+sgn*.960,.335,cz,.238,'#1e262c','wheel_barrel',axis='x',n=20)
            disc(m,x+sgn*.963,.335,cz,.165,'#78858a','metal:brake',axis='x',n=18)
            annulus(m,x+sgn*.964,.335,cz,.165,.182,'#4c585e','brake_edge',axis='x',n=18)
            box(m,x+sgn*.965,.42,cz-.10,.018,.13,.07,'#8c4a3e','brake_caliper')
            annulus(m,x+sgn*.970,.335,cz,.205,.24,'#b6c2c4','metal:rim',axis='x',n=20)
            for j in range(5):                                      # five spokes
                a=j*2*math.pi/5+.3
                p=lambda aa,r:(x+sgn*.967,.335+r*math.sin(aa),cz+r*math.cos(aa))
                m.quad(p(a-.17,.055),p(a+.17,.055),p(a+.13,.215),p(a-.13,.215),'#8fa2a6','metal:spoke')
            disc(m,x+sgn*.974,.335,cz,.068,'#c7d2d2','metal:hub',axis='x',n=12)
            disc(m,x+sgn*.980,.335,cz,.030,dark,'hub_cap',axis='x',n=10)
    # ---- Front face ----
    bevel(m,x,.50,z+1.99,.86,.24,.13,.04,dark,'grille')
    for i in range(3): box(m,x,.545+i*.065,z+2.06,.76,.022,.02,'#b9c6c8','metal:grille_slat')
    disc(m,x,.625,z+2.07,.062,'#d3dcda','metal:emblem',axis='z',n=14)
    disc(m,x,.625,z+2.075,.040,trim,'emblem_core',axis='z',n=12)
    for sgn in [-1,1]:
        bevel(m,x+sgn*.60,.535,z+1.97,.47,.17,.15,.04,dark,'headlamp_housing')
        bevel(m,x+sgn*.60,.56,z+2.035,.42,.12,.05,.02,'#f6e6bd','emit:head')
        box(m,x+sgn*.60,.655,z+2.05,.40,.028,.03,'#fff3cf','emit:drl')
        disc(m,x+sgn*.50,.575,z+2.065,.052,'#cfe0e2','metal:projector',axis='z',n=12)
        disc(m,x+sgn*.71,.575,z+2.065,.038,'#b9ced2','metal:projector',axis='z',n=10)
        disc(m,x+sgn*.66,.335,z+2.02,.055,'#e9dcb4','emit:fog',axis='z',n=12)
        box(m,x+sgn*.82,.42,z+1.99,.10,.16,.08,dark,'bumper_vent')
    bevel(m,x,.285,z+1.96,1.58,.17,.16,.05,dark,'lower_intake')
    for i in range(7): box(m,x-.60+i*.20,.30,z+2.045,.035,.13,.02,trim,'intake_fin')
    box(m,x,.425,z+2.045,.44,.125,.02,'#e3dfd0','plate')
    # ---- Rear face ----
    for sgn in [-1,1]:
        bevel(m,x+sgn*.57,.645,z-1.99,.52,.15,.11,.035,'#3a2321','tail_housing')
        bevel(m,x+sgn*.57,.67,z-2.04,.46,.085,.04,.018,'#a83e34','emit:tail')
        box(m,x+sgn*.57,.735,z-2.05,.42,.020,.025,'#cf6a55','emit:tail_strip')
        box(m,x+sgn*.57,.645,z-2.055,.42,.014,.02,'#5e2f2c','tail_divider')
        box(m,x+sgn*.63,.385,z-2.02,.26,.035,.025,'#96403a','reflector')
        annulus(m,x+sgn*.58,.215,z-2.045,.034,.048,'#9fb2b4','metal:exhaust',axis='z',n=12)
        disc(m,x+sgn*.58,.215,z-2.05,.034,'#141a1e','exhaust_bore',axis='z',n=12)
    box(m,x,.685,z-2.04,.60,.028,.022,trim,'trunk_trim')
    box(m,x,.475,z-2.025,.56,.185,.035,'#2c343a','plate_recess')
    box(m,x,.50,z-2.05,.43,.115,.018,'#e3dfd0','plate')
    disc(m,x,.785,z-2.015,.042,'#d3dcda','metal:emblem',axis='z',n=12)
    bevel(m,x,.862,z-1.97,1.30,.045,.18,.02,col,paint)              # spoiler lip
    bevel(m,x,.30,z-1.97,1.62,.16,.15,.05,col,paint)               # painted rear bumper
    bevel(m,x,.20,z-1.96,1.44,.13,.14,.04,dark,'diffuser')         # recessed valance
    for i in range(5): box(m,x-.40+i*.20,.165,z-2.01,.032,.095,.04,trim,'diffuser_fin')
    rotate_new(m,counts,x,z,math.pi/2)

