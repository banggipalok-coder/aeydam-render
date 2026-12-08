"""AEYDAM WhatIf EP02 V3 patch: targeted fixes over Cinematic V2 package.
Run once from project root. Every replacement is asserted."""
import pathlib, re
R = pathlib.Path(__file__).resolve().parents[1]

def patch(path, pairs):
    p = R / path
    s = p.read_text()
    if 'contactShadows' in s or 'buried under snowfall' in s or '"version": "3.0.0"' in s:
        print(path, 'already patched, skip'); return
    for old, new in pairs:
        n = s.count(old)
        assert n == 1, f"{path}: expected 1 occurrence, found {n}: {old[:110]!r}"
        s = s.replace(old, new)
    p.write_text(s)
    print(path, "patched", len(pairs))

# ---------- cinematic.mjs ----------
patch("src/cinematic.mjs", [
    # blocking: Adam off the yellow centre line (hook / twist / storm / reality)
    ("S('street',[2.85,1.7,8.1],[2.4,1.85,7.9],[.15,.79,3.9],[.15,.85,3.8],[43,43],[0,1.0,4.15],[A([0,0,4.15],'surprised','reveal',1.76)],1.25)",
     "S('street',[2.85,1.7,8.1],[2.4,1.85,7.9],[-.1,.79,3.9],[-.1,.85,3.8],[43,43],[-.38,1.0,4.15],[A([-.38,0,4.15],'surprised','reveal',1.76)],1.25)"),
    # street wide: supporting actors inside frame for the whole walk
    ("[A([4.7,.24,1.7],'happy','walk',1.55,'Nara'),A([-4.7,.24,-2],'happy','walk',1.66,'Dimas')]",
     "[A([3.8,.24,.6],'happy','walk',1.55,'Nara'),A([-3.9,.24,-2.6],'happy','walk',1.66,'Dimas')]"),
    # Bali: Nara foreground-left, readable, temple still dominant right
    ("[A([-.8,0,-2],'happy','walk',1.58,'Nara')]",
     "[A([-1.15,0,.7],'happy','walk',1.58,'Nara')]"),
    # play: pull camera back, Nara fully in frame, snowman no longer cropped hard
    ("S('park',[.6,1.8,5.2],[-.4,1.65,4.8],[-.15,1.1,.7],[-.1,1.1,.7],[49,47],[0,1,.7],[A([-.65,0,.8],'excited','throw'),A([1.0,0,-.1],'happy','catch',1.58,'Nara')],1.0)",
     "S('park',[.7,1.9,6.1],[-.3,1.75,5.6],[-.1,1.05,.5],[-.05,1.05,.5],[49,47],[0,1,.6],[A([-.72,0,.8],'excited','throw'),A([.72,0,-.35],'happy','catch',1.58,'Nara')],1.0)"),
    # twist close-up off centre line
    ("S('street',[.2,1.6,6.9],[.05,1.52,6.22],[0,1.08,3.8],[0,1.15,3.8],[45,40],[0,1.15,3.8],[A([0,0,3.8],'serious','concern',1.72)],1.5,'crisis')",
     "S('street',[.1,1.6,6.9],[-.05,1.52,6.22],[-.18,1.08,3.8],[-.18,1.15,3.8],[45,40],[-.32,1.15,3.8],[A([-.32,0,3.8],'serious','concern',1.72)],1.5,'crisis')"),
    # storm: pitch down to Adam instead of empty street centre
    ("S('street',[1.1,2.15,8.6],[-.5,1.85,7.7],[0,1.4,-3],[0,1.4,-3],[51,48],[0,1.0,4.4],[A([-.2,0,4.4],'worried','cold',1.72)],2.5,'crisis')",
     "S('street',[1.1,2.15,8.6],[-.5,1.85,7.7],[-.15,1.02,1.2],[-.2,1.02,1.2],[51,48],[-.45,1.0,4.4],[A([-.45,0,4.4],'worried','cold',1.72)],2.5,'crisis')"),
    # reality off centre line
    ("S('street',[-.5,1.7,7.2],[.2,1.85,7.8],[0,1.1,3.6],[0,1.15,3.5],[46,48],[0,1,3.6],[A([0,0,3.6],'thinking','explain',1.7)],1.2,'reflect')",
     "S('street',[-.6,1.7,7.2],[.1,1.85,7.8],[-.15,1.1,3.6],[-.15,1.15,3.5],[46,48],[-.34,1,3.6],[A([-.34,0,3.6],'thinking','explain',1.7)],1.2,'reflect')"),
    # choice2: Adam a step back so A/B cards clear his body
    ("S('roomcold',[.8,1.6,2.55],[.45,1.5,2.45],[.1,1.1,-.6],[.1,1.1,-.6],[49,48],[.1,1.1,-.5],[A([0,0,-.5],'thinking','explain',1.65)],0,'wonder')",
     "S('roomcold',[.8,1.6,2.55],[.45,1.5,2.45],[.05,1.1,-.85],[.05,1.1,-.85],[49,48],[.05,1.1,-.9],[A([0,0,-.9],'thinking','explain',1.65)],0,'wonder')"),
    # handheld amplitude follows weather
    ("eye[0]+=.015*Math.sin(t*1.8);eye[1]+=.008*Math.sin(t*2.2);",
     "const amp=d.weather>1.5?1.7:d.weather===0?.55:1;eye[0]+=.015*amp*Math.sin(t*1.8);eye[1]+=.008*amp*Math.sin(t*2.2);"),
    # reusable scratch buffers: no multi-MB allocation per frame
    ("function windMesh(mesh,ranges,t,storm,st){if(!ranges?.length)return mesh;const out=new Float32Array(mesh);",
     "const scratchBufs=new Map();const scratch=n=>{let b=scratchBufs.get(n);if(!b){b=new Float32Array(n);scratchBufs.set(n,b);}return b;};function windMesh(mesh,ranges,t,storm,st){if(!ranges?.length)return mesh;\nconst out=scratch(mesh.length);out.set(mesh);"),
    ("function moving(mesh,base,x,z,angle){const out=new Float32Array(base.length+mesh.length);out.set(base);",
     "function moving(mesh,base,x,z,angle){const out=scratch(base.length+mesh.length);out.set(base);"),
    # acting: per-actor blink phase, held poses instead of sine return-to-neutral
    ("export function pose(a,st,j){const t=st.t+a.phase,u=st.u,p=Math.sin(Math.PI*u),blink=clamp(1-Math.abs(mod(t+1.3,3.7)-.2)/.09)*.9;",
     "export function pose(a,st,j){const t=st.t+a.phase,u=st.u,p=Math.sin(Math.PI*u),hold=ease(clamp(u*2.4))*(1-.18*ease(clamp((u-.84)/.16))),blink=clamp(1-Math.abs(mod(t+1.3+a.phase,3.7)-.2)/.09)*.9;"),
    ("case'reveal':angles['arm-R-upper']=12+32*p;angles['arm-R-lower']=18+28*p;hands.R={pose:'open_palm',rotation:8};angles['arm-L-upper']=-12-25*p;angles['arm-L-lower']=-20-23*p;hands.L={pose:'open_palm',rotation:-8};angles.head=-4*p;break;",
     "case'reveal':angles['arm-R-upper']=12+32*hold;angles['arm-R-lower']=18+28*hold;hands.R={pose:'open_palm',rotation:8};angles['arm-L-upper']=-12-25*hold;angles['arm-L-lower']=-20-23*hold;hands.L={pose:'open_palm',rotation:-8};angles.head=-4*hold;break;"),
    ("case'throw':{let k=pulse(u,.1,.55);angles['arm-R-upper']=35+60*k;angles['arm-R-lower']=40-32*k;hands.R={pose:'open_palm'};angles['upper-body']=-5+10*k;angles.head=-3*p;break;}",
     "case'throw':{let k=pulse(u,.08,.42),f=pulse(u,.42,.78);angles['arm-R-upper']=35+62*k-26*f;angles['arm-R-lower']=40-34*k+18*f;hands.R={pose:'open_palm'};angles['upper-body']=-5+10*k-6*f;angles.head=-3*p;break;}"),
    ("case'catch':angles['arm-L-upper']=-22-24*p;angles['arm-L-lower']=-42-20*p;hands.L={pose:'open_palm'};break;",
     "case'catch':{let k=pulse(u,.5,.82);angles['arm-L-upper']=-14-34*k;angles['arm-L-lower']=-30-34*k;hands.L={pose:'open_palm'};angles.head=-2*k;break;}"),
    ("case'concern':angles.head=-3*p;angles['arm-L-upper']=-18*p;angles['arm-L-lower']=-33*p;hands.L={pose:'open_palm'};break;",
     "case'concern':angles.head=-3*hold;angles['arm-L-upper']=-18*hold;angles['arm-L-lower']=-33*hold;hands.L={pose:'open_palm'};break;"),
    ("case'explain':angles['arm-L-upper']=-18-18*p;angles['arm-L-lower']=-25-15*p;hands.L={pose:'open_palm'};angles.head=3*p;break;",
     "case'explain':angles['arm-L-upper']=-18-18*hold+3*Math.sin(t*2.2);angles['arm-L-lower']=-25-15*hold;hands.L={pose:'open_palm'};angles.head=3*hold;break;"),
    ("return {character:a.character,expression:a.expression,angles,hands,shift,blink,look:[Math.sin(t)*1.2,0],plantFeet:true,foreground:Object.keys(hands),prefix:'a'+j};}",
     "angles.head+=a.expression==='worried'||a.expression==='sad'?2.2:a.expression==='excited'||a.expression==='laugh'?-1.6:0;\nreturn {character:a.character,expression:a.expression,angles,hands,shift,blink,look:[Math.sin(t*.7+a.phase)*1.6,.4*Math.sin(t*.9+a.phase)],plantFeet:true,foreground:Object.keys(hands),prefix:'a'+j};}"),
    # breath for every outdoor actor, phase-offset, slightly stronger
    ("for(const a of st.actors){if(a.character!=='Adam'||a.action==='back')continue;",
     "for(let ai=0;ai<st.actors.length;ai++){const a=st.actors[ai];if(a.action==='back'||a.action==='walk')continue;"),
    ("let q=mod(t+.4,2.2);", "let q=mod(t+.4+ai*.83,2.2);"),
    ("gr.addColorStop(0,`rgba(235,250,255,${.12*(1-f)})`);",
     "gr.addColorStop(0,`rgba(235,250,255,${(a.character==='Adam'?.17:.12)*(1-f)})`);"),
    # contact shadows under actors (drawn on ctx after world, before snow)
    ("function breath(ctx,st){",
     "function contactShadows(ctx,st){const {c}=st;for(const a of st.actors){const p=project(c,a.point);if(p[2]<.3)continue;const pxH=c.focal*a.height/p[2],rx=Math.max(14,pxH*.21),ry=rx*.20,x=p[0]+rx*.16,y=p[1]-ry*.25;ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,'rgba(16,36,56,.36)');g.addColorStop(.62,'rgba(16,36,56,.20)');g.addColorStop(1,'rgba(16,36,56,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();}}\nfunction breath(ctx,st){"),
    ("ctx.putImageData(platform.imageData?platform.imageData(data,c.w,c.h):new ImageData(data,c.w,c.h),0,0);snowfield(ctx,g,st);breath(ctx,st);",
     "ctx.putImageData(platform.imageData?platform.imageData(data,c.w,c.h):new ImageData(data,c.w,c.h),0,0);contactShadows(ctx,st);snowfield(ctx,g,st);breath(ctx,st);"),
    # shaded snowball with trail, hand-scale, arc Adam -> Nara's catch
    (" if(st.i===6&&st.u>.36){let q=clamp((st.u-.36)/.55);const p=project(c,[-.22+1.1*q,1.36+.90*Math.sin(Math.PI*q),.75-.85*q]);if(p[2]>.2){const rr=c.focal*.095/p[2];ctx.fillStyle='#e8f4fa';ctx.beginPath();ctx.arc(p[0],p[1],rr,0,Math.PI*2);ctx.fill();}}",
     " if(st.i===6&&st.u>.30){let q=clamp((st.u-.30)/.52);for(let k=3;k>=0;k--){let qq=q-k*.055;if(qq<0)continue;const p=project(c,[-1.02+1.5*qq,1.34+.78*Math.sin(Math.PI*qq)-.14*qq,.8-1.12*qq]);if(p[2]>.2){const rr=c.focal*.052/p[2];if(k>0){ctx.fillStyle=`rgba(232,244,250,${.16-.04*k})`;ctx.beginPath();ctx.arc(p[0],p[1],rr*.82,0,Math.PI*2);ctx.fill();}else{const gr=ctx.createRadialGradient(p[0]-rr*.38,p[1]-rr*.42,rr*.1,p[0],p[1],rr);gr.addColorStop(0,'#ffffff');gr.addColorStop(.62,'#e6f1f8');gr.addColorStop(1,'#b9d2e4');ctx.fillStyle=gr;ctx.beginPath();ctx.arc(p[0],p[1],rr,0,Math.PI*2);ctx.fill();ctx.strokeStyle='rgba(140,175,205,.55)';ctx.lineWidth=Math.max(1,rr*.06);ctx.stroke();}}}}"),
    # title settles back after the beat lands; scene breathes
    ("let a=ease(clamp((frame-s.start+1)/7)),y=(i===0?290:235)+(1-a)*22;ctx.globalAlpha=i===0?.90+.10*a:.60+.40*a;",
     "let a=ease(clamp((frame-s.start+1)/7)),y=(i===0?290:235)+(1-a)*22;const settle=[0,8,22,23].includes(i)?1:1-.38*ease(clamp((frame-s.start-38)/26));ctx.globalAlpha=(i===0?.90+.10*a:.60+.40*a)*settle;"),
    # thermometer inside safe area
    ("if(i===10){const x=837,y=610;", "if(i===10){const x=798,y=610;"),
    # choice cards lower + shorter, clear of Adam and subtitle
    ("if(i===22){for(let j=0;j<2;j++){const x=85+j*500,y=1260; rrect(ctx,x,y,410,155,20,j?'rgba(176,132,90,.89)':'rgba(45,100,132,.89)');text(ctx,Path,j?'B':'A',x+50,y+60,38,'#f9e6be');text(ctx,Path,j?'SELIMUT':'MAIN SALJU',x+205,y+115,46,'#fff',350);}}",
     "if(i===22){for(let j=0;j<2;j++){const x=85+j*500,y=1312; rrect(ctx,x,y,410,138,20,j?'rgba(176,132,90,.92)':'rgba(45,100,132,.92)');text(ctx,Path,j?'B':'A',x+50,y+54,38,'#f9e6be');text(ctx,Path,j?'SELIMUT':'MAIN SALJU',x+205,y+104,46,'#fff',350);}}"),
    # subtitle pill: stronger + outline for snow-bright scenes
    ("let widths=cue.lines.map(q=>Math.min(51,880/lettering[q][0])*lettering[q][0]),ww=Math.max(...widths)+58;rrect(ctx,(1080-ww)/2,y-57,ww,58*cue.lines.length+19,20,'rgba(8,23,40,.65)');cue.lines.forEach((q,j)=>text(ctx,Path,q,540,y+j*58,51,'#fff',880));}",
     "let widths=cue.lines.map(q=>Math.min(51,880/lettering[q][0])*lettering[q][0]),ww=Math.max(...widths)+58;rrect(ctx,(1080-ww)/2,y-57,ww,58*cue.lines.length+19,20,'rgba(8,23,40,.74)');ctx.beginPath();ctx.roundRect((1080-ww)/2,y-57,ww,58*cue.lines.length+19,20);ctx.strokeStyle='rgba(190,220,240,.28)';ctx.lineWidth=2;ctx.stroke();cue.lines.forEach((q,j)=>text(ctx,Path,q,540,y+j*58,51,'#fff',880));}"),
    # grade: gentle gain + distance haze outside crisis too
    ("const haze=grade==='crisis'?clamp(z*.0055,0,.30):0;",
     "const haze=grade==='crisis'?clamp(z*.0055,0,.30):clamp(z*.0020,0,.13);const gain=grade==='wonder'?1.05:grade==='reflect'?1.03:1.01;const hz=grade==='crisis'?[122,151,177]:[150,182,208];"),
    ("let rr=mix(r,lum,cold)* (1-cold*.32),gg=mix(gr,lum,cold*.4)*(1+cold*.015),bb=mix(b,lum,cold*.3)*(1+cold*.13);rr=mix(rr,122,haze);gg=mix(gg,151,haze);bb=mix(bb,177,haze);",
     "let rr=mix(r,lum,cold)*(1-cold*.32)*gain,gg=mix(gr,lum,cold*.4)*(1+cold*.015)*gain,bb=mix(b,lum,cold*.3)*(1+cold*.13)*gain;rr=mix(rr,hz[0],haze);gg=mix(gg,hz[1],haze);bb=mix(bb,hz[2],haze);"),
    # secondary motion follows wind, phase per actor
    ("svg=applySecondary(svg,{prefix:'a'+j,view:'front',hair:Math.sin(st.t*3)*1.2,coat:Math.sin(st.t*3.8)*1.5});",
     "svg=applySecondary(svg,{prefix:'a'+j,view:'front',hair:Math.sin(st.t*3+j*1.7)*(.55+d.weather*.75),coat:Math.sin(st.t*3.8+j)*(.7+d.weather*.8)});"),
])

