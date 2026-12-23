import React, {useEffect,useRef,useState} from 'react';
import {Animated,Easing,Platform,Pressable, StyleSheet, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Circle, Path} from 'react-native-svg';
import MatchTable, {TableProps} from '../components/MatchTable';
import {ArcadeButton, useArcade} from '../components/ArcadeUI';
import Text from '../components/Text';
import SkinAvatar from '../components/SkinAvatar';
import {ARCADE as A, arcadeGame, arcadeStyles as a} from '../game/arcade';
import type {Skin} from '../game/skins';

const accent = arcadeGame('tarot').accent;
const rules = `Chaque joueur démarre avec 14 vies. Annonce exactement combien de plis tu vas gagner. Chaque pli en trop ou en moins te coûte une vie.

Le donneur change à chaque donne. La personne à sa gauche annonce et joue en premier. Le donneur annonce en dernier et ne peut pas faire tomber le total des annonces sur le nombre de plis disponibles.

Joue librement un atout de 1 à 21. Avec l’Excuse, choisis 0 pour perdre ou 22 pour gagner. La carte la plus forte remporte le pli et son propriétaire entame le suivant.

On distribue 5, 4, 3, 2 puis 1 carte avant de revenir à 5. À une carte, regarde les cartes sur le front des autres et annonce sans voir la tienne. Retourne-la à ton tour pour la jouer. Si c’est l’Excuse, choisis alors sa valeur.

Dès qu’un joueur tombe à zéro, on termine le décompte. Le plus grand nombre de vies gagne, à égalité la victoire est partagée.`;

type Player = {
  id:string; name:string; skin:Skin; lives:number; won:number; bid:number|null;
  front:number|null; loss:number; connected:boolean; count:number;
};
type Play = {playedAt:number;id:string; card:number; value:number};
type Room = {
  players:Player[]; current:string|null; dealer:string; hostId:string; size:number; round:number;
  phase:'playing'|'finished'; stage:'bid'|'play'|'resolution'|'scores'|null;
  history:{at:number}[];clock:{serverNow:number;roundStartedAt:number}; deadline:number|null;
  resolution:{winner:string;startedAt:number;last:boolean;collectAt:number}|null; forbidden:number|null;
  winners:string[]; interruption:string|null; trick:Play[]; lastTrick:{cards:Play[];winner:string}|null;
};
type State = {room:Room; myId:string; hand:number[]};
const suit = ['♠','♥','♦','♣'];
const colors = [A.blue,A.pink,accent,A.green];

function Card({card,value,width,selected=false}:{card:number|null;value?:number;width:number;selected?:boolean}) {
  const hidden=card===null, excuse=card===22;
  const ink=hidden?accent:excuse?A.gold:'#311D3E';
  const trim=hidden?'#C481A5':excuse?'#EBAD82':'#B66544';
  const height=Math.round(width*1.41);
  return <LinearGradient colors={hidden?['#512747','#241933']:excuse?['#663160','#281638']:['#FFF1CC','#FFC897']}
    style={[s.card,{width,height,borderColor:selected?A.green:hidden?'#D88483':A.gold}]}>
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 70 100">
        <Path d="M5 22V5H22M48 5H65V22M5 78V95H22M48 95H65V78" stroke={trim} strokeWidth={2} fill="none"/>
        <Path d="M35 10L63 50L35 90L7 50Z" stroke={trim} strokeWidth={1.5} opacity={hidden?1:.4} fill="none"/>
        {hidden?<><Path d="M8 50L24 37H46L62 50L46 63H24Z" fill={accent}/>
          <Circle cx={35} cy={50} r={11} fill="#321938"/><Circle cx={38} cy={47} r={4} fill={A.gold}/></>:
          <Path d="M35 7L38 15L46 18L38 21L35 29L32 21L24 18L32 15ZM35 93L38 85L46 82L38 79L35 71L32 79L24 82L32 85Z" fill={trim}/>}
      </Svg>
    </View>
    {!hidden&&<Text style={{fontFamily:A.bold,fontSize:width*(excuse&&value===undefined?.33:.47),color:ink}}>
      {excuse&&value===undefined?'EX':value??card}
    </Text>}
    {excuse&&<Text style={{position:'absolute',bottom:height*.1,backgroundColor:'#432049',color:A.gold,fontFamily:A.bold,fontSize:Math.max(10,width*.14)}}>{value===undefined?'0 / 22':'EX'}</Text>}
  </LinearGradient>;
}

