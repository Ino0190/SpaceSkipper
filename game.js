'use strict';
const enterPort = document.getElementById('titleStart');
enterPort.disabled = false;
enterPort.focus({preventScroll:true});
enterPort.addEventListener('click', () => {
  document.getElementById('gameTitle').close();
  const $=id=>document.getElementById(id),model=Farline,ports=model.ports,ships=model.ships;
  const key='farline.captain.1',soundKey='farline.fx';
  function read(name){try{return JSON.parse(localStorage.getItem(name));}catch{return null;}}
  const game=model.create(read(key)),view=createSectorView($('sky')),dialog=$('dialog');
  let tab='jobs',mapPick=0,audio,muted=read(soundKey)===false,previous=0,lag=0,uiTime=0,clock=0,toastUntil=0,blockedSave=false;
  const keys=new Set(),fingers=new Map();
  const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
  function btn(text,fn,cls){const e=node('button',text,cls);e.onclick=fn;return e;}
  function notice(text){
    if(!text)return;
    const toast=$('toast');$('portCall').hidden=true;
    toast.textContent=text;toast.hidden=false;toastUntil=performance.now()+3800;
  }
  function save(){
    if(!game.flight.docked)return;
    try{localStorage.setItem(key,JSON.stringify(game.s));}
    catch{
      if(!blockedSave){
        notice('この環境では進行を保存できません。');
      }
      blockedSave=true;
    }
  }
  function clear(){keys.clear();fingers.clear();document.querySelectorAll('#touch .held').forEach(b=>b.classList.remove('held'));}
  let master,drive,eventAudio;
  function wake(){
    if(muted)return;
    try{
      if(!audio){
        audio=new (window.AudioContext||window.webkitAudioContext)();
        master=audio.createGain();master.connect(audio.destination);eventAudio=createEventAudio(audio,master);
      }
      if(audio.state==='suspended'||audio.state==='interrupted')audio.resume().catch(()=>{});
    }catch{}
  }
  function engineSound(){
    const f=game.flight;
    if(!audio||audio.state!=='running'||muted||dialog.open||document.hidden||!document.hasFocus()||f.docked||f.charge){
      drive?.stop();return;
    }
    if(f.engineLoad>.018&&!drive)drive=createDriveAudio(audio,master);
    drive?.update(f.engineLoad,Math.min(1,Math.hypot(f.vx,f.vy)/game.ship.top),game.ship.engine);
  }
  function fx(kind,volume=1){
    if(!audio||muted||audio.state!=='running')return;
    if(kind==='warpEntry'){eventAudio.warp();return;}
    const seq={jump:[[118,330,.25]],dock:[[440,440,.10],[660,660,.17]],scan:[[720,540,.22]],radio:[[790,710,.054],[970,880,.065]],hail:[[575,690,.10],[880,1100,.16]],accept:[[370,510,.14]],laser:[[380,92,.11]],escort:[[510,225,.13]],blockade:[[196,78,.22]],arrive:[[400,163,.4]]}[kind];if(!seq)return;
    let t=audio.currentTime;for(const [start,end,len] of seq){const o=audio.createOscillator(),g=audio.createGain();
      o.type=kind==='jump'?'triangle':'sine';o.frequency.setValueAtTime(start,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime((kind==='radio'||kind==='hail'?.018:kind==='laser'?.025:.064)*volume,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+len);
      o.connect(g).connect(master);o.start(t);o.stop(t+len+.01);o.onended=()=>{o.disconnect();g.disconnect();};t+=len+.03;
    }
  }
  document.addEventListener('pointerdown',wake,{once:true});
  document.addEventListener('keydown',wake,{once:true});
  function soundButton(){$('sound').textContent=muted?'音 OFF':'音 ON';$('sound').setAttribute('aria-pressed',String(!muted));}
  $('sound').onclick=()=>{muted=!muted;soundButton();if(!muted)wake();
    if(master)master.gain.setTargetAtTime(muted?0:1,audio.currentTime,.008);
    if(muted)drive?.stop();else fx('accept');
    try{localStorage.setItem(soundKey,JSON.stringify(!muted));}catch{}};
  function row(title,sub,buttons){
    const r=node('div',null,'row'),left=node('div');left.append(node('strong',title),node('small',sub));
    const actions=node('div',null,'itemActions');actions.append(...buttons);r.append(left,actions);return r;
  }
  const fmt=n=>n.toLocaleString('ja-JP');
  function taskText(f){return f.target==='gate'?(f.gateTo==null?'行き先を選ぶ':'ジャンプ'):f.target==='survey'?'信号を調査':f.target==='distress'?'救助する':'入港';}
  function office(){
    const s=game.s,f=game.flight,p=ports[f.system],box=$('office');box.replaceChildren();
    document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tab===tab)));
    if(tab==='jobs'){
      box.append(node('p','受注中 '+s.contracts.length+'件　·　貨物室の空き '+(game.ship.capacity-model.used(s))+' t','jobSummary'));
      for(const j of s.contracts){
        const selected=f.goal===j.to;
        const here=j.to===f.system;
        const route=here?btn('荷物を渡す',()=>handover(j),'compactGold'):btn(selected?'航路設定中':'この港へ',()=>{if(game.route(j.to)){save();refreshPort();}});
        route.disabled=!here&&selected;route.setAttribute('aria-label',here?j.name+'の荷物を渡す':ports[j.to].name+'へ航路を設定');
        const entry=row(j.name,ports[j.to].name+'港 · '+model.deliveryDetails(j).recipient+' 宛 · '+j.mass+' t · '+fmt(j.pay)+' Cr',[route]);
        entry.classList.add('activeJob');entry.title=j.text;box.append(entry);
      }
      for(const j of model.offers(s)){
        const free=game.ship.capacity-model.used(s),take=btn('受注',()=>{
          wake();const count=s.contracts.length,text=game.accept(j.id);
          if(s.contracts.length>count){fx('accept');save();}
          notice(text);refreshPort();
        },'compactGold');
        take.disabled=j.mass>free;take.setAttribute('aria-label',j.name+'を受注');take.title=j.text;
        box.append(row(j.name,ports[j.to].name+'行き · '+j.mass+' t · '+fmt(j.pay)+' Cr'+
          (take.disabled?'　空きがあと'+(j.mass-free)+' t必要':''),[take]));
      }
    }else if(tab==='trade'){
      marketOffice(box,s,p);
    }else if(tab==='ships'){
      const opening=node('div',null,'yardHead');
      opening.append(node('strong','搭乗船　'+game.ship.name),btn('搭乗船を改装',workshop,'compactGold'));box.append(opening);
      ships.forEach((base,i)=>{
        const owned=s.owned.includes(i);
        if(!owned&&!model.soldAt(base,p))return;
        const fit=model.outfit(s,i),ship=model.shipSpec(i,fit),price=model.shipPrice(i,f.system);
        const b=btn(i===s.ship?'搭乗中':owned?'乗換':'購入',()=>{notice(game.buyShip(i));save();refreshPort();});
        b.disabled=i===s.ship||(!owned&&s.credits<price)||model.used(s)>ship.capacity;
        const entry=row(ship.name+'　'+ship.type,'全長 '+FarlineModels[ship.geometry].size[0].toFixed(1)+' m　·　'+ship.capacity+' t　·　跳躍 '+ship.warpRange+' 光年　·　最高速 '+ship.top+(owned?'':'　·　'+fmt(price)+' Cr')+(ship.faction?'　'+model.factions[ship.faction].name+(owned?'':' 領内限定'):''),[b]);
        const photo=node('img',null,'shipPortrait');FarlineAssets.setImage(photo,ship.image+'-hero');photo.alt='';
        const inspect=btn(null,()=>inspectShip(ship),'inspectShip');
        inspect.title=ship.name+'の外観を見る';inspect.setAttribute('aria-label',inspect.title);
        inspect.append(photo);entry.classList.add('shipRow');entry.prepend(inspect);box.append(entry);
      });
    }else{
      box.append(node('p','船籍　無所属（独立船長）','note'));
      box.append(node('p','寄港 '+s.visited.length+' / '+ports.length+'　·　信号調査 '+s.survey.length+' / '+ports.length+'　·　配達 '+s.delivered+' 件','note'));
      for(const r of s.receipts.slice().reverse()){
        const record=node('details');record.append(node('summary',r.label+'　＋'+fmt(r.amount)+' Cr'),
          node('p',ports[r.port].name+'港で'+r.recipient+'に'+r.item+'（'+r.mass+' t）を引き渡した。','note'));box.append(record);
      }
      if(!s.survey.length)box.append(node('p','未調査の信号源があります。出港後に「目標切替」で選び、接近して調査できます。','note'));
      for(const i of s.survey.slice().reverse()){
        const record=node('details'),summary=node('summary',model.finds[i].name+'　／　'+ports[i].name);
        const ending=i===0?(s.survivor==='home'?'救助した測量士を港へ送り届けた。':s.survivor==='aboard'?'測量士が乗船している。':'救難信号を中継した。'):'';
        record.append(summary,node('p',model.finds[i].text+ending,'note'));box.append(record);
      }
    }
  }
  function marketOffice(box,s,port){
    const keeper=FarlineMarket.keepers[port.id];
    const intro=node('div',null,'marketHead'),identity=node('div');
    const greeting=node('small',keeper.welcome);
    identity.append(node('strong','店主 '+keeper.name),greeting);
    const talk=btn('店主と話す',()=>marketTalk(keeper,port,exchange));
    intro.append(identity,talk);box.append(intro);

    const updateRows=[],selector=node('div',null,'lotSize'),select=node('select');
    const label=node('label','取引量 ');label.append(select);selector.append(label);box.append(selector);
    for(const [value,text] of [[1,'1 t'],[5,'5 t'],[10,'10 t'],[0,'最大']]){
      const option=node('option',text);option.value=String(value);select.append(option);
    }
    select.onchange=()=>updateRows.forEach(update=>update());
    function lot(i,buying){return Number(select.value)||game.tradeLimit(i,buying);}
    function exchange(i,amount){
      const before=s.cargo[i],result=game.trade(i,amount);
      if(s.cargo[i]===before)return result;
      save();footer();updateRows.forEach(update=>update());
      const good=model.goods[i],price=port.price[i];
      const qty=Math.abs(amount);
      const receipt=amount>0?good+'を'+qty+' t、'+fmt(qty*price)+' Crだよ。毎度！'
        :good+'を'+qty+' t受け取ったよ。はい、'+fmt(qty*model.margin(price))+' Cr。';
      greeting.textContent=receipt;
      return receipt;
    }
    model.goods.forEach((good,i)=>{
      const buy=btn('買う',()=>exchange(i,lot(i,true))),sell=btn('売る',()=>exchange(i,-lot(i,false)));
      buy.setAttribute('aria-label',good+'を買う');sell.setAttribute('aria-label',good+'を売る');
      const entry=row(good,'買 '+port.price[i]+' ／ 売 '+model.margin(port.price[i])+' Cr',[buy,sell]);
      const quantity=entry.querySelector('strong');
      function update(){
        quantity.textContent=good+'　'+s.cargo[i]+' t';
        const buying=lot(i,true),selling=lot(i,false);
        buy.disabled=!buying||buying>game.tradeLimit(i,true);sell.disabled=!selling||selling>game.tradeLimit(i,false);
        buy.textContent=select.value==='1'?'買う':'買う '+buying+' t';
        sell.textContent=select.value==='1'?'売る':'売る '+selling+' t';
        buy.setAttribute('aria-label',good+'を'+(select.value==='1'?'':buying+' t')+'買う');
        sell.setAttribute('aria-label',good+'を'+(select.value==='1'?'':selling+' t')+'売る');
      }
      update();updateRows.push(update);box.append(entry);
    });
    greeting.setAttribute('role','status');
  }

  function marketTalk(keeper,port,exchange){
    const s=game.s,box=showDialog(keeper.shop);
    const byline=node('p',port.name+'交易所　／　店主 '+keeper.name,'merchantName');
    const reply=node('p','「'+keeper.opening+'」','radioReply');
    reply.tabIndex=-1;
    const follow=node('div',null,'radioActions marketFollow');
    const topics=node('div',null,'radioActions marketTopics');
    function say(line,...options){
      reply.textContent='「'+line+'」';
      follow.replaceChildren(...options);
      reply.focus();
    }
    const buy=btn('何を仕入れよう？',()=>{
      if(model.used(s)>=game.ship.capacity){
        say('船倉はいっぱいだね。'+(s.contracts.length?'依頼の荷物は'+[...new Set(s.contracts.map(j=>ports[j.to].name))].join('、')+'へ届ける分だよ。':'')+'空きができたら見繕うよ。');return;
      }
      if(s.credits<Math.min(...port.price)){
        say('手持ちは'+fmt(s.credits)+' Crか。いちばん安い品でも1 t '+Math.min(...port.price)+' Crだよ。買い取りの相談なら乗れるよ。');return;
      }
      const offer=FarlineMarket.bestTrade(port,s.credits,game.ship.warpRange);
      if(!offer){say('今の予算で買える品だと、隣の港へ運んでも利幅が出ないね。今回は仕入れを見送るのも手だよ。');return;}
      const {i,buyer,sale,gain}=offer,good=model.goods[i],price=port.price[i];
      say(good+'はうちで1 t '+price+' Cr。'+buyer.name+'なら'+sale+' Crで買い取るよ。ひと跳びで'+gain+' Crの儲けさ。',
        btn(good+'を1 t買う（'+price+' Cr）',()=>say(exchange(i,1)),'compactGold'));
    });
    const sell=btn('積み荷を見てくれる？',()=>{
      const held=model.goods.map((name,i)=>({name,i})).filter(({i})=>s.cargo[i]>0);
      if(!held.length){
        say(s.contracts.length?'預かっている'+s.contracts.length+'件分は届け物だね。うちで買い取れる交易品は積んでいないよ。':'積み荷の伝票は白紙だね。自分で仕入れた交易品があれば、ここで買い取るよ。');return;
      }
      const quotes=held.map(({name,i})=>name+'が'+s.cargo[i]+' t');
      say('伝票を見せて。'+quotes.join('、')+'だね。どれを1 t降ろす？',
        ...held.map(({name,i})=>btn(name+'を1 t売る（'+model.margin(port.price[i])+' Cr）',()=>say(exchange(i,-1)))));
    });
    const story=btn('この港の話を聞かせて',()=>{
      say(keeper.story,btn(keeper.ask,()=>say(keeper.more)));
    });
    topics.append(story,buy,sell);
    const back=btn('買い物に戻る',close,'marketBack');
    box.append(byline,reply,follow,topics,back);reply.focus({preventScroll:true});
  }
  function footer(){
    const s=game.s,f=game.flight;$('shipInfo').textContent=ships[s.ship].name;$('holdInfo').textContent=model.used(s)+' / '+game.ship.capacity+' t';
    $('cashInfo').textContent=fmt(s.credits)+' Cr';$('shieldInfo').textContent=Math.round(f.shield/game.ship.hull*100)+' %';
  }
  function refreshPort(){
    const f=game.flight,p=ports[f.system];$('harbor').hidden=!f.docked;$('flightHud').hidden=f.docked;footer();
    $('radioBtn').disabled=!!f.charge;
    if(!f.docked){flightUI();return;}
    $('portName').textContent=p.name;$('portEN').textContent=p.en;$('portType').textContent=model.factions[p.faction].name+' · '+p.site;$('portDesc').textContent=p.desc;
    $('routeNote').textContent=f.goal!=null?'設定航路　'+ports[f.goal].name+'行き':'星図で航路を選べます';office();
  }
  function flightUI(){
    const f=game.flight,d=Math.round(game.range()),ready=game.readiness();
    let dest=f.target==='survey'?'未調査の信号源':ports[f.system].name+'港';
    if(f.target==='distress')dest='救難船 · '+FarlineTraffic.distressShips[f.system].name;
    if(f.target==='gate')dest=f.gateTo==null?'ワープ門 · 行き先未設定':'ワープ門 → '+ports[f.gateTo].name;
    if(f.target==='port'&&ports[f.system].id==='vesper')dest=FarlineTraffic.playerBerth(f.system,game.ship).covered?'ヴェスパー · 整備庫入口':'ヴェスパー · 外部岸壁';
    if(f.dockPass)dest='ヴェスパー · 整備庫';
    $('sysLabel').textContent=ports[f.system].en+'　/　'+ports[f.system].name+'星系'+(f.encounter?.phase==='exchange'?'　·　船団交戦中':'');$('objective').textContent=dest;
    let navigation=f.target==='distress'?'救難船まで '+Math.round(Math.hypot(f.x-f.distress.x,f.y-f.distress.y)):'距離 '+d;
    if(f.target==='port'){
      const limits=game.dockingLimits();
      navigation='接岸点まで '+d;
      if(ready)navigation+='　／　入港可能';
      else if(game.range()<limits.radius)navigation+='　／　速度 '+limits.speed+' 未満に減速';
    }
    if(f.target==='gate'){
      const gate=model.gates[f.system];
      navigation='門まで '+Math.ceil(Math.hypot(f.x-gate.x,f.y-gate.y));
      if(f.gateTo!=null)navigation+=ready?'　／　ジャンプ可能':'　／　'+model.jumpRange+'以内でジャンプ';
    }
    if(f.avoiding)navigation+='　／　接近防止 · '+f.avoiding;
    const jobs=game.s.contracts,next=jobs.find(j=>j.to===f.goal)||jobs[0];
    $('vector').textContent=f.dockPass?'港の誘導装置で'+f.dockPass:f.charge?'ジャンプ中…':navigation+'　／　速度 '+Math.round(Math.hypot(f.vx,f.vy))+(next?'　／　配達先 '+ports[next.to].name+(jobs.length>1?'（受注 '+jobs.length+'件）':''):'');
    $('act').textContent=f.dockPass|| (f.charge?'ジャンプ中':ready?taskText(f):'目標へ接近');$('act').disabled=!!(f.charge||f.dockPass);
    $('pilot').textContent=f.auto?'自動接近 解除':'自動接近';$('pilot').setAttribute('aria-pressed',String(f.auto));
    $('wayBtn').disabled=$('pilot').disabled=$('radioBtn').disabled=$('mapBtn').disabled=!!(f.charge||f.dockPass);footer();
  }
  function localDelivery(){return game.s.contracts.find(j=>j.to===game.s.port);}
  function handover(job){
    const {item,recipient}=model.deliveryDetails(job);
    const box=showDialog('荷物の引き渡し');
    box.append(node('small',ports[job.to].name+'港　／　'+recipient,'sub'),node('h3',job.name),
      node('p','「'+ports[job.origin].name+'からの'+item+'ですね。荷札を確認してもいいですか？」','radioReply'),
      node('p','納品　'+item+' · '+job.mass+' t　／　契約額 '+fmt(job.pay)+' Cr','note'));
    const give=btn(item+'を渡す',()=>{
      const receipt=game.deliver(job);if(!receipt)return;
      save();refreshPort();showPayment([receipt],receipt.recipient+'「'+receipt.reply+'」');
    },'primary');
    const actions=node('div',null,'dialogActions');actions.append(give,btn('あとで渡す',close));box.append(actions);give.focus();
  }
  function showPayment(payments,message){
    const box=showDialog('報酬を受け取りました'),total=payments.reduce((n,p)=>n+p.amount,0);
    box.append(node('p',message,'radioReply'));
    for(const p of payments){
      box.append(node('strong',p.label),node('p',(p.item?p.item+' · '+p.mass+' t → '+p.recipient+'　／　':'')+fmt(p.amount)+' Cr','note'));
    }
    const counter=node('div',null,'creditCounter'),amount=node('strong','＋0'),unit=node('span',' Cr');
    counter.setAttribute('aria-hidden','true');counter.append(amount,unit);
    const spoken=node('span','入金 '+fmt(total)+' クレジット','srOnly');
    const balance=node('p','所持金　'+fmt(game.s.credits-total)+' → '+fmt(game.s.credits)+' Cr','receiptBalance');
    const next=game.flight.docked&&localDelivery();
    const done=btn(next?'次の荷物を渡す':game.flight.docked?'港へ戻る':'航行に戻る',next?()=>handover(next):close,'primary');
    spoken.id='paymentAmount';done.setAttribute('aria-describedby','paymentAmount');
    box.append(counter,spoken,balance,done);done.focus();
    if(audio?.state==='running'&&!muted)eventAudio.credits(total);
    const start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:950;
    function count(now){
      if(!dialog.open||!counter.isConnected)return;
      const phase=duration?Math.min(1,Math.max(0,(now-start)/duration)):1;
      amount.textContent='＋'+fmt(Math.floor(total*(1-Math.pow(1-phase,2))));
      if(phase<1)requestAnimationFrame(count);
    }
    count(start);
  }
  function takeEvents(){
    const e=game.takeEvent();if(!e)return;
    if(e.kind==='contact'){notice(e.text);return;}
    if(e.kind==='assist'){distressRadio();return;}
    if(e.kind==='selectRoute'){showMap();return;}
    if(e.kind==='signal'){
      const i=game.flight.system,found=model.finds[i],box=showDialog(found.name);
      fx('scan');box.append(node('p',found.text));
      const result=choice=>{if(game.recordFind(choice)){close();takeEvents();}};
      const buttons=node('div',null,'dialogActions');
      if(i===0){
        const board=btn('測量士を乗せる',()=>result(true),'primary');board.disabled=model.used(game.s)>=game.ship.capacity;
        box.append(node('small',board.disabled?'救助には空きが1 t必要です。':'救助には1 t分の空きが必要です。入港時に300 Crを受け取ります。','sub'));
        buttons.append(board,btn('救難信号を中継（180 Cr）',()=>result(false)));
      }else buttons.append(btn('記録を送信（180 Cr）',()=>result(false),'primary'));
      box.append(buttons);return;
    }
    if(e.kind==='warpEntry'){fx('warpEntry');return;}
    if(e.entered)fx('warpEntry');
    else if(!e.payments?.length)fx(e.kind);
    if(!e.payments?.length)notice(e.text);
    if(e.kind==='dock'){clear();save();tab='jobs';$('mapBtn').disabled=false;}
    refreshPort();
    if(e.payments?.length)showPayment(e.payments,e.text);
    else if(e.kind==='dock'&&localDelivery())handover(localDelivery());
  }
  function depart(){wake();clear();game.depart(FarlineTraffic.playerBerth(game.flight.system,game.ship));refreshPort();$('sky').focus({preventScroll:true});notice(game.flight.dockPass?'整備庫から誘導出庫します。開口部を抜けると操船できます。':'「自船」の印が搭乗船です。手動で操船するか「目標へ接近」を押してください。');}
  function act(){wake();game.action();takeEvents();if(!game.flight.docked)flightUI();}
  function targetCycle(){
    const f=game.flight,options=['port'];
    if(!game.s.survey.includes(f.system))options.push('survey');
    if(f.distress?.phase==='stopped')options.push('distress');
    options.push('gate');
    game.choose(options[(options.indexOf(f.target)+1)%options.length]);flightUI();
  }
  function showDialog(title){
    clear();drive?.stop();$('dialogTitle').textContent=title;$('dialogBody').replaceChildren();
    if(!dialog.open){dialog.showModal();$('close').focus({preventScroll:true});}
    return $('dialogBody');
  }
  function close(){if(dialog.open)dialog.close();}
  dialog.addEventListener('close',()=>{game.dismissFind();clear();lag=0;previous=performance.now();});
  function showMap(){
    if(game.flight.charge||game.flight.dockPass)return;
    const f=game.flight;mapPick=f.goal??f.system;
    const box=showDialog('航路図'),viewport=node('div',null,'mapViewport'),chart=node('div',null,'chart'),cv=node('canvas');
    const toolbar=node('div',null,'mapTools'),picker=node('select');
    picker.setAttribute('aria-label','星系を選択');
    ports.forEach((p,i)=>{const opt=node('option',p.name+(i===f.system?'（現在地）':''));opt.value=String(i);picker.append(opt);});
    const zoom=btn('全域を見る',()=>{
      const full=viewport.classList.toggle('overview');zoom.textContent=full?'詳細に戻る':'全域を見る';
      center(mapPick);
    });
    function center(i){
      const b=chart.querySelectorAll('.node')[i];
      if(b)viewport.scrollTo(b.offsetLeft-viewport.clientWidth/2,b.offsetTop-viewport.clientHeight/2);
    }
    picker.onchange=()=>{select(Number(picker.value));center(mapPick);};
    toolbar.append(node('strong',game.ship.name+'　直行圏 '+game.ship.warpRange+' 光年'),picker,zoom);
    chart.append(cv);viewport.append(chart);box.append(toolbar,viewport);
    const info=node('div',null,'mapDetails'),actions=node('div',null,'dialogActions');box.append(info,actions);
    function select(idx){
      mapPick=idx;picker.value=String(idx);const route=model.course(f.system,idx,game.ship.warpRange),p=ports[idx],all=[f.system,...route];
      const picture=node('img',null,'portPortrait');picture.alt='';FarlineAssets.setImage(picture,p.station+'-hero');
      const details=node('div');
      details.append(node('h3',p.name+'　'+p.site),node('p',model.factions[p.faction].name+'　'+p.desc,'note'),node('small',(game.s.visited.includes(idx)?'寄港済み':'未寄港')+(game.s.survey.includes(idx)?'　·　信号調査済み':'')+(p.conflict?'　·　係争航路　'+model.factions[p.conflict.escort].name+'の護送船団3隻 ／ '+model.factions[p.conflict.blockade].name+'の封鎖艦隊3隻':''),'sub'));
      const localShips=ships.filter(ship=>ship.faction&&model.soldAt(ship,p));
      if(localShips.length)details.append(node('small','領内限定船　'+localShips.map(ship=>ship.name).join('・'),'sub'));
      const visitors=FarlineTraffic.navyAt(idx,clock);
      details.append(node('small','港の守備隊 '+FarlineTraffic.garrisons[idx].length+'隻'+
        (visitors.length?'　·　星系内の軍艦 '+visitors.map(c=>c.operator+'「'+c.name+'」').join('、'):''),'sub'));
      const deliveries=game.s.contracts.filter(j=>j.to===idx);
      if(deliveries.length)details.append(node('small','届ける依頼　'+deliveries.map(j=>j.name).join('、'),'sub'));
      info.replaceChildren(details,picture);
      actions.replaceChildren();
      if(idx===f.system)actions.append(node('small','点線の内側は直接跳べます。目的地を選ぶと経由地が表示されます。'));
      else if(!route.length)actions.append(node('small','この船の跳躍距離では到達できません。'));
      else{
        const b=btn('航路を設定',()=>{if(!game.route(idx))return;save();close();notice(p.name+'行きの航路を設定しました。');refreshPort();},'primary');
        actions.append(b,node('small',all.map(i=>ports[i].name).join(' → ')+'　／　'+route.length+' 跳躍 · 初回 '+model.distance(f.system,route[0]).toFixed(1)+' 光年'));
      }
      chart.querySelectorAll('.node').forEach((b,i)=>{b.classList.toggle('selected',i===idx);b.setAttribute('aria-pressed',String(i===idx));});
      const g=cv.getContext('2d');cv.width=chart.clientWidth*2;cv.height=chart.clientHeight*2;
      const nodes=chart.querySelectorAll('.node');
      const at=i=>{const dot=nodes[i].querySelector('i').getBoundingClientRect(),rect=cv.getBoundingClientRect();
        return [(dot.left+dot.width/2-rect.left)*cv.width/rect.width,(dot.top+dot.height/2-rect.top)*cv.height/rect.height];};
      const coords=ports.map((_,i)=>at(i)),[x,y]=coords[f.system],radius=game.ship.warpRange/model.chartSpan;
      g.beginPath();g.ellipse(x,y,radius*cv.width,radius*cv.height,0,0,Math.PI*2);
      g.fillStyle='rgba(86,191,186,.065)';g.fill();g.strokeStyle='#48767c';g.setLineDash([7,7]);g.stroke();g.setLineDash([]);
      function line(i,j,ink,width){
        g.beginPath();g.moveTo(...coords[i]);g.lineTo(...coords[j]);g.strokeStyle=ink;g.lineWidth=width;g.stroke();
      }
      for(let i=0;i<ports.length;i++)for(const j of ports[i].links)if(j>i)line(i,j,'#364858',1.4);
      for(let i=1;i<all.length;i++)line(all[i-1],all[i],'#efbc78',4);

    }
    ports.forEach((p,i)=>{const b=btn('',()=>select(i),'node'+(i===f.system?' current':''));b.append(node('i'),node('span',p.name));if(p.conflict){b.classList.add('contested');b.setAttribute('aria-label',p.name+'（係争航路）');}b.style.left=(100*p.map[0]/model.chartSpan)+'%';b.style.top=(100*p.map[1]/model.chartSpan)+'%';b.classList.toggle('inRange',i!==f.system&&model.distance(f.system,i)<=game.ship.warpRange);b.style.setProperty('--node',p.colour);chart.append(b);});
    select(mapPick);center(mapPick);const obs=new ResizeObserver(()=>{if(dialog.open&&chart.isConnected)select(mapPick);else obs.disconnect();});obs.observe(chart);
    dialog.addEventListener('close',()=>obs.disconnect(),{once:true});
  }
  function distressRadio(){
    const f=game.flight,ship=f.distress,c=FarlineTraffic.distressShips[f.system];
    if(!ship&&!f.raider?.disguised)return;
    const box=showDialog(c.name+' と交信');
    box.append(node('p','所属　'+FarlineTraffic.affiliation(c,f),'note'));
    if(!ship||ship.phase!=='stopped'){
      const line=ship?.phase==='departing'?'「今度はこちらが誰かを助ける番だ。良い航海を！」':
        ship?.phase==='relayed'?'「港の救援を待っている。中継をありがとう」':
        f.raider.phase==='chasing'?'相手は救難信号を切り、こちらを追っている。':'相手は追跡を打ち切った。';
      box.append(node('p',line,'radioReply'),btn('通信を終える',close));return;
    }
    const fuel=ship.issue==='fuel',near=f.target==='distress'&&game.readiness();
    const reply=node('p',fuel?'「タンクが空だ。予備の燃料缶をこちらに回せるか？」':'「主機制御部が焼けた。交換用の精密部品を1 t融通してくれないか？」','radioReply');
    const actions=node('div',null,'radioActions');
    const finish=choice=>{
      const result=game.aidDistress(ship,choice);
      if(result){close();refreshPort();notice(result);}
    };
    if(near){
      const aid=btn(fuel?'予備燃料を渡す':'精密部品を1 t渡す',()=>finish('aid'),'primary');
      aid.disabled=!fuel&&game.s.cargo[1]<1;actions.append(aid);
      box.append(reply,node('p',fuel?'救助用の予備燃料缶を移送できます。':'引き渡せる精密部品　'+game.s.cargo[1]+' t','note'));
    }else{
      box.append(reply);
      actions.append(btn('救難船に接近',()=>{if(game.approachDistress()){close();refreshPort();notice('救難船に自動接近します。');}},'primary'));
    }
    actions.append(btn('港に救援を要請',()=>finish('relay')),btn('通信を終える',close));box.append(actions);
  }
  function radio(contact=null,browse=false){
    if(game.flight.dockPass)return;
    const f=game.flight;if(f.charge)return;
    if(f.hail&&!browse&&(!contact||contact===FarlineTraffic.caller(f.hail))){incoming(f.hail);return;}
    if(contact?.fleet==='blockade'&&!f.drone){radio(null,true);return;}
    if(contact?.distress){distressRadio();return;}
    if(contact?.pirate){
      if(!f.raider)return;
      const box=showDialog(contact.name+' と交信');
      box.append(node('p','所属　'+FarlineTraffic.affiliation(contact,f),'note'));
      box.append(node('p',f.raider.phase==='chasing'?'呼びかけに応じず、こちらを追ってきている。':'黒帆は通信を切り、航路を離れていく。'),btn('操船に戻る',close));return;
    }
    const port=ports[f.system],roster=FarlineTraffic.contacts(f,clock);
    if(contact&&!roster.includes(contact)){radio(null,true);return;}
    const box=showDialog(contact?contact.name+' と交信':port.name+'の交信圏');
    function portrait(c){
      const img=node('img');img.alt='';FarlineAssets.setImage(img,c.ship.image+'-hero');return img;
    }
    if(!contact){
      const list=node('div',null,'radioList');
      const groups=[roster.filter(c=>c.fleet==='garrison')];
      for(const faction of Object.keys(model.factions))groups.push(roster.filter(c=>c.fleet==='navy'&&c.faction===faction));
      for(const fleet of ['escort','blockade',null])groups.push(roster.filter(c=>(c.fleet||null)===fleet));
      for(const group of groups){
        if(!group.length)continue;
        const first=group[0];
        const name=first.fleet==='navy'?first.operator+'の軍艦　'+group.length+'隻':
          first.fleet?FarlineTraffic.fleetName(first)+' · '+first.operator+'　'+group.length+'隻':'そのほかの船';
        list.append(node('h3',name,'fleetGroup'));
        for(const c of group){
          const b=btn('',()=>radio(c)),title=node('span');
          title.append(node('strong',c.name),node('small',(c.role||FarlineTraffic.affiliation(c,f))+' · '+c.ship.type));
          b.append(portrait(c),title,node('span',FarlineTraffic.pose(c,clock,f).status,'radioState'));list.append(b);
        }
      }
      box.append(list);list.querySelector('button').focus({preventScroll:true});return;
    }
    const c=contact,navy=c.orders;
    const destination=navy?FarlineTraffic.deployment(navy,clock).next:c.to,next=ports[destination],head=node('div',null,'radioHead'),identity=node('div');
    const status=FarlineTraffic.pose(c,clock,f).status;
    identity.append(node('strong',c.ship.name+'型 '+c.ship.type),node('p','所属　'+FarlineTraffic.affiliation(c,f)+'　·　'+(c.fleet?FarlineTraffic.fleetName(c)+' '+c.role:port.name)+'　·　'+status,'note'));
    head.append(identity,portrait(c));
    const reply=node('p','「こちら'+c.name+'。'+FarlineTraffic.report(c,status,clock)+'」','radioReply');reply.setAttribute('role','status');
    const actions=node('div',null,'radioActions');
    if(c.fleet&&!navy){
      const members=roster.filter(other=>other.fleet===c.fleet);
      actions.append(btn('編成を聞く',()=>{
        reply.textContent='「'+FarlineTraffic.fleetName(c)+'は'+members.length+'隻。'+members.map(m=>m.role+'『'+m.name+'』').join('、')+'だ。」';
        const routeAction=actions.querySelector('.compactGold');if(routeAction)routeAction.hidden=true;
      }));
      if(c.fleet==='escort'&&f.drone?.alert&&f.encounter.phase==='exchange'){
        const cover=btn('援護を頼む',()=>{
          if(game.requestCover()){close();notice('「こちらが引き受ける！」　封鎖艦隊は護送船団へ目標を戻しました。');}
        });actions.append(cover);
      }
    }
    if(c.ship.model==='tengai'){
      actions.append(btn('飛行甲板の状況は？',()=>{
        const craft=FarlineTraffic.deckFlight(c,clock,FarlineTraffic.pose(c,clock,f),f);
        const lines={'甲板待機':'連絡機は左舷の白線に駐機しています。','発艦中':'連絡機が甲板を離れます。左舷側をご覧ください。','外港を周回':'連絡機は左舷側の外港を一周しています。','着艦進入':'連絡機が後方から進入します。着艦帯を空けました。'};
        reply.textContent='「'+lines[craft.status]+'」';
      }));
    }
    if(c.delivery||navy?.loads){
      actions.append(btn('積荷と引き渡し先は？',()=>{reply.textContent='「'+FarlineTraffic.cargoReport(c,clock)+'」';}));
    }
    if(c.fleet==='garrison'){
      const localNavy=FarlineTraffic.navyRoutes.filter(n=>n.faction===c.faction);
      actions.append(btn('所属軍艦の所在は？',()=>{
        reply.textContent='「'+localNavy.map(n=>{
          const d=FarlineTraffic.deployment(n,clock);
          return (n.loads?'輸送艦':n.type)+'『'+n.name+'』は'+ports[d.system].name+'星系、次は'+ports[d.next].name+'です。';
        }).join('　')+'」';
      }));
      if(!f.docked&&c.role==='進入誘導'){
        actions.append(btn('桟橋まで誘導して',()=>{
          if(game.harborGuidance()){close();refreshPort();notice(c.name+'から進入コースを受信。港に自動接近します。');}
        }));
      }
      if(c.role==='港口警戒'&&f.raider?.phase==='chasing'){
        actions.append(btn('海賊からの保護を要請',()=>{
          if(game.harborGuidance(true)){close();refreshPort();notice('「こちら'+c.name+'。港へ向かって。警戒圏に入ったら引き受けます」');}
        }));
      }
    }
    if(next){
      const setRoute=btn(next.name+'行きを星図に設定',()=>{
        game.route(destination);save();close();notice(next.name+'行きの航路を設定しました。');refreshPort();
      },'compactGold');
      const route=btn('次の寄港先は？',()=>{
        reply.textContent='「次に寄るのは'+next.name+'の'+next.site+'です。'+port.name+'からひと跳びですよ。」';setRoute.hidden=false;
      });
      const news=btn('港の様子は？',()=>{
        const low=port.price.indexOf(Math.min(...port.price));
        reply.textContent='「'+port.desc+' ここの交易所なら、'+model.goods[low]+'が1 t '+port.price[low]+' Crです。」';setRoute.hidden=true;
      });
      setRoute.hidden=true;actions.append(route,news,setRoute);
    }
    actions.append(btn('ほかの船を呼ぶ',()=>radio(null,true)));
    box.append(head,reply,actions);actions.querySelector('button').focus({preventScroll:true});
  }
  function incoming(call){
    const f=game.flight;
    if(call!==f.hail||!call)return;
    const contact=FarlineTraffic.caller(call),box=showDialog(contact.name+' からの通信');
    const head=node('div',null,'radioHead'),identity=node('div');
    identity.append(node('strong','所属　'+FarlineTraffic.affiliation(contact,f)+' · '+contact.ship.type),node('p',game.ship.name+'宛て　／　'+ports[f.system].name+'星系','note'));
    const image=node('img');image.alt='';FarlineAssets.setImage(image,contact.ship.image+'-hero');
    head.append(identity,image);
    const reply=node('p','「'+call.message+'」','radioReply'),actions=node('div',null,'radioActions');
    function choice(label,value,enabled=true){
      const b=btn(label,()=>{
        const result=game.answerHail(call,value);
        if(result){close();refreshPort();notice(result);}
      });
      b.disabled=!enabled;actions.append(b);
    }
    let detail;
    if(call.kind==='distress'){
      detail='救難信号の発信地点まで '+Math.round(Math.hypot(f.x-f.distress.x,f.y-f.distress.y));
      choice('救難船に接近','locate');choice('港に救援を要請','relay');choice('今回は見送る','pass');
    }else if(call.kind==='supply'){
      const good=model.goods[call.i],amount=game.s.cargo[call.i];
      detail='引き渡せる'+good+'　'+amount+' t';
      choice(good+'を1 t渡す','give',amount>=1);choice(amount?'今回は断る':'持っていないと伝える','pass');
    }else if(call.kind==='news'){
      detail='現在の航路　'+(f.goal==null?'未設定':ports[f.goal].name+'行き');
      choice('礼を言う','thanks');choice(ports[call.dest].name+'へ航路を設定','course');
    }else{
      detail='所持金 '+fmt(game.s.credits)+' Cr　／　要求 '+call.fee+' Cr';
      choice(call.fee+' Cr払う','pay',game.s.credits>=call.fee);choice('拒否して逃げる','refuse');
    }
    actions.append(btn('交信圏の船を見る',()=>radio(null,true)));
    box.append(head,reply,node('p',detail,'note'),actions);
    reply.tabIndex=-1;reply.focus({preventScroll:true});
  }
  let currentCall=null,announcedHail=null,nextCallCheck=0;
  function portChannel(time){
    const f=game.flight,button=$('portCall');
    const inRange=f.docked||Math.hypot(f.x,f.y)<350||(f.encounter&&Math.hypot(f.x,f.y)<660);
    const hail=f.hail;
    if(!hail&&announcedHail){announcedHail=null;$('hailAlert').textContent='';}
    button.hidden=(!inRange&&!hail)||!!f.charge||!$('toast').hidden;
    if(button.hidden){currentCall=null;return;}
    if(currentCall&&currentCall.hail===hail&&currentCall.contact.system===f.system&&time<nextCallCheck)return;
    nextCallCheck=time+.12;
    if(hail&&currentCall?.hail===hail)return;
    const contact=hail&&FarlineTraffic.caller(hail);
    const call=hail?{contact,source:contact.name,channel:hail.kind==='distress'?'救難信号':'自船宛の着信',message:hail.message}
      :FarlineTraffic.broadcast(f.system,time,f);
    if(currentCall?.contact===call.contact&&currentCall.message===call.message)return;
    if(hail&&announcedHail!==hail){
      announcedHail=hail;
      $('hailAlert').textContent=call.source+'から'+call.channel+'。交信ボタンまたはCキーで応答できます。';
      fx('hail');
    }else if(!hail&&currentCall&&!dialog.open&&!document.hidden)fx('radio');
    currentCall={...call,hail};
    button.classList.toggle('direct',!!hail);
    $('callSource').textContent=call.source;$('callMessage').textContent=call.message;
    $('callLink').textContent=hail?'応答 ↗':'交信 ↗';
    const channel=call.channel||'港内無線';$('callChannel').textContent=channel;
    button.setAttribute('aria-label',channel+'　'+call.source+'「'+call.message+'」 '+(hail?'応答する':call.contact.name+'と交信'));
  }
  $('portCall').onclick=()=>{
    if(currentCall&&!game.flight.charge&&currentCall.contact.system===game.flight.system){
      if(currentCall.hail)incoming(currentCall.hail);else radio(currentCall.contact);
    }
  };
  function inspectShip(ship){
    const box=showDialog(ship.name+'　'+ship.type),panel=node('div',null,'shipInspection');
    const picture=node('img'),controls=node('div',null,'inspectionAngles');
    controls.setAttribute('role','group');controls.setAttribute('aria-label','表示方向');
    const referenceId=({tsubame:'iwashiro',okita:'yukikaze',yukikaze:'okita'})[ship.model]||'tsubame';
    const compare=node('div',null,'scaleComparison');
    const other=model.shipSpec(ships.findIndex(s=>s.model===referenceId),{engine:false,bay:false,paint:'stock'});
    const views=[['hero','斜め前'],['top','真上'],['scale',other.name+'と同縮尺']];
    const commonSpan=Math.max(FarlineModels[ship.geometry].span,FarlineModels[other.geometry].span)*1.02;
    for(const spec of [ship,other]){
      const {span,size}=FarlineModels[spec.geometry],label=node('figcaption',spec.name+'　'+size[0].toFixed(1)+' × '+size[2].toFixed(1)+' m');
      const figure=node('figure'),lane=node('div',null,'scaleLane'),top=node('img');
      lane.style.aspectRatio=commonSpan+'/'+(size[2]+commonSpan*.06);
      FarlineAssets.setImage(top,spec.image+'-top');top.alt=spec.name+'の上面';
      top.style.width=(100*span/commonSpan)+'%';lane.append(top);figure.append(label,lane);compare.append(figure);
    }
    function select(key){
      const comparing=key==='scale';picture.hidden=comparing;compare.hidden=!comparing;
      if(!comparing)FarlineAssets.setImage(picture,ship.image+'-'+key);
      for(const [id,label] of views){
        controls.querySelector('[data-view="'+id+'"]').setAttribute('aria-pressed',String(key===id));
        if(key===id&&!comparing)picture.alt=ship.name+'を'+label+'から見た船体';
      }
    }
    for(const [id,label] of views){
      const button=btn(label,()=>select(id));button.dataset.view=id;controls.append(button);
    }
    const [length,height,beam]=FarlineModels[ship.geometry].size;
    panel.append(picture,compare,controls);
    box.append(panel,node('p','全長 '+length.toFixed(1)+' m　全幅 '+beam.toFixed(1)+' m　全高 '+height.toFixed(1)+' m　積載 '+ship.capacity+' t','note'));
    select('hero');
  }
  function workshop(){
    const ship=ships[game.s.ship],installed=model.outfit(game.s);
    const draft={engine:installed.engine,bay:installed.bay,paint:installed.paint};
    const box=showDialog(ship.name+'を改装'),layout=node('div',null,'outfitting');
    box.append(layout);
    const preview=node('div',null,'outfitArt'),picture=node('img');picture.alt='選択中の装備と船体塗装';
    preview.append(picture);
    const controls=node('div',null,'fitControls'),stats=node('div',null,'fitStats');
    const bill=node('p',null,'fitBill'),apply=btn('改装を確定',()=>{
      const q=game.quote(draft);if(q.error||!q.changed){update();return;}
      notice(game.refit(draft));save();close();refreshPort();
    },'primary');
    layout.append(preview,controls,stats,bill,apply);
    function choices(title,key,options){
      const field=node('fieldset'),legend=node('legend',title);field.append(legend);
      for(const [value,text] of options){
        const label=node('label'),radio=node('input');radio.type='radio';radio.name='fit-'+key;radio.checked=draft[key]===value;
        radio.onchange=()=>{if(radio.checked){draft[key]=value;update();}};
        label.append(radio,node('span',text));field.append(label);
      }
      controls.append(field);
    }
    function priceHint(has,price){return has?'保有済み':price+' Cr';}
    choices('主機','engine',[[false,'標準'],[true,'高出力 · '+priceHint(installed.ownsEngine,model.parts.engine)]]);
    choices('船尾区画','bay',[[false,'標準'],[true,'延長貨物室 · '+priceHint(installed.ownsBay,model.parts.bay)]]);
    choices('塗装','paint',Object.entries(model.paints));
    function update(){
      const q=game.quote(draft),spec=q.spec,geometry=FarlineModels[spec.geometry],base=FarlineModels[ship.model];
      FarlineAssets.setImage(picture,spec.image+'-hero');
      picture.style.width=Math.min(100,80*geometry.heroWidth/base.heroWidth)+'%';
      const old=game.ship,oldGeo=FarlineModels[old.geometry];
      stats.replaceChildren();
      const values=[['全長',oldGeo.size[0].toFixed(1),geometry.size[0].toFixed(1),'m'],['積載量',old.capacity,spec.capacity,'t'],
        ['加速',old.accel,spec.accel,''],['制動で速度半減',(Math.log(2)/old.brakeRate).toFixed(2),(Math.log(2)/spec.brakeRate).toFixed(2),'秒'],['最高速',old.top,spec.top,''],['旋回',Math.round(old.turn*180/Math.PI),Math.round(spec.turn*180/Math.PI),'°/秒']];
      for(const [name,prev,next,unit] of values){
        const cell=node('div');cell.append(node('small',name),node('strong',(prev===next?next:prev+' → '+next)+(unit?' '+unit:'')));stats.append(cell);
      }
      bill.textContent=(q.error?q.error+'　':'')+'費用 '+fmt(q.cost)+' Cr　／　所持金 '+fmt(game.s.credits)+' Cr';
      bill.setAttribute('role','status');apply.disabled=!!q.error||!q.changed;
    }
    update();
  }
  function help(){
    const box=showDialog('操船と寄港');
    box.append(node('p','最初の一便は、イオラで「潮汐計を届ける」を受注して出港します。各星系のワープ門は1基です。星図で行き先を変更できます。門までの距離が'+model.jumpRange+'以内になると、航行中でも「ジャンプ」を押せます。自動接近に任せると門の正面で待機します。手動では光の輪を港側からくぐっても跳躍できます。到着した星系で港に低速で近づいて入港したら受取人に荷物を渡してください。報酬と残高が表示されます。'));
    const dl=node('dl',null,'helpKeys');
    for(const [k,v] of [['↑ / W','推進。離しても船は慣性で流れます'],['← → / A D','回頭'],['↓ / S','制動'],['N / T','自動接近の切替 ／ 港・信号源・ワープ門を切替'],['Enter / J','目標へ接近、範囲内でジャンプ・入港・調査'],['M / Space','航路図 ／ パルス砲'],['C','自船宛の着信に応答。着信がないときは近くの船と交信。船にポインターを合わせると所属を表示。クリック・タップでその船と交信できます'],['寄港中','背景をドラッグして港を回転。背景にフォーカスして矢印キーでも回転できます'],['視点ボタン','「自船を観察」はドラッグで回転、ホイール・ピンチ・＋−で拡縮。「操縦席」はドラッグで見回し、「正面へ」で前を向きます'],['Esc','一時停止・再開']])dl.append(node('dt',k),node('dd',v));
    box.append(dl,node('p','星図・交信・操作画面を開いている間は時間が止まります。寄港と港内の取引で自動保存します。','note'));
    if(!game.flight.docked){box.append(btn('救難を要請…',()=>{const b=showDialog('救難を要請しますか');b.append(node('p','最大90 Crで最後に出た港に帰還します。積み荷と依頼は保持されます。'),btn('曳航を依頼',()=>{close();game.rescue();takeEvents();},'primary'),btn('航行に戻る',close));}));}
  }
  $('launchBtn').onclick=depart;$('act').onclick=act;$('pilot').onclick=()=>{game.toggleAuto();flightUI();};$('wayBtn').onclick=targetCycle;
  // A pointer command hands control back to the helm. Tab/Enter still operate focused buttons.
  document.querySelector('.flightTools').addEventListener('click',e=>{
    if(e.detail>0&&!game.flight.docked&&!dialog.open)$('sky').focus({preventScroll:true});
  });
  $('radioBtn').onclick=()=>radio();view.controls(c=>{if(!dialog.open&&!game.flight.charge)radio(c);});
  $('mapBtn').onclick=showMap;$('close').onclick=close;$('help').onclick=help;
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;office();});
  const binds={ArrowUp:'thrust',KeyW:'thrust',ArrowDown:'brake',KeyS:'brake',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'fire'};
  window.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||dialog.open||e.target.matches('select,input,textarea'))return;
    if(e.code==='KeyC'){if(!e.repeat)radio();return;}
    if(e.code==='KeyM'){if(!e.repeat)showMap();return;}
    if(game.flight.docked)return;
    if(e.code==='Escape'){e.preventDefault();help();return;}
    if(['KeyJ','Enter','KeyT','KeyN'].includes(e.code)){
      if(e.code==='Enter'&&e.target.closest?.('button'))return;
      e.preventDefault();if(e.repeat)return;
      if(e.code==='KeyT')targetCycle();else if(e.code==='KeyN'){game.toggleAuto();flightUI();}else act();return;
    }
    if(binds[e.code]){
      if(e.code==='Space'&&e.target.closest?.('button'))return;
      e.preventDefault();$('sky').focus({preventScroll:true});wake();keys.add(e.code);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.querySelectorAll('[data-key]').forEach(b=>{
    b.onpointerdown=e=>{e.preventDefault();wake();b.setPointerCapture(e.pointerId);fingers.set(e.pointerId,b.dataset.key);b.classList.add('held');};
    const end=e=>{fingers.delete(e.pointerId);b.classList.toggle('held',[...fingers.values()].includes(b.dataset.key));};
    ['pointerup','pointercancel','lostpointercapture'].forEach(n=>b.addEventListener(n,end));
  });
  const freeze=()=>{clear();drive?.stop();previous=0;lag=0;};window.addEventListener('blur',freeze);document.addEventListener('visibilitychange',freeze);
  let firingDelay=0,lastPulse=null;
  function flightSound(){
    const f=game.flight,pulse=f.raider?.lastPulse||f.encounter?.lastPulse;
    if(!pulse||pulse===lastPulse)return;
    lastPulse=pulse;
    if(f.docked||f.charge)return;
    const distance=Math.hypot(f.x-pulse.x,f.y-pulse.y);
    if(distance<500)fx(pulse.owner==='pirate'?'blockade':pulse.owner,.45*(1-distance/520));
  }
  function frame(now){
    const dt=previous?Math.min((now-previous)/1000,.12):0;previous=now;
    const pressed=new Set([...keys,...fingers.values()].map(code=>binds[code])),input={thrust:+pressed.has('thrust'),turn:+pressed.has('right')-+pressed.has('left'),brake:pressed.has('brake'),fire:pressed.has('fire')};
    if(!dialog.open&&!document.hidden){
      lag+=dt;
      if(!game.flight.docked||game.flight.encounter){
        firingDelay-=dt;
        if(input.fire&&firingDelay<=0&&!game.flight.charge&&!game.flight.dockPass){fx('laser');firingDelay=.24;}
      }
      while(lag>=1/60){game.tick(1/60,input);lag-=1/60;takeEvents();}
      clock=game.flight.trafficTime;
      if(!game.flight.docked){flightSound();uiTime+=dt;if(uiTime>.09){flightUI();uiTime=0;}}
    }
    if(now>toastUntil)$('toast').hidden=true;
    engineSound();portChannel(clock);view.draw(game,clock,game.flight.engineLoad,currentCall?.contact);requestAnimationFrame(frame);
  }
  soundButton();refreshPort();view.resize();window.addEventListener('resize',view.resize);requestAnimationFrame(frame);
  if(localDelivery())handover(localDelivery());else $('launchBtn').focus({preventScroll:true});
},{once:true});
