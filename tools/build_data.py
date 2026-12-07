import json, pathlib, math, shutil, wave, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R=pathlib.Path(__file__).resolve().parents[1]
# Boundaries selected from measured pauses, not forced transcription.
shots=[
(0,2.85,'hook','INDONESIA','TIBA-TIBA BERSALJU?'),(2.85,4.35,'window','BESOK PAGI',''),(4.35,8.25,'street','SELURUH INDONESIA','BERUBAH PUTIH'),(8.25,10.65,'monas','JAKARTA','MONAS'),(10.65,12.56,'bali','BALI','PANTAI TROPIS'),(12.56,15.5,'palm','POHON KELAPA','DISELIMUTI SALJU'),(15.5,18.4,'play','BOLA SALJU',''),(18.4,21.95,'playwide','SUASANA BARU',''),(21.95,23.55,'twist','TAPI...',''),(23.55,27.4,'storm','JIKA DINGIN BERTAHAN',''),(27.4,29.55,'tropic','NEGARA TROPIS',''),(29.55,34.35,'house','RUMAH TROPIS','BUKAN MUSIM DINGIN'),(34.35,35.55,'rice','PADI',''),(35.55,36.8,'banana','PISANG',''),(36.8,40,'road','JALAN LICIN',''),(40,42.9,'power','KEBUTUHAN LISTRIK','MENINGKAT'),(42.9,45.65,'weeks','BERMINGGU-MINGGU',''),(45.65,47.3,'harvest','PRODUKSI PANGAN','TERGANGGU'),(47.3,50.55,'prices','HARGA PANGAN','BERPOTENSI NAIK'),(50.55,53.0,'beauty','INDAH...',''),(53,57.9,'reality','BELUM TENTU','KABAR BAIK'),(57.9,62,'choice','KALAU BESOK BERSALJU...',''),(62,66.4,'choice2','MAIN SALJU','ATAU SELIMUT?'),(66.4,70.75,'outro','TULIS DI KOMENTAR','FOLLOW UNTUK WHAT IF BERIKUTNYA')]
subs=[(0,1.7,'Bayangin, besok pagi'),(1.7,3.0,'kamu bangun tidur,'),(3,4.4,'membuka jendela...'),(4.4,6.25,'dan seluruh Indonesia'),(6.25,8.25,'tiba-tiba diselimuti salju!'),(8.25,10.65,'Monas berubah jadi serba putih,'),(10.65,12.56,'pantai di Bali tertutup salju,'),(12.56,15.5,'bahkan pohon kelapa terlihat seperti pohon Natal!'),(15.5,17.22,'Orang-orang keluar rumah,'),(17.22,18.4,'bermain bola salju,'),(18.4,20.0,'dan menikmati suasana'),(20,21.95,'yang selama ini cuma bisa kita lihat di film.'),(21.95,23.55,'Tapi...'),(23.55,25.8,'kalau suhu dingin ini terus bertahan,'),(25.8,27.4,'apa yang akan terjadi?'),(27.4,29.55,'Indonesia adalah negara tropis.'),(29.55,31.7,'Sebagian besar rumah kita dirancang'),(31.7,34.35,'untuk menghadapi panas, bukan suhu di bawah nol derajat.'),(34.35,36.8,'Tanaman seperti padi dan pisang bisa rusak.'),(36.8,38.38,'Jalanan menjadi licin,'),(38.38,40,'transportasi terganggu,'),(40,42.9,'dan kebutuhan listrik untuk menghangatkan ruangan meningkat.'),(42.9,45.65,'Kalau kondisi ini berlangsung berminggu-minggu,'),(45.65,47.3,'produksi pangan bisa terganggu'),(47.3,50.55,'dan harga kebutuhan sehari-hari berpotensi melonjak.'),(50.55,53,'Ternyata, salju yang terlihat indah'),(53,55.4,'belum tentu menjadi kabar baik'),(55.4,57.9,'bagi negara yang terbiasa dengan iklim tropis.'),(57.9,60.1,'Tapi kalau Indonesia benar-benar turun salju'),(60.1,62,'besok pagi...'),(62,64.25,'kamu bakal langsung bermain salju,'),(64.25,66.4,'atau memilih bersembunyi di balik selimut?'),(66.4,68.1,'Tulis di kolom komentar,'),(68.1,70.75,'dan jangan lupa follow untuk konten menarik berikutnya!')]
D={'fps':30,'width':1080,'height':1920,'voiceSeconds':70.75,'durationInFrames':math.ceil(70.75*30),'shots':[dict(start=round(a*30),end=round(b*30),kind=k,title=t,subtitle=s) for a,b,k,t,s in shots], 'cues':[dict(start=round(a*30),end=round(b*30),text=t) for a,b,t in subs]}
D['shots'][-1]['end']=D['cues'][-1]['end']=D['durationInFrames']; (R/'data/timeline.json').write_text(json.dumps(D,ensure_ascii=False,indent=2));
# Fixed text outlines, not font binaries. All scene text renders without system fonts.
extra=['AEYDAM','WHAT IF','EP 02','SIMULASI HIPOTETIS','−5°C','DI BAWAH 0°C','0°C','TROPIS','DINGIN','HARI 01','MINGGU 01','MINGGU 03','SUHU TURUN','PANAS KELUAR','UDARA DINGIN','PANEN','STOK','PERMINTAAN','HARGA','ILUSTRASI','A','B','MAIN SALJU','SELIMUT','KOMENTAR','FOLLOW','INDONESIA','JAKARTA','BALI','SALJU','BOLA SALJU','PADI','PISANG','RUMAH TROPIS','JALAN LICIN','PRODUKSI PANGAN','HARGA PANGAN','KELANGKAAN','PANGAN','ENERGI','SUHU EKSTREM','BILA BERLANGSUNG LAMA','AWALNYA','KEMUDIAN','TETAP HANGAT','FROST','MONAS','PANTAI TROPIS','PILIHANMU?']
fontpath=os.environ.get('AEYDAM_OUTLINE_FONT','/usr/share/fonts/truetype/lato/Lato-Heavy.ttf')
f=TTFont(fontpath); gs=f.getGlyphSet(); cmap=f.getBestCmap(); units=f['head'].unitsPerEm; metrics=f['hmtx'].metrics