function Scores({room:r,myId,compact}:{room:Room;myId:string;compact:boolean}) {
  const champion=r.players.find(p=>p.id===r.winners[0]);
  const title=r.interruption?'Partie interrompue':(r.winners.length>1?'Victoire partagée':champion?'Victoire de '+champion.name:'Partie terminée');
  const sorted=[...r.players].sort((a,b)=>b.lives-a.lives);
  const cell=(label:string,color=A.text)=><Text style={[a.label,{width:compact?46:43,textAlign:'center',color,fontSize:12}]}>{label}</Text>;
  return <View style={[s.scores,{gap:compact?3:10}]}>
    <Text style={[s.title,{fontSize:compact?16:21}]}>{title}</Text>
    {r.interruption?<Text style={a.body}>{r.interruption}</Text>:<>
      <View style={s.row}><Text style={[s.muted,{flex:1}]}>JOUEURS</Text>
        {cell('Carte')}{cell('Pari')}{cell('Plis')}{cell('Perte')}{cell('Vies')}</View>
      {sorted.map(p=><View key={p.id} testID="tarot-score" style={[s.row,s.score,{minHeight:compact?30:48,borderLeftColor:r.winners.includes(p.id)?A.gold:p.id===myId?A.green:A.line}]}>
        <SkinAvatar size={compact?22:30} skin={p.skin}/>
        <Text numberOfLines={1} style={[a.label,{flex:1,marginLeft:5}]}>{r.winners.includes(p.id)?'★ ':''}{p.name}</Text>
        {cell(String(r.lastTrick?.cards.find(c=>c.id===p.id)?.value??'–'),p.id===r.lastTrick?.winner?A.green:A.text)}
        {cell(String(p.bid))}{cell(String(p.won))}{cell(p.loss?'−'+p.loss:'✓',p.loss?A.red:A.green)}{cell(String(p.lives),A.gold)}
      </View>)}
      <Text numberOfLines={1} style={[s.note,{textAlign:'center'}]}>Dernier pli remporté par {r.players.find(p=>p.id===r.lastTrick?.winner)?.name??'un joueur parti'}</Text>
    </>}
  </View>;
}

// Sample the authoritative timeline once per transition. Receiving a sync or
// rotating the device must not restart a card that is already on the table.
function useMotion(start:number|undefined, serverNow:number, duration:number, resting=1) {
  const {reduced}=useArcade();
  const fraction = !start||reduced ? resting : Math.max(0,Math.min(1,(serverNow-start)/duration));
  const progress=useRef(new Animated.Value(fraction)).current;
  const sample=useRef(serverNow);
  useEffect(()=>{sample.current=serverNow},[serverNow]);
  useEffect(()=>{
    if(!start||reduced){progress.setValue(resting);return;}
    const elapsed=sample.current-start;
    progress.setValue(Math.max(0,Math.min(1,elapsed/duration)));
    if(elapsed>=duration)return;
    const motion=Animated.timing(progress,{toValue:1,delay:Math.max(0,-elapsed),
      duration:duration-Math.max(0,elapsed),easing:Easing.linear,useNativeDriver:Platform.OS!=='web'});
    motion.start();
    return ()=>motion.stop();
  },[start,reduced,progress,duration,resting]);
  return progress;
}

