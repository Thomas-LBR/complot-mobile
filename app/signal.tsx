import React,{useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View} from 'react-native';
import Svg,{Path,Circle} from 'react-native-svg';
import {Feather} from '@expo/vector-icons';
import MatchTable,{TableProps} from '../components/MatchTable';
import {duration,useServerTime,MatchClock} from '../components/MatchJournal';
import {useArcade} from '../components/ArcadeUI';
import {ArcadeDialog} from '../components/RoomParty';
import SkinAvatar from '../components/SkinAvatar';
import Text from '../components/Text';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import type {Skin} from '../game/skins';

const mint='#55F5CB',rose='#FF7299';
const wires=[mint,A.pink,A.gold,A.blue,A.violet];
function Circuit({ink}:{ink:string}){
 return <View style={StyleSheet.absoluteFill} pointerEvents="none">
  {[false,true].map(right=><View key={String(right)} style={{position:'absolute',top:0,bottom:0,width:'15%',...(right?{right:0,transform:[{scaleX:-1}]}:{left:0})}}>
   <Svg width="100%" height="100%" viewBox="0 0 64 160" preserveAspectRatio="none">
    <Path d="M1 26H14L29 11H62M1 45H17L33 29H42M1 116H13L39 142H54M1 127H10L31 149H45M1 73H13L22 82L13 91H1" stroke={ink} opacity={.35} strokeWidth={2} fill="none"/>
    <Path d="M6 54H14M6 60H14M6 66H14M6 98H14M6 104H14M6 110H14" stroke={ink} opacity={.65} strokeWidth={3}/>
    <Circle cx={43} cy={29} r={3} fill={ink}/><Circle cx={55} cy={142} r={3} fill={ink}/>
   </Svg>
  </View>)}
 </View>;
}
const rules=`VEGA doit activer un relais par agent au total. SPECTRE gagne si l’unique alarme est coupée ou si un relais manque après quatre manches.

À 4 ou 5 agents, on mélange 3 Vega et 2 Spectre. À 6, 4 et 2. À 7 ou 8, 5 et 3. À 4 et 7, un rôle reste inconnu de tous.

Chaque agent connaît son camp et le contenu de son lot, jamais l’ordre des lignes. Discutez librement, mentez ou gardez le silence. Les couleurs des fils ne donnent aucun indice.

La première pince est tirée au sort. Touchez un adversaire puis une de ses lignes pour la couper. Un relais rapproche Vega de la victoire. Une ligne neutre ne change rien. Le propriétaire de la ligne reçoit la pince.

Après autant de coupes que de joueurs, les lignes intactes sont mélangées et redistribuées. Chacun en reçoit 5, puis 4, puis 3, puis 2. La pince reste au dernier agent ciblé.

Option hors règles de base · après le délai choisi, une coupe aléatoire est faite pour le joueur. Le même secours s’applique en cas d’absence prolongée.`;
type Team='Vega'|'Spectre';
type Seat={id:string;name:string;count:number;connected:boolean;skin:Skin;team?:Team};
type Secret={team:Team;myId:string;relay:number;alarm:number;empty:number;room:{
 players:Seat[];round:number;found:number;cuts:number;stage:'roles'|'deal'|'turn'|'reveal'|'collect'|'end';
 current:string;clock:MatchClock;deadline:number|null;winner:Team|null;reason:string;revision:number;
 last:null|{target:string;actor:string;index:number;at:number;kind:'relay'|'alarm'|'empty'}
}};
function Settings({state,send,busy,connected}:Pick<TableProps,'state'|'send'|'busy'|'connected'>){
 const r=state.room;
 return <>
  <Text style={a.body}>Vega doit activer {r.players.length} relais. Spectre cherche à déclencher l’alarme ou à tenir quatre manches. Parlez, bluffez et choisissez à qui passer la pince.</Text>
  <Text style={a.label}>Limite par tour · option de l’hôte</Text>
  <View style={[s.row,{flexWrap:'wrap'}]}>{[0,30,60,120,180].map(n=>
   <Pressable key={n} accessibilityRole="button" accessibilityState={{selected:n===r.seconds}}
    disabled={r.hostId!==state.myId||busy||!connected||n===r.seconds} onPress={()=>send('timer',{seconds:n})}
    style={[s.key,n===r.seconds&&s.selected]}><Text style={s.label}>{n===0?'Illimité':n===30?'30 s':n/60+' min'}</Text></Pressable>)}</View>
  <Text style={a.body}>À expiration, une ligne adverse est coupée au hasard. Changer la durée réinitialise les confirmations.</Text>
 </>;
}
function Agent({team,size}:{team:Team;size:number}){
 const ally=team==='Vega',ink=ally?mint:rose;
 return <Svg width={size} height={size} viewBox="0 0 64 64">
  <Circle cx="32" cy="32" r="30" fill="#091525" stroke={ink} strokeWidth="2"/>
  <Path fill={ink} d={ally?'M10 28L20 12H44L54 28V43L40 55H24L10 43Z':'M8 13L23 19L32 10L41 19L56 13L51 40L32 57L13 40Z'}/>
  <Path fill="#10132A" d={ally?'M13 25H51V37L40 41H24L13 37Z':'M12 24L32 32L52 24L46 42H18Z'}/>
  <Path stroke="#FFF" strokeWidth="3" d={ally?'M19 32H27M37 32H45':'M20 33L27 36M37 36L44 33'}/>
 </Svg>;
}
function Intel({data:d}:{data:Secret}){
 const ally=d.team==='Vega';
 return <View style={{alignItems:'center',gap:10}}>
  <Agent team={d.team} size={76}/>
  <Text style={[s.title,{color:ally?mint:rose}]}>{d.team.toUpperCase()}</Text>
  <Text style={a.body}>{ally?'Active tous les relais sans toucher à l’alarme.':'Fais couper l’alarme ou ralentis Vega pendant quatre manches.'}</Text>
  <Text style={s.label}>{d.relay} relais · {d.alarm} alarme · {d.empty} neutre(s)</Text>
  <Text style={a.body}>Ordre inconnu. Tu peux bluffer à l’oral.</Text>
 </View>;
}
function Countdown({r}:{r:Secret['room']}){
 const now=useServerTime(r.clock);
 return <Text style={[s.label,{color:A.gold}]}>{Math.max(0,Math.ceil(((r.deadline??now)-now)/1000))} s</Text>;
}
function Board({state,width,height,send,busy,connected}:TableProps){
 const d:Secret=state,r=d.room,list=r.players,n=list.length;
 const {beep,reduced}=useArcade();
 const [privateOpen,show]=useState(false);
 const [pick,set]=useState<{id:string;rev:number}|null>(null);
 const me=r.current===d.myId,turn=r.stage==='turn',live=me&&turn&&!busy&&connected;
 const target=list.find(p=>p.id===pick?.id&&pick?.rev===r.revision&&live);
 const current=list.find(p=>p.id===r.current);
 const reveal=r.stage==='reveal',collect=r.stage==='collect',end=r.stage==='end',intro=r.stage==='roles';
 const last=r.last, alarm=last?.kind==='alarm', good=last?.kind==='relay';
 const ink=end?r.winner==='Vega'?mint:rose:reveal?alarm?rose:good?mint:A.gold:mint;
 const progress=useRef(new Animated.Value(0)).current;
 const sound=useRef(beep);
 useEffect(()=>{sound.current=beep},[beep]);
 const stageKey=r.stage+'-'+r.round+'-'+r.cuts;
 useEffect(()=>{
   set(null);
   if(reveal)sound.current(good?'ready':'select');
   if(reduced){progress.setValue(1);return;}
   progress.setValue(0);
   const anim=Animated.timing(progress,{toValue:1,duration:reveal?1080:collect?610:660,useNativeDriver:Platform.OS!=='web'});
   anim.start();
   return ()=>anim.stop();
 },[progress,stageKey,reduced,reveal,collect,good]);
 const anim=(outputRange:number[],inputRange=[0,1])=>progress.interpolate({inputRange,outputRange});
 const flat=height<420,wide=width>=580;
 const w=Math.min(width,1150),h=height;
 const footer=flat?51:wide?80:116;
 const area=h-footer;
 const core=Math.max(flat?66:92,Math.min(area*.31,200));
 const half=Math.ceil(n/2);
 const cols=wide?half:Math.min(2,half);
 const rows=Math.ceil(half/cols);
 const rowH=(area-core)/2/rows;
 const position=(i:number)=>{
   const below=i>=half,idx=below?i-half:i;
   const line=Math.floor(idx/cols),count=Math.min(cols,(below?n-half:half)-line*cols);
   const dx=Math.min(w/count,260);
   return {x:w/2+(idx%cols-(count-1)/2)*dx,y:(below?(area+core)/2:0)+rowH*(line+.5),dx};
 };
 const at=(id:string)=>position(list.findIndex(p=>p.id===id));
 const result=alarm?'ALARME':good?'RELAIS +1':'NEUTRE';
 const message=end?r.reason:intro?'MISSION  //  SIGNAL ZÉRO':collect?'Regroupement des lignes':r.stage==='deal'?'Distribution secrète':reveal?current?.name+' · '+result:target?'Couper chez '+target.name:me?'À toi · choisis un agent':current?.name+' a la pince';
 const [secret,setSecret]=useState(false);
 const tiny=rowH<75;
 const seatH=Math.min(122,rowH-5);
 return <View style={{width:w,height:h,alignSelf:'center'}} testID="signal-board">
  <View style={{height:area}}>
   <Svg width={w} height={area} style={StyleSheet.absoluteFill} pointerEvents="none">
    {list.map((p,i)=>{
      const {x,y}=position(i);
      return <Path key={p.id} d={'M'+x+' '+y+' V'+(y+(area/2-y)*.65)+' L'+w/2+' '+area/2} fill="none" stroke={p===target||p===current?ink:'#214458'} strokeWidth={3}/>;
    })}
    {[.43,.49].map(k=><Circle key={k} cx={w/2} cy={area/2} r={core*k} fill="#071624" stroke={ink} opacity={.55}/>)}
   </Svg>
   {list.map((p,i)=>{
    const {x,y,dx}=position(i),active=p===current,chosen=p===target;
    const legal=live&&p.id!==d.myId&&p.count>0;
    const tint=end?p.team==='Vega'?mint:rose:chosen?A.gold:active?ink:legal?A.blue:'#435069';
    const moving=collect||r.stage==='deal';
    const motion=collect?progress:anim([1,0]);
    return <Animated.View key={p.id} style={{position:'absolute',top:y-seatH/2,left:x-dx/2+3,width:dx-6,height:seatH,
      transform:moving?[{translateX:Animated.multiply(motion,w/2-x)},{translateY:Animated.multiply(motion,area/2-y)},{scale:collect?anim([1,.25]):anim([.25,1])}]:[]}}>
     <Pressable accessibilityRole="button" accessibilityLabel={'Cibler '+p.name} disabled={!legal}
      onPress={()=>{sound.current('select');set(chosen?null:{id:p.id,rev:r.revision})}}
      style={({pressed,hovered}:{pressed:boolean;hovered?:boolean})=>[s.seat,{borderColor:tint,backgroundColor:chosen?'#472E30':active?'#10363E':hovered&&legal?'#223857':'#121D31',transform:[{scale:pressed?.95:1}]}]}>
      <View style={s.row}>
       <SkinAvatar skin={p.skin} size={tiny?22:seatH>92?38:27}/>
       <Text numberOfLines={1} style={[s.label,{flexShrink:1,fontSize:tiny?12:14}]}>{p.name}{p.id===d.myId?' · toi':''}</Text>
       {active&&<Feather name="scissors" size={16} color={tint}/>}
      </View>
      {end?<Text style={[s.label,{color:tint}]}>{p.team===r.winner?'★ ':''}{p.team}</Text>:
      <View style={s.row}>
       <Text style={[s.status,{color:tint}]}>{!p.connected?'Absent':chosen?'Cible':active?'Pince':!p.count?'Vide':p.count+' ×'}</Text>
       {Array.from({length:p.count},(_,k)=><Svg key={k} width={tiny?11:14} height={tiny?19:seatH>92?34:24} viewBox="0 0 16 32">
        <Path d="M8 3C-9 12 25 20 8 29" stroke={wires[k]} strokeWidth={4} fill="none"/>
        <Path d="M3 3H13M3 29H13" stroke="#9DAFCC" strokeWidth={5}/>
       </Svg>)}
      </View>}
     </Pressable>
    </Animated.View>;
   })}
   <Animated.View style={[s.center,{transform:[{scale:intro||r.stage==='deal'?anim([.88,1]):1}]},{top:(area-core)/2,height:core,width:Math.min(w-6,520),borderColor:ink}]}>
    <Circuit ink={ink}/>
    <View style={s.row}>
     <Text style={s.status}>M{r.round}/4   ·   {r.cuts}/{n} coupes  · </Text>
     {turn&&!!r.deadline&&<Countdown r={r}/>}
     <Text style={[s.status,{color:ink}]}>{r.found}/{n} relais</Text>
    </View>
    <Animated.View style={[s.row,{opacity:reveal?anim([.3,.3,1],[0,.36,1]):1,transform:[{scale:reveal||end?anim([.76,1.05,1],[0,.7,1]):1}]}]}>
     {!flat&&!end&&<Feather name={reveal?alarm?'alert-triangle':good?'zap':'minus-circle':target?'crosshair':'radio'} color={ink} size={19}/>}
     {end&&r.winner&&<Agent team={r.winner} size={flat?23:36}/>}
     <Text numberOfLines={1} accessibilityLiveRegion="polite" style={[s.title,{fontSize:flat?15:wide?21:16,color:ink,flexShrink:1}]}>{end&&r.winner?'Victoire de '+r.winner:message}</Text>
    </Animated.View>
    <View style={s.row}>
     {Array.from({length:n},(_,i)=><Animated.View key={i} style={{width:wide?30:19,height:flat?6:10,borderRadius:2,backgroundColor:i<r.found?mint:'#284358',transform:[{scaleY:good&&reveal&&i===r.found-1?anim([.1,1.6,1],[0,.72,1]):1}]}}/>)}
     <Text style={s.status}>{n-r.found} à trouver</Text>
    </View>
    {!flat&&<Text numberOfLines={1} style={s.status}>{end?r.reason:last?list.find(p=>p.id===last.actor)?.name+' → '+list.find(p=>p.id===last.target)?.name+' · '+(last.index+1)+' · '+result:'Réseau sécurisé  //  1 alarme'}</Text>}
   </Animated.View>
   {reveal&&last&&!reduced&&<>
    {alarm&&<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#53041A',opacity:anim([0,.66,0],[0,.52,1])}]}/>}
    <Animated.View pointerEvents="none" style={{position:'absolute',width:40,height:40,alignItems:'center',justifyContent:'center',left:-20,top:-20,backgroundColor:ink,borderRadius:20,
     opacity:anim([1,1,0],[0,.85,1]),transform:[
      {translateX:anim([at(last.actor).x,at(last.target).x,at(last.target).x],[0,.54,1])},
      {translateY:anim([at(last.actor).y,at(last.target).y,at(last.target).y],[0,.54,1])},
      {rotate:progress.interpolate({inputRange:[0,1],outputRange:['-45deg','60deg']})}
     ]}}><Feather name="scissors" size={23} color={A.bg}/></Animated.View>
   </>}
   {intro&&<Animated.View style={[s.intro,{opacity:progress,transform:[{scale:anim([.86,1])}]}]}>
     <Agent team={d.team} size={Math.min(96,area*.32)}/>
     <Text style={[s.title,{color:d.team==='Vega'?mint:rose}]}>{d.team.toUpperCase()}  ·  CONFIDENTIEL</Text>
     <Text style={s.label}>{d.team==='Vega'?'Active tous les relais.':'Déclenche l’alarme ou tiens 4 manches.'}</Text>
     <Text style={s.status}>{current?.name} commence · Rôle accessible en bas</Text>
   </Animated.View>}
  </View>
  <View style={[s.footer,{height:footer,flexDirection:wide?'row':'column'}]}>
   <Pressable accessibilityRole="button" accessibilityLabel="Mon dossier secret" onPress={()=>show(true)}
     style={[s.row,{minHeight:44,paddingHorizontal:7,borderWidth:1,borderColor:A.line,borderRadius:9,backgroundColor:A.panel}]}>
    <Feather name="lock" size={15} color={A.gold}/>
    <Text style={s.label}>{end?duration((r.clock.endedAt??r.clock.serverNow)-r.clock.startedAt)+' · '+((r.round-1)*n+r.cuts)+' coupes':secret?'Dossier masqué':d.team+' · '+d.relay+' relais · '+d.alarm+' alarme'}</Text>
   </Pressable>
   {target?<View style={s.row}>
    <Pressable accessibilityRole="button" accessibilityLabel="Annuler" style={s.key} onPress={()=>set(null)}><Feather name="x" size={16} color={A.text}/></Pressable>
    {Array.from({length:target.count},(_,i)=>{
      const color=wires[i];
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={'Couper la ligne '+(i+1)} disabled={!live}
       onPress={()=>{set(null);send('cut',{target:target.id,index:i})}}
       style={({pressed})=>[s.key,{borderColor:color,transform:[{scale:pressed?.91:1}]}]}>
       <Text style={[s.label,{color}]}>{i+1}</Text>
       <Svg width={28} height={12}><Path d="M1 6Q8 -3 14 6T27 6" stroke={color} strokeWidth={4} fill="none"/></Svg>
      </Pressable>;
    })}
   </View>:<Text numberOfLines={1} style={[s.status,{color:A.text,flexShrink:1}]}>{end?(flat?r.reason:'Détails dans le journal'):live?'Choisis un adversaire puis un fil.':turn?'Discutez · les annonces sont libres.':collect?'Mélange en cours…':reveal?last&&list.find(p=>p.id===last.target)?.name+' reçoit la pince':'L’ordre des fils est secret.'}</Text>}
  </View>
  {privateOpen&&<ArcadeDialog title="Dossier privé" open onClose={()=>show(false)}>
    <Intel data={d}/>
    <Pressable accessibilityRole="button" style={s.key} onPress={()=>{setSecret(!secret);show(false)}}><Text style={s.label}>{secret?'Afficher mon rôle':'Masquer mon rôle sur la table'}</Text></Pressable>
  </ArcadeDialog>}
 </View>;
}
export default function Signal(){
 return <MatchTable id="signal" Board={Board} Settings={Settings} rules={rules}/>;
}
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,maxWidth:'100%'},
 seat:{flex:1,borderRadius:13,borderWidth:1.5,paddingHorizontal:4,alignItems:'center',justifyContent:'space-evenly'},
 key:{alignItems:'center',justifyContent:'center',borderWidth:1,borderBottomWidth:3,borderColor:A.line,borderRadius:8,minHeight:44,minWidth:44,paddingHorizontal:6,backgroundColor:'#18263A'},
 selected:{borderColor:mint,backgroundColor:'#184946'},
 label:{color:A.text,fontFamily:A.bold,fontSize:13,textAlign:'center'},
 status:{fontFamily:A.mono,fontSize:11,color:'#BDCDDD',textAlign:'center'},
 title:{fontFamily:A.bold,fontSize:18,textAlign:'center',color:mint},
 center:{position:'absolute',alignSelf:'center',alignItems:'center',justifyContent:'space-evenly',backgroundColor:'#071723',paddingHorizontal:6,borderRadius:20,borderWidth:2},
 footer:{alignItems:'center',justifyContent:'space-evenly',backgroundColor:'#0A1021',borderTopColor:A.line,borderTopWidth:1},
 intro:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center',gap:12,backgroundColor:'#0A1126F9',borderColor:'#214458',borderWidth:2,borderRadius:18},
});
