import json, pathlib, math, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R = pathlib.Path(__file__).resolve().parents[1]
# Shot boundaries follow VO sentence timing (char-weighted, VO 67.9s, master 68.9s)
shots = [
(0,4.41,'hook','HUJAN LEBAT','3 HARI TANPA BERHENTI?'),
(4.41,6.51,'window','BUKAN RAMALAN','PASTI BANJIR'),
(6.51,10.0,'bmkg','SIAGA BMKG','8-10 DESEMBER 2026'),
(10.0,13.5,'provinsi','15 PROVINSI','TERMASUK SULAWESI UTARA'),
(13.5,17.70,'potensi','POTENSI BANJIR','BANJIR BANDANG + LONGSOR'),
(17.70,23.13,'genangan','JAM-JAM PERTAMA','JALAN TERGENANG'),
(23.13,28.69,'jangan','JANGAN MENEROBOS','GENANGAN'),
(28.69,30.73,'hari2','HARI KE-2','TANAH SUDAH JENUH'),
(30.73,33.5,'sungai','SUNGAI NAIK','LEBIH CEPAT'),
(33.5,36.0,'banjir','BANJIR MELUAS','KE PERMUKIMAN'),
(36.0,37.85,'listrik','LISTRIK BERISIKO','PADAM'),
(37.85,41.31,'hari3','HARI KE-3','LERENG RAWAN LONGSOR'),
(41.31,44.0,'logistik','LOGISTIK','BISA TERPUTUS'),
(44.0,46.87,'harga','HARGA PANGAN','BERPOTENSI NAIK'),
(46.87,49.25,'jangan2','JANGAN TUNGGU','AIR MASUK RUMAH'),
(49.25,51.5,'pantau','PANTAU','INFO BMKG'),
(51.5,53.5,'bantaran','JAUHI BANTARAN','SUNGAI'),
(53.5,55.0,'lereng','JAUHI LERENG','CURAM'),
(55.0,57.86,'tassiaga','TAS SIAGA','DOKUMEN OBAT POWER BANK'),
(57.86,60.0,'kotamu','KALAU KOTAMU','HUJAN 3 HARI'),
(60.0,62.13,'khawatir','APA YANG PALING','KAMU KHAWATIRKAN?'),
(62.13,64.5,'komentar','TULIS PROVINSIMU','DI KOMENTAR'),
(64.5,67.09,'follow','FOLLOW AEYDAM',''),
(67.09,68.90,'outro','WHAT IF','BERIKUTNYA'),
]
subs = [
(0,2.2,'Bagaimana jika hujan lebat turun'),
(2.2,4.41,'3 hari tanpa berhenti di kotamu?'),
(4.41,6.51,'Ini bukan ramalan pasti banjir.'),
(6.51,9.5,'BMKG memberi siaga hujan lebat'),
(9.5,12.5,'pada 8 sampai 10 Desember 2026'),
(12.5,15.0,'untuk lima belas provinsi,'),
(15.0,17.70,'termasuk Sulawesi Utara, dengan potensi banjir, banjir bandang, dan longsor.'),
(17.70,20.5,'Jam-jam pertama, jalan mulai tergenang,'),
(20.5,23.13,'selokan meluap, dan perjalanan melambat.'),
(23.13,26.0,'Jangan menerobos genangan,'),
(26.0,28.69,'karena arusnya bisa jauh lebih kuat dari yang terlihat.'),
(28.69,30.73,'Hari kedua, tanah sudah jenuh.'),
(30.73,33.5,'Sungai bisa naik lebih cepat,'),
(33.5,36.0,'banjir meluas ke permukiman,'),
(36.0,37.85,'dan listrik berisiko padam di titik terdampak.'),
(37.85,41.31,'Hari ketiga, lereng yang basah lebih rawan longsor.'),
(41.31,44.0,'Jalur logistik bisa terputus, pasokan terlambat,'),
(44.0,46.87,'dan harga pangan berpotensi naik.'),
(46.87,49.25,'Jadi jangan tunggu air masuk rumah.'),
(49.25,51.5,'Pantau Info BMKG,'),
(51.5,53.5,'jauhi bantaran sungai dan lereng curam,'),
(53.5,57.86,'lalu siapkan tas siaga berisi dokumen, obat, makanan, dan power bank.'),
(57.86,60.0,'Kalau kotamu hujan tiga hari,'),
(60.0,62.13,'apa yang paling kamu khawatirkan?'),
(62.13,64.5,'Tulis provinsimu di komentar,'),
(64.5,67.09,'dan follow AEYDAM untuk What If berikutnya!'),
]
D = {'fps':30,'width':1080,'height':1920,'voiceSeconds':68.9,
 'durationInFrames':math.ceil(68.9*30),
 'shots':[dict(start=round(a*30),end=round(b*30),kind=k,title=t,subtitle=s) for a,b,k,t,s in shots],
 'cues':[dict(start=round(a*30),end=round(b*30),text=t) for a,b,t in subs]}
D['shots'][-1]['end'] = D['cues'][-1]['end'] = D['durationInFrames']
extra = ['AEYDAM','WHAT IF','EP 03','PRAKIRAAN SIAGA','ILUSTRASI','15 PROVINSI',
 '8-10 DESEMBER 2026','SULAWESI UTARA','HARI KE-2','HARI KE-3','TAS SIAGA',
 'DOKUMEN','OBAT','MAKANAN','POWER BANK','INFO BMKG','HARGA PANGAN',
 'BANJIR','LONGSOR','TERMASUK','GENANGAN','FOLLOW AEYDAM','TULIS PROVINSIMU']
fontpath = os.environ.get('AEYDAM_OUTLINE_FONT',
  str(pathlib.Path.home()/'workspace/aeydam-universe-ch01/master-sdk/AEYDAM_Universe_Master_Production_SDK_v1/public/fonts/Lato-Black.ttf'))
f = TTFont(fontpath); gs = f.getGlyphSet(); cmap = f.getBestCmap()
units = f['head'].unitsPerEm; metrics = f['hmtx'].metrics
def outline(s):
    x = 0; paths = []
    for c in s:
        g = cmap.get(ord(c), cmap.get(63)); pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen,(1/units,0,0,-1/units,x/units,0)))
        p = pen.getCommands()
        if p: paths.append(p)
        x += metrics[g][0]
    return [round(x/units,5),' '.join(paths)]
strings = set(extra)
for s in D['shots']: strings.update([s['title'],s['subtitle']])
for c in D['cues']:
    w = c['text'].split(); lines = []; line = ''
    for word in w:
        q = (line+' '+word).strip()
        if outline(q)[0] > 18 and line: lines.append(line); line = word
        else: line = q
    if line: lines.append(line)
    c['lines'] = lines; strings.update(lines)
(R/'data/timeline.json').write_text(json.dumps(D,ensure_ascii=False,indent=2))
(R/'src/lettering.mjs').write_text('export const lettering='+json.dumps(
    {s:outline(s) for s in sorted(strings) if s},ensure_ascii=False,separators=(',',':'))+';\n')
print('frames',D['durationInFrames'],'shots',len(D['shots']),'cues',len(D['cues']),'strings',len(strings))
