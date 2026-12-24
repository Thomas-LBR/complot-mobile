import React,{useEffect,useRef,useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,TextInput,View,useWindowDimensions} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import {LinearGradient} from 'expo-linear-gradient';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import {ArcadeBackdrop,useArcade} from '../components/ArcadeUI';
import {ArcadeDialog} from '../components/RoomParty';
import ArcadeEntry from '../components/ArcadeEntry';
import ArcadeLobby from '../components/ArcadeLobby';
import RoomControls from '../components/RoomControls';
import SkinAvatar from '../components/SkinAvatar';
import Text from '../components/Text';
import {duration,useServerTime} from '../components/MatchJournal';
import {useUndercover} from '../game/undercover';
import {accent,Button,camps,Compare,Data,Flash,person,Player,Room,Rules,Secret,Send,Setup,stamp,valid} from '../components/UndercoverFiles';

function Clock({r}:{r:Room}){
 const now=useServerTime(r.clock);
 const left=Math.max(0,Math.ceil(((r.deadline??now)-now)/1000));
 return <Text style={[s.small,{color:left<6?A.red:A.gold}]}>{left}s</Text>;
}
type Props={data:Data;send:Send;locked:boolean};
function Desk({data,send,locked}:Props){
 const {room:r,myId,hasVoted,secret}=data;
 const {beep}=useArcade();
 const {width:screen}=useWindowDimensions();
 const [size,measure]=useState({w:345,h:562});
 const [marks,mark]=useState<Record<string,number>>({});
 const [panel,open]=useState<string|null>(null);
 const [suspect,pick]=useState('');
 const [input,type]=useState('');
 const [seen,read]=useState(false);
 const [recent,setRecent]=useState(false);
 const inFlight=useRef(false);
 const players=r.players,me=players.find(p=>p.id===myId)!;
 const done=r.phase==='finished',stage=done?'end':r.stage;
 const vote=stage==='vote'||stage==='revote';
 const mine=stage==='description'&&r.speaker===myId;
 const white=stage==='white'&&r.pending?.id===myId;
 const justice=stage==='justice'&&r.justice===myId;
 const revenge=stage==='revenge'&&r.pending?.id===myId;
 const canVote=vote&&!hasVoted&&(me.alive||secret.special.includes('ghost'));
 const choosing=canVote||justice||revenge;
 const actor=stage==='description'?r.speaker:stage==='justice'?r.justice:['revenge','white'].includes(stage)?r.pending?.id:null;
 const lastPoll=r.polls.at(-1),lastOut=r.eliminations.at(-1);
 const eventTime=Math.max(lastOut?.at??0,lastPoll?.at??0);
 const moment=stage+'-'+r.round+'-'+r.speaker+'-'+r.ballot+'-'+actor;
 useEffect(()=>{pick('');type('');inFlight.current=false},[moment]);
 useEffect(()=>{if(!locked)inFlight.current=false},[locked]);
 useEffect(()=>{
  if(!eventTime)return;
  const left=4500-(r.clock.serverNow-eventTime);
  setRecent(left>0);
  const t=setTimeout(()=>setRecent(false),Math.max(0,left));
  return ()=>clearTimeout(t);
 },[eventTime,r.clock.serverNow]);
 useEffect(()=>{if(done)open(null)},[done]);
 const post=(event:string,args={})=>{
  if(locked||inFlight.current)return;
  inFlight.current=true;beep('ready');send(event,args);
 };
 const eligible=(p:Player)=>choosing&&p.alive&&(revenge||justice||p.id!==myId)&&(!(stage==='revote'||justice)||r.tie.includes(p.id));
 const target=players.find(p=>p.id===suspect&&eligible(p));
 const showPoll=!!lastPoll&&(done||recent||stage==='discussion'&&lastPoll.round===r.round||stage==='justice'||stage==='white'||stage==='revenge');
 const n=players.length;
 const {w,h}=size;
 const desktop=w>=980&&h>450,short=h<385;
 const center=desktop?Math.min(340,w*.29):0;
 const columns=desktop?(n>8?4:2):short?Math.min(Math.ceil(n/2),Math.max(3,Math.floor(w/103))):w>=590?Math.min(4,Math.ceil(n/2)):n<=12?2:3;
 const rows=Math.ceil(n/columns);
 const top=short?39:n>12?59:74;
 const bottom=short?52:101;
 const area=desktop?h:h-top-bottom;
 const unit=Math.floor((area-4)/rows);
 const tile=Math.floor((w-center-8)/columns);
 const dense=unit<77||tile<123;
 const height=Math.min(desktop?250:238,unit-5);
 const wide=tile>=185;
 const head=done?({white:'Mr. White gagne',civil:'Victoire des Civils',infiltrators:'Victoire des infiltrés'}[r.winner]??'Partie interrompue'):
  stage==='description'?(mine?'À toi de jouer':person(r,r.speaker)+' décrit'):
  stage==='discussion'?'Discussion':vote?(stage==='revote'?'Égalité · revote':'Vote secret'):
  stage==='justice'?'La Déesse tranche':stage==='white'?'Dernière chance · Mr. White':'Vengeance';
 const hint=done?r.reason:mine?(r.mime===myId?'Mime ton mot devant le groupe.':'Donne un indice sans dire ton mot.'):
  vote?r.voteCount+' / '+r.voterCount+' votes · '+(hasVoted?'Bulletin validé':canVote?'Choisis un suspect':'Observe les votes'):
  stage==='discussion'?'Comparez les versions avant le vote.':
  stage==='white'?(white?'Retrouve le mot des Civils.':person(r,actor!)+' tente le mot des Civils.'):
  stage==='description'?'Prochain · '+(r.order[r.order.indexOf(r.speaker)+1]?person(r,r.order[r.order.indexOf(r.speaker)+1]):'discussion'):
  person(r,actor!)+' choisit une cible.';
 const tone=done?A.gold:stage==='white'?A.text:mine?A.green:vote?A.pink:accent;
 const cue=done?r.reason:white?'Retrouve le mot des Civils.':!seen&&r.round===1&&!r.clues.length?'Découvre ton dossier · Ma carte':lastOut&&recent?person(r,lastOut.id)+' éliminé · '+camps[lastOut.camp]:hint;
 const banner=<View style={[s.banner,{width:desktop?'100%':w,height:desktop?undefined:top,gap:short?1:4}]}>
  <View style={[s.row,{justifyContent:'center'}]}>
   <Text style={[s.small,{color:accent}]}>T{r.round}</Text>
   <Flash key={moment} zoom><Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit style={[s.title,{fontSize:short?13:18,color:tone,maxWidth:desktop?center-80:w-95}]}>{head}</Text></Flash>
   {!!r.deadline&&!done&&<Clock r={r}/>}
   {done&&<Text style={s.small}>{duration((r.clock.endedAt??r.clock.serverNow)-r.clock.startedAt)}</Text>}
  </View>
  <Text numberOfLines={desktop?3:1} style={[s.note,{color:cue!==hint?A.gold:A.text}]}>{cue}</Text>
  {desktop&&<Text style={[s.note,{marginTop:10}]}>{done?'Ouvre un dossier pour relire les indices.':vote?'Sélectionne un agent, puis confirme.':'Touche un agent pour consulter ses indices et noter tes soupçons.'}</Text>}
 </View>;
 function card(p:Player,i:number){
  const clues=r.clues.filter(c=>c.id===p.id),last=clues.at(-1),previous=clues.at(-2);
  const current=last?.round===r.round;
  const latest=!!last&&last===r.clues.at(-1)&&!done;
  const turn=r.order.indexOf(p.id)+1;
  const focus=p.id===actor,selected=p===target,can=eligible(p);
  const out=lastOut?.id===p.id&&recent;
  const color=selected?A.gold:out?A.red:focus?A.green:latest&&!vote?accent:!p.alive?'#6B657E':can?A.pink:'#554575';
  const markIcon=marks[p.id]===1?' ?':marks[p.id]===2?' ✓':'';
  const status=done?camps[p.camp!]:(focus?'▶':!p.alive?'×':!p.connected?'○':p.id===r.mime?'Mime':p.id===r.justice?'⚖':current?'✓':'…');
  const label=showPoll?(lastPoll!.counts[p.id]??0)+' voix':!p.alive?camps[p.camp!]:focus?'En action':p.id===myId?'Toi':'';
  const row=Math.floor(i/columns),col=i%columns,count=Math.min(columns,n-row*columns);
  const left=desktop?(col<Math.ceil(columns/2)?col*tile:w-(columns-col)*tile):w/2-count*tile/2+col*tile;
  const small=height<58;
  return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={(can?'Voter pour ':'Dossier de ')+p.name} accessibilityState={{selected}}
   onPress={()=>{if(can){pick(selected?'':p.id);beep()}else open(p.id)}} onLongPress={()=>open(p.id)}
   style={({pressed})=>[s.agent,{width:tile-5,height,left:left+2,top:row*unit+(unit-height)/2,borderColor:color,
    borderWidth:focus||selected||out?2:1,backgroundColor:selected?'#473325':focus?'#12373F':p.alive?'#211B37':'#191927',opacity:pressed?.75:1,paddingHorizontal:dense?3:7}]}>
   <View style={[s.row,{gap:dense?2:5}]}>
    <Text style={[s.small,{fontSize:dense?10:12,color:focus?A.green:A.muted}]}>{turn||'×'}</Text>
    <Flash key={String(focus)+String(selected)+String(out)+String(showPoll)} zoom><SkinAvatar size={dense?16:height>130?35:24} skin={p.skin}/></Flash>
    <Text numberOfLines={1} style={{flex:1,fontSize:dense?11:14,color:!p.alive?A.muted:p.id===myId?A.green:A.text,fontFamily:A.bold}}>{p.name}</Text>
    <Text style={[s.small,{color:markIcon?A.gold:focus?A.green:!p.alive?A.red:A.muted}]}>{selected?'◎':markIcon||(!done?status:'')}</Text>
   </View>
   {done&&<Flash key="end" delay={i*40}><Text numberOfLines={1} style={[s.small,{color:p.camp==='civil'?A.blue:p.camp==='white'?A.gold:A.pink}]}>{status} {height>=75?'· '+p.score+' pts':''}</Text></Flash>}
   {!done&&height>=72&&<Flash key={showPoll?'poll'+lastPoll?.ballot:'status'} delay={showPoll?i*25:0}><Text numberOfLines={1} style={s.small}>{!p.alive?(showPoll?'× ':'Éliminé · ')+camps[p.camp!]:!p.connected?'Absent':focus?'À son tour':p.id===myId?'Toi':p.id===r.justice?'Déesse':'En jeu'}{showPoll?' · '+label:''}</Text></Flash>}
   {done&&showPoll&&height>=120&&<Text style={[s.small,{color:A.gold}]}>{label}</Text>}
   {last?<View style={[s.bubble,{backgroundColor:latest?'#FFE8A9':current||done?'#F3EAFF':'#39304F',paddingVertical:small?0:dense?2:5}]}>
    {!small&&<View style={[s.tip,{borderBottomColor:latest?'#FFE8A9':current||done?'#F3EAFF':'#39304F'}]}/>}
    <Flash key={last.round} zoom><Text numberOfLines={height>150?2:1} style={{color:current||done?'#251935':'#DED2ED',fontFamily:A.bold,fontSize:small?10:dense?12:14}}>
     {(!current||wide)&&!done?'T'+last.round+' · ':''}{last.text}
    </Text></Flash>
   </View>:!small&&<Text style={s.note}>{focus?'En cours…':'···'}</Text>}
   {!done&&height<72&&!small&&<Text numberOfLines={1} style={s.small}>{label||(!current?'En attente':'Indice donné')}</Text>}
   {small&&height>=43&&showPoll&&!done&&<Text style={[s.small,{fontSize:9,color:A.gold}]}>{label}</Text>}
   {last&&height>=112&&<Text numberOfLines={1} style={s.small}>T{last.round} · #{last.order} · {stamp(last.at)}</Text>}
   {previous&&height>=163&&<Text numberOfLines={1} style={s.note}>T{previous.round} · {previous.text}</Text>}
  </Pressable>;
 }
 const fields=mine&&r.mime!==myId||white;
 const submit=()=>{if(input.trim())post(white?'white':'describe',white?{word:input.trim()}:{clue:input.trim()})};
 const action=done?<Text style={[s.note,{color:A.gold}]} numberOfLines={2}>Civils · {r.pair?.[0]}　Undercover · {r.pair?.[1]}</Text>:
  fields?<View style={[s.row,{flex:1}]}>
   <TextInput key={moment} accessibilityLabel={white?'Mot des Civils':'Votre indice'} placeholder={white?'Mot des Civils…':'Ton indice…'}
    autoFocus={Platform.OS==='web'&&screen>=980&&!panel} autoCorrect={false} returnKeyType="send" onSubmitEditing={submit}
    placeholderTextColor={A.muted} style={s.input} value={input} editable={!locked} onChangeText={type} maxLength={white?80:120}/>
   <Button title={white?'Tenter':'Envoyer'} onState disabled={locked||!input.trim()} on={submit}/>
  </View>:mine?<Button title="Mime terminé" disabled={locked} on={()=>post('describe')}/>:
  stage==='discussion'&&myId===r.hostId?<Button title="Ouvrir le vote" onState disabled={locked} on={()=>post('openVote')}/>:
  choosing?<View style={[s.row,{flex:1,justifyContent:'center'}]}>
   {target?<Button title={'Confirmer · '+target.name} color={A.gold} disabled={locked} onState on={()=>post(revenge?'revenge':justice?'justice':'vote',{id:target.id,ballot:r.ballot})}/>:<Text style={[s.note,{flexShrink:1}]}>Touche ta cible sur le plateau</Text>}
   {revenge&&<Button title="Passer" on={()=>post('revenge',{id:null})}/>}
  </View>:<Text style={[s.note,{flexShrink:1}]} numberOfLines={2}>{hasVoted&&vote?'✓ Vote enregistré':stage==='discussion'?'L’hôte ouvre le vote.':stage==='white'?'Tentative en cours…':'Touche un agent pour voir ses indices.'}</Text>;
 const tools=<View style={[s.row,{justifyContent:'center'}]}>
   {!done&&<Flash zoom><Button icon="lock" title={seen?'Mon mot':'Ma carte'} onState={!seen} on={()=>{read(true);open('secret')}}/></Flash>}
   <Button title={done?'Indices et votes':'Comparer'} icon="layers" on={()=>open('')}/>
 </View>;
 const footer=<View style={[s.footer,{height:desktop?undefined:bottom,flexDirection:short?'row':'column'}]}>
  {tools}<View style={[s.row,{justifyContent:'center',height:44,flex:short?1:undefined,width:short?undefined:'100%'}]}>{action}</View>
 </View>;
 return <View style={{flex:1,marginHorizontal:5,marginBottom:4}} testID="under-table" onLayout={e=>measure({w:e.nativeEvent.layout.width,h:e.nativeEvent.layout.height})}>
  {desktop?<LinearGradient colors={['#302450','#151226']} style={[s.console,{width:center,left:(w-center)/2,borderColor:tone}]}>{banner}{footer}</LinearGradient>:banner}
  <View style={{height:area,width:w}}>{players.map(card)}</View>
  {!desktop&&footer}
  {panel==='secret'&&<Secret data={data} close={()=>open(null)}/>}
  {panel!==null&&panel!=='secret'&&<Compare initial={panel} r={r} marks={marks} mark={(id,n)=>mark({...marks,[id]:n})} myId={myId} close={()=>open(null)}/>}
 </View>;
}

export default function Undercover(){
 const e=useUndercover(),params=useLocalSearchParams<{code?:string}>();
 const [name,setName]=useState(''),[code,setCode]=useState(params.code||''),[join,setJoin]=useState(!!params.code),[help,setHelp]=useState(false);
 const data:Data|null=e.state,r=data?.room,locked=e.busy||!e.connected;
 return <SafeAreaView style={a.page}><ArcadeBackdrop/>
  <RoomControls onRules={()=>setHelp(true)} error={e.error} match={r} phase={r?.phase} gameId="undercover"
   onRestart={r?.phase==='finished'?()=>e.send('rematch'):undefined} code={r?.code} players={r?.players} hostId={r?.hostId}
   myId={data?.myId} connected={e.connected} busy={e.busy} onLeave={()=>e.send('leave')} onRemove={id=>e.send('remove',{id})}/>
  {data&&r&&r.phase!=='waiting'?<Desk key={r.match} data={data} send={e.send} locked={locked}/>:
   !r?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={a.container}>
    <ArcadeEntry gameId="undercover" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin}
     connected={e.connected} busy={e.busy} onSubmit={()=>e.send(join?'join':'create',{name:name.trim(),code})}/></ScrollView>:
    <ArcadeLobby dock gameId="undercover" code={r.code} players={r.players} hostId={r.hostId} myId={data?.myId} connected={e.connected} busy={e.busy}
      onSkin={skin=>e.send('skin',{skin})} onReady={()=>e.send('ready',{readyAt:e.state.room.revision})} onStart={()=>e.send('start')}
      canStart={valid(r)} reason="Il faut deux Civils, un infiltré et cinq joueurs pour les Amoureux, Duellistes ou la Vengeuse." settingsKey={JSON.stringify(r.settings)}>
      <Setup r={r} send={e.send} disabled={locked||data?.myId!==r.hostId}/>
    </ArcadeLobby>}
  <ArcadeDialog title="Undercover" open={help} onClose={()=>setHelp(false)}><Rules/></ArcadeDialog>
 </SafeAreaView>;
}
const s=StyleSheet.create({
 console:{position:'absolute',top:'14%',bottom:'14%',borderRadius:18,borderWidth:1,padding:12,justifyContent:'center',gap:24,zIndex:1},
 banner:{alignItems:'center',justifyContent:'center'},
 title:{fontFamily:A.bold,textAlign:'center'},
 row:{flexDirection:'row',alignItems:'center',gap:6},
 agent:{position:'absolute',justifyContent:'space-evenly',borderRadius:10},
 small:{fontFamily:A.mono,color:'#CEBDDE',fontSize:11,textAlign:'center'},
 note:{color:'#C8BDD9',fontFamily:A.bold,fontSize:12,textAlign:'center'},
 bubble:{marginTop:2,borderRadius:6,paddingHorizontal:5},
 tip:{position:'absolute',top:-4,left:11,borderBottomWidth:5,borderLeftWidth:5,borderRightWidth:5,borderLeftColor:'transparent',borderRightColor:'transparent'},
 footer:{alignItems:'center',gap:5,justifyContent:'space-evenly',backgroundColor:'#100F22',paddingHorizontal:4,borderRadius:10},
 input:{minWidth:0,flex:1,borderRadius:8,borderWidth:1,borderColor:accent,paddingHorizontal:10,height:43,fontFamily:A.font,color:A.text,backgroundColor:'#201B36'}
});
