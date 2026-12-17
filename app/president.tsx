import React, {useEffect, useRef, useState} from 'react';
import {Animated, Platform, Pressable, StyleSheet, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import MatchTable, {TableProps} from '../components/MatchTable';
import {useArcade} from '../components/ArcadeUI';
import SkinAvatar from '../components/SkinAvatar';
import Text from '../components/Text';
import {ARCADE as A, arcadeStyles as a} from '../game/arcade';
import type {Skin} from '../game/skins';

type Card = {id:number; rank:number; suit:number};
type Player = {id:string; name:string; count:number; connected:boolean; skin?:Skin};
type Restriction = {playerId:string; rank:number; count:number};
type Action = {id:number; kind:'deal'|'play'|'restriction'|'pass'|'skip'|'square'|'two'; playerId:string|null; text:string; cards:Card[]};
type Room = {
  round:number; phase:string; current:string|null; players:Player[]; order:string[];
  pile:{playerId:string;cards:Card[];run:Card[]}|null; passed:string[]; skipped?:string[];
  restriction?:Restriction|null; action?:Action|null;
};
const ranks=['3','4','5','6','7','8','9','10','V','D','R','A','2'];
const suits=['♠','♥','♣','♦'];
const suitNames=['pique','cœur','trèfle','carreau'];
const accent='#FFD36B';
const native=Platform.OS!=='web';
const rules='Vide ta main avant les autres. Ouvre avec une à quatre cartes de même valeur. Suis avec autant de cartes, à valeur égale ou supérieure. Une égalité oblige le prochain joueur à poser la même combinaison ou à sauter son tour ; cette obligation disparaît s’il passe. Un 2 valide ferme le pli, sans contourner cette obligation. Complète quatre cartes de même valeur, même hors tour, pour couper et ouvrir un nouveau pli. Un brelan posé en une seule fois ne peut pas être coupé par une carte seule. À la manche suivante, les deux premiers échangent leurs cartes les plus faibles contre les plus fortes des deux derniers.';

function CardFace({card,width}:{card:Card;width:number}){
  const ink=card.suit%2?'#A52C4C':'#19172D';
  return <>
    <Text style={{position:'absolute',top:3,left:4,fontFamily:A.bold,fontSize:Math.max(11,width*.28),color:ink}}>{ranks[card.rank]}</Text>
    <Text style={{position:'absolute',top:Math.max(16,width*.34),left:5,fontSize:Math.max(10,width*.22),color:ink}}>{suits[card.suit]}</Text>
    <Text style={{fontFamily:A.bold,fontSize:Math.max(18,width*.48),color:ink}}>{suits[card.suit]}</Text>
    {width>=44&&<Text style={{position:'absolute',bottom:3,right:4,fontFamily:A.bold,fontSize:width*.25,color:ink,transform:[{rotate:'180deg'}]}}>{ranks[card.rank]}</Text>}
  </>;
}

function HandCard({card,width,overlap,selected,playable,cuttable,reduced,onPress,index,deal}:{
  card:Card;width:number;overlap:number;selected:boolean;playable:boolean;cuttable:boolean;reduced:boolean;
  onPress:()=>void;index:number;deal:Animated.Value;
}){
  const lift=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    Animated.timing(lift,{toValue:selected?-9:0,duration:reduced?0:135,useNativeDriver:native}).start();
  },[selected,reduced,lift]);
  // Stagger the short deal without blocking any of the cards' actions.
  const delay=Math.min(index*.025,.45);
  const arrive=deal.interpolate({inputRange:[0,delay+.01,Math.min(1,delay+.5),1],outputRange:[18,18,0,0]});
  const opacity=deal.interpolate({inputRange:[0,delay+.01,Math.min(1,delay+.5),1],outputRange:[.35,.35,1,1]});
  return <Animated.View style={{width:width-overlap,height:width*1.35,opacity,transform:[{translateY:Animated.add(lift,arrive)}]}}>
    <Pressable
      accessibilityRole="button"
      accessibilityState={{selected,disabled:!playable}}
      accessibilityLabel={ranks[card.rank]+' de '+suitNames[card.suit]+(cuttable?' · coupe possible':'')}
      disabled={!playable}
      onPress={onPress}
      style={[s.card,{width,height:width*1.35,backgroundColor:selected?'#FFE29A':cuttable?'#D3FFE8':playable?'#FFF1DB':'#C3BEC8',
        borderColor:selected?accent:cuttable?A.green:playable?'#A18764':'#77718A'}]}>
      <CardFace card={card} width={width}/>
      {cuttable&&<View style={s.cutMark}/>}
    </Pressable>
  </Animated.View>;
}