function Lane({r,p,i,me,w,step,small,collect}:{r:Room;p:Player;i:number;me:boolean;w:number;step:number;small:boolean;collect:Animated.Value}){
  const res=r.resolution, best=p.id===res?.winner, active=p.id===r.current;
  const played=r.trick.find(c=>c.id===p.id);
  const bidding=r.stage==='bid', blind=r.size===1;
  const arrival=useMotion(played?.playedAt,r.clock.serverNow,255);
  const light=useMotion(best?res?.startedAt:undefined,r.clock.serverNow,1450);
  const tally=useMotion(res?.last?res.startedAt+620:undefined,r.clock.serverNow,300);
  const turn=useMotion(active?r.history?.at(-1)?.at:undefined,r.clock.serverNow,260);
  const avatar=small?22:step<100?27:36;
  const center=(r.players.length-1)/2;
  const destination=r.players.findIndex(q=>q.id===res?.winner);
  const dx=collect.interpolate({inputRange:[0,.48,1],outputRange:[0,(center-i)*step,(destination-i)*step]});
  const dy=collect.interpolate({inputRange:[0,.48,1],outputRange:[0,0,-(w*.705+avatar/2+(small?42:60))]});
  const tone=best?A.gold:active?A.green:colors[i];
  const status=best?'★ Gagné':active?'▶ Tour':!p.connected?'Absent':played?'✓ Posée':p.id===r.dealer?'Donneur':suit[i]+' J'+(i+1);
  return <View testID="tarot-seat" style={[s.seat,{gap:small?3:6,borderColor:best?A.gold:active?A.green:'transparent',
    backgroundColor:best?'#553543':active?'#1B3941':'#17172C80'}]}>
    <View style={[s.row,{gap:7}]}>
      <Animated.View style={{transform:[{scale:turn.interpolate({inputRange:[0,.45,1],outputRange:[.91,1.14,1]})}]}}>
        {best&&<Animated.View pointerEvents="none" style={{position:'absolute',inset:-4,borderRadius:40,borderColor:A.gold,borderWidth:2,
          opacity:light.interpolate({inputRange:[0,.3,.5,.75,1],outputRange:[.25,1,.28,1,.78]}),
          transform:[{scale:light.interpolate({inputRange:[0,.3,.5,.75,1],outputRange:[1,1.16,1,1.13,1]})}]}}/>}
        <SkinAvatar skin={p.skin} size={avatar}/>
      </Animated.View>
      <Text style={{fontSize:small?12:14,fontFamily:A.bold,color:A.gold}}>{p.lives}♥</Text>
    </View>
    <Text numberOfLines={1} ellipsizeMode="middle" style={[a.label,{maxWidth:'98%',fontSize:small?11:13,color:me?A.green:A.text}]}>{me?'Toi':p.name}</Text>
    {res?.last?<Animated.View style={{opacity:tally,transform:[{translateY:tally.interpolate({inputRange:[0,1],outputRange:[7,0]})}]}}>
      <Text testID="tarot-loss" style={{fontSize:small?11:13,color:p.loss?'#FF989E':A.green,fontFamily:A.bold}}>{p.loss?'−'+p.loss+' ♥':'✓ Exact'}</Text>
    </Animated.View>:<Text style={{fontFamily:A.bold,color:active||best?tone:A.muted,fontSize:small?10:12}}>{status}</Text>}
    <Text style={{fontFamily:A.bold,color:tone,fontSize:small?13:16}}>{bidding?(p.bid===null?'…':p.bid+' pli'+(p.bid>1?'s':'')):p.won+' / '+p.bid}</Text>
    <View style={{width:w,height:Math.round(w*1.41),alignItems:'center',justifyContent:'center',marginTop:small?2:6}}>
      {played?<Animated.View testID={best?'tarot-winning-card':'tarot-played-card'} style={{
        opacity:collect.interpolate({inputRange:[0,.77,1],outputRange:[1,1,0]}),
        transform:[{translateX:dx},{translateY:dy},
          {translateY:arrival.interpolate({inputRange:[0,.8,1],outputRange:[-w*.7-44,4,0]})},
          {rotateZ:arrival.interpolate({inputRange:[0,1],outputRange:[i%2?'11deg':'-11deg','0deg']})},
          {scale:arrival.interpolate({inputRange:[0,.85,1],outputRange:[.24,1.06,1]})},
          {scale:collect.interpolate({inputRange:[0,.5,1],outputRange:[1,.8,.16]})}]}}>
        {best&&<Animated.View style={{position:'absolute',inset:-4,borderColor:A.gold,borderRadius:9,borderWidth:3,
          opacity:light.interpolate({inputRange:[0,.22,.46,.74,1],outputRange:[.15,1,.32,1,.85]})}}/>}
        <Card width={w} card={played.card} value={played.value}/>
        {best&&<Text style={{position:'absolute',right:-4,top:-6,backgroundColor:A.gold,color:A.bg,fontFamily:A.bold,borderRadius:6,paddingHorizontal:3}}>★</Text>}
      </Animated.View>:bidding||blind?<Card width={w} card={p.front}/>:<View style={[s.empty,{width:w,height:Math.round(w*1.41)}]}>
        <Text style={s.muted}>{p.count} en main</Text></View>}
    </View>
  </View>;
}