def outline(s):
 x=0; paths=[]
 for c in s:
  g=cmap.get(ord(c),cmap.get(63)); pen=SVGPathPen(gs); gs[g].draw(TransformPen(pen,(1/units,0,0,-1/units,x/units,0))); p=pen.getCommands();
  if p: paths.append(p)
  x+=metrics[g][0]
 return [round(x/units,5),' '.join(paths)]
strings=set(extra)
for s in D['shots']:strings.update([s['title'],s['subtitle']])
# Prewrap subtitle into 2 lines, at word breaks.
for c in D['cues']:
 w=c['text'].split(); lines=[]; line=''
 for word in w:
  q=(line+' '+word).strip()
  if outline(q)[0]>18 and line:lines.append(line);line=word
  else:line=q
 if line:lines.append(line)
 c['lines']=lines;strings.update(lines)
(R/'data/timeline.json').write_text(json.dumps(D,ensure_ascii=False,indent=2))
(R/'src/lettering.mjs').write_text('export const lettering='+json.dumps({s:outline(s) for s in sorted(strings) if s},ensure_ascii=False,separators=(',',':'))+';\n')
import base64
(R/'src/characters.mjs').write_text('export const actors='+json.dumps({p.stem.replace('Adam_',''): 'data:image/svg+xml;base64,'+base64.b64encode(p.read_bytes()).decode() for p in sorted((R/'public/characters').glob('*.svg'))})+';\n')