function Seat({player,status,active,blocked,finished,width,height,reduced}:{
  player:Player;status:string;active:boolean;blocked:boolean;finished:boolean;width:number;height:number;reduced:boolean;
}){
  const pulse=useRef(new Animated.Value(0)).current;
  useEffect(()=>{
    if(active){
      pulse.setValue(1);
      Animated.timing(pulse,{toValue:0,duration:reduced?0:500,useNativeDriver:native}).start();
    }
  },[active,pulse,reduced]);
  const border=blocked?A.pink:active?accent:A.line;
  const small=height<55;
  const narrow=width<96;
  const cardsBack=<View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:4}}>
    <View style={{width:Math.min(3,player.count)*5+8,height:small||narrow?10:15}}>
      {Array.from({length:Math.min(3,player.count)},(_,i)=><View key={i} style={[s.cardBack,{left:i*5,width:small||narrow?10:14,height:small||narrow?10:15}]}/>)}
    </View>
    <Text style={{fontFamily:A.bold,color:A.blue,fontSize:small||narrow?10:12}}>{finished?'✓':player.count}</Text>
  </View>;
  return <View style={[s.seat,{width,height,borderColor:border,backgroundColor:active?'#412D37':'#1B1A2C',opacity:finished?.66:1}]}
    accessibilityLabel={player.name+', '+player.count+' cartes, '+status} testID="president-seat">
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{borderRadius:8,borderWidth:3,borderColor:border,opacity:pulse}]}/>
    {narrow?<View style={{alignItems:'center',gap:1}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:3}}>
        <SkinAvatar skin={player.skin} size={small?16:21}/>{cardsBack}
      </View>
      <Text numberOfLines={1} style={{width:'100%',textAlign:'center',fontFamily:A.bold,color:A.text,fontSize:10,lineHeight:12}}>{player.name}</Text>
      <Text numberOfLines={1} style={{width:'100%',textAlign:'center',fontFamily:A.bold,color:blocked?A.pink:active?accent:A.muted,fontSize:9,lineHeight:11}}>{status}</Text>
    </View>:<>
    <View style={{flexDirection:'row',alignItems:'center',gap:4}}>
      <SkinAvatar skin={player.skin} size={small?20:28}/>
      <View style={{flex:1,minWidth:0}}>
        <Text numberOfLines={1} style={{fontFamily:A.bold,color:A.text,fontSize:width<95?10:12}}>{player.name}</Text>
        <Text numberOfLines={1} style={{fontFamily:A.bold,color:blocked?A.pink:active?accent:A.muted,fontSize:small?8:10}}>{status}</Text>
      </View>
    </View>
    {cardsBack}</>}
  </View>;
}

