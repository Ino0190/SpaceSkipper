'use strict';
const Farline=(()=>{
  const factions={
    free:{name:'自由港連盟',paint:'stock'},
    nacre:{name:'瑠璃航路院',paint:'indigo'},
    forge:{name:'琥珀鋳造組合',paint:'vermilion'},
    zeon:{name:'環都公国',paint:'vermilion'},
    earth:{name:'蒼海連邦艦隊',paint:'stock'},
    comet:{name:'彗冠同盟',paint:'indigo'},
    diarchy:{name:'銀河二重帝国',paint:'stock'}
  };
  const paints={stock:'標準船色',indigo:'深藍・氷青',vermilion:'朱銅・砂金'};
  const parts={engine:280,bay:240};
  const ports=[
    {id:'iora',gateBearing:-44,faction:'free',traffic:['hakucho','shion','yadokari'],name:'イオラ',en:'IORA',site:'自由貿易港',desc:'赤い縞雲を周回する中継港。小型船が諸島星域の各地へ物資を運ぶ。',map:[14,47],links:[1,2,6,7,8],price:[58,94,145],colour:'#ebae78'},
    {id:'serein',gateBearing:136,faction:'free',traffic:['hibari','mizunagi','tsubame'],name:'セレイン',en:'SEREIN',site:'海洋観測港',desc:'海に覆われた惑星。潮汐を測る観測基地は、外から届く精密部品を待っている。',map:[40,22],links:[0,3,5,8],price:[36,130,162],colour:'#79d2c5'},
    {id:'talus',gateBearing:-133,faction:'free',traffic:['mizunagi','kamome','yadokari'],name:'タルス',en:'TALUS',site:'鉱業軌道港',desc:'灰色の地表に鉱床が露出する。精錬材は安く、食料は海洋圏の倍近い値が付く。',map:[42,77],links:[0,3,4,6,10],price:[93,83,86],colour:'#dcacaa'},
    {id:'vesper',gateBearing:-146,faction:'free',traffic:['yadokari','kurogane','hayate'],name:'ヴェスパー',en:'VESPER',site:'外縁造船港',desc:'青い巨星の衛星軌道に築かれた造船所。琥珀鋳造組合の補給船が、瑠璃航路院の封鎖線を越えて外板を運ぶ。',map:[67,40],links:[1,2,4,10],price:[75,59,120],colour:'#98bcde',conflict:{escort:'forge',blockade:'nacre'}},
    {id:'noctis',gateBearing:177,faction:'free',traffic:['hibari','hayate','tsubame'],name:'ノクティス',en:'NOCTIS',site:'薄明の研究港',desc:'星域の外れにある小さな研究施設。瑠璃航路院の記録船が、琥珀鋳造組合の検問に行く手を阻まれている。',map:[85,75],links:[2,3,5,9],price:[102,155,108],colour:'#c8a7da',conflict:{escort:'nacre',blockade:'forge'}},
    {id:'ruria',gateBearing:165,faction:'nacre',traffic:['shion','hibari','hakucho'],name:'ルリア',en:'RURIA',site:'航路院中継港',desc:'弧状回廊の中心から灯台が脈打つ。帆翼船の航海士が潮流図を持ち帰り、次の観測便へ手渡す。',map:[74,13],links:[1,4,9],price:[55,79,156],colour:'#a99bdf'},
    {id:'cindra',gateBearing:-88,faction:'forge',traffic:['kurogane','mizunagi','kamome'],name:'シンドラ',en:'CINDRA',site:'組合鋳造港',desc:'赤い雲の上で三基の炉が輝く。運鉱艀が着岸し、鋳上がったばかりの部材を積んで出ていく。',map:[13,84],links:[0,2,7],price:[96,125,67],colour:'#e49a68'},
    {id:'zeora',surface:'talus',gateBearing:32,faction:'zeon',traffic:['kamome','hakucho','yadokari'],name:'ゼオラ',en:'ZEORA',site:'コロニー群中央港',desc:'環都公国の首府。中央港から伸びる連絡管が一番街・二番街・三番街へ続く。各街区には、長い採光窓を持つ居住筒が二基ずつ並ぶ。',map:[28,89],links:[0,6],price:[91,88,73],colour:'#abb886'},
    {id:'sol',surface:'serein',station:'serein',gateBearing:102,faction:'earth',traffic:['tsubame','mizunagi','hibari'],name:'ソル',en:'SOL',site:'連邦艦隊母港',desc:'群島の補給基地から軌道港へ物資を送る、海に覆われた連邦の母星。桟橋では朝嶺と駆逐艦しらなみの整備班が交代する。',map:[13,14],links:[0,1],price:[42,104,158],colour:'#85bce8'},
    {id:'leuca',surface:'noctis',station:'ruria',gateBearing:-106,faction:'comet',traffic:['hayate','kamome','hakucho'],name:'レウカ',en:'LEUCA',site:'彗星艦隊泊地',desc:'彗冠同盟の外征艦隊が帰投する泊地。環状桟橋には母艦へ向かう連絡艇の発着灯が並ぶ。',map:[88,41],links:[4,5],price:[89,71,131],colour:'#9fdcc6'},
    {id:'velum',surface:'cindra',gateBearing:166,faction:'diarchy',traffic:['kamome','tsunagi','hibari'],name:'ヴェルム',en:'VELUM',site:'双環要塞オルビス',desc:'球殻の北に測時院、南に航路院を置く帝国の首府。白銀の客船環と、真鍮色の傾いた貨物環が取り巻く。自船は外環の青い灯を目印に接岸する。',map:[42,49],links:[2,3],price:[85,116,78],colour:'#c9b785'}
  ].map((p,layout)=>({station:p.id,surface:p.id,...p,layout,map:p.map.map(n=>n+50)}));
  const chartSpan=200;
  const outerPorts=[
    {id:'sala',name:'サラ',map:[24,55],layout:1,site:'氷湖観測港',price:[46, 119, 143],desc:'氷湖の厚みを測る観測艇が、湖面から採取した試料を運び込む。'},
    {id:'neri',name:'ネリ',map:[49,26],layout:0,site:'種子保存港',price:[43, 134, 141],desc:'環状倉庫で種子を低温保存し、作付け前の港へ小分けして送る。'},
    {id:'altair',name:'アルタ',map:[90,27],layout:5,site:'遠望測量港',price:[65, 78, 155],desc:'星間測量の基準鏡が並ぶ港。測距班は遠い便の観測記録を待っている。'},
    {id:'fila',name:'フィラ',map:[138,33],layout:2,site:'結晶採掘港',price:[92, 108, 68],desc:'水晶鉱床の上に積み出し桟橋が浮かぶ。結晶箱は振動に弱い。'},
    {id:'miren',name:'ミレン',map:[175,64],layout:1,site:'淡水輸送港',price:[39, 133, 126],desc:'氷の衛星から汲んだ淡水を、夜明けまでに外洋の補給船へ渡す。'},
    {id:'arka',name:'アルカ',map:[175,106],layout:4,site:'深空通信港',price:[97, 68, 132],desc:'遠方から戻る電波を皿形アンテナの列が拾う。記録筒を急ぐ定期便が多い。'},
    {id:'ravel',name:'ラヴェル',map:[165,148],layout:6,site:'耐熱炉材港',price:[103, 114, 62],desc:'赤熱した炉材を冷却桟橋で休ませてから、外縁の工場へ積み出す。'},
    {id:'tono',name:'トノ',map:[135,174],layout:5,site:'帆布仕立港',price:[70, 73, 141],desc:'帆を修繕する白い乾燥棚が並ぶ。出帆前の船が風を待っている。'},
    {id:'oria',name:'オリア',map:[93,175],layout:0,site:'穀物集荷港',price:[32, 122, 144],desc:'穀物サイロの出荷灯が一列に点る。大型船には袋ごと搬入する。'},
    {id:'kesa',name:'ケサ',map:[53,166],layout:2,site:'隕鉄選鉱港',price:[99, 96, 60],desc:'隕石を選り分ける回転筒の先で、鉄を積む艀が接岸を待つ。'},
    {id:'luto',name:'ルト',map:[22,134],layout:4,site:'夜光観測港',price:[88, 77, 151],desc:'恒星を遮る岩陰に観測棟が並ぶ。ドックの明かりは地表側にだけ向けてある。'},
    {id:'pela',name:'ペラ',map:[23,94],layout:0,site:'外洋郵便港',price:[61, 85, 121],desc:'離れた星系の郵便船がここで行き違う。仕分け台に寄港先別の鈴が下がる。'}
  ];
  function distance(a,b){return Math.hypot(ports[a].map[0]-ports[b].map[0],ports[a].map[1]-ports[b].map[1]);}
  for(const entry of outerPorts){
    const base=ports[entry.layout];
    ports.push({...entry,en:entry.id.toUpperCase(),station:base.station,surface:base.surface,
      faction:base.faction,colour:base.colour,traffic:base.traffic,gateBearing:base.gateBearing,
      links:[]});
  }
  for(let i=ports.length-outerPorts.length;i<ports.length;i++){
    const nearby=ports.map((_,j)=>j).filter(j=>j!==i && distance(i,j)<=52).sort((a,b)=>distance(i,a)-distance(i,b)).slice(0,3);
    for(const j of nearby)if(!ports[i].links.includes(j)){ports[i].links.push(j);ports[j].links.push(i);}
  }
  const finds=[
    {name:'応答する測量艇',text:'消えかけた船名の下で青い灯が三度またたく。艇内の測量士は軌道港までの同乗を求めている。'},
    {name:'海鳴りの中継器',text:'無人の浮標が海面のうねりを電波に変えている。耳を澄ますと、低い和音の間に観測所の署名が聞こえた。'},
    {name:'最初の鉱石運搬船',text:'削り取られた船腹の裏に、最初の鉱夫たちの名前が刻まれていた。船名と座標を記録した。'},
    {name:'眠るドックの識別灯',text:'閉鎖された外縁ドックの誘導灯が、今も入港順を送っている。最後の一隻の呼出符号を読み取った。'},
    {name:'薄明の灯台',text:'古い灯台の記録筒に、航路から消えた船への伝言が残っていた。最後の一行には「帰りを待っている」とある。'},
    {name:'漂う測光帆',text:'傷んだ帆に短い光の列が走る。灯台の観測班が残した、今季最初の潮流記録だった。'},
    {name:'初炉の標識',text:'古い曳航標には、組合の創設時に最初の鋳塊を運んだ乗組員の名が残っている。'},
    {name:'一番街の古い採光鏡',text:'鏡枠の保守端末に最初の入植日の照明記録が残る。三つの街区がそろって朝を迎えた時刻を航海録に写した。'},
    {name:'外洋観測ブイ',text:'雲の切れ間から青い陸棚が見える。旧式の洋上浮標を経由した潮位記録を母港へ送った。'},
    {name:'帰投灯の記憶',text:'かすかな灯を追うと、古い母艦の着艦標識が見つかった。点滅の並びを航海録に保存した。'},
    {name:'二つの標準時計',text:'古い時報ブイから、わずかに音の違う二つの鐘が届く。北府と南府で別々に守られてきた標準時が重なる瞬間を記録した。'}
  ];
  finds.push(
    {name:'氷下の水音',text:'氷の割れ目に沈んだ水中マイクが、半年ぶりに春の水流を拾った。'},
    {name:'種子庫の時計',text:'予備電源で動く時計には、最後に庫内の種が芽吹いた日が残っていた。'},
    {name:'折り畳み測距鏡',text:'展開し損ねた反射鏡を測ると、遠方の基準星が二つの像に分かれた。'},
    {name:'青晶脈の標本箱',text:'放棄された採掘筏に、見習いが番号を振った青い結晶が並んでいた。'},
    {name:'給水艇の笛',text:'空の給水タンクに風が通り、昔の出港合図と同じ音程で鳴っている。'},
    {name:'遅れて届いた声',text:'遠距離中継器が最初の開港放送を返した。声の主はいまの港長の祖母だ。'},
    {name:'冷えた試験炉',text:'停止した試験炉の内壁に、最後の焼成でできた七色の輪が残る。'},
    {name:'風を待つ帆柱',text:'切れた観測帆を支えていた柱が、今も光圧を正確に報告している。'},
    {name:'収穫船の量り',text:'古い集荷船から回収した秤に、初収穫の重さと日付が刻まれている。'},
    {name:'赤い選鉱かご',text:'廃鉱のかごに残った石から、記録にない隕石群の軌道を特定した。'},
    {name:'暗夜の露光板',text:'百回の夜を重ねた露光板に、肉眼では見えない青い尾が写っていた。'},
    {name:'返送用の宛名板',text:'旧中継ポストの記憶から、霧で途絶えた便の最終寄港地が分かった。'}
  );
  const goods=['保存食','精密部品','精錬材'];
  const ships=[
    {name:'ツバメ',model:'tsubame',type:'連絡艇',warpRange:43,capacity:6,accel:122,top:225,hull:100,cost:0},
    {name:'カモメ',model:'kamome',type:'軽貨物船',warpRange:46,capacity:16,accel:100,top:193,hull:140,cost:960},
    {name:'ハヤテ',model:'hayate',type:'高速探査艇',warpRange:78,capacity:8,accel:169,top:292,hull:110,cost:1420},
    {name:'ミズナギ',model:'mizunagi',type:'液体輸送船',warpRange:48,capacity:48,accel:74,top:158,turn:1.47,hull:190,cost:2080},
    {name:'ハクチョウ',model:'hakucho',type:'星間客船',warpRange:65,capacity:14,accel:107,top:241,turn:1.88,hull:150,cost:2380},
    {name:'ヤドカリ',model:'yadokari',type:'救難曳船',warpRange:42,capacity:5,accel:155,top:180,turn:3.46,hull:165,cost:720},
    {name:'ヒバリ',model:'hibari',type:'電波観測船',warpRange:62,capacity:7,accel:102,top:201,turn:2.32,hull:125,cost:1180},
    {name:'シオン',model:'shion',type:'帆翼巡航船',faction:'nacre',warpRange:82,capacity:8,accel:146,top:278,turn:2.75,hull:115,cost:1660},
    {name:'クロガネ',model:'kurogane',type:'運鉱艀',faction:'forge',warpRange:45,capacity:60,accel:86,top:176,turn:1.70,hull:182,cost:1820},
    {name:'青羽',model:'aobane',type:'大気圏巡洋艦',faction:'zeon',warpRange:64,capacity:28,accel:119,top:231,turn:1.85,hull:230,cost:3900},
    {name:'岩城',model:'iwashiro',type:'重巡洋艦',faction:'zeon',warpRange:66,capacity:44,accel:89,top:190,turn:1.48,hull:320,cost:6200},
    {name:'紅凪',model:'beninagi',type:'大型旗艦',faction:'zeon',warpRange:72,capacity:84,accel:62,top:154,turn:1.19,hull:470,cost:10800},
    {name:'翠壁',model:'suiheki',type:'戦闘艦',faction:'comet',warpRange:66,capacity:36,accel:87,top:188,turn:1.46,hull:375,cost:6900},
    {name:'天蓋',model:'tengai',type:'航宙母艦',faction:'comet',warpRange:70,capacity:56,accel:78,top:177,turn:1.36,hull:350,cost:8500},
    {name:'ツナギ',model:'tsunagi',type:'三連コンテナ曳船',warpRange:48,capacity:72,accel:65,top:159,turn:1.36,hull:178,cost:2740},
    {name:'白妙',model:'shirotae',type:'長距離巡航艦',faction:'nacre',warpRange:92,capacity:34,accel:101,top:237,turn:1.48,hull:285,cost:6460},
    {name:'黒曜',model:'kokuyo',type:'楔形指揮艦',faction:'diarchy',warpRange:75,capacity:52,accel:77,top:178,turn:1.29,hull:410,cost:7820},
    {name:'朝嶺',model:'okita',type:'宇宙艦隊旗艦',faction:'earth',warpRange:70,capacity:42,accel:91,top:198,turn:1.55,hull:345,cost:6650},
    {name:'しらなみ',model:'yukikaze',type:'宇宙駆逐艦',faction:'earth',warpRange:61,capacity:10,accel:153,top:265,turn:2.96,hull:158,cost:2560}
  ];
  // Each port has work of its own. The second dispatch from Serein follows the first delivery.
  const jobs=[
    {origin:0,to:1,name:'潮汐計を届ける',item:'交換用の潮汐計',recipient:'観測技師 ナオ',reply:'次の満潮に間に合った。これで海底計の校正ができます。',text:'セレインの観測所に交換用の潮汐計を運ぶ。最初の寄港に向いた、片道ひと跳びの仕事。',mass:2,pay:420},
    {origin:0,to:2,name:'鉱夫たちの夕食',item:'夜勤用の食料',recipient:'配膳係 トマ',reply:'交代まであと少し。温めて、坑道の詰め所に届けます。',text:'タルス軌道港へ、夜勤の作業員向けの食料を届ける。',mass:3,pay:390},
    {origin:1,to:4,name:'薄明の通信記録',item:'潮汐計の通信記録',recipient:'通信解析員 イオ',reply:'この呼出符号です。夜の観測記録と照合してみます。',text:'潮汐計が拾った古い呼出符号をノクティスへ。外縁航路を経由する観測所の続報。',mass:1,pay:840,after:0},
    {origin:2,to:3,name:'造船所への鋳型',item:'新型エンジンの鋳型',recipient:'鋳造主任 レン',reply:'刻印が図面と一致した。これで最初の一基を鋳られるよ。',text:'ヴェスパーの造船所へ新型エンジン用の鋳型を運ぶ。',mass:4,pay:520},
    {origin:4,to:0,name:'最終便の手紙',item:'最終便の手紙',recipient:'灯台守の娘 ユラ',reply:'父の筆跡です。こんな遠くまで、届けてくれてありがとう。',text:'廃止された灯台の記録が見つかった。イオラで待つ家族へ届けてほしい。',mass:1,pay:900,after:2},
    {origin:1,to:5,name:'測光帆を航路院へ',item:'織り直した採光帆',recipient:'船大工 セン',reply:'縫い目もしっかりしている。明日の便で張れます。',text:'ルリアの船大工に、織り直した採光帆を届ける。',mass:3,pay:490},
    {origin:5,to:4,name:'薄明域の新しい星暦',item:'薄明域の星暦',recipient:'電波観測員 ルカ',reply:'次の電波窓が載っている。今夜さっそく使います。',text:'航路院の星暦をノクティスの電波観測班に届ける。',mass:2,pay:470},
    {origin:2,to:6,name:'三号炉の試験鉱',item:'三号炉の試験鉱',recipient:'炉長 キリ',reply:'封印よし。温度が落ちないうちに三号炉へ回します。',text:'タルスで選別した鉱石をシンドラの鋳造工場へ運ぶ。',mass:5,pay:530},
    {origin:6,to:0,name:'自由港の交換リング',item:'係留桁の交換リング',recipient:'桟橋主任 マキ',reply:'この径を待っていたよ。満船のうちに桁を直せそうだ。',text:'イオラの係留桁に使う交換部材。満載の小型船は荷室の改装も検討したい。',mass:9,pay:760},
    {origin:2,to:10,name:'要塞に時鐘の軸受を届ける',item:'時鐘の軸受',recipient:'測時官 エン',reply:'ちょうど次の時報までに据え付けられます。',text:'タルスで仕上げた軸受をヴェルムの双環要塞へ。次の時報までに測時院が受け取りたいという。',mass:2,pay:510}
  ];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
  // Routes minimize gate passages, then the total distance flown. Reuse them in the flight HUD.
  const routes=new Map();
  function course(from,to,range=ships[0].warpRange){
    if(from===to||!ports[from]||!ports[to])return [];
    const key=from+'/'+range;
    if(!routes.has(key)){
      const paths=ports.map(()=>null),lengths=ports.map(()=>Infinity);
      paths[from]=[];lengths[from]=0;
      let frontier=[from];
      while(frontier.length){
        const next=new Set();
        for(const i of frontier)for(let j=0;j<ports.length;j++){
          const leg=distance(i,j);
          if(i===j||leg>range||paths[j]&&paths[j].length<=paths[i].length)continue;
          const total=lengths[i]+leg;
          if(total>=lengths[j])continue;
          paths[j]=[...paths[i],j];lengths[j]=total;next.add(j);
        }
        frontier=[...next];
      }
      routes.set(key,paths);
    }
    return routes.get(key)[to]||[];
  }
  const gates=ports.map(port=>{
    const heading=port.gateBearing*Math.PI/180,dx=Math.cos(heading),dy=Math.sin(heading);
    return {heading,dx,dy,x:dx*455,y:dy*455,radius:54};
  });
  const hullScale=.82,stationScale=2.15;
  const jumpDuration=1.04,jumpRange=150;
  const smoothStep=t=>t*t*(3-2*t);
  function fresh(){
    return {version:1,port:0,credits:340,ship:0,owned:[0],cargo:[0,0,0],contracts:[],destination:null,completed:[],visited:[0],survey:[],survivor:null,delivered:0,outfits:{},recentCalls:[],receipts:[]};
  }
  function offers(s){
    const list=jobs.map((j,i)=>({...j,id:i})).filter(j=>j.origin===s.port&&!s.completed.includes(j.id)&&(j.after==null||s.completed.includes(j.after)));
    const p=ports[s.port],to=p.links[(s.delivered+s.port)%p.links.length];
    list.push({id:-1,origin:s.port,to,name:'定期郵便を運ぶ',text:ports[to].name+'港で待つ郵便局へ、封緘した郵袋を引き渡す。',mass:1,pay:230});
    const other=p.links[(s.delivered+s.port+1)%p.links.length];
    const freight=['生活物資','観測機材','鉱石','補修用外板','記録媒体','測光装置','炉材','採光鏡の駆動部','医療用品','甲板用誘導灯','時鐘の交換部品'][p.layout];
    for(const [id,target,mass,pay] of [[-2,to,12,870],[-3,other,32,2070]]){
      list.push({id,origin:s.port,to:target,mass,pay,name:freight+'の一括輸送（'+mass+' t）',
        text:ports[target].name+'の荷捌き場へ、'+freight+'をまとめて搬入する。'});
    }
    return list.filter(j=>!manifest(s).some(held=>held.origin===j.origin&&held.id===j.id));
  }
  function deliveryDetails(job){
    if(job.id>=0&&jobs[job.id])return jobs[job.id];
    if(job.id===-1)return {item:'封緘した郵袋',recipient:'郵便局の受取係',reply:'封印を確認しました。次の配達便に載せます。'};
    return {item:job.name.split('の一括輸送')[0],recipient:'荷捌き場の検量係',reply:'伝票どおりの数量です。荷受け印を押しました。'};
  }
  // Version-one saves originally held a single contract.
  function manifest(s){
    if(Array.isArray(s.contracts)&&s.contracts.length)return s.contracts;
    return s.contract?[s.contract]:[];
  }
  const used=s=>s.cargo.reduce((a,b)=>a+b,0)+manifest(s).reduce((mass,j)=>mass+j.mass,0)+(s.survivor==='aboard'?1:0);
  const margin=price=>Math.floor(price*.86);
  function outfit(s,i=s.ship){
    const item=s.outfits?.[ships[i].model]||{};
    return {engine:item.engine===true,bay:item.bay===true,paint:Object.hasOwn(paints,item.paint)?item.paint:'stock',
      ownsEngine:item.ownsEngine===true||item.engine===true,ownsBay:item.ownsBay===true||item.bay===true};
  }
  // Hull length sets the response of the manoeuvring jets. The stand-alone
  // simulation estimates length from hull rating when the CAD catalogue is absent.
  function handling(geometry,hull=100){
    const length=(typeof FarlineModels!=='undefined'&&FarlineModels[geometry]?.size[0])||Math.max(9,hull*.18-9);
    return clamp((10/length)**.43,.40,1.10);
  }
  function shipSpec(i,fit){
    const ship=ships[i];
    const appearance=art(ship,fit),response=handling(appearance.geometry,ship.hull);
    return {...ship,...appearance,brakeRate:3*response,helmTime:.12/response**1.6,engine:fit.engine,capacity:ship.capacity+(fit.bay?4:0),
      accel:Math.round(ship.accel*response*(fit.engine?1.32:1)*(fit.bay ? .90 : 1)),
      turn:(ship.turn??2.65)*response*(fit.bay ? .88 : 1),top:Math.round(ship.top*(fit.engine?1.16:1))};
  }
  function art(ship,fit){
    const geometry=ship.model+(fit.engine?'-e':'')+(fit.bay?'-b':'');
    return {geometry,image:geometry+(fit.paint==='stock'?'':'-'+fit.paint)};
  }
  function soldAt(ship,port){
    return !ship.faction||ship.faction===port.faction;
  }
  function shipPrice(i,system){
    const ship=ships[i];return ship.faction===ports[system].faction?Math.round(ship.cost*.85):ship.cost;
  }
  function create(saved){
    const valid=saved?.version===1&&ports[saved.port]&&ships[saved.ship]&&Array.isArray(saved.cargo)&&saved.cargo.length===3;
    const s=valid?{...fresh(),...saved}:fresh();
    if(valid)s.contracts=[...manifest(saved)];
    Object.defineProperty(s,'contract',{enumerable:false,get(){return s.contracts[0]??null;}});
    if(!s.outfits || typeof s.outfits!=='object' || Array.isArray(s.outfits))s.outfits={};
    if(!Array.isArray(s.recentCalls))s.recentCalls=[];
    // The simulation also runs without the optional model and traffic scripts.
    const models=typeof FarlineModels==='undefined'?{}:FarlineModels;
    const traffic=typeof FarlineTraffic==='undefined'?null:FarlineTraffic;
    const trafficWorld=traffic&&typeof createShipTraffic==='function'&&typeof FarlineShipHulls!=='undefined'?createShipTraffic(traffic,FarlineShipHulls):null;
    let trafficTime=0,trafficPoses=null,lastContact='',contactAt=-Infinity,avoiding='',avoidUntil=0;
    let active=shipSpec(s.ship,outfit(s));
    let docked=true,system=s.port,goal=ports[s.destination]&&s.destination!==s.port?s.destination:s.contracts.find(j=>j.to!==s.port)?.to??null,target='gate',auto=false,x=0,y=0,vx=0,vy=0,heading=0;
    let yawRate=0;
    let pendingFind=false,transit=null,dockPass=null,engineLoad=0;
    let shield=active.hull,elapsed=0,charge=0,gun=0,encounter=null,drone=null,bolts=[],event=null,lastPort=s.port;
    let hail=null,raider=null,nextHail=0,guardRequested=false;
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    let distress=null,distressSeen=false,decoy=false;
    function resetCalls(){
      distress=null;distressSeen=false;decoy=false;
      hail=null;raider=null;guardRequested=false;nextHail=elapsed+3.5+Math.random()*3;
    }
    function trafficNews(){
      const dest=pick(ports[system].links),port=ports[dest];
      let message;
      if(port.conflict){
        message=port.name+'で'+factions[port.conflict.blockade].name+'が封鎖線を張っている。'+factions[port.conflict.escort].name+'の護送船団が門から外港へ向かうそうだ。';
      }else{
        const job=offers({...s,port:dest}).find(j=>j.id>=0);
        if(job)message=port.name+'の依頼局で船を探してる。「'+job.name+'」、'+ports[job.to].name+'までで報酬は'+job.pay+' Crだ。';
        else if(!s.survey.includes(dest))message=port.name+'で妙な信号を拾った。発信元までは特定できなかった。近くを通るなら、信号源に目標を合わせてみてくれ。';
        else{
          const price=Math.min(...port.price),i=port.price.indexOf(price);
          message=port.name+'で'+goods[i]+'を降ろしてきた。今ならあの港の交易所で1 t '+price+' Crで仕入れられるぞ。';
        }
      }
      return {dest,message};
    }
    function startDistress(){
      const issue=pick(['fuel','drive']);
      const outward=Math.atan2(y,x)+(Math.hypot(x,y)>1000?Math.PI:0);
      const bearing=outward+pick([-1,1])*(.55+Math.random()*.6);
      const d=220+Math.random()*90;
      distress={x:x+d*Math.cos(bearing),y:y+d*Math.sin(bearing),heading:bearing+1.1,
        issue,phase:'stopped',returnTo:target};
      decoy=Math.random()<.28;distressSeen=true;
      s.recentCalls=[...s.recentCalls.slice(-1),'distress'];
      const message=issue==='fuel'?'燃料切れで主機が止まった。予備燃料を分けてくれる船はいないか？'
        :'主機の制御部が故障した。精密部品が1 tあれば復旧できる。近くに誰かいるか？';
      hail={kind:'distress',system,message,until:elapsed+24};
    }
    function resumeAfterDistress(){
      if(target==='distress'){target=distress.returnTo;auto=false;}
      if(hail?.kind==='distress')hail=null;
      nextHail=elapsed+22+Math.random()*16;
    }
    function approachDistress(){
      if(docked||charge||distress?.phase!=='stopped')return false;
      choose('distress');auto=true;
      if(hail?.kind==='distress')hail=null;
      return true;
    }
    function aidDistress(ship,choice){
      if(!ship||ship!==distress||ship.phase!=='stopped'||docked||charge)return '';
      if(choice==='relay'){
        resumeAfterDistress();
        ship.phase='relayed';
        return '港の救難係が座標を受信。「こちらで引き継ぐ。航行を続けてください」';
      }
      if(choice!=='aid'||decoy||target!=='distress'||!readiness())return '';
      if(ship.issue==='drive'&&s.cargo[1]<1)return '';
      if(ship.issue==='drive')s.cargo[1]--;
      resumeAfterDistress();
      ship.phase='departing';ship.departed=elapsed;
      return (ship.issue==='fuel'?'予備燃料缶を引き渡した。':'精密部品1 tで制御部を交換した。')+'「主機がかかった！　ありがとう、船長」';
    }
    function moveDistress(dt){
      if(!distress)return;
      if(distress.phase==='departing'){
        const age=elapsed-distress.departed,step=Math.min(105,age*21)*dt;
        distress.x+=Math.cos(distress.heading)*step;distress.y+=Math.sin(distress.heading)*step;
        if(age>=12)distress=null;
      }else if(decoy&&Math.hypot(x-distress.x,y-distress.y)<=110){
        resumeAfterDistress();
        raider={x:distress.x,y:distress.y,heading:distress.heading,phase:'chasing',disguised:true,
          hp:12,timer:2.2,until:elapsed+24};
        distress=null;auto=false;
        event={kind:'ambush',text:'救難信号が途切れた。さっきまで止まっていた船が加速し、こちらを狙っている！'};
      }
    }
    function startCall(){
      if(!distressSeen&&!s.recentCalls.includes('distress')&&Math.random()<.25){startDistress();return;}
      const types=ports[system].conflict||distress?['supply','news']:['supply','news','pirate'];
      const recent=s.recentCalls,available=types.filter(kind=>!recent.includes(kind));
      const held=goods.map((_,i)=>i).filter(i=>s.cargo[i]>0);
      const kind=recent.length?pick(available.length?available:types.filter(k=>k!==recent.at(-1))):held.length?'supply':'news';
      s.recentCalls=[...recent.slice(-1),kind];
      hail={kind,slot:Math.floor(Math.random()*3),system,until:elapsed+24};
      if(kind==='supply'){
        const i=held.length?pick(held):pick([0,1,2]);
        const reason=['救助した乗客の食事が足りない。','冷却ポンプの予備が尽きた。','船倉の隔壁を補修したい。'][i];
        Object.assign(hail,{i,message:reason+goods[i]+'を1 t、分けてもらえないか？　受け取りはこちらの回収ポッドでやる。'});
      }else if(kind==='news')Object.assign(hail,trafficNews());
      else{
        const fee=60+Math.min(120,Math.floor(s.credits/600)*20);
        Object.assign(hail,{fee,message:active.name+'の船長、こちら黒帆。通行料は'+fee+' Crだ。金をよこせ。断るなら、ここで沈んでもらう。'});
        raider={x:x+Math.cos(heading+.55)*170,y:y+Math.sin(heading+.55)*170,heading:heading+Math.PI,
          phase:'calling',hp:12,timer:1.3,until:0};
      }
    }
    function releaseRaider(){
      guardRequested=false;raider.phase='leaving';raider.until=elapsed+5;
      raider.heading=Math.atan2(raider.y-y,raider.x-x);
    }
    function harborGuidance(protection=false){
      if(protection&&raider?.phase!=='chasing')return false;
      if(!choose('port'))return false;
      auto=true;
      if(protection)guardRequested=true;
      return true;
    }
    function answerHail(call,choice){
      if(!call||call!==hail||docked||charge)return '';
      let result;
      if(choice==='locate'&&call.kind==='distress'&&approachDistress())result='救難船の座標を受信。自動接近します。';
      else if(choice==='relay'&&call.kind==='distress')result=aidDistress(distress,'relay');
      else if(choice==='pass'&&call.kind==='distress')result='通信を終えました。救難船は目標切替から選べます。';
      else if(choice==='give'&&call.kind==='supply'&&s.cargo[call.i]>=1){
        s.cargo[call.i]--;result='回収ポッドが'+goods[call.i]+'を1 t受領。「受け取った。本当に助かったよ、船長！」';
      }else if(choice==='pass'&&call.kind==='supply')result='「了解。ほかの船を当たってみる。航海の無事を」';
      else if(choice==='course'&&call.kind==='news'&&route(call.dest))result=ports[call.dest].name+'への航路を設定。「気をつけて行ってくれ」';
      else if(choice==='thanks'&&call.kind==='news')result='「どういたしまして。また航路のどこかで」';
      else if(choice==='pay'&&call.kind==='pirate'&&s.credits>=call.fee){
        s.credits-=call.fee;releaseRaider();result=call.fee+' Crを送金。「話の早い船長だ。通っていいぞ」';
      }else if(choice==='refuse'&&call.kind==='pirate'){
        raider.phase='chasing';raider.until=elapsed+24;
        result='「なら力ずくだ」　黒帆が追跡を開始。加速して振り切るか、入港・跳躍で退避できます。';
      }else return '';
      hail=null;nextHail=elapsed+22+Math.random()*16;
      return result;
    }
    function moveCalls(dt){
      moveDistress(dt);
      if(hail&&elapsed>=hail.until){
        if(hail.kind==='pirate')releaseRaider();
        hail=null;nextHail=elapsed+18+Math.random()*15;
      }
      const fleetOnAir=encounter&&encounter.time<14;
      if(!hail&&!raider&&!fleetOnAir&&target!=='distress'&&elapsed>=nextHail)startCall();
      if(!raider)return;
      const r=raider,distance=Math.hypot(x-r.x,y-r.y);
      if(r.phase==='leaving'){
        r.x+=Math.cos(r.heading)*108*dt;r.y+=Math.sin(r.heading)*108*dt;
        if(elapsed>=r.until)raider=null;
      }else{
        r.heading=Math.atan2(y-r.y,x-r.x);
        const chasing=r.phase==='chasing',step=Math.min(Math.max(0,distance-(chasing?80:150)),dt*(chasing?100:45));
        r.x+=Math.cos(r.heading)*step;r.y+=Math.sin(r.heading)*step;
        if(!chasing)return;
        if(guardRequested&&Math.hypot(x,y)<=250){
          releaseRaider();event??={kind:'clear',text:ports[system].name+'守備隊「こちらで引き受けます」　海賊は追跡を打ち切りました。'};return;
        }
        if(distance>570||elapsed>=r.until){
          releaseRaider();event??={kind:'clear',text:(r.disguised?'偽装船':'黒帆')+'が追跡を打ち切り、航路を離れていく。'};return;
        }
        r.timer-=dt;
        if(r.timer<=0&&distance<330){pulse(r,{x,y},'pirate');r.timer=2.25;}
      }
    }
    const surveyPos=()=>({x:-310*Math.cos(system*.5),y:310+43*Math.sin(system)});
    function nextHop(){return course(system,goal,active.warpRange)[0]??null;}
    function portBerth(){
      return traffic?.playerBerth(system,active);
    }
    const pierLimits={radius:80,speed:42},hangarLimits={radius:30,speed:18};
    function dockingLimits(){
      return portBerth()?.covered?hangarLimits:pierLimits;
    }
    function waypoint(){
      if(target==='survey')return surveyPos();
      if(target==='distress'&&distress)return {x:distress.x-45*Math.sin(distress.heading),y:distress.y+45*Math.cos(distress.heading)};
      if(target==='port'){
        const berth=portBerth();
        if(berth){const point=berth.approach||berth;return {x:point.x,y:point.z};}
      }
      const g=target==='gate'&&gates[system];
      return g?{x:g.x-g.dx*64,y:g.y-g.dy*64}:{x:0,y:0};
    }
    function along(g,px,py){return (px-g.x)*g.dx+(py-g.y)*g.dy;}
    function across(g,px,py){return -(px-g.x)*g.dy+(py-g.y)*g.dx;}
    function startJump(to,direction){
      yawRate=0;resetCalls();
      const gate=gates[system],depth=along(gate,x,y);
      direction??=depth>0 ? -1 : 1;
      const offset=across(gate,x,y),entered=depth*direction>=0&&Math.abs(offset)<gate.radius;
      transit={to,direction,depth:depth*direction,offset,heading,entered};
      charge=jumpDuration;auto=false;engineLoad=0;
      event={kind:'jump',entered,text:ports[to].name+'へ跳躍します'};
    }
    function dockAction(fn){return docked?fn():'';}
    function accept(id){
      return dockAction(()=>{const job=offers(s).find(j=>j.id===id);
        if(!job)return 'この依頼は現在受注できません。';
        if(used(s)+job.mass>active.capacity)return '貨物室の空きが足りません。';
        if(!s.contracts.length||goal==null)goal=job.to;
        s.contracts.push({...job});s.destination=goal;
        return job.name+'を受注。'+ports[job.to].name+'行きの荷物を積みました。';});
    }
    function tradeLimit(i,buying){
      if(!docked||!goods[i])return 0;
      return buying?Math.min(active.capacity-used(s),Math.floor(s.credits/ports[system].price[i])):s.cargo[i];
    }
    function trade(i,n){
      return dockAction(()=>{
        if(!goods[i]||!Number.isSafeInteger(n)||!n)return '';
        const buying=n>0,quantity=Math.abs(n),price=ports[system].price[i];
        if(quantity>tradeLimit(i,buying))return buying?'資金または貨物室の空きが足りません。':'売れる積み荷が足りません。';
        s.credits+=buying?-price*quantity:margin(price)*quantity;
        s.cargo[i]+=n;return goods[i]+'を'+quantity+' t'+(buying?'購入しました。':'売却しました。');
      });
    }
    function buyShip(i){
      return dockAction(()=>{if(!ships[i]||s.ship===i)return '';
        const spec=shipSpec(i,outfit(s,i)),price=shipPrice(i,system);
        if(!s.owned.includes(i)&&!soldAt(spec,ports[system]))return factions[spec.faction].name+'の港で購入できます。';
        if(used(s)>spec.capacity)return '現在の積み荷が新しい船に収まりません。';
        if(!s.owned.includes(i)){if(s.credits<price)return '購入資金が足りません。';s.credits-=price;s.owned.push(i);}
        s.ship=i;active=spec;shield=spec.hull;return spec.name+'に乗り換えました。';});
    }
    function quote(fit){
      const old=outfit(s);
      const valid=fit && typeof fit.engine==='boolean' && typeof fit.bay==='boolean' && Object.hasOwn(paints,fit.paint);
      if(!valid)return {error:'この装備を選択できません。'};
      const spec=shipSpec(s.ship,fit);
      const cost=(fit.engine&&!old.ownsEngine?parts.engine:0)+(fit.bay&&!old.ownsBay?parts.bay:0);
      const changed=old.engine!==fit.engine || old.bay!==fit.bay || old.paint!==fit.paint;
      let error='';
      if(!docked)error='改装は寄港してから行ってください。';
      else if(used(s)>spec.capacity)error='積み荷が収まりません。先に荷物を降ろしてください。';
      else if(cost>s.credits)error='資金が '+(cost-s.credits)+' Cr 不足しています。';
      return {changed,cost,spec,error};
    }
    function refit(fit){
      const q=quote(fit);
      if(q.error||!q.changed)return q.error||'現在の装備です。';
      const old=outfit(s);
      s.outfits[active.model]={engine:fit.engine,bay:fit.bay,paint:fit.paint,
        ownsEngine:old.ownsEngine||fit.engine,ownsBay:old.ownsBay||fit.bay};
      s.credits-=q.cost;active=q.spec;
      return active.name+'の改装が完了しました。';
    }
    function route(to){
      if(charge||dockPass||!course(system,to,active.warpRange).length)return false;
      goal=to;s.destination=to;target='gate';
      if(!docked&&range()<38)auto=true;
      return true;
    }
    function depart(berth){
      if(!docked)return;yawRate=0;resetCalls();docked=false;lastPort=s.port;target=goal!=null&&goal!==system?'gate':s.survey.includes(system)?'port':'survey';auto=false;pendingFind=false;charge=0;
      x=berth?berth.x+40*Math.cos(berth.heading):0;y=berth?berth.z+40*Math.sin(berth.heading):131;
      vx=vy=0;const w=waypoint();heading=berth?berth.heading:Math.atan2(w.y-y,w.x-x);
      shield=active.hull;engineLoad=0;if(!encounter)enterSector();
      const assigned=berth||portBerth();
      if(assigned?.covered){
        x=assigned.x;y=assigned.z;heading=assigned.heading;
        beginDockPass(assigned,true);
      }
    }
    // Outside the opening, line up first. Then translate along the shed axis, bow facing out.
    function beginDockPass(berth,outbound){
      dockPass={berth,outbound,time:0,x,y,heading,height:outbound?berth.height:14};
      auto=false;vx=vy=engineLoad=0;resetCalls();
    }
    function moveThroughDoor(dt){
      const pass=dockPass,{berth,outbound}=pass,mouth=berth.approach;
      pass.time+=dt;
      const alignTime=1.6,travelTime=4.2;
      if(!outbound&&pass.time<alignTime){
        const t=smoothStep(pass.time/alignTime);
        x=pass.x+(mouth.x-pass.x)*t;y=pass.y+(mouth.z-pass.y)*t;
        heading=angle(pass.heading+angle(berth.heading-pass.heading)*t);
        pass.height=14+(berth.height-14)*t;
        return;
      }
      const progress=clamp((pass.time-(outbound?0:alignTime))/travelTime,0,1);
      const t=smoothStep(outbound?progress:1-progress);
      x=berth.x+(mouth.x-berth.x)*t;y=berth.z+(mouth.z-berth.z)*t;
      heading=berth.heading;
      pass.height=berth.height+(outbound?(14-berth.height)*smoothStep(clamp((t-.83)/.17,0,1)):0);
      if(progress===1){
        dockPass=null;
        if(!outbound)land();
      }
    }
    function range(){const w=waypoint();return Math.hypot(w.x-x,w.y-y);}
    function choose(t){
      if(charge||dockPass||docked||(t==='survey'&&s.survey.includes(system)))return false;
      if(t==='distress'){
        if(distress?.phase!=='stopped')return false;
        if(target!==t)distress.returnTo=target;
      }
      target=t;auto=false;return true;
    }
    function readiness(){
      if(target==='gate'){
        const g=gates[system];
        return Math.hypot(x-g.x,y-g.y)<=jumpRange;
      }
      if(target==='distress')return distress?.phase==='stopped'&&Math.hypot(x-distress.x,y-distress.y)<90&&Math.hypot(vx,vy)<36;
      if(target==='port'){
        const {radius,speed}=dockingLimits();
        return range()<radius&&Math.hypot(vx,vy)<speed;
      }
      return range()<64&&Math.hypot(vx,vy)<42;
    }
    function deposit(payments,label,amount){
      s.credits+=amount;payments.push({label,amount});
    }
    function disembark(payments){
      if(s.survivor!=='aboard')return;
      s.survivor='home';deposit(payments,'測量士の送迎',300);
    }
    function deliver(job){
      if(!docked||job.to!==system||!s.contracts.includes(job))return null;
      const {item,recipient,reply}=deliveryDetails(job);
      const receipt={label:job.name,item,recipient,reply,mass:job.mass,amount:job.pay,port:system};
      s.contracts=s.contracts.filter(j=>j!==job);s.delivered++;
      if(job.id>=0)s.completed.push(job.id);
      s.credits+=job.pay;
      s.receipts=[...s.receipts,receipt];
      if(goal==null||goal===system){goal=s.contracts.find(j=>j.to!==system)?.to??null;s.destination=goal;}
      return receipt;
    }
    function land(){
      resetCalls();docked=true;s.port=system;if(!s.visited.includes(system))s.visited.push(system);
      const payments=[];
      const passenger=s.survivor==='aboard';disembark(payments);
      if(goal===system||goal==null)goal=s.contracts.find(j=>j.to!==system)?.to??null;
      s.destination=goal;engineLoad=0;shield=active.hull;auto=false;bolts=[];if(drone)drone.alert=false;
      const text=passenger?'救助完了':ports[system].name+'に入港。シールドを整備しました。';
      event={kind:'dock',text,payments};
    }
    function action(){
      if(docked||charge||dockPass)return;
      if(!readiness()){auto=true;return;}
      if(target==='gate'){
        const to=nextHop();
        if(to==null){auto=false;event={kind:'selectRoute'};return;}
        startJump(to);
      }
      else if(target==='distress'){
        auto=false;event={kind:'assist'};
      }else if(target==='survey'){
        pendingFind=true;auto=false;vx=vy=0;event={kind:'signal',text:finds[system].name};
      }else{
        const berth=portBerth();
        if(berth?.covered)beginDockPass(berth,false);
        else land();
      }
    }
    function recordFind(board=false){
      if(!pendingFind||s.survey.includes(system))return false;
      if(board&&(system!==0||used(s)>=active.capacity))return false;
      pendingFind=false;s.survey.push(system);
      const payments=[];
      if(board)s.survivor='aboard';
      else{deposit(payments,finds[system].name,180);if(system===0)s.survivor='relay';}
      target='port';event={kind:'scan',text:board?'測量士が乗船。港へ送り届けよう。':system===0?'救難信号を中継':'観測記録を送信',payments};return true;
    }
    function toggleAuto(){if(!charge&&!dockPass&&!docked)auto=!auto;}
    // Distances are measured along and across the local gate approach.
    function lanePoint(along,side){
      const {dx,dy}=gates[system];
      return {x:dx*along-dy*side,y:dy*along+dx*side};
    }
    function approachPoint(ship,dest,speed,dt){
      const dx=dest.x-ship.x,dy=dest.y-ship.y,dist=Math.hypot(dx,dy);
      if(dist<.01)return true;
      ship.heading=Math.atan2(dy,dx);
      const step=Math.min(1,speed*dt/dist);ship.x+=dx*step;ship.y+=dy*step;
      return step===1;
    }
    function steerFleet(ship,dest,speed,dt){
      const dx=dest.x-ship.x,dy=dest.y-ship.y,d=Math.hypot(dx,dy);
      if(d<1)return true;
      const error=angle(Math.atan2(dy,dx)-ship.heading);
      ship.heading=angle(ship.heading+clamp(error,-.44*dt,.44*dt));
      const step=Math.min(d,speed*dt)*Math.max(0,Math.cos(error));
      ship.x+=step*Math.cos(ship.heading);ship.y+=step*Math.sin(ship.heading);
      return false;
    }
    function formationPoint(lead,aft,side){
      const c=Math.cos(lead.heading),s=Math.sin(lead.heading);
      return {x:lead.x-aft*c-side*s,y:lead.y-aft*s+side*c};
    }
    function wing(lead,aft,side,timer){
      return {...formationPoint(lead,aft,side),heading:lead.heading,aft,side,timer,flash:0,hp:10};
    }
    function formUp(ship,lead,speed,dt){
      if(approachPoint(ship,formationPoint(lead,ship.aft,ship.side),speed,dt))ship.heading=lead.heading;
    }
    function raiderGeometry(){
      return raider?.disguised&&traffic?traffic.distressShips[system].ship.geometry:'hayate';
    }
    function bowDistance(geometry){
      return models[geometry]?models[geometry].size[0]*.5*stationScale*hullScale:18*hullScale;
    }
    function inHull(b,px,py,bearing,geometry,fallbackRadius){
      if(!models[geometry])return Math.hypot(b.x-px,b.y-py)<fallbackRadius*hullScale;
      const [length,,beam]=models[geometry].size;
      const dx=b.x-px,dy=b.y-py,cs=Math.cos(bearing),sn=Math.sin(bearing),unit=stationScale*hullScale;
      const forward=(dx*cs+dy*sn)/(length*.5*unit),across=(dy*cs-dx*sn)/(beam*.5*unit);
      return forward*forward+across*across<=1;
    }
    function enterSector(){
      encounter=null;drone=null;bolts=[];
      if(!ports[system].conflict)return;
      const entry=(a,b,toA,toB,timer)=>{
        const p=lanePoint(a,b),dest=lanePoint(toA,toB);
        return {...p,heading:Math.atan2(dest.y-p.y,dest.x-p.x),timer,flash:0};
      };
      const escort=entry(282,-5,108,-98,1.2);
      drone={...entry(198,150,108,75,.5),hp:16,alert:false};
      encounter={time:0,phase:'approach',clearTime:0,openTime:0,escort,
        freight:wing(escort,94,49,0),guard:wing(escort,70,-62,2.6),
        blockade:[drone,wing(drone,85,-64,2.1),wing(drone,85,64,3.4)]};
      if(!traffic)return;
      const convoy=[escort,encounter.freight,encounter.guard];
      convoy.forEach((member,i)=>{member.geometry=traffic.rosters[system][5+i].ship.geometry;});
      encounter.blockade.forEach((member,i)=>{member.geometry=traffic.blockades[system][i].ship.geometry;});
    }
    function pulse(from,to,owner){
      const a=Math.atan2(to.y-from.y,to.x-from.x),dx=Math.cos(a),dy=Math.sin(a);
      const emitter=owner==='pirate'?raider:encounter;
      emitter.lastPulse={x:from.x,y:from.y,owner};
      const nose=bowDistance(from.geometry||raiderGeometry());
      bolts.push({x:from.x+dx*nose,y:from.y+dy*nose,vx:dx*172,vy:dy*172,life:2.5,owner,hostile:owner==='blockade'||owner==='pirate'});
    }
    function withdraw(){
      if(encounter.phase==='withdraw'||encounter.phase==='open')return;
      encounter.phase='withdraw';encounter.clearTime=encounter.time;
    }
    function fleetFire(ship,mark,owner,interval,dt){
      ship.timer-=dt;
      if(ship.timer<=0&&Math.hypot(mark.x-ship.x,mark.y-ship.y)<410){
        pulse(ship,mark,owner);ship.timer=interval;
      }
    }
    function moveConvoy(dt){
      const e=encounter;if(!e)return;
      const {escort,freight,guard,blockade}=e;e.time+=dt;
      for(const ship of [escort,freight,guard,...blockade])ship.flash=Math.max(0,ship.flash-dt);
      if(e.phase==='approach'||e.phase==='exchange'){
        const atHarbour=steerFleet(escort,lanePoint(108,-98),9,dt);
        steerFleet(drone,lanePoint(108,75),6.5,dt);
        if(e.time>=2){
          e.phase='exchange';
          fleetFire(escort,drone,'escort',2.9,dt);
          fleetFire(guard,blockade[1].hp>0?blockade[1]:drone,'escort',3.7,dt);
          blockade.forEach((ship,i)=>{
            const mark=drone.alert&&!docked?{x,y}:i===1?guard:escort;
            if(ship.hp>0)fleetFire(ship,mark,'blockade',3.8+i*.55,dt);
          });
        }
        if(atHarbour)withdraw();
      }else{
        const t=(e.time-e.clearTime)*.065;
        const dest=lanePoint(74+64*(Math.cos(t)-1),-92+32*Math.sin(t));
        const settled=steerFleet(escort,dest,18,dt);
        if(drone&&steerFleet(drone,lanePoint(320,450),42,dt)){
          drone=null;blockade.length=0;
        }
        if(e.phase==='withdraw'&&!drone&&settled){e.phase='open';e.openTime=e.time;}
      }
      formUp(freight,escort,68,dt);formUp(guard,escort,68,dt);
      if(drone)for(let i=1;i<blockade.length;i++)formUp(blockade[i],drone,94,dt);
    }
    function requestCover(){
      if(docked||!drone?.alert||encounter?.phase!=='exchange')return false;
      drone.alert=false;return true;
    }
    function updateSpace(dt){
      moveConvoy(dt);
      if(!docked)moveCalls(dt);
      for(const b of bolts){
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
        if(b.hostile){
          const ally=encounter&&[encounter.escort,encounter.guard,encounter.freight].find(ship=>inHull(b,ship.x,ship.y,ship.heading,ship.geometry,18));
          if(!docked&&inHull(b,x,y,heading,active.geometry,16)){
            shield-=12;b.life=0;if(shield<=0){rescue();return;}
          }else if(ally){
            ally.flash=.44;b.life=0;
          }
        }else if(b.owner==='player'&&raider&&raider.phase!=='leaving'&&inHull(b,raider.x,raider.y,raider.heading,raiderGeometry(),20)){
          b.life=0;raider.hp-=4;
          if(raider.phase==='calling')answerHail(hail,'refuse');
          if(raider.hp<=0){
            releaseRaider();event??={kind:'clear',text:(raider.disguised?'偽装船':'黒帆')+'が反転した。追跡を振り切った。'};
          }
        }else if(drone){
          const hit=encounter.blockade.find(ship=>inHull(b,ship.x,ship.y,ship.heading,ship.geometry,21));
          if(hit){
            b.life=0;hit.flash=.44;hit.hp-=b.owner==='player'?4:1;
            if(b.owner==='player')drone.alert=true;
            if(drone.hp<=0)withdraw();
          }
        }
      }
      bolts=bolts.filter(b=>b.life>0);
    }
    function rescue(){
      resetCalls();system=lastPort;s.credits=Math.max(0,s.credits-90);s.port=lastPort;docked=true;charge=0;transit=null;dockPass=null;auto=false;engineLoad=0;pendingFind=false;encounter=null;drone=null;bolts=[];shield=active.hull;
      const payments=[];disembark(payments);event={kind:'dock',text:'救難艇が前の港まで曳航しました。曳航費は最大90 Crです。',payments};
    }
    function advance(dt,k){
      if(!(dt>0))return;
      if(docked){if(encounter)updateSpace(dt);return;}
      if(pendingFind)return;elapsed+=dt;gun=Math.max(0,gun-dt);
      if(dockPass){moveThroughDoor(dt);return;}
      if(charge){
        const g=gates[system];
        charge=Math.max(0,charge-dt);
        const fraction=1-charge/jumpDuration;
        const align=smoothStep(Math.min(1,fraction/.48));
        // A broadside start curves clear of the rim before the ship enters the aperture.
        const sideEntry=Math.min(1,Math.abs(transit.offset)/g.radius);
        const entryDepth=transit.depth-Math.max(0,transit.depth+64)*sideEntry*align;
        const lead=.32*sideEntry;
        const advance=smoothStep(clamp((fraction-lead)/(1-lead),0,1));
        const distance=transit.direction*(entryDepth+(85-entryDepth)*advance);
        const offset=transit.offset*(1-align);
        x=g.x+distance*g.dx-offset*g.dy;y=g.y+distance*g.dy+offset*g.dx;
        const exitHeading=transit.direction>0?g.heading:g.heading+Math.PI;
        heading=angle(transit.heading+angle(exitHeading-transit.heading)*align);
        const entering=!transit.entered&&distance*transit.direction>=0&&Math.abs(offset)<g.radius;
        if(entering){transit.entered=true;event={kind:'warpEntry'};}
        if(!charge){
          system=transit.to;const exit=gates[system];
          x=exit.x-exit.dx*62;y=exit.y-exit.dy*62;vx=-exit.dx*26;vy=-exit.dy*26;
          heading=Math.atan2(vy,vx);target=goal===system?'port':'gate';auto=target==='gate';enterSector();resetCalls();transit=null;
          event={kind:'arrive',entered:entering,text:ports[system].name+'星系のワープ門を抜けました'};
        }
        return;
      }
      const ship=active,w=waypoint(),dx=w.x-x,dy=w.y-y,dist=Math.hypot(dx,dy),speed=Math.hypot(vx,vy);
      let thrust=k.thrust||0,turn=k.turn||0,brake=k.brake;
      if(thrust||turn||brake)auto=false;
      const gate=target==='gate'?gates[system]:null;
      const guidance=auto;
      if(guidance){
        const alignGate=gate&&dist<102,portApproach=target==='port';
        const bearing=alignGate?gate.heading:Math.atan2(dy,dx);
        const error=angle(bearing-heading);
        turn=clamp(error/(ship.turn*ship.helmTime*4),-1,1);
        const standOff=portApproach?dockingLimits().radius*.5:gate?0:16;
        const remaining=Math.max(0,dist-standOff);
        const stoppingSpeed=Math.sqrt(1.45*ship.accel*remaining);
        const alignment=dist>110?Math.max(.15,Math.cos(error)):1;
        const desiredSpeed=alignment*Math.min(stoppingSpeed,alignGate?64:ship.top*.85,remaining*(alignGate?1.6:.78));
        // Steer the velocity vector as well as the bow. This cancels lateral drift
        // before a slow-turning ship can settle into an orbit around its waypoint.
        const gain=desiredSpeed/Math.max(dist,.001);
        const ax=(dx*gain-vx)*3.2,ay=(dy*gain-vy)*3.2;
        const limit=Math.min(1,ship.accel/Math.max(.001,Math.hypot(ax,ay)));
        vx+=ax*limit*dt;vy+=ay*limit*dt;
        thrust=clamp((ax*Math.cos(heading)+ay*Math.sin(heading))*limit/ship.accel,0,1);
        const settled=gate?dist<.7&&speed<1.7&&Math.abs(error)<.008:readiness()&&speed<16;
        if(settled){vx=vy=0;thrust=0;auto=false;}
      }
      yawRate+=(turn*ship.turn-yawRate)*(1-Math.exp(-dt/ship.helmTime));
      heading=angle(heading+yawRate*dt);
      if(!guidance){
        vx+=Math.cos(heading)*thrust*ship.accel*dt;vy+=Math.sin(heading)*thrust*ship.accel*dt;
      }
      // One throttle envelope feeds both the nozzle plume and the engine voice.
      const response=thrust>engineLoad ? .085 : .15;
      engineLoad+=(thrust-engineLoad)*(1-Math.exp(-dt/response));
      if(engineLoad<.003)engineLoad=0;
      const damp=Math.exp(-dt*(brake?ship.brakeRate:.12));vx*=damp;vy*=damp;
      const capped=Math.min(1,ship.top/(Math.hypot(vx,vy)||1));vx*=capped;vy*=capped;
      const oldX=x,oldY=y;x+=vx*dt;y+=vy*dt;
      if(gate&&!auto){
        const before=along(gate,oldX,oldY),after=along(gate,x,y);
        if(before<0&&after>=0){
          const k=-before/(after-before),crossX=oldX+k*(x-oldX),crossY=oldY+k*(y-oldY);
          if(Math.abs(across(gate,crossX,crossY))<16){
            const to=nextHop();if(to!=null){startJump(to,1);return;}
          }
        }
      }
      if(Math.hypot(x,y)>1550){const a=Math.atan2(y,x);vx-=Math.cos(a)*200*dt;vy-=Math.sin(a)*200*dt;}
      if(k.fire&&!gun){gun=.24;
        const nose=bowDistance(active.geometry);
        bolts.push({x:x+Math.cos(heading)*nose,y:y+Math.sin(heading)*nose,vx:vx+Math.cos(heading)*480,vy:vy+Math.sin(heading)*480,life:1.6,owner:'player',hostile:false});}
      updateSpace(dt);
    }
    function flightState(){return {trafficTime,trafficPoses,avoiding:trafficTime<avoidUntil?avoiding:'',docked,dockPass:dockPass?(dockPass.outbound?'出庫中':'入庫中'):null,height:dockPass?.height??14,system,goal,hail,distress,raider,gateTo:nextHop(),target,auto,engineLoad,x,y,vx,vy,heading,shield,elapsed,charge,jumpDirection:transit?.direction??1,bolts,drone,encounter};}
    function tick(dt,k={}){
      if(!(dt>0))return;
      // Keep fast craft and rotating wings on the same small collision step as manual flight.
      const count=trafficWorld?Math.max(1,Math.ceil(dt*60-1e-8)):1,step=dt/count;
      for(let i=0;i<count;i++){
        trafficTime+=step;
        advance(step,k);
        if(!trafficWorld)continue;
        const current=flightState(),result=trafficWorld.step(current,active,trafficTime,step);
        trafficPoses=result.poses;
        if(result.avoiding){avoiding=result.avoiding;avoidUntil=trafficTime+.6;}
        else if(docked||charge)avoidUntil=0;
        if(!docked&&!dockPass&&!charge){
          x=result.x;y=result.y;vx=result.vx;vy=result.vz;
          if(result.contact&&result.contact!==lastContact&&trafficTime-contactAt>2&&!event){
            event={kind:'contact',text:'「'+result.contact+'」と接触しました'};contactAt=trafficTime;
          }
        }
        lastContact=result.contact||'';
      }
    }
    return {s,get ship(){return active;},deliver,harborGuidance,requestCover,approachDistress,aidDistress,answerHail,quote,refit,accept,tradeLimit,trade,buyShip,route,depart,choose,readiness,action,recordFind,dismissFind(){pendingFind=false;},toggleAuto,waypoint,range,dockingLimits,tick,rescue,
      takeEvent(){const e=event;event=null;return e;},
      get flight(){return flightState();}};
  }
  return {ports,gates,distance,chartSpan,hullScale,stationScale,jumpDuration,jumpRange,finds,goods,ships,parts,paints,factions,handling,outfit,shipSpec,shipPrice,soldAt,art,course,deliveryDetails,offers,used,margin,create};
})();
