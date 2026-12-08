// Timeline EP04 — timestamp ASR nyata (faster-whisper small word_timestamps,
// VO asli 67,64 dtk, 2030 frame @30fps; detail + koreksi teks di
// data/word-timestamps.json). Satu-satunya sumber timing visual.
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION = 2030; // 67,64 dtk dibulatkan ke frame
export const ADAM_HEIGHT_M = 1.7; // tinggi dunia terkunci, dilarang speaker-scale

// scene: kunci builder lingkungan; cam: gaya kamera beralasan per shot.
export const SHOTS = [
  {id:'hook-macro',   start:0, end:95,  beat:1, scene:'hook',     cam:'macro',      title:'NYAMUK SEDOT', sub:'LEMAK, BUKAN DARAH?'},
  {id:'hook-adam',    start:95, end:199,  beat:1, scene:'hookAdam', cam:'dolly-in',   title:'NYAMUK SEDOT', sub:'LEMAK, BUKAN DARAH?'},
  {id:'kamar-wide',   start:199, end:330,  beat:2, scene:'bedroom',  cam:'orbit',      title:'JENDELA TERBUKA',     sub:'MALAM HARI'},
  {id:'kamar-window', start:330, end:420,  beat:2, scene:'bedroom',  cam:'ots',        title:'JENDELA TERBUKA',     sub:'MALAM HARI'},
  {id:'mosquito-pov', start:420, end:451,  beat:2, scene:'pov',      cam:'pov',        title:'TARGET TERKUNCI',     sub:'POV NYAMUK'},
  {id:'klinik-wide',  start:451, end:581,  beat:3, scene:'clinic',   cam:'tracking',   title:'KLINIK SEDOT LEMAK',  sub:'PAKAI NYAMUK'},
  {id:'klinik-vip',   start:581, end:676,  beat:3, scene:'clinic',   cam:'dolly-in',   title:'PAKET SEDOT LEMAK', sub:'EKONOMIS PREMIUM VIP'},
  {id:'perut-swarm',  start:676, end:766,  beat:4, scene:'belly',    cam:'dutch',      title:'PASUKAN NYAMUK',      sub:'MENYERBU PERUT'},
  {id:'perut-scale',  start:766, end:818, beat:4, scene:'belly',    cam:'top-down',   title:'PASUKAN NYAMUK',      sub:'MENYERBU PERUT'},
  {id:'wajah-mirror', start:818, end:950, beat:5, scene:'mirror',   cam:'tracking',   title:'PAGI HARINYA',        sub:'WAJAH ASIMETRIS'},
  {id:'wajah-close',  start:950, end:1030, beat:5, scene:'mirror',   cam:'close-up',   title:'PAGI HARINYA',        sub:'SEBELAH BENGKAK'},
  {id:'gym-diet',     start:1030, end:1110, beat:6, scene:'gym',      cam:'tracking',   title:'YANG DIET',           sub:'BERBURU NYAMUK'},
  {id:'gym-bulking',  start:1110, end:1213, beat:6, scene:'gym',      cam:'orbit',      title:'YANG BULKING',        sub:'MELINDUNGI TUBUH'},
  {id:'micro-zoom',   start:1213, end:1389, beat:7, scene:'micro',    cam:'scale-zoom', title:'DI BAWAH KULIT',      sub:'SKALA MIKROSKOPIS'},
  {id:'micro-fat',    start:1389, end:1656, beat:7, scene:'micro',    cam:'macro',      title:'ADIPOSIT DISEDOT',    sub:'LEMAK BERKURANG?'},
  {id:'kota-wide',    start:1656, end:1899, beat:8, scene:'park',     cam:'crane',      title:'KAWANAN NYAMUK',      sub:'DI SELURUH KOTA'},
  {id:'closing-cta',  start:1899, end:2030, beat:8, scene:'park',     cam:'dolly-in',   title:'KAMU TIM MANA?',      sub:'KOMENTAR + FOLLOW'},
];