function Field({r,myId,width,height}:{r:Room;myId:string;width:number;height:number}) {
  const res=r.resolution;
  // Cards stay on the table while players are acting and when motion is reduced.
  const collect=useMotion(res?.collectAt,r.clock.serverNow,(res&&r.deadline?r.deadline-res.collectAt:540),0);
  const small=height<310, bidding=r.stage==='bid', blind=r.size===1;
  const winner=r.players.find(p=>p.id===res?.winner);
  const best=r.trick.find(c=>c.id===winner?.id);
  const total=r.players.reduce((sum,p)=>sum+(p.bid??0),0);
  const number=r.players.reduce((sum,p)=>sum+p.won,0)+(res?0:1);
  const step=Math.min(248,(width-12)/r.players.length);
  const w=Math.max(32,Math.floor(Math.min(174,step-15,(height-(small?157:214))/1.41)));
  const title=bidding?(blind?'SUR LE FRONT':'ANNONCES'):'PLI '+number+' / '+r.size;
  const leader=r.trick.length?r.trick.reduce((a,b)=>a.value>b.value?a:b):null;
  return <LinearGradient colors={['#302042','#161931','#291934']} style={s.field}>
    <View style={[s.row,{justifyContent:'space-between',paddingHorizontal:4}]}>
      <Text style={s.section}>{title}</Text>
      <Text style={s.note}>{bidding?'Total '+total+' · '+r.size+' à jouer':'Plis / pari'}</Text>
    </View>
    <View style={[s.row,{flex:1,justifyContent:'center',gap:4}]}>
      {r.players.map((p,i)=><Lane key={p.id} r={r} p={p} i={i} me={myId===p.id} step={step} small={small} w={w} collect={collect}/>)}
    </View>
    <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[s.note,{textAlign:'center',color:winner?A.gold:A.muted}]}>
      {winner?'★ '+winner.name+' remporte le pli · '+best?.value:bidding?(blind?'Ta carte reste cachée jusqu’à ton tour.':'Le total doit être différent de '+r.size+'.'):
        leader?'En tête · '+r.players.find(p=>p.id===leader.id)?.name+' · '+leader.value:'La carte la plus forte gagne.'}
    </Text>
  </LinearGradient>;
}

function HandCard({r,index,children}:{r:Room;index:number;children:React.ReactNode}){
  const enter=useMotion(r.clock.roundStartedAt+index*44,r.clock.serverNow,245);
  return <Animated.View style={{opacity:enter,transform:[{translateY:enter.interpolate({inputRange:[0,1],outputRange:[-26,0]})},
    {rotate:enter.interpolate({inputRange:[0,1],outputRange:['-9deg','0deg']})}]}}>{children}</Animated.View>;
}
function Controls({state,send,disabled,width,height}:{state:State;send:TableProps['send'];disabled:boolean;width:number;height:number}) {
  const {room:r,hand,myId}=state;
  const {beep}=useArcade();
  const [picked,pick]=useState<number|null>(null);
  const mine=r.current===myId, bidding=r.stage==='bid', blind=r.size===1;
  const me=r.players.find(p=>p.id===myId)!;
  const turn=r.players.find(p=>p.id===r.current);
  const reveal=blind && me.count===1 && !hand.length;
  const selected=blind&&hand[0]===22?22:picked;
  const w=Math.max(38,Math.floor(Math.min(100,(width-40)/5,(height-104)/1.41)));
  const locked=disabled||!mine;
  const prompt=r.resolution?(r.resolution.last?(r.winners.length?'Décompte final':'Nouvelle donne dans un instant'):r.players.find(p=>p.id===r.resolution?.winner)?.name+' entame le prochain pli'):!mine?(turn?.name+(bidding?' annonce…':' joue…')):bidding?
    (r.forbidden!==null?'À toi · '+r.forbidden+' interdit (total '+r.size+')':'À toi · Combien de plis ?'):
    reveal?'À toi · Pose ta carte cachée':selected===22?'Excuse · Choisis sa valeur':selected?'À toi · Confirme ta carte':'À toi · Choisis une carte';
  const action=(label:string,onPress:()=>void,color=A.green,off=false)=>
    <ArcadeButton label={label} color={color} compact disabled={locked||off} onPress={onPress}/>;
  return <View style={s.controls}>
    <Text accessibilityLiveRegion="polite" numberOfLines={1} style={[s.prompt,{color:mine?A.gold:A.text}]}>{prompt}</Text>
    <View testID="tarot-hand" style={[s.row,{justifyContent:'center',gap:6,minHeight:Math.round(w*1.41)}]}>
      {reveal&&<Card card={null} width={w}/>}
      {hand.map((card,index)=><HandCard key={card} r={r} index={index}><Pressable accessibilityRole="button"
        accessibilityLabel={card===22?'Excuse':'Atout '+card} accessibilityState={{selected:card===selected}}
        disabled={locked||bidding||blind} onPress={()=>{beep(); pick(card===selected?null:card);}}
        style={({pressed})=>({transform:[{translateY:card===selected?-6:pressed?3:0}]})}>
        <Card card={card} width={w} selected={card===selected}/>
      </Pressable></HandCard>)}
      {!reveal&&!hand.length&&<Text style={s.note}>Ta carte est sur la table.</Text>}
    </View>
    <View testID="tarot-actions" style={[s.row,{justifyContent:'center',gap:6,minHeight:46}]}>
      {r.resolution?<Text style={s.note}>{r.resolution.last?'Écart entre plis et pari = vies perdues':'Ramassage automatique'}</Text>:!mine?<Text style={s.note}>{me.bid===null?'Observe les autres annonces.':'Ton annonce · '+me.bid+' pli'+(me.bid>1?'s':'')}</Text>:
      bidding?Array.from({length:r.size+1},(_,n)=>{
        const blocked=n===r.forbidden;
        return <Pressable key={n} accessibilityRole="button" accessibilityLabel={'Annoncer '+n} disabled={locked||blocked}
          accessibilityState={{disabled:locked||blocked}} onPress={()=>{beep();send('bid',{bid:n});}}
          style={({pressed})=>[s.bid,{width:blind?Math.min(149,(width-24)/2):Math.min(60,(width-44)/6)},blocked&&s.blocked,pressed&&{transform:[{translateY:2}]}]}>
          <Text style={{fontFamily:A.bold,fontSize:blind?13:19,color:blocked?A.red:A.inset,textDecorationLine:blocked?'line-through':'none'}}>
            {blind?(n?'Je prends':'Je ne prends pas'):n}
          </Text>
        </Pressable>;
      }):reveal?action('RETOURNER ET JOUER',()=>send('reveal'),accent):
      selected===22?<>{action('0 · PERDRE',()=>send('play',{card:22,value:0}),A.blue)}
        {action('22 · GAGNER',()=>send('play',{card:22,value:22}),A.gold)}</>:
      action(selected?'JOUER LE '+selected:'JOUER',()=>send('play',{card:selected}),A.green,!selected)}
    </View>
  </View>;
}

