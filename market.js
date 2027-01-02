'use strict';
const FarlineMarket=(()=>{
  const keepers={
    iora:{name:'ミナ',shop:'環状桟橋のよろず屋',welcome:'おかえり、船長。今日は何を積んでく？',
      opening:'そこの丸椅子、空いてるよ。荷札を書く間でよければ、話し相手になっておくれ。',
      story:'うちの秤、針がちょっと欠けてるでしょ。昔、郵便屋がここに船を横付けしてね。',ask:'船が店まで来たの？',
      more:'まだ桟橋に屋根もなかった頃さ。ぶつけたお詫びに、あの人、今でも一番に手紙を届けてくれるよ。'},
    serein:{name:'ナギ',shop:'潮待ち商店',welcome:'手、拭いていきなよ。観測ドームは今日も結露がひどい。',
      opening:'その箱、波の音がするでしょう。海で干した豆が、船が揺れるたびに鳴るんです。',
      story:'うちの軒先には、潮の高さを鉛筆でつけた柱が一本あるんです。軌道港なのにね。',ask:'その柱はどこから？',
      more:'海上の店を畳む日に、母が一本だけ抜いてきたんです。子どもの頃の私の背丈も、潮の線に交じって残ってます。'},
    talus:{name:'ガン',shop:'坑口の購買所',welcome:'箱は台車に置きな。腰は取り替えがきかんぞ。',
      opening:'鉱石なら重さで分かる。だが弁当だけは、開けてみないと分からん。今日は当たりだ。',
      story:'交代の汽笛が鳴ると、みんな同じ缶を買いに来る。桃の缶詰だ。',ask:'どうして桃ばかり？',
      more:'初めて坑道がつながった晩に、親方が全員に配ったんだと。今じゃ新人の初仕事も、桃で乾杯さ。'},
    vesper:{name:'テル',shop:'乾ドック部品店',welcome:'いらっしゃい。油のついてない方の椅子、使って。',
      opening:'音で船の具合が分かるって？　修理屋ならね。私は音で、誰がお茶を飲みに来たか分かるよ。',
      story:'外板を運ぶ「仕立屋」の乗組員、ここへ寄るとボルトを一本だけ置いてくの。',ask:'ボルトを一本だけ？',
      more:'一本は一往復。封鎖線の向こうから帰ってこられた印よ。あの瓶がいっぱいになったら、私のおごり。'},
    noctis:{name:'イサ',shop:'薄明堂',welcome:'いらっしゃい。奥で仮眠中の観測員がいるから、小声でね。',
      opening:'この港は夜明けで交代できないからね。店のやかんが鳴ると、みんな休みに来るんだ。',
      story:'記録船の「宵籠」には、私の字で書いたラベルが一枚だけ載ってるよ。',ask:'何を記録したの？',
      more:'観測員が寝言で歌った鼻歌。雑音として消すのは惜しくてね。「薄明港の午前三時」って書いたんだ。'},
    ruria:{name:'スイ',shop:'灯台下の船具店',welcome:'灯りが一巡するまで、お茶はいかが？',
      opening:'帆翼船の窓から見る灯台は、こことは色が違うそうです。船乗りはみんな、自分の色が正しいと言います。',
      story:'古い潮流図が売れた日は、包む前に端を少し見せてもらうんです。',ask:'図の端に何があるの？',
      more:'航海士の走り書きです。「娘が生まれた」とか、「スープを焦がした」とか。潮の線は同じでも、同じ図は一枚もありません。'},
    cindra:{name:'ロク',shop:'三炉商会',welcome:'炉のそばは暑かったろ。ここなら風が通る。',
      opening:'釣り銭は手渡しだ。昔、カウンターに置いたら振動で全部転がっていってな。',
      story:'あそこの三つの炉、休憩の合図がそれぞれ違うんだ。うちの客なら聞き分けられる。',ask:'店からでも聞こえる？',
      more:'床に手を置いてみな。ほら、短く二回。二番炉の連中が腹をすかせて、もうすぐその扉を開けるぞ。'},
    zeora:{name:'リタ',shop:'中央港の採光堂',welcome:'三番街の朝市から戻ったところよ。',opening:'一番街は朝でも、向かいの筒はまだ夜。鏡を開く時刻が違うの。',story:'三つの街区に同じ形の窓があるでしょう。育てている作物は全部違うのよ。',ask:'何を育てているの？',more:'一番街は麦、二番街は豆。三番街の果樹園だけは、収穫の週になると港までいい香りがするわ。'},
    sol:{name:'ユキノ',shop:'潮路補給店',welcome:'長い航海なら、保存食を積んでいって。',opening:'食堂の窓は青い海のほうを向いているの。',story:'艦隊が戻る日は港のパン屋が夜から仕込むのよ。',ask:'そんなに売れるの？',more:'最初の一斤は、いつも桟橋で帰りを待っていた子に渡すの。'},
    leuca:{name:'リス',shop:'環状埠頭の灯具店',welcome:'航路灯なら新しいのが入ったよ。',opening:'あの緑の点列が、母艦へ戻る連絡艇の道だ。',story:'初めてこの泊地へ来た夜は、星と誘導灯を見分けられなかった。',ask:'どう見分けたの？',more:'二度またたくのを待つのさ。星はうちの時計に合わせてはくれないからね。'},
    velum:{name:'エダ',shop:'双鍵時計舗',welcome:'着いた時刻は北府の時計で、出る時刻は南府の時計で記帳するの。',opening:'この店は二つの環の連絡口にあるから、乗り換えの間に時計を預ける人が多いの。',story:'昔、祖父が二つの府の鐘を入れ替えてしまったことがあるのよ。',ask:'誰か気づいた？',more:'目を閉じても帰りの船が分かるっていう渡し守だけね。以来、北の鐘には銀、南の鐘には真鍮の留め具をつけているわ。'}
  };

  for(const [i,port] of Farline.ports.entries()){
    if(keepers[port.id])continue;
    const local=Farline.finds[i];
    keepers[port.id]={name:port.name+'の補給係',shop:port.name+'港購買所',welcome:'次の便までに、何を揃えましょう？',
      opening:'荷物はこの台へどうぞ。帳面は新しくしてあります。',
      story:'ここでは「'+local.name+'」の話がよく出るんですよ。',ask:'どんな話？',more:local.text};
  }
  // Compare one-tonne trades the captain can finance on a single jump.
  function bestTrade(port,credits,range=Farline.ships[0].warpRange){
    let best=null;
    const from=Farline.ports.indexOf(port);
    for(const [destination,buyer] of Farline.ports.entries()){
      if(destination===from||Farline.distance(from,destination)>range)continue;
      port.price.forEach((price,i)=>{
        const sale=Farline.margin(buyer.price[i]),gain=sale-price;
        if(price<=credits&&gain>0&&(!best||gain>best.gain))best={i,buyer,sale,gain};
      });
    }
    return best;
  }
  return {keepers,bestTrade};
})();
