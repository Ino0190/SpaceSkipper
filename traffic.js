'use strict';
const FarlineTraffic=(()=>{
  // Berths use the CAD station axes in metres. The second berth is for the player's ship.
  const layouts=[
    {visitingFlags:['free','nacre',null],names:['星渡り','薄藤','綱千鳥','灯し火','水先月','銀笛','朝市'],convoy:['hayate','kamome'],cargo:'自由港の郵袋',berth:['tsubame',66,4,.06],player:[-67,-1,Math.PI],anchor:'mizunagi',
      pier:'東旅客桟橋',railOffset:10.74,work:'最後の乗客を待っています。展望席が先に埋まりました。'},
    {visitingFlags:[null,'free','free'],names:['潮耳','青泉','早波','浜便り','沖つ風','波標','潮箱'],convoy:['tsubame','kamome'],cargo:'採水容器',berth:['kamome',50,4,0],player:[-21,32,1.2],anchor:'hakucho',
      pier:'観測棟の補給桟橋',railOffset:-10.5,work:'海から揚げた採水容器を、振動が伝わらない架台に積んでいます。'},
    {visitingFlags:['free',null,'free'],names:['水売り','小秤','引星','山鳴り','暮六つ','灯岩','赤土'],convoy:['yadokari','kurogane'],cargo:'選別した鉱石',berth:['kurogane',35,15,0],player:[-43,17,Math.PI],anchor:'tsubame',
      pier:'鉱石積出し桟橋',railOffset:-11,work:'最後のホッパーが空になったら出ます。船倉の左右を交互に満たしているところです。'},
    {visitingFlags:[null,'forge','free'],names:['結い綱','鉄潮','露払い','継ぎ手','白帆','火花','仕立屋'],convoy:['tsubame','kamome'],cargo:'ドックの外板',berth:['kamome',25,0,0],player:[-8,44,0],anchor:'hakucho',
      pier:'修繕ドック',railOffset:23,work:'クレーンから交換用の外板が降りてきました。受け取り次第、仮止めします。'},
    {visitingFlags:['free',null,'free'],names:['夜鳴き','北窓','宵便','灯守','望月','星読み','宵籠'],convoy:['hayate','kamome'],cargo:'観測記録筒',berth:['tsubame',43,4,0],player:[39,32,0],anchor:'hakucho',
      pier:'研究棟の桟橋',railOffset:-11,work:'観測班の交替を待っています。帰りの便には記録筒も載せます。'},
    {visitingFlags:['nacre','nacre',null],names:['織星','遠耳','夕凪','絹雲','北辰','糸巻','天衣'],convoy:['tsubame','shion'],cargo:'張り替え用の測光帆',berth:['tsubame',37,0,0],player:[-38,53,Math.PI],anchor:'hayate',
      pier:'航路院の係留桁',railOffset:11.2,work:'次の便の星暦を受け取りました。灯台守の署名を待っています。'},
    {visitingFlags:['forge',null,'forge'],names:['赤金','炉冷まし','火渡り','鉄雨','明け荷','火先','鋳鐘'],convoy:['yadokari','kurogane'],cargo:'焼き上がった炉材',berth:['kamome',17,27,Math.PI/2],player:[-15,42,Math.PI/2],anchor:'yadokari',
      pier:'鋳塊積出し岸壁',railOffset:-10.8,work:'鋳塊の温度が下がりました。荷役班が順番に固定しています。'},
    {visitingFlags:[null,'zeon','zeon'],names:['緑風','朝窓','環守','渡し鳥','日送り','真鍮','町便り'],convoy:['hayate','kamome'],cargo:'居住区の鏡材',berth:['kamome',22,3,0],player:[-34,8,Math.PI],anchor:'tsubame',
      pier:'中央港貨物桟橋',railOffset:5,work:'三番街行きの鏡枠を搬入したら、二番街から野菜を積んで戻ります。'},
    {visitingFlags:['earth',null,'earth'],names:['朝波','南洋','汐風','白浜','海図','早瀬','潮汐'],convoy:['hayate','kamome'],cargo:'艦隊の糧食',berth:['kamome',50,4,0],player:[-21,32,1.2],anchor:'hakucho',
      pier:'補給桟橋',railOffset:-10.5,work:'洋上基地から届いた糧食を母港の補給艇に引き渡します。'},
    {visitingFlags:['comet','comet',null],names:['灯輪','細氷','天幕','白砂','外環','薄明','星霜'],convoy:['hayate','kamome'],cargo:'飛行甲板の標識灯',berth:['tsubame',37,0,0],player:[-38,53,Math.PI],anchor:'hayate',
      pier:'環状補給桟橋',railOffset:11.2,work:'母艦の灯火係に予備の進入灯を引き渡しています。'},
    {visitingFlags:[null,'diarchy','diarchy'],names:['渡環','金糸','測標','朝鐘','夕鐘','双鍵','時刻表'],convoy:['hayate','kamome'],cargo:'航路標の交換部品',berth:['kamome',78,8,0],player:[-79,8,Math.PI],anchor:'tsubame',
      pier:'外環貨物桟橋',railOffset:-8,work:'時報ブイの時計を南府へ引き渡したら、整備済みの一組を受け取ります。'}
  ];
  const registers=Farline.ports.map(port=>layouts[port.layout]);
  const work={
    hakucho:'客室から惑星が見えるよう、いま外側の周回航路を回っています。',
    shion:'帆に受けた光を測りながら、この区間の航路図を更新しています。',
    yadokari:'曳航索を格納しました。次の呼び出しに備えて港の進入路を巡回中です。',
    hibari:'アンテナを較正中です。港の雑音が弱いこの辺りで、一周分の信号を拾います。',
    mizunagi:'タンクの液面が落ち着きました。このままゆっくり港を回ります。',
    tsubame:'定期連絡便です。次の便に渡す郵袋を預かっています。',
    kamome:'小口貨物の集荷中です。星を一周すると積み替えの時間です。',
    tsunagi:'こちら綱渡り。三両とも連結良し。外側の航路でコンテナを曳いています。',
    kurogane:'船倉いっぱいの鉱石を運んでいます。こちらは大回りで回頭します。',
    hayate:'跳躍点へ続く航路を測量中です。折り返して港に記録を届けます。'
  };
  const specs=new Map(Farline.ships.map(s=>[s.model,s]));
  const guardNames=['野分','潮路','山風','鉄梭','薄氷','青波','飛鉄','城門','海峰','流霜','門衛'];
  function fleetShip(model,faction){
    const base=specs.get(model),paint=base.faction?'stock':Farline.factions[faction].paint;
    return {...base,...Farline.art(base,{paint}),paint};
  }
  const patrol={faction:'earth',route:[8,0,1],period:109,anchorage:[-207,-94]};
  const navyRoutes=[
    {faction:'free',model:'misago',type:'フリゲート',hull:'ミサゴ',name:'朝凪',anchorage:[-115,96],route:[0,1,3,4,2],period:64,mission:'自由港を巡って、各港の守備隊から航路の異常を引き継いでいます。'},
    {faction:'nacre',model:'tsukiyumi',type:'観測巡洋艦',hull:'月弓',name:'望弦',anchorage:[-85,-140],route:[5,1,3,4],period:57,mission:'跳躍門の航路標識を観測しています。次の港へ、新しい星暦を届けるところです。'},
    {faction:'forge',model:'kanatoko',type:'装甲巡洋艦',hull:'金床',name:'炉守',anchorage:[135,115],route:[6,0,2,3,2],period:72,mission:'鋳造港から造船所までの輸送路を巡察中です。帰りに鉱業港へも立ち寄ります。'},
    {faction:'free',name:'潮倉',route:[0,2,0,1],period:87,berth:[221,-105],loads:{0:'整備用の交換ポンプ',1:'観測棟の糧食',2:'鉱業港の給水容器'}},
    {faction:'nacre',name:'星籠',route:[5,4,5,1],period:91,berth:[224,112],loads:{5:'観測記録の保管函',4:'交換用の測光器',1:'海洋観測用の浮標'}},
    {faction:'forge',name:'炉継',route:[6,2,3,2],period:96,berth:[258,6],loads:{6:'分析用の鉱石標本',2:'鉱石選別機の替え枠',3:'修繕ドックの船体外板'}},
    {faction:'zeon',model:'aobane',type:'大気圏巡洋艦',name:'風見',anchorage:[105,-215],route:[7,0,1,0],period:82,mission:'海洋港の雲頂観測班との連絡便です。次の交替班を連れて戻ります。'},
    {faction:'zeon',model:'iwashiro',type:'重巡洋艦',name:'紫嶺',anchorage:[-215,48],route:[6,7,0,2],period:103,mission:'観測船の帰港を待っています。高い艦橋からは、外港の標識灯がよく見えます。'},
    {faction:'zeon',model:'beninagi',type:'大型旗艦',name:'赫星',anchorage:[-170,-195],route:[7,6,2,0],period:117,mission:'こちら公国の移動司令部。各港で交替の乗員と補給品を受け入れています。'},
    {faction:'comet',model:'suiheki',type:'戦闘艦',name:'遠雷',anchorage:[187,-105],route:[9,4,2,4],period:111,mission:'こちら遠雷。外港から船団の帰りを見届けたら、次の星系へ向かいます。'},
    {faction:'comet',model:'tengai',type:'航宙母艦',name:'渡雲',anchorage:[-106,187],route:[9,5,1,3,4],period:105,mission:'こちら渡雲の甲板管制。外港を通る間に連絡機を一周させ、左舷の白線に戻します。'},
    {faction:'nacre',model:'shirotae',type:'長距離巡航艦',name:'白露',anchorage:[156,201],route:[5,1,0,2,4],period:107,mission:'白露です。航路院の時計を合わせながら、中継港の間を長駆しています。'},
    {faction:'diarchy',model:'kokuyo',type:'楔形指揮艦',name:'黒潮',anchorage:[-165,-172],route:[10,2,3],period:119,mission:'こちら帝国巡察艦、黒潮。双環要塞とタルス、ヴェスパーの間で荷役船の通行を見届けています。'},
    {...patrol,model:'okita',type:'宇宙艦隊旗艦',name:'朝嶺',role:'旗艦',mission:'こちら旗艦、朝嶺。しらなみと外港を巡航中だ。次の寄港地まで、こちらの航跡をたどれる。'},
    {...patrol,model:'yukikaze',type:'宇宙駆逐艦',name:'しらなみ',role:'随伴艦',leader:'okita',mission:'こちらしらなみ。旗艦の右舷後方を航行しています。こちらからも、あなたの船が見えます。'}
  ];
  function supplyShip(faction){
    return navalHull('isaribi','漁火','艦隊輸送艦',Farline.factions[faction].paint);
  }
  function guardShip(faction){
    return navalHull('chidori','チドリ','巡視艇',Farline.factions[faction].paint);
  }
  function fleetFlagship(faction){
    const n=navyRoutes.find(n=>n.faction===faction&&!n.loads);
    return navalHull(n.model,n.hull,n.type);
  }
  const rosters=Farline.ports.map((port,system)=>{
    const r=registers[system],fleetFaction=port.conflict?.escort||port.faction;
    return [...port.traffic,r.berth[0],r.anchor,...r.convoy,'hayate'].map((model,i)=>{
      const fleet=i>=5?'escort':null,faction=fleet?fleetFaction:specs.get(model).faction||port.faction;
      const military=fleet&&port.conflict;
      let ship;
      if(!military)ship=fleetShip(model,faction);
      else if(i===5)ship=fleetFlagship(faction);
      else if(i===6)ship=supplyShip(faction);
      else ship=guardShip(faction);
      const flag=i<r.visitingFlags.length?r.visitingFlags[i]:faction;
      return {id:port.id+'-'+i,slot:i,system,name:i===7?guardNames[port.layout]:r.names[i],ship,
        delivery:military&&i===6?{cargo:r.cargo,to:system}:null,
        fleet,role:fleet?['旗艦',military?'輸送艦':'輸送船','随伴艦'][i-5]:null,
        operator:flag===null?'無所属':Farline.factions[flag].name,to:port.links[(fleet?5:i)%port.links.length]};
    });
  });
  rosters[0].push({id:'iora-tow',slot:rosters[0].length,lane:3,system:0,name:'綱渡り',ship:fleetShip('tsunagi','free'),
    operator:Farline.factions.free.name,to:2,delivery:{cargo:'交換用の貨物函',to:2}});
  const blockades=Farline.ports.map((port,system)=>{
    if(!port.conflict)return [];
    const faction=port.conflict.blockade,nacre=faction==='nacre';
    const names=nacre?['群青','さざ波','白雨']:['鉄嶺','熾火','赤砂'];
    return names.map((name,i)=>({
      id:port.id+'-blockade-'+i,slot:9+i,system,name,ship:i===0?fleetFlagship(faction):guardShip(faction),
      fleet:'blockade',role:['旗艦','左翼艦','右翼艦'][i],operator:Farline.factions[faction].name
    }));
  });
  const guardCalls=[
    ['汐音','港明かり'],['泡雪','浦波'],['砂燕','岩戸'],['綾波','錨星'],
    ['月白','夜灯'],['細波','澪標'],['鉄紺','火口'],['緑門','街灯'],['岬守','海霧'],['白環','淡雪'],['西の鍵','東の鍵']
  ];
  function navalHull(key,name,type,paint='stock'){
    const model='naval-'+key;
    return {model,name,type,paint,geometry:model,image:model+(paint==='stock'?'':'-'+paint)};
  }
  const garrisons=Farline.ports.map((port,system)=>guardCalls[port.layout].map((name,i)=>({
    id:port.id+'-guard-'+i,slot:12+i,system,fleet:'garrison',faction:port.faction,name,
    role:i===0?'進入誘導':'港口警戒',operator:Farline.factions[port.faction].name,
    ship:guardShip(port.faction)
  })));
  // Reuse each contact while it is in this system, including when a radio list is open.
  const navalContacts=Farline.ports.map((port,system)=>navyRoutes.map((n,i)=>({
    id:specs.has(n.model)?'navy-'+n.model:(n.loads?'navy-supply-':'navy-')+n.faction,slot:14+i,system,fleet:'navy',orders:n,faction:n.faction,name:n.name,
    role:n.role||(n.loads?'補給任務':'巡航任務'),operator:Farline.factions[n.faction].name,ship:n.loads?supplyShip(n.faction):specs.has(n.model)?fleetShip(n.model,n.faction):navalHull(n.model,n.hull,n.type)
  })));
  // Use the leader's pace on shared schedules so escorts, radio calls and deck launches stay together.
  const routePace=new Map(navyRoutes.map(n=>{
    const geometry=n.leader||navalContacts[0].find(c=>c.orders===n).ship.geometry;
    return [n,.50+.50*Farline.handling(geometry)];
  }));
  function deployment(n,time){
    const step=time*(routePace.get(n)??1)/n.period+.47,stop=Math.floor(step),route=n.route;
    return {system:route[stop%route.length],next:route[(stop+1)%route.length],phase:step-stop};
  }
  function cargoReport(contact,time){
    let manifest=contact.delivery,verb='届けます';
    if(contact.orders?.loads){
      const n=contact.orders,d=deployment(n,time),to=d.phase<.5?d.system:d.next;
      manifest={cargo:n.loads[to],to};
      if(d.phase>=.4&&d.phase<.5)verb='引き渡し中です';
      else if(d.phase>=.5&&d.phase<.6)verb='これから運びます。いま積み込み中です';
    }
    if(!manifest)return '';
    return Farline.ports[manifest.to].name+'の'+Farline.ports[manifest.to].site+'へ、'+manifest.cargo+'を'+verb+'。';
  }
  function navyAt(system,time){
    return navalContacts[system].filter(c=>deployment(c.orders,time).system===system);
  }
  function guardPose(c,time){
    const inner=c.slot===12,g=Farline.gates[c.system];
    const a=(inner ? .042 : -.035)*time+c.system*.6+(inner?2.2:.4);
    const cx=Math.cos(a),sz=Math.sin(a),radius=inner?100:158;
    const along=(inner?28:95)+radius*cx,across=(inner?118:166)*sz;
    const speed=inner?1:-1,du=-speed*radius*sz,dv=speed*(inner?118:166)*cx;
    return {x:g.dx*along-g.dy*across,z:g.dy*along+g.dx*across,height:inner?49:65,
      heading:Math.atan2(g.dy*du+g.dx*dv,g.dx*du-g.dy*dv),status:inner?'進入路巡回':'港口哨戒',thrust:true};
  }
  function navyPose(c,time){
    const {phase}=deployment(c.orders,time),g=Farline.gates[c.system];
    if(c.orders.leader){
      const leader=navalContacts[c.system].find(other=>other.ship.model===c.orders.leader);
      const p=navyPose(leader,time),cs=Math.cos(p.heading),sn=Math.sin(p.heading);
      const spread=Math.sin(phase*Math.PI)**2,aft=53+34*spread,side=19+46*spread;
      return {...p,x:p.x-aft*cs-side*sn,z:p.z-aft*sn+side*cs};
    }
    const supply=!!c.orders.loads,i=(c.slot-14)%3,arc=68+16*i;
    // Keep the lower cargo approaches on the gate side of the station, clear of its piers.
    const berth=c.orders.berth;
    const [bx,bz]=supply?[g.dx*berth[0]-g.dy*berth[1],g.dy*berth[0]+g.dx*berth[1]]:c.orders.anchorage;
    let progress=phase,status=phase<.34?'外港へ進入':phase<.66?'外港巡察':'跳躍門へ航行',moving=true;
    if(supply){
      if(phase<.4){
        const u=phase/.4;progress=.5*(u+u*u*(1-u));status='補給泊地へ進入';
      }else if(phase<.6){
        progress=.5;moving=false;status=phase<.5?'荷下ろし中':'積み込み中';
      }else{
        const u=(phase-.6)/.4;progress=.5+.5*u*u*(2-u);status='物資輸送中';
      }
    }
    // Enter bow-first from the gate, round the outer anchorage, then line up with the gate again.
    const nearX=g.x-145*g.dx,nearZ=g.y-145*g.dy,inbound=progress<.5;
    const xs=inbound?[g.x,nearX,bx+arc*g.dy,bx]:[bx,bx-arc*g.dy,nearX,g.x];
    const zs=inbound?[g.y,nearZ,bz-arc*g.dx,bz]:[bz,bz+arc*g.dx,nearZ,g.y];
    const t=inbound?progress*2:progress*2-1,height=14+(supply?15:78+i*10)*Math.sin(progress*Math.PI)**2;
    return {x:curve(...xs,t),z:curve(...zs,t),height,
      heading:Math.atan2(tangent(...zs,t),tangent(...xs,t)),thrust:moving,status};
  }
  const tenderShip=navalHull('tender','甲板連絡機','連絡機');
  function deckFlight(contact,time,carrier,flight){
    const resolved=flight?.trafficPoses?.get(contact.id+'-tender');if(resolved)return resolved;
    const {phase}=deployment(contact.orders,time);
    const u=Math.min(1,Math.max(0,(phase-.31)/.37)),a=2*Math.PI*smooth(u);
    // One circuit. The first and last tangents both follow the white landing lane.
    const lane=FarlineModels[contact.ship.geometry].landingLane,length=lane.fore-lane.aft;
    const ahead=length*1.06,abeam=length*.58;
    const x=lane.aft+length*.28+ahead*Math.sin(a),z=lane.z-abeam*(1-Math.cos(a));
    const y=lane.height+length*.23*(1-Math.cos(a)),h=carrier.heading;
    const m=stationScale*Farline.hullScale;
    return {x:carrier.x+m*(x*Math.cos(h)-z*Math.sin(h)),z:carrier.z+m*(x*Math.sin(h)+z*Math.cos(h)),
      height:carrier.height+m*y,heading:h+Math.atan2(-abeam*Math.sin(a),ahead*Math.cos(a)),thrust:u>0&&u<1,
      status:u===0||u===1?'甲板待機':u<.23?'発艦中':u<.76?'外港を周回':'着艦進入'};
  }
  const fleetName=c=>({escort:'護送船団',blockade:'封鎖艦隊',garrison:Farline.ports[c.system].name+'守備隊',navy:'所属軍艦'})[c.fleet];
  const raiders=Farline.ports.map((_,system)=>{
    const base=specs.get('hayate'),paint='vermilion';
    return {id:'raider',pirate:true,name:'黒帆',operator:'海賊船',system,slot:7,ship:{...base,...Farline.art(base,{paint}),paint}};
  });
  const distressCrews=[
    ['浜茄子','kamome'],['浮標丸','mizunagi'],['赤錆','kurogane'],['綿雲','tsubame'],
    ['夜半','hayate'],['風待ち','shion'],['小炉','kamome'],['庭舟','kamome'],['潮鷺','tsubame'],['薄雲','hayate'],['鐘楼丸','kamome']
  ];
  const distressShips=Farline.ports.map((port,system)=>{
    const [name,model]=distressCrews[port.layout];
    const base=specs.get(model),paint='stock';
    return {id:'distress',distress:true,slot:8,system,name,operator:'無所属',ship:{...base,...Farline.art(base,{paint}),paint}};
  });
  function affiliation(contact,flight){
    if(contact.distress){
      if(flight.raider?.disguised&&!flight.distress)return '海賊船';
      if(flight.distress?.phase!=='departing')return contact.operator+'（自己申告）';
    }
    return contact.operator;
  }
  function contacts(f,time=0){
    const local=[...rosters[f.system],...garrisons[f.system],...navyAt(f.system,time)];
    if(f.encounter?.blockade.length)local.push(...blockades[f.system]);
    if(f.distress||f.raider?.disguised)return [...local,distressShips[f.system]];
    return f.raider?[...local,raiders[f.system]]:local;
  }
  const caller=call=>call.kind==='distress'?distressShips[call.system]:call.kind==='pirate'?raiders[call.system]:rosters[call.system][call.slot];
  const stationScale=Farline.stationScale,stationHeading=-.24;
  function playerBerth(system,ship){
    const p=berthPose(...registers[system].player);
    if(ship&&Farline.ports[system].id==='vesper'){
      const [length,height,beam]=FarlineModels[ship.geometry].size.map(n=>n*Farline.hullScale);
      // The open end of the repair shed is at x=19; leave room outside for turning.
      if(length<=39&&beam<=17&&height<=12){
        return {...p,height:2.1*stationScale,approach:berthPose(47+length/2,44,0),covered:true};
      }
      return {...berthPose(5,60+beam/2,0),external:true};
    }
    if(ship){
      const length=FarlineModels[ship.geometry].size[0]*Farline.hullScale;
      const outward=Math.max(0,length-30)*stationScale/2;
      p.x+=outward*Math.cos(p.heading);p.z+=outward*Math.sin(p.heading);
    }
    return p;
  }
  function berthPose(x,z,heading){
    const c=Math.cos(stationHeading),s=Math.sin(stationHeading);
    return {x:stationScale*(c*x-s*z),z:stationScale*(s*x+c*z),heading:heading+stationHeading};
  }
  const lanes=[[195,151,0,0,.72,1],[307,87,16,130,2.14,-1],[225,145,-25,-36,3.93,1],[275,167,-18,28,1.68,1]];
  // Both users of a shared berth, the crane and harbour radio follow the same clearance clock.
  const berthPace=rosters.map(ships=>.5+.5*Math.min(Farline.handling(ships[3].ship.geometry),Farline.handling(ships[4].ship.geometry)));
  const clockAt=(system,time)=>(time*berthPace[system]+system*7)%60;
  const smooth=t=>t*t*(3-2*t);
  function curve(a,b,c,d,t){
    const u=1-t;
    return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;
  }
  function tangent(a,b,c,d,t){
    const u=1-t;
    return u*u*(b-a)+2*u*t*(c-b)+t*t*(d-c);
  }
  // Both traffic movements use the same fairway and take turns at the berth.
  // On return the ship turns in clear space and backs the last length into the arms.
  function berthMotion(contact,time){
    const {slot,system,ship}=contact,r=registers[system],side=slot===3?1:-1;
    const t=(clockAt(system,time)+(slot===4?30:0))%60;
    const [,x,z,heading]=r.berth,base=berthPose(x,z,heading);
    const extension=Math.max(0,FarlineModels[ship.geometry].size[0]*Farline.hullScale-25)*stationScale*.5;
    let forward=0,lateral=0,yaw=0,height=2,status='係留中',thrust=false;
    const outAngle=Math.atan2(24*side,-92),inAngle=Math.atan2(12*side,-52);
    if(t>=5&&t<17){
      const k=smooth((t-5)/12);
      forward=curve(0,96,140,48,k);lateral=side*curve(0,0,108,132,k);
      yaw=Math.atan2(side*tangent(0,0,108,132,k),tangent(0,96,140,48,k));
      height+=16*k;status='出港中';thrust=true;
    }else if(t>=17&&t<35){
      forward=48;lateral=side*132;height=18;
      yaw=outAngle+(inAngle-outAngle)*smooth((t-17)/18);status='沖待ち';
    }else if(t>=35&&t<46){
      const k=smooth((t-35)/11);
      forward=curve(48,-4,148,74,k);lateral=side*curve(132,144,0,0,k);
      yaw=Math.atan2(side*tangent(132,144,0,0,k),tangent(48,-4,148,74,k));
      height+=16*(1-k);status='入港中';thrust=true;
    }else if(t>=46&&t<51){
      forward=74;yaw=-side*Math.PI*(1-smooth((t-46)/5));status='回頭中';
    }else if(t>=51&&t<58){
      forward=74*(1-smooth((t-51)/7));status='接岸中';
    }
    const c=Math.cos(base.heading),s=Math.sin(base.heading);
    return {x:base.x+(forward+extension)*c-lateral*s,z:base.z+(forward+extension)*s+lateral*c,
      heading:base.heading+yaw,height,status,thrust};
  }
  function pose(contact,time,flight){
    return flight?.trafficPoses?.get(contact.id) || nominalPose(contact,time,flight);
  }
  function nominalPose(contact,time,flight){
    const {slot,system}=contact;
    if(contact.fleet==='garrison')return guardPose(contact,time);
    if(contact.fleet==='navy')return navyPose(contact,time);
    if(contact.distress){
      const r=flight?.distress||flight?.raider;
      const status={stopped:'救難信号',relayed:'救援待ち',departing:'航行再開',chasing:'追跡中',leaving:'離脱中'};
      return {x:r?.x??0,z:r?.y??0,height:14,heading:r?.heading??0,status:status[r?.phase]||'通信圏外',
        thrust:!!r&&!['stopped','relayed'].includes(r.phase)};
    }
    if(contact.pirate){
      const r=flight?.raider;
      return {x:r?.x??0,z:r?.y??0,height:14,heading:r?.heading??0,
        status:r?.phase==='chasing'?'追跡中':r?.phase==='calling'?'応答待ち':'離脱中',thrust:true};
    }
    const e=flight?.system===system&&flight.encounter;
    if(contact.fleet==='blockade'){
      const ship=e?.blockade[slot-9];
      if(!ship)return {x:0,z:0,height:14,heading:0,status:'通信圏外',thrust:false};
      const status=e.phase==='withdraw'?'離脱中':ship.hp<=0?'損傷':e.phase==='exchange'?'交戦中':'封鎖中';
      return {x:ship.x,z:ship.y,height:14,heading:ship.heading,status,thrust:true};
    }
    if(contact.fleet==='escort'&&e){
      const ship=[e.escort,e.freight,e.guard][slot-5],armed=slot!==6;
      const status=e.phase==='open'?'船団合流':e.phase==='withdraw'?(armed?'護送復帰':'外港へ航行'):
        e.phase==='exchange'?(armed?'交戦中':'迂回中'):(armed?'護衛中':'護送航行');
      return {x:ship.x,z:ship.y,height:14,heading:ship.heading,status,thrust:true};
    }
    if(slot===3||slot===4)return berthMotion(contact,time);
    if(contact.fleet==='escort'){
      const a=2.13+system*.31+time*.066,heading=Math.atan2(116*Math.cos(a),-238*Math.sin(a));
      const fore=[55,-42,-36][slot-5],side=[0,48,-54][slot-5];
      return {x:238*Math.cos(a)+fore*Math.cos(heading)-side*Math.sin(heading),
        z:-62+116*Math.sin(a)+fore*Math.sin(heading)+side*Math.cos(heading),
        heading,height:85+8*Math.sin(a),status:['先導中','輸送中','随伴中'][slot-5],thrust:true};
    }
    const lane=contact.lane??slot;
    const [rx,rz,ox,oz,phase,d]=lanes[lane],a=phase+d*time*contact.ship.top*(.45+.55*Farline.handling(contact.ship.geometry))/(rx*10);
    const bearing=system*.39+lane*.29,c=Math.cos(bearing),s=Math.sin(bearing);
    const x=rx*Math.cos(a),z=rz*Math.sin(a),dx=-d*rx*Math.sin(a),dz=d*rz*Math.cos(a);
    return {x:ox+c*x-s*z,z:oz+s*x+c*z,heading:Math.atan2(s*dx+c*dz,c*dx-s*dz),
      height:37+lane*17,status:'航行中',thrust:true};
  }
  function freightLift(system,time){
    const phase=clockAt(system,time)%30;
    const ramp=(start,end)=>smooth(Math.max(0,Math.min(1,(phase-start)/(end-start))));
    // Lift clear of the receiving platform before traversing the overhead rail.
    return {x:-4-17*(ramp(5,12)-ramp(21,27)),height:2.8*(ramp(2,5)-ramp(12,15)+ramp(18,21)-ramp(27,30)),
      side:registers[system].railOffset};
  }
  function inbound(status){return status==='入港中'||status==='回頭中'||status==='接岸中';}
  function report(contact,status,time=0){
    const {system,slot,ship}=contact,r=registers[system];
    if(contact.fleet==='garrison')return contact.role==='進入誘導'?'桟橋までの進入路を見ています。誘導が必要なら、コースを送ります。':
      '港口を巡回中です。海賊に追われたら保護を要請してください。港の警戒圏で引き受けます。';
    if(contact.fleet==='navy'){
      if(!contact.orders.loads)return contact.orders.mission;
      if(status==='荷下ろし中')return '外港で荷下ろし中。後部船橋から荷役班を見ています。';
      if(status==='積み込み中')return '次の便の貨物函を受け取り中です。積み終えたら跳躍門へ向かいます。';
      return cargoReport(contact,time);
    }
    if(contact.fleet==='blockade'){
      if(status==='損傷')return '被弾した。推進は利くが、こちらはもう撃てない。旗艦についていく。';
      if(status==='離脱中')return 'こちら'+contact.name+'。旗艦の帰投命令を受けた。これ以上は追わない。';
      return contact.role==='旗艦'?'こちら封鎖艦隊旗艦。ここからは検問宙域だ。こちらに砲を向けるな。':
        'こちら封鎖艦隊'+contact.role+'。旗艦「'+blockades[system][0].name+'」と行動中。船団との間を空けろ。';
    }
    if(slot===7)return status==='交戦中'?'こちら随伴艦。輸送船「'+r.names[6]+'」を見失っていません。':
      '旗艦「'+r.names[5]+'」に随伴しています。「'+r.names[6]+'」も一緒です。';
    switch(status){
      case '係留中':return r.pier+'に係留中です。'+(slot===3?r.work:'接続を確認。岸壁の作業班と引き渡しの照合中です。');
      case '出港中':return r.pier+'を離れました。進入路を空けます。';
      case '沖待ち':return '外港泊地で待機中です。こちらからも桟橋の灯りが見えています。';
      case '入港中':return r.pier+'に進入中です。誘導灯が見えました。';
      case '回頭中':return '桟橋の前で船首を返しています。ここから後進で入ります。';
      case '接岸中':return '両舷の距離を確認しながら、ゆっくり船尾を寄せています。';
      case '護衛中':return r.names[6]+'の護衛です。前方に'+Farline.factions[Farline.ports[system].conflict.blockade].name+'の封鎖艦隊を確認しました。';
      case '護送航行':return r.cargo+'を積んで入港します。護衛の'+r.names[5]+'が先に出ています。';
      case '交戦中':return '封鎖艦隊と交戦中。'+r.names[6]+'、そちらの船腹はまだこちらから見えている。航行を続けて。';
      case '迂回中':return r.cargo+'を載せています。閃光が見えました。外を回って港へ向かいます。';
      case '護送復帰':return '封鎖艦隊が離れるのを確認。これから輸送船と合流します。';
      case '外港へ航行':return '外港へ向かっています。'+r.cargo+'は無事です。';
      case '船団合流':return '船団は外港に到着。荷揚げの順番を待っています。';
      case '先導中':return r.names[6]+'の先導です。'+r.cargo+'を積んだ僚船と上空を通過します。';
      case '輸送中':return r.cargo+'を積んで、'+r.names[5]+'の後ろを航行中です。';
      default:return work[ship.model];
    }
  }
  // Dispatch and ship status both use simulation time, including while the player is in port.
  function broadcast(system,time,flight){
    const e=flight?.system===system&&flight.encounter;
    if(e&&(e.phase!=='open'||e.time-e.openTime<6)){
      const escort=rosters[system][5],freight=rosters[system][6],r=registers[system];
      const enemy=Farline.factions[Farline.ports[system].conflict.blockade].name;
      let contact=escort,message;
      if(e.phase==='approach')message=enemy+'の封鎖艦隊、3隻を視認。'+freight.name+'、こちらで護衛します。';
      else if(e.phase==='exchange'){
        const turn=Math.floor((e.time-2)/3)%4;
        if(turn===0)message=(flight.drone?.alert?'封鎖艦隊が目標を変更。':'封鎖艦隊と交戦中。')+freight.name+'、外港へ回って。';
        if(turn===1){contact=rosters[system][7];message='了解、'+freight.name+'に随伴します。';}
        if(turn===2){contact=blockades[system][0];message='こちら旗艦'+contact.name+'。両翼、こちらに続け。';}
        if(turn===3){contact=freight;message='こちら'+freight.name+'。'+r.cargo+'を載せて外港へ向かいます。';}
      }else if(e.phase==='withdraw')message='封鎖艦隊が離脱。'+freight.name+'、合流します。';
      else{contact=freight;message=r.cargo+'は無事です。外港で荷揚げを待ちます。';}
      return {contact,source:contact.name,channel:contact.fleet==='blockade'?'封鎖艦隊無線':'船団無線',message};
    }
    const t=clockAt(system,time),half=t>=30?1:0,phase=t%30,r=registers[system];
    const outbound=rosters[system][half===0?3:4],inbound=rosters[system][half===0?4:3];
    const port=Farline.ports[system].name;
    if(phase<5)return {contact:outbound,source:port+'管制',message:outbound.name+'、'+r.pier+'から離岸どうぞ。'};
    if(phase<11)return {contact:outbound,source:outbound.name,message:'係留解除。桟橋を離れます。'};
    if(phase<16)return {contact:inbound,source:port+'管制',message:inbound.name+'、進入を許可。桟橋へどうぞ。'};
    if(phase<21)return {contact:inbound,source:inbound.name,message:'桟橋を視認。船首を返します。'};
    if(phase>=24&&phase<28){
      const visiting=navyAt(system,time),contact=half&&visiting.length?visiting[Math.floor((time+system*7)/60)%visiting.length]:garrisons[system][half];
      return {contact,source:contact.name,channel:contact.fleet==='navy'?'軍艦通信':'守備隊無線',
        message:contact.fleet==='navy'?report(contact,null,time):port+'守備隊、'+contact.role+'に就いています。'};
    }
    if(phase<28){
      const contact=rosters[system][half===0?5:6];
      if(e?.phase==='open')return {contact,source:contact.name,message:report(contact,'船団合流')};
      return {contact,source:contact.name,message:half===0?r.names[6]+'を先導中。上空を通過します。':r.cargo+'を輸送中。編隊を維持します。'};
    }
    return {contact:inbound,source:inbound.name,message:r.pier+'、係留を確認。'};
  }
  return {rosters,blockades,garrisons,navyAt,navyRoutes,deployment,deckFlight,tenderShip,cargoReport,distressShips,fleetName,affiliation,contacts,caller,pose,nominalPose,inbound,report,broadcast,freightLift,stationScale,stationHeading,mooring:system=>berthPose(...registers[system].berth.slice(1)),playerBerth};
})();