function Board({state,busy,connected,send,width,height}:TableProps){
  const {room:r,myId,hand}: {room:Room;myId:string;hand:Card[]}=state;
  const [picked,setPicked]=useState<number[]>([]);
  const [notice,setNotice]=useState<Action|null>(null);
  const {reduced}=useArcade();
  const motion=useRef(new Animated.Value(1)).current;
  const deal=useRef(new Animated.Value(1)).current;
  const rankEnter=useRef(new Animated.Value(0)).current;
  const lastAction=useRef<number|null>(null);
  const action=r.action;
  const currentId=r.current;
  const turn=r.phase==='playing'&&r.current===myId;
  const me=r.players.find(p=>p.id===myId)!;
  const restriction=r.restriction;
  const blocked=restriction?.playerId===myId;
  const pile=r.pile;
  const run=pile?.run||pile?.cards||[];
  const matching=hand.filter(c=>c.rank===run[0]?.rank);
  const cut=r.phase==='playing'&&!!pile&&pile.cards.length!==3&&run.length>0&&matching.length+run.length===4&&matching.length>0;
  const chosen=hand.filter(c=>picked.includes(c.id));
  const enabled=connected&&!busy;
  const legal=turn&&chosen.length>0&&(
    cut&&chosen.length===matching.length&&chosen[0].rank===matching[0].rank||
    (!blocked||chosen[0].rank===restriction?.rank)&&(!pile||chosen.length===pile.cards.length&&chosen[0].rank>=pile.cards[0].rank)
  );
  const playerName=(id:string|null)=>r.players.find(p=>p.id===id)?.name||'';
  const countFor=(rank:number)=>hand.filter(card=>card.rank===rank).length;
  const playable=(card:Card)=>turn&&(cut&&matching.some(c=>c.id===card.id)||
    (!blocked||card.rank===restriction?.rank)&&(!pile||card.rank>=run[0].rank&&countFor(card.rank)>=pile.cards.length));

  useEffect(()=>setPicked([]),[currentId,r.round,action?.id]);
  useEffect(()=>{
    if(!action||action.id===lastAction.current)return;
    const first=lastAction.current===null;
    lastAction.current=action.id;
    if(first&&action.kind!=='deal')return;
    motion.stopAnimation();
    motion.setValue(0);
    setNotice(action);
    Animated.timing(motion,{toValue:1,duration:reduced?0:action.kind==='square'||action.kind==='two'?520:230,useNativeDriver:native}).start();
    if(action.kind==='deal'){
      deal.setValue(0);
      Animated.timing(deal,{toValue:1,duration:reduced?0:520,useNativeDriver:native}).start();
    }
  },[action,motion,deal,reduced]);
  useEffect(()=>{
    if(!notice)return;
    const timer=setTimeout(()=>setNotice(null),1300);
    return ()=>clearTimeout(timer);
  },[notice]);
  useEffect(()=>{
    if(r.phase==='finished'){
      rankEnter.setValue(0);
      Animated.timing(rankEnter,{toValue:1,duration:reduced?0:240,useNativeDriver:native}).start();
    }
  },[r.phase,reduced,rankEnter]);

  const wide=width>height*1.2;
  const compact=height<340;
  const actionH=42;
  const localH=28;
  const handRows=wide?1:hand.length>7?2:1;
  const columns=Math.max(1,Math.ceil(hand.length/handRows));
  const handH=hand.length?Math.min(wide?150:handRows===1?116:192,Math.max(wide?68:handRows===1?76:134,Math.floor(height*(wide?.30:handRows===1?.24:.36)))):36;
  const effectiveCardH=Math.max(32,(handH-12-(handRows-1)*3)/handRows);
  const cardW=Math.max(28,Math.floor(Math.min(106,effectiveCardH/1.35,width/(columns+.3)+10)));
  const overlap=columns===1?0:Math.min(cardW*.27,Math.max(0,Math.ceil((cardW*columns-width+6)/(columns-1))));
  const tableH=Math.max(65,height-handH-localH-actionH-12);
  const seatH=compact?43:height<540?57:68;

  // Opponents follow the seating order clockwise, with the local player at the bottom.
  const origin=r.players.indexOf(me);
  const opponents=[...r.players.slice(origin+1),...r.players.slice(0,origin)];
  const shortWide=wide&&compact;
  const sideCount=shortWide?Math.ceil(opponents.length/2):opponents.length>4?Math.ceil((opponents.length-3)/2):0;
  const left=opponents.slice(0,sideCount);
  const right=shortWide?opponents.slice(sideCount):opponents.slice(opponents.length-sideCount);
  const top=shortWide?[]:sideCount?opponents.slice(sideCount,opponents.length-sideCount):opponents;
  const seatW=Math.min(wide?132:94,Math.floor((width-8-(top.length-1)*5)/Math.max(top.length,1)),Math.floor(width*(sideCount?.23:.32)));
  const sideColumns=shortWide&&sideCount>2?2:1;
  const sideWidth=sideColumns*seatW+(sideColumns-1)*4;
  const sideH=shortWide?Math.min(50,Math.floor((tableH-6)/Math.ceil(sideCount/sideColumns))):Math.max(42,Math.min(seatH,Math.floor((tableH-seatH-8)/Math.max(1,sideCount))));
  const centerX=sideCount?sideWidth+8:10;
  const centerW=width-centerX*2;
  const centerTop=shortWide?4:seatH+4;
  const centerH=Math.max(32,tableH-centerTop-5);
  const visibleCards=Math.max(run.length,notice?.cards?.length||0,1);
  const pileW=Math.max(24,Math.floor(Math.min(112,(centerW-12-3*(visibleCards-1))/visibleCards,(centerH-30)/1.35)));
  const cutting=notice?.kind==='square'||notice?.kind==='two';
  const banner=notice?.kind==='square'?'CARRÉ DE '+ranks[notice.cards[0].rank]+' !'
    :notice?.kind==='two'?'COUPE AVEC UN 2 !':notice?.kind==='skip'?'TOUR SAUTÉ'
    :notice?.kind==='restriction'&&restriction?ranks[restriction.rank]+' OU RIEN !'
    :notice?.kind==='pass'?'PASSE':notice?.kind==='deal'?'DISTRIBUTION':null;
  const badgeColor=cutting?A.green:notice?.kind==='skip'||restriction?A.pink:A.violet;

  function seatStatus(p:Player){
    if(r.order.includes(p.id))return 'Classé';
    if(!p.connected)return 'Absent';
    if(restriction?.playerId===p.id)return ranks[restriction.rank]+' ou rien';
    if(p.id===r.current)return 'À jouer';
    if(r.skipped?.includes(p.id))return 'Tour sauté';
    if(r.passed.includes(p.id))return 'Passe';
    return 'En attente';
  }
  function seat(p:Player,h=seatH){
    return <Seat key={p.id} player={p} status={seatStatus(p)} active={r.current===p.id}
      blocked={restriction?.playerId===p.id} finished={r.order.includes(p.id)} width={seatW} height={h} reduced={reduced}/>;
  }
  function selection(card:Card){
    setPicked(old=>old.includes(card.id)?old.filter(id=>id!==card.id):
      chosen[0]?.rank===card.rank?[...old,card.id]:[card.id]);
  }
  function actionButton(label:string,allowed:boolean,color:string,onPress:()=>void){
    return <Pressable accessibilityRole="button" disabled={!enabled||!allowed} onPress={onPress}
      style={({pressed})=>[s.actionButton,{backgroundColor:allowed&&enabled?color:'#242338',
        borderColor:allowed&&enabled?color:A.line,opacity:pressed?.78:1}]}>
      <Text style={{fontFamily:A.bold,fontSize:13,color:allowed&&enabled?A.bg:A.muted}}>{label}</Text>
    </Pressable>;
  }
  function rankTitle(i:number){
    if(i===0)return 'Président';
    if(i===1)return 'Vice-président';
    if(i===r.players.length-2)return 'Secrétaire';
    if(i===r.players.length-1)return 'Trou du cul';
    return 'Citoyen';
  }
  function tableCard(card:Card,leaving=false){
    const justPlayed=(notice?.kind==='play'||notice?.kind==='restriction')&&notice.cards.some(c=>c.id===card.id);
    const actor=notice?.playerId;
    const topIndex=top.findIndex(p=>p.id===actor);
    const startX=left.some(p=>p.id===actor)?-(centerW/2+seatW/2):
      right.some(p=>p.id===actor)?centerW/2+seatW/2:
        topIndex>=0?(topIndex-(top.length-1)/2)*(seatW+5):0;
    const startY=actor===myId?tableH-centerTop-centerH/2:topIndex>=0?-(centerTop+centerH/2-seatH/2):0;
    const transform=leaving
      ? [{translateX:motion.interpolate({inputRange:[0,.45,1],outputRange:[0,0,60]})},{rotate:'8deg'} as const]
      : justPlayed?[{translateX:motion.interpolate({inputRange:[0,1],outputRange:[startX,0]})},
        {translateY:motion.interpolate({inputRange:[0,1],outputRange:[startY,0]})}]:[];
    return <Animated.View key={card.id} style={[s.card,{width:pileW,height:pileW*1.35,backgroundColor:'#FFF0D7',
      transform,opacity:leaving?motion.interpolate({inputRange:[0,.45,1],outputRange:[1,1,0]}):1}]}>
      <CardFace card={card} width={pileW}/>
    </Animated.View>;
  }

  if(r.phase==='finished')return <Animated.View testID="president-results" style={[s.results,{opacity:rankEnter}]}>
    <Text style={[a.heading,{color:accent,fontSize:compact?17:24,textAlign:'center'}]}>{r.order.length?'★ Classement de la manche':'Manche interrompue'}</Text>
    {cutting&&<Text style={[a.label,{color:A.green,textAlign:'center'}]}>{notice?.text}</Text>}
    <View style={{flex:1,flexDirection:'row',flexWrap:'wrap',justifyContent:'center',alignContent:'center',gap:5}}>
      {r.order.map((id,i)=>{
        const p=r.players.find(p=>p.id===id)!;
        const w=Math.min(340,Math.floor((width-19)/2));
        return <View key={id} testID="president-rank" style={[s.resultSeat,{width:w,height:compact?37:52,borderColor:i===0?accent:A.line}]}>
          <Text style={[a.label,{color:accent}]}>{i+1}</Text>
          <SkinAvatar skin={p.skin} size={compact?20:34}/>
          <View style={{flex:1,minWidth:0}}>
            <Text numberOfLines={1} style={[a.label,{fontSize:12}]}>{p.name}</Text>
            <Text numberOfLines={1} style={{fontSize:10,color:A.muted}}>{rankTitle(i)}</Text>
          </View>
        </View>;
      })}
    </View>
  </Animated.View>;

  return <View testID="president-table" style={{flex:1,gap:3}}>
    <View style={{height:tableH,position:'relative'}}>
      <LinearGradient colors={['#36304C','#203735','#121F2C']} style={[s.mat,{left:3,right:3,top:shortWide?3:seatH*.35,bottom:3,borderRadius:Math.min(100,tableH/2)}]}>
        <View pointerEvents="none" style={[s.matRing,{borderRadius:Math.min(90,tableH/2)}]}/>
        <View pointerEvents="none" style={[s.matRing,{left:15,right:15,top:15,bottom:15,borderRadius:Math.min(80,tableH/2)}]}/>
      </LinearGradient>
      <View style={{position:'absolute',top:0,left:0,right:0,flexDirection:'row',justifyContent:'center',gap:5}}>
        {top.map(p=>seat(p))}
      </View>
      {!!sideCount&&<>
        <View style={{position:'absolute',left:0,top:shortWide?3:seatH+3,bottom:0,width:sideWidth,flexDirection:shortWide?'row':'column',flexWrap:shortWide?'wrap':'nowrap',alignContent:'center',justifyContent:'space-evenly',gap:2}}>{left.map(p=>seat(p,sideH))}</View>
        <View style={{position:'absolute',right:0,top:shortWide?3:seatH+3,bottom:0,width:sideWidth,flexDirection:shortWide?'row':'column',flexWrap:shortWide?'wrap':'nowrap',alignContent:'center',justifyContent:'space-evenly',gap:2}}>{[...right].reverse().map(p=>seat(p,sideH))}</View>
      </>}
      <View testID="president-pli" style={{position:'absolute',left:centerX,width:centerW,top:centerTop,height:centerH,
        alignItems:'center',justifyContent:'center',gap:2}}>
        <Text numberOfLines={1} accessibilityLiveRegion="polite" style={{fontFamily:A.bold,color:restriction?A.pink:accent,fontSize:compact?11:14,textAlign:'center'}}>
          {restriction?playerName(restriction.playerId)+' · '+ranks[restriction.rank]+' OU RIEN':turn?'À toi de jouer':playerName(r.current)+' joue'}
        </Text>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3,minHeight:Math.max(23,pileW*1.35)}}>
          {run.map(c=>tableCard(c))}
          {!run.length&&!cutting&&<Text style={{fontFamily:A.bold,fontSize:compact?11:14,color:A.muted}}>Pli libre · 1 à 4 cartes</Text>}
          {cutting&&!reduced&&notice&&<View pointerEvents="none" style={{position:'absolute',flexDirection:'row',gap:3}}>
            {notice.cards.map(c=>tableCard(c,true))}
          </View>}
        </View>
        {banner?<View style={[s.eventBadge,{borderColor:badgeColor}]}>
          <Text numberOfLines={1} accessibilityLiveRegion="polite" style={{fontFamily:A.bold,color:badgeColor,fontSize:compact?10:12}}>{banner}</Text>
        </View>:<Text numberOfLines={1} style={{color:A.muted,fontSize:compact?10:12}}>
          {pile?`${pile.cards.length} × ${ranks[run[0].rank]} · ${run.length}/4`:'Nouvelle combinaison'}
        </Text>}
      </View>
    </View>
    <View style={[s.local,{height:localH,borderColor:blocked?A.pink:turn?accent:A.line}]}>
      <SkinAvatar skin={me.skin} size={23}/>
      <Text style={[a.label,{color:turn?accent:A.text}]}>Ta main · {hand.length}</Text>
      <Text numberOfLines={1} style={{flex:1,textAlign:'right',fontFamily:A.bold,fontSize:12,color:cut?A.green:blocked?A.pink:A.muted}}>
        {cut?'✦ Coupe possible':blocked?ranks[restriction!.rank]+' ou passer':turn?'À toi':seatStatus(me)}
      </Text>
    </View>
    <View style={{height:handH,justifyContent:'center',alignItems:'center',gap:3,paddingTop:10}}>
      {Array.from({length:handRows},(_,row)=>{
        const cards=hand.slice(row*columns,(row+1)*columns);
        return <View testID="president-hand-row" key={row} style={{flexDirection:'row'}}>
          {cards.map((c,i)=><HandCard key={c.id} card={c} width={cardW} overlap={i===cards.length-1?0:overlap}
            selected={picked.includes(c.id)} cuttable={cut&&matching.some(card=>card.id===c.id)}
            playable={enabled&&playable(c)} reduced={reduced} onPress={()=>selection(c)}
            index={row*columns+i} deal={deal}/>)}
        </View>;
      })}
      {!hand.length&&<Text style={[a.label,{color:A.green}]}>Tu as vidé ta main !</Text>}
    </View>
    <View style={{height:actionH,flexDirection:'row',justifyContent:'center',gap:5}}>
      {cut&&actionButton('✦ COUPER !',true,A.green,()=>send('cut',{cards:matching.map(c=>c.id)}))}
      {actionButton('JOUER'+(chosen.length?' · '+chosen.length:''),legal,accent,()=>send('play',{cards:chosen.map(c=>c.id)}))}
      {actionButton(blocked?'SAUTER':'PASSER',turn&&!!pile,A.violet,()=>send('pass'))}
    </View>
  </View>;
}