function Board({state,width,height,busy,connected,send}:TableProps) {
  const {room:r,myId}:State=state;
  const disabled=busy||!connected, end=r.phase==='finished';
  const split=width>=560 && height<495;
  const space=Math.min(1240,width);
  const controlsWidth=split?Math.max(274,Math.floor(space*.43)):space;
  const controlsHeight=split?height:Math.min(265,Math.round(height*.395));
  return <View testID="tarot-table" style={[s.table,{width:space,flexDirection:split?'row':'column'}]}>
    {end?<View style={s.result}>
      <Scores room={r} myId={myId} compact={height<340}/>

    </View>:<>
      <Field r={r} myId={myId} width={split?space-controlsWidth-8:space} height={split?height:height-controlsHeight-8}/>
      <View style={{width:controlsWidth,height:controlsHeight}}>
        <Controls key={r.round+'-'+state.hand.length} state={state} send={send}
          disabled={disabled} width={controlsWidth} height={controlsHeight}/>
      </View>
    </>}
  </View>;
}

export default function Tarot() {
  return <MatchTable id="tarot" rules={rules} Board={Board}/>;
}

const s=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center'},
  table:{flex:1,alignSelf:'center',gap:8},
  field:{flex:1,borderWidth:2,borderColor:'#704263',padding:6,borderRadius:14,gap:4},
  section:{fontFamily:A.mono,fontSize:13,color:accent,letterSpacing:1},
  note:{fontFamily:A.bold,fontSize:12,color:A.muted},
  muted:{fontFamily:A.mono,fontSize:10,color:A.muted,textAlign:'center'},
  seat:{flex:1,maxWidth:244,justifyContent:'center',alignItems:'center',borderRadius:9,paddingVertical:2,borderWidth:2,borderColor:'transparent'},
  empty:{borderColor:'#65506F',borderWidth:1,borderStyle:'dashed',borderRadius:6,alignItems:'center',justifyContent:'center'},
  card:{borderRadius:6,borderWidth:2,alignItems:'center',justifyContent:'center'},
  controls:{flex:1,justifyContent:'space-evenly',alignItems:'center',borderTopColor:A.line,borderTopWidth:1,backgroundColor:'#111023ED'},
  prompt:{fontFamily:A.bold,fontSize:16,textAlign:'center',maxWidth:'100%'},
  bid:{backgroundColor:accent,borderBottomWidth:4,borderColor:'#AE6559',height:46,alignItems:'center',justifyContent:'center',borderRadius:5},
  blocked:{backgroundColor:'#482136',borderColor:'#802A43'},
  result:{flex:1,justifyContent:'center',alignItems:'center',gap:12},
  scores:{width:'100%',maxWidth:550},
  title:{fontFamily:A.bold,color:A.gold,textAlign:'center'},
  score:{backgroundColor:A.panel,borderLeftWidth:3,paddingLeft:4},
});