// Cue frasa pendek (maks 7 kata) dari timestamp kata ASR nyata; words[] =
// frame mulai/selesai tiap kata untuk highlight HUD. Cue ditahan melewati
// jeda antar-frasa <=18 frame; jeda antar-kalimat panjang tanpa subtitle.
export const CUES = [
  {start:0,end:95,text:"Bayangin kalau nyamuk nggak lagi mengisap darah,",words:[{w:"Bayangin",start:0,end:20},{w:"kalau",start:20,end:28},{w:"nyamuk",start:28,end:47},{w:"nggak",start:47,end:55},{w:"lagi",start:55,end:65},{w:"mengisap",start:65,end:77},{w:"darah,",start:77,end:92}]},
  {start:95,end:158,text:"tapi justru mengisap lemak tubuh kita.",words:[{w:"tapi",start:95,end:106},{w:"justru",start:106,end:115},{w:"mengisap",start:115,end:129},{w:"lemak",start:129,end:140},{w:"tubuh",start:140,end:148},{w:"kita.",start:148,end:158}]},
  {start:199,end:255,text:"Yang biasanya sibuk ngusir nyamuk,",words:[{w:"Yang",start:199,end:207},{w:"biasanya",start:207,end:219},{w:"sibuk",start:219,end:229},{w:"ngusir",start:229,end:238},{w:"nyamuk,",start:238,end:251}]},
  {start:255,end:310,text:"sekarang malah sibuk nyari nyamuk.",words:[{w:"sekarang",start:255,end:263},{w:"malah",start:263,end:272},{w:"sibuk",start:272,end:278},{w:"nyari",start:278,end:285},{w:"nyamuk.",start:285,end:299}]},
  {start:310,end:383,text:"Sebelum tidur, bukannya pakai obat anti-nyamuk,",words:[{w:"Sebelum",start:310,end:319},{w:"tidur,",start:319,end:329},{w:"bukannya",start:334,end:341},{w:"pakai",start:341,end:347},{w:"obat",start:347,end:357},{w:"anti-nyamuk,",start:357,end:378}]},
  {start:383,end:451,text:"kamu malah sengaja buka jendela kamar.",words:[{w:"kamu",start:383,end:389},{w:"malah",start:389,end:394},{w:"sengaja",start:394,end:407},{w:"buka",start:407,end:419},{w:"jendela",start:419,end:427},{w:"kamar.",start:427,end:438}]},
  {start:451,end:540,text:"Bahkan, mungkin bakal muncul peternakan nyamuk khusus,",words:[{w:"Bahkan,",start:451,end:463},{w:"mungkin",start:463,end:478},{w:"bakal",start:478,end:485},{w:"muncul",start:485,end:491},{w:"peternakan",start:491,end:508},{w:"nyamuk",start:508,end:518},{w:"khusus,",start:518,end:532}]},
  {start:540,end:581,text:"lengkap dengan paket sedot lemak",words:[{w:"lengkap",start:540,end:550},{w:"dengan",start:550,end:556},{w:"paket",start:556,end:568},{w:"sedot",start:568,end:575},{w:"lemak",start:575,end:581}]},
  {start:581,end:646,text:"ekonomis, premium, sampai VIP.",words:[{w:"ekonomis,",start:581,end:598},{w:"premium,",start:608,end:621},{w:"sampai",start:621,end:637},{w:"VIP.",start:637,end:646}]},
  {start:676,end:712,text:"Mau mengecilkan perut,",words:[{w:"Mau",start:676,end:685},{w:"mengecilkan",start:685,end:697},{w:"perut,",start:697,end:704}]},
  {start:712,end:766,text:"tinggal panggil satu pasukan nyamuk.",words:[{w:"tinggal",start:712,end:723},{w:"panggil",start:723,end:731},{w:"satu",start:731,end:738},{w:"pasukan",start:738,end:746},{w:"nyamuk.",start:746,end:759}]},
  {start:766,end:818,text:"Tapi, jangan salah posisi.",words:[{w:"Tapi,",start:766,end:777},{w:"jangan",start:777,end:797},{w:"salah",start:797,end:803},{w:"posisi.",start:803,end:818}]},
  {start:818,end:871,text:"Kalau semalaman nyamuknya cuma",words:[{w:"Kalau",start:818,end:839},{w:"semalaman",start:839,end:853},{w:"nyamuknya",start:853,end:865},{w:"cuma",start:865,end:871}]},
  {start:871,end:918,text:"menggigit pipi sebelah kanan,",words:[{w:"menggigit",start:871,end:883},{w:"pipi",start:883,end:890},{w:"sebelah",start:890,end:898},{w:"kanan,",start:898,end:911}]},
  {start:918,end:975,text:"bisa-bisa besok pagi wajahmu",words:[{w:"bisa-bisa",start:918,end:937},{w:"besok",start:937,end:944},{w:"pagi",start:944,end:953},{w:"wajahmu",start:953,end:970}]},
  {start:975,end:1001,text:"malah nggak simetris.",words:[{w:"malah",start:975,end:980},{w:"nggak",start:980,end:984},{w:"simetris.",start:984,end:1001}]},
  {start:1030,end:1064,text:"Orang yang lagi diet",words:[{w:"Orang",start:1030,end:1045},{w:"yang",start:1045,end:1048},{w:"lagi",start:1048,end:1052},{w:"diet",start:1052,end:1059}]},
  {start:1064,end:1109,text:"mungkin bakal berburu nyamuk.",words:[{w:"mungkin",start:1064,end:1068},{w:"bakal",start:1068,end:1077},{w:"berburu",start:1077,end:1085},{w:"nyamuk.",start:1085,end:1099}]},
  {start:1109,end:1162,text:"Sementara, orang yang lagi bulking",words:[{w:"Sementara,",start:1109,end:1123},{w:"orang",start:1129,end:1132},{w:"yang",start:1132,end:1136},{w:"lagi",start:1136,end:1140},{w:"bulking",start:1140,end:1153}]},
  {start:1162,end:1213,text:"justru sibuk melindungi tubuhnya.",words:[{w:"justru",start:1162,end:1167},{w:"sibuk",start:1167,end:1177},{w:"melindungi",start:1177,end:1190},{w:"tubuhnya.",start:1190,end:1201}]},
  {start:1213,end:1271,text:"Bahkan, suara nyamuk di dekat telinga",words:[{w:"Bahkan,",start:1213,end:1229},{w:"suara",start:1235,end:1240},{w:"nyamuk",start:1240,end:1250},{w:"di",start:1250,end:1253},{w:"dekat",start:1253,end:1258},{w:"telinga",start:1258,end:1271}]},
  {start:1271,end:1318,text:"yang biasanya bikin kesal,",words:[{w:"yang",start:1271,end:1276},{w:"biasanya",start:1276,end:1285},{w:"bikin",start:1285,end:1295},{w:"kesal,",start:1295,end:1308}]},
  {start:1318,end:1350,text:"sekarang malah terdengar seperti",words:[{w:"sekarang",start:1318,end:1325},{w:"malah",start:1325,end:1331},{w:"terdengar",start:1331,end:1343},{w:"seperti",start:1343,end:1350}]},
  {start:1350,end:1389,text:"suara mesin pembakar lemak.",words:[{w:"suara",start:1350,end:1360},{w:"mesin",start:1360,end:1370},{w:"pembakar",start:1370,end:1380},{w:"lemak.",start:1380,end:1389}]},
  {start:1422,end:1505,text:"Tentu saja, ini cuma imajinasi.",words:[{w:"Tentu",start:1422,end:1437},{w:"saja,",start:1437,end:1445},{w:"ini",start:1460,end:1467},{w:"cuma",start:1467,end:1473},{w:"imajinasi.",start:1473,end:1491}]},
  {start:1505,end:1557,text:"Di dunia nyata, gigitan nyamuk",words:[{w:"Di",start:1505,end:1511},{w:"dunia",start:1511,end:1520},{w:"nyata,",start:1520,end:1531},{w:"gigitan",start:1541,end:1547},{w:"nyamuk",start:1547,end:1557}]},
  {start:1557,end:1600,text:"nggak bisa mengurangi lemak,",words:[{w:"nggak",start:1557,end:1562},{w:"bisa",start:1562,end:1569},{w:"mengurangi",start:1569,end:1580},{w:"lemak,",start:1580,end:1592}]},
  {start:1600,end:1656,text:"dan justru bisa menularkan penyakit.",words:[{w:"dan",start:1600,end:1610},{w:"justru",start:1610,end:1622},{w:"bisa",start:1622,end:1627},{w:"menularkan",start:1627,end:1639},{w:"penyakit.",start:1639,end:1656}]},
  {start:1656,end:1718,text:"Tapi, kalau nyamuk benar-benar",words:[{w:"Tapi,",start:1656,end:1678},{w:"kalau",start:1678,end:1696},{w:"nyamuk",start:1696,end:1703},{w:"benar-benar",start:1703,end:1718}]},
  {start:1718,end:1751,text:"bisa menghisap lemak,",words:[{w:"bisa",start:1718,end:1723},{w:"menghisap",start:1723,end:1734},{w:"lemak,",start:1734,end:1745}]},
  {start:1751,end:1797,text:"kamu bakal tetap menepuknya,",words:[{w:"kamu",start:1751,end:1766},{w:"bakal",start:1766,end:1775},{w:"tetap",start:1775,end:1781},{w:"menepuknya,",start:1781,end:1797}]},
  {start:1797,end:1857,text:"atau malah mengundang satu keluarga",words:[{w:"atau",start:1797,end:1806},{w:"malah",start:1806,end:1826},{w:"mengundang",start:1826,end:1837},{w:"satu",start:1837,end:1841},{w:"keluarga",start:1841,end:1857}]},
  {start:1857,end:1899,text:"nyamuk masuk ke kamar?",words:[{w:"nyamuk",start:1857,end:1863},{w:"masuk",start:1863,end:1868},{w:"ke",start:1868,end:1872},{w:"kamar?",start:1872,end:1882}]},
  {start:1899,end:1951,text:"Tulis jawabannya di kolom komentar.",words:[{w:"Tulis",start:1899,end:1910},{w:"jawabannya",start:1910,end:1919},{w:"di",start:1919,end:1923},{w:"kolom",start:1923,end:1929},{w:"komentar.",start:1929,end:1940}]},
  {start:1951,end:1978,text:"Dan jangan lupa follow",words:[{w:"Dan",start:1951,end:1958},{w:"jangan",start:1958,end:1964},{w:"lupa",start:1964,end:1970},{w:"follow",start:1970,end:1978}]},
  {start:1978,end:2019,text:"untuk konten menarik berikutnya.",words:[{w:"untuk",start:1978,end:1984},{w:"konten",start:1984,end:1996},{w:"menarik",start:1996,end:2007},{w:"berikutnya.",start:2007,end:2019}]},
];

export const shotAt = (frame) => SHOTS.find((s) => frame >= s.start && frame < s.end) ?? SHOTS[SHOTS.length - 1];
export const cueAt = (frame) => CUES.find((c) => frame >= c.start && frame < c.end) ?? null;