const s=StyleSheet.create({
  mat:{position:'absolute',borderWidth:4,borderColor:'#57465E'},
  matRing:{position:'absolute',left:7,right:7,top:7,bottom:7,borderWidth:1,borderColor:'#B5A37438'},
  seat:{padding:4,borderRadius:8,borderWidth:1,justifyContent:'space-between'},
  cardBack:{position:'absolute',top:0,borderRadius:2,borderWidth:1,borderColor:'#BEA7F2',backgroundColor:'#514377'},
  card:{borderRadius:5,borderWidth:2,borderBottomWidth:4,borderColor:'#AE9576',alignItems:'center',justifyContent:'center'},
  cutMark:{position:'absolute',top:2,right:3,width:6,height:6,borderRadius:3,backgroundColor:'#20866B'},
  local:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:5,borderBottomWidth:1,backgroundColor:'#17162B'},
  eventBadge:{borderWidth:1,paddingHorizontal:8,borderRadius:4,backgroundColor:'#19182C'},
  actionButton:{flex:1,maxWidth:260,height:42,borderWidth:1,borderBottomWidth:4,borderRadius:5,alignItems:'center',justifyContent:'center'},
  results:{flex:1,gap:6,backgroundColor:'#18182E',borderRadius:12,padding:7},
  resultSeat:{flexDirection:'row',alignItems:'center',gap:6,paddingHorizontal:6,borderWidth:1,borderRadius:5,backgroundColor:A.panel},
});

export default function President(){
  return <MatchTable id="president" rules={rules} Board={Board}/>;
}
