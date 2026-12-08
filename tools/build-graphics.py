from pathlib import Path
import json, subprocess, re, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
# Editable editorial phrase map: timings inferred from measured pauses and approved script.
# No ASR or forced alignment performed; do not treat as verified transcript.
phrases=[
(0,2.19,'Bagaimana jika bukan istri...','bukan istri'),(2.67,5.19,'tapi suami yang harus hamil selama sembilan bulan?','suami'),
(5.53,7.75,'Bayangkan, setiap pagi bapak-bapak bangun','bapak-bapak'),(7.75,9.59,'bukan untuk ngopi,','ngopi'),(10.06,12.87,'tapi langsung lari ke kamar mandi karena mual!','mual!'),
(13.74,15.10,'Tengah malam, bukannya tidur,','Tengah malam,'),(15.10,17.09,'malah membangunkan istrinya...','istrinya...'),
(17.91,19.85,'Mah... Papa pengen mangga muda.','mangga muda.'),(20.29,23.29,'Tapi yang jualannya di depan pasar!','depan pasar!'),
(24.22,25.75,'Memasuki bulan ketujuh,','bulan ketujuh,'),(26.13,27.68,'pakai celana sendiri mulai susah.','susah.'),(27.94,29.40,'Mau tidur salah posisi,','salah posisi,'),(29.83,31.01,'mau berdiri pinggang sakit,','pinggang sakit,'),(31.21,33.89,'bahkan sandal sendiri sudah tidak kelihatan!','tidak kelihatan!'),
(34.72,36.31,'Dunia pun ikut berubah.','berubah.'),(37.16,38.65,'Bengkel motor mulai menyediakan','Bengkel motor'),(38.65,39.96,'ruang istirahat untuk bapak hamil.','bapak hamil.'),(40.43,43.08,'Grup WhatsApp bapak-bapak yang biasanya membahas sepak bola,','sepak bola,'),(43.30,45.75,'sekarang sibuk bertukar informasi tentang kontraksi.','kontraksi.'),
(47.50,49.62,'Turnamen futsal pun diganti menjadi...','futsal'),(50.33,51.86,'lomba senam hamil!','senam hamil!'),
(53.00,55.45,'Namun... bagian paling menegangkan baru dimulai','menegangkan'),(55.45,57.63,'ketika waktunya melahirkan tiba.','melahirkan'),
(59.50,61.29,'Saat akhirnya mendengar tangisan sang bayi,','sang bayi,'),(61.80,64.27,'semua rasa sakit dan perjuangan selama sembilan bulan','perjuangan'),(64.54,65.63,'berubah menjadi kebahagiaan.','kebahagiaan.'),
(67.37,68.06,'Mungkin,',''),(68.07,70.67,'jika para suami bisa merasakan sendiri beratnya kehamilan,','kehamilan,'),(71.23,73.95,'mereka akan semakin memahami dan menghargai perjuangan istrinya.','menghargai'),
(75.10,77.03,'Karena menjadi seorang ibu...','seorang ibu...'),(77.66,78.87,'ternyata bukan perkara mudah.','bukan perkara mudah.'),
(80.03,80.73,'Nah, menurut kalian...',''),(80.74,83.72,'kalau suami yang harus hamil,','suami'),(84.03,86.36,'kira-kira sanggup bertahan sampai bulan keberapa?','bulan keberapa?')]
cues=[dict(id=f'C{i+1:02}',startFrame=round(a*30),endFrame=round(b*30),text=t,emphasis=e,alignment='editorial-estimate') for i,(a,b,t,e) in enumerate(phrases)]
# Record actual pause evidence separately from the guessed word mapping.
r=subprocess.run(['ffmpeg','-hide_banner','-i','public/audio/voice-original.wav','-af','silencedetect=noise=-38dB:d=0.15','-f','null','-'],capture_output=True,text=True,check=True)
starts=re.findall(r'silence_start: ([\d.]+)',r.stderr); ends=re.findall(r'silence_end: ([\d.]+)',r.stderr)
Path('data/subtitles-P06.json').write_text(json.dumps({'source':'approved VO script; no verified transcription','fps':30,'cues':cues,'measuredSilences':[{'start':float(a),'end':float(b)} for a,b in zip(starts,ends)]},ensure_ascii=False,indent=2))
# SRT available for manual correction in Muse; no invented active word timings.
def stamp(f):
 m=round(f*1000/30);return f'{m//3600000:02}:{m//60000%60:02}:{m//1000%60:02},{m%1000:03}'
Path('data/EP05-editorial.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(c["startFrame"])} --> {stamp(c["endFrame"])}\n{c["text"]}' for i,c in enumerate(cues))+'\n')
font=TTFont(os.environ.get('AEYDAM_OUTLINE_FONT','/usr/share/fonts/truetype/lato/Lato-Heavy.ttf'));gs=font.getGlyphSet();cmap=font.getBestCmap();glyphs={}
for c in ''.join(chr(x) for x in range(32,127))+'×–—…“”’✓':
 name=cmap.get(ord(c));
 if not name:continue
 pen=SVGPathPen(gs);gs[name].draw(pen);glyphs[c]=[gs[name].width,pen.getCommands()]
Path('src/graphics/glyphs.mjs').write_text('export const units='+str(font['head'].unitsPerEm)+';\nexport const glyphs='+json.dumps(glyphs,ensure_ascii=False,separators=(',',':'))+';\n')
Path('src/graphics/cues.mjs').write_text('export const cues='+json.dumps(cues,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(cues),'cues;',len(starts),'quiet intervals')