# ---------- raster.mjs: bury road markings under snow ----------
patch("src/engine/raster.mjs", [
    ("""        if(cover>.58)mat=-5;
      }""",
     """        if(cover>.58)mat=-5;
      } else if(g.winterRoad && py<.15 && ((alR>.48 && alR>alG*1.14 && alG>alB*1.45) || (alR>.72 && alG>.72 && alB>.72 && mat!==-5))){
        // Painted markings (yellow centre line, zebra) buried under snowfall:
        // only a faint ghost of the paint survives, feet no longer sliced by it.
        alR=mix(alR,.80,.82);alG=mix(alG,.88,.82);alB=mix(alB,.94,.82);mat=-5;
      }"""),
])

# ---------- assets.mjs: Nara burgundy winter coat, not a second lab coat ----------
p = R / "src/engine/rig/assets.mjs"
s = p.read_text()
start = s.index('"Nara"')
end = s.index('"Dimas"')
nara = s[start:end]
orig = nara
nara = nara.replace('"garment_light":"#FFFFFF"', '"garment_light":"#9A4A63"')
nara = nara.replace('"garment_dark":"#E3E5E9"', '"garment_dark":"#5E2A3C"')
nara = nara.replace('"seam":"#B9C1CC"', '"seam":"#4A2434"')
# gradient stops only (lab-coat / lab-sleeve), eyes/teeth keep their white
def recolor_gradient(txt, gid, light, dark):
    out, i = [], 0
    while True:
        j = txt.find(gid, i)
        if j < 0:
            out.append(txt[i:]); break
        k = txt.find('</linearGradient>', j)
        assert k > 0
        seg = txt[j:k].replace('#FFFFFF', light).replace('#E3E5E9', dark)
        out.append(txt[i:j]); out.append(seg); i = k
    return ''.join(out)
nara = recolor_gradient(nara, 'id=\\"lab-coat\\"', '#A6536E', '#6B3448')
nara = recolor_gradient(nara, 'id=\\"lab-sleeve\\"', '#9A4A63', '#5E2A3C')
nara = nara.replace('#B9C1CC', '#4A2434')          # coat seams
nara = nara.replace('#E3E5E9', '#7A3B50')          # collar / buttons / details
nara = nara.replace('fill=\\"#ffffff\\"', 'fill=\\"#8A4258\\"')   # lapel panels
nara = nara.replace('fill=\\"#f7f9fc\\"', 'fill=\\"#93506A\\"')
assert nara != orig and '#A6536E' in nara
s = s[:start] + nara + s[end:]
p.write_text(s)
print("assets.mjs Nara recolored")

# ---------- package.json version ----------
patch("package.json", [('"version": "2.0.0"', '"version": "3.0.0"')])
print("V3 patch done")
