import React, {useState} from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import Svg, {Circle, Path} from 'react-native-svg';
import MatchTable, {TableProps} from '../components/MatchTable';
import {ArcadeButton, ArcadeEntrance, useArcade} from '../components/ArcadeUI';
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
type Play = {id:string; card:number; value:number};
type Room = {
  players:Player[]; current:string|null; dealer:string; hostId:string; size:number; round:number;
  phase:'playing'|'finished'; stage:'bid'|'play'|'scores'|null; forbidden:number|null;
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
  const end=r.phase==='finished';
  const champion=r.players.find(p=>p.id===r.winners[0]);
  const title=r.interruption?'Partie interrompue':end?(r.winners.length>1?'Victoire partagée':champion?'Victoire de '+champion.name:'Partie terminée'):'Bilan de la donne '+r.round;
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

function Field({r,myId,width,height}:{r:Room;myId:string;width:number;height:number}) {
  const small=height<295, bidding=r.stage==='bid', blind=r.size===1;
  const previous=!r.trick.length && r.lastTrick;
  const cards=previous?previous.cards:r.trick;
  const winner=previous && r.players.find(p=>p.id===previous.winner);
  const total=r.players.reduce((sum,p)=>sum+(p.bid??0),0);
  const number=r.players.reduce((sum,p)=>sum+p.won,0)+1;
  const w=Math.max(34,Math.floor(Math.min(110,(width-36)/r.players.length-10,(height-(small?165:199))/1.41)));
  const title=bidding?(blind?'SUR LE FRONT':'ANNONCES'):'PLI '+number+' / '+r.size;
  return <LinearGradient colors={['#302042','#161931','#291934']} style={s.field}>
    <View style={[s.row,{justifyContent:'space-between',paddingHorizontal:6}]}>
      <Text style={s.section}>{title}</Text>
      <Text style={s.note}>{bidding?'Total '+total+' · '+r.size+' pli'+(blind?'':'s')+' à jouer':'Plis gagnés / annoncés'}</Text>
    </View>
    <View style={[s.row,{flex:1,justifyContent:'center',gap:4}]}>
      {r.players.map((p,i)=>{
        const active=r.current===p.id, mine=p.id===myId, dealer=r.dealer===p.id;
        const played=cards.find(c=>c.id===p.id), best=winner&&winner.id===p.id;
        const face=played?.card??p.front;
        return <View key={p.id} testID="tarot-seat" style={[s.seat,{gap:small?3:7},active&&s.active]}>
          <View style={[s.row,{gap:4}]}>
            <SkinAvatar skin={p.skin} size={small?22:30}/>
            <Text style={[a.label,{color:A.gold}]}>{p.lives}♥</Text>
          </View>
          <Text numberOfLines={1} style={[a.label,{maxWidth:'100%',color:mine?A.green:A.text}]}>{mine?'Toi':p.name}</Text>
          <Text style={[s.note,{color:active?A.gold:A.muted}]}>{!p.connected?'Absent':played&&!previous?'✓ Posée':dealer?'Donneur':active?'▶ Tour':suit[i]+' J'+(i+1)}</Text>
          <Text style={[a.label,{color:colors[i],fontSize:small?14:16}]}>{bidding?(p.bid===null?'…':p.bid+' pli'+(p.bid>1?'s':'')):p.won+' / '+p.bid}</Text>
          <View style={{width:w,height:Math.round(w*1.41),justifyContent:'center',alignItems:'center'}}>
            {face!==null||bidding||blind?<ArcadeEntrance key={r.round+'-'+number+'-'+(played?'played':'hand')}>
              <Card width={w} card={face} value={played?.value} selected={!!best}/>
            </ArcadeEntrance>:<View style={[s.empty,{width:w,height:Math.round(w*1.41)}]}>
              <Text style={s.muted}>{p.count} en main</Text></View>}
          </View>
        </View>;
      })}
    </View>
    <Text numberOfLines={1} style={[s.note,{textAlign:'center',color:winner?A.green:A.muted}]}>
      {winner?'✓ '+winner.name+' remporte le pli précédent':bidding?(blind?'Ta carte reste cachée jusqu’à ton tour de jeu.':'Le total des annonces doit être différent de '+r.size+'.'):
        r.trick.length?'En tête · '+r.players.find(p=>p.id===r.trick.reduce((a,b)=>a.value>b.value?a:b).id)?.name:'La carte la plus forte gagne.'}
    </Text>
  </LinearGradient>;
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
  const prompt=!mine?(turn?.name+(bidding?' annonce…':' joue…')):bidding?
    (r.forbidden!==null?'À toi · '+r.forbidden+' interdit (total '+r.size+')':'À toi · Combien de plis ?'):
    reveal?'À toi · Pose ta carte cachée':selected===22?'Excuse · Choisis sa valeur':selected?'À toi · Confirme ta carte':'À toi · Choisis une carte';
  const action=(label:string,onPress:()=>void,color=A.green,off=false)=>
    <ArcadeButton label={label} color={color} compact disabled={locked||off} onPress={onPress}/>;
  return <View style={s.controls}>
    <Text accessibilityLiveRegion="polite" numberOfLines={1} style={[s.prompt,{color:mine?A.gold:A.text}]}>{prompt}</Text>
    <View testID="tarot-hand" style={[s.row,{justifyContent:'center',gap:6,minHeight:Math.round(w*1.41)}]}>
      {reveal&&<Card card={null} width={w}/>}
      {hand.map(card=><Pressable key={card} accessibilityRole="button"
        accessibilityLabel={card===22?'Excuse':'Atout '+card} accessibilityState={{selected:card===selected}}
        disabled={locked||bidding||blind} onPress={()=>{beep(); pick(card===selected?null:card);}}
        style={({pressed})=>({transform:[{translateY:card===selected?-6:pressed?3:0}]})}>
        <Card card={card} width={w} selected={card===selected}/>
      </Pressable>)}
      {!reveal&&!hand.length&&<Text style={s.note}>Ta carte est sur la table.</Text>}
    </View>
    <View testID="tarot-actions" style={[s.row,{justifyContent:'center',gap:6,minHeight:46}]}>
      {!mine?<Text style={s.note}>{me.bid===null?'Observe les autres annonces.':'Ton annonce · '+me.bid+' pli'+(me.bid>1?'s':'')}</Text>:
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
  const disabled=busy||!connected, end=r.phase==='finished', host=r.hostId===myId;
  const split=width>=560 && height<495;
  const space=Math.min(1060,width);
  const controlsWidth=split?Math.max(300,Math.floor(space*.44)):space;
  const controlsHeight=split?height:Math.min(276,Math.round(height*.42));
  return <View testID="tarot-table" style={[s.table,{width:space,flexDirection:split?'row':'column'}]}>
    {end||r.stage==='scores'?<View style={s.result}>
      <Scores room={r} myId={myId} compact={height<340}/>
      {!end&&(host?<ArcadeButton compact label="DONNE SUIVANTE" color={accent} disabled={disabled} onPress={()=>send('nextDeal')}/>:
        <Text style={s.note}>L’hôte lance la prochaine donne.</Text>)}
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
  seat:{flex:1,maxWidth:206,justifyContent:'center',alignItems:'center',borderRadius:9,paddingVertical:6,borderWidth:2,borderColor:'transparent'},
  active:{backgroundColor:'#493047',borderColor:A.gold},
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
