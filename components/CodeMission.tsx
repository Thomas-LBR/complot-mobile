import React,{useEffect,useState} from 'react';
import {KeyboardAvoidingView,Platform,StyleSheet,TextInput,View,useWindowDimensions} from 'react-native';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import type {CNState,Team} from '../game/codenames';
import {ArcadeDialog} from './RoomParty';
import {ArcadeButton} from './ArcadeUI';
import {duration,useServerTime} from './MatchJournal';
import {useValidation} from './Feedback';
import {Chip,GameProps,ink,teamName} from './CodeLobby';
import CodeHistory,{ChosenWords,historyTitle} from './CodeHistory';
import CodeGrid,{Pulse} from './CodeGrid';
import SkinAvatar from './SkinAvatar';
import Text from './Text';

type Room=CNState['room'];
function Countdown({r}:{r:Room}){
 const now=useServerTime(r.clock);
 const left=r.deadline===null?null:Math.max(0,r.deadline-now);
 const ratio=left===null?1:left/Math.max(1,r.deadline!-r.phaseStartedAt);
 const urgent=left!==null&&left<=5000;
 const color=urgent?A.red:ratio<.35?A.gold:A.green;
 return <View style={{alignItems:'center',gap:4,minWidth:66}}>
   <Text testID="code-countdown" style={{fontFamily:A.mono,color,fontSize:15}}>{urgent?'! ':''}{left===null?duration(now-r.phaseStartedAt):duration(Math.ceil(left/1000)*1000)}</Text>
   {left===null?<Text style={s.small}>ILLIMITÉ</Text>:<View style={{width:68,height:4,backgroundColor:A.line}}><View style={{height:4,width:(100*Math.min(1,ratio))+'%' as `${number}%`,backgroundColor:color}}/></View>}
 </View>;
}
function Composer({state,send,locked,close,error,clearError}:GameProps&{close:()=>void;error:string;clearError:()=>void}){
 const short=useWindowDimensions().height<510;
 const [word,setWord]=useState(''),[number,setNumber]=useState<number|'unlimited'>(2),[preview,setPreview]=useState(false);
 const check=useValidation();
 const r=state.room;
 const count=number==='unlimited'?'∞':number;
 const confirm=()=>{
   const trimmed=word.trim();
   if(!/^[\p{L}’'\-]+$/u.test(trimmed))return check.invalid('clue','Écris un seul mot, sans chiffre ni espace.');
   setPreview(true);
 };
 return <ArcadeDialog open title="Ton indice" onClose={close}>
   <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{gap:short?5:10}}>
     {(!short||preview)&&<Countdown r={r}/>}
     {preview?<><Text style={a.body}>Ton équipe va recevoir</Text><Text style={[a.heading,{color:A.gold}]}>{word.trim().toUpperCase()} · {count}</Text>
       {!!error&&<Text accessibilityRole="alert" style={a.error}>{error}</Text>}
       <ArcadeButton compact={short} label="ENVOYER L’INDICE" color={A.green} disabled={locked||!!error} onPress={()=>send('clue',{word,number})}/>
       <Chip label="Modifier" onPress={()=>{clearError();setPreview(false);}}/></>:<>
       <TextInput accessibilityLabel="Mot indice" ref={check.field('clue')} autoCapitalize="characters" autoCorrect={false} maxLength={40} style={a.input}
         placeholder="Un mot, par ex. OCÉAN" placeholderTextColor={A.muted} value={word} onChangeText={v=>{check.clear();setWord(v);}} returnKeyType="done"/>
       {check.message('clue')}
       <View style={s.row}><Text style={a.label}>Nombre de mots · {count}</Text>{short&&<Countdown r={r}/>}</View>
       <View style={s.wrap}>
         {[0,1,2,3,4,5,6,7,8,9].map(n=><Chip key={n} label={String(n)} active={number===n} onPress={()=>setNumber(n)}/>)}
         {r.mode==='classic'&&<Chip label="∞" active={number==='unlimited'} onPress={()=>setNumber('unlimited')}/>}
       </View>
       <ArcadeButton compact={short} label="VÉRIFIER MON INDICE" color={A.gold} disabled={locked} onPress={confirm}/>
     </>}
   </KeyboardAvoidingView>
 </ArcadeDialog>;
}
function Caption({r,active,duo}:{r:Room;active:Team|null;duo:boolean}){
 const entry=r.clueHistory?.at(-1);
 const by=r.players.find(p=>p.id===r.clue?.by);
 const clue=r.clue;
 const action=r.action;
 const actor=r.players.find(p=>p.id===action?.actor);
 const last=action?.kind==='guess'&&action.index!==undefined?r.board[action.index]:null;
 const meaning=action?.color==='neutral'?'Civil':action?.color==='assassin'?'Assassin':duo||action?.team===action?.color?'Allié':'Adversaire';
 const message=last?(actor?actor.name+' · ':'')+last.word+' · '+meaning:action?.kind==='timeout'?'Temps écoulé':action?.kind==='pass'?'Tour terminé':action?.kind==='invalid'?'Indice invalidé':null;
 const title=r.sudden?'Mort subite':r.stage==='penalty'?'Bonus · agent offert':clue?clue.word:(active?teamName(active,duo)+' · indice':'Premier indice libre');
 return <View style={{alignItems:'center',justifyContent:'center',flex:1,minWidth:0}}>
  <Pulse key={r.phaseId} mode="side">
   <View style={[s.row,{gap:6,justifyContent:'center',maxWidth:'100%'}]}>
    {by&&<SkinAvatar skin={by.skin} size={24}/>}
    <Text numberOfLines={1} adjustsFontSizeToFit style={[s.title,{flexShrink:1,color:clue?A.gold:A.text,fontSize:18}]}>{title}</Text>
    {clue&&<Pulse mode="score"><Text style={[s.title,{fontSize:18,color:A.gold}]}>× {clue.number==='unlimited'?'∞':clue.number}</Text></Pulse>}
   </View>
  </Pulse>
  {clue&&entry&&r.stage==='guess'?<>
   <Text style={[s.small,{color:A.text,fontSize:12}]}>{r.guesses} essai{r.guesses===1?'':'s'} · {r.limit===null?'illimités':(r.limit-r.guesses)+' restant'+(r.limit-r.guesses===1?'':'s')}{entry.invalid?' · Invalide':''}</Text>
   <ChosenWords entry={entry}/>
  </>:<Text numberOfLines={1} style={[s.small,{color:message?A.gold:A.muted}]}>{message||(by?'Indice de '+by.name:'Feu vert à l’équipe active')}</Text>}
 </View>;
}
export default function CodeMission({state,send,locked,error,clearError}:GameProps&{error:string;clearError:()=>void}){
 const {room:r,myId,privateKey}=state;
 const me=r.players.find(p=>p.id===myId)!;
 const {width,height}=useWindowDimensions();
 const rail=width>=1050&&height>=600;
 const [history,showHistory]=useState(false);
 const side=height<510&&width>=555,small=width<570;
 const [keyOn,toggle]=useState(false),[selected,select]=useState<number|null>(null);
 const [modal,open]=useState<'clue'|'penalty'|'info'|null>(null);
 useEffect(()=>{select(null);},[r.revision]);
 useEffect(()=>{open(null);},[r.phaseId,r.phase]);
 const duo=r.mode==='duo',end=r.phase==='finished',host=r.hostId===myId;
 const penalty=r.stage==='penalty'&&me.team===r.team&&me.role==='spy';
 const active=r.sudden?null:duo&&r.stage==='guess'?(r.team==='red'?'blue':'red'):r.team;
 const winners=r.players.filter(p=>p.team===r.winner||r.winner==='win');
 const result=r.winner==='win'?'Mission réussie':r.winner==='loss'?'Mission échouée':!r.winner?'Mission arrêtée':r.winner==='red'?'Victoire rouge':'Victoire bleue';
 const canMark=host&&r.stage==='guess'&&!r.penalized;
 const archive=rail?null:<Chip label="Indices" color={A.blue} active onPress={()=>showHistory(true)}/>;
 const status=state.canClue?'Donne un indice':penalty?'Offre ou passe':state.canGuess?'À toi de jouer':r.paused?'Partenaire absent':r.sudden?'Mort subite':'Observe la table';
 const close=()=>open(null);
 function team(t:Team){
   const on=end?winners.some(p=>p.team===t):!active||active===t;
   const group=r.players.filter(p=>p.team===t);
   const count=duo?(t==='red'?r.remaining?.total:r.innocent+r.closed):r.remaining?.[t];
   return <View style={[s.team,{borderColor:on?ink[t]:A.line,backgroundColor:on?(t==='red'?'#492237':'#1A3354'):A.panel}]}>
     <View style={{flex:1,minWidth:0}}>
       <Pulse mode="side" key={String(on)+r.phaseId}><Text numberOfLines={1} style={[s.label,{color:ink[t]}]}>{on?(end?'★ ':'▶ '):''}{side?(t==='red'?duo?'A':'R':'B'):teamName(t,duo)}</Text></Pulse>
       {!side&&<Text numberOfLines={1} style={s.small}>{duo?t==='red'?'Agents':'Jetons':group.find(p=>p.role==='spy')?.name+' · espion'}</Text>}
     </View>
     <Pulse key={count} mode="score"><Text style={[s.title,{color:ink[t]}]}>{count}</Text></Pulse>
   </View>;
 }
 const teams=<View style={[s.row,{gap:5}]}>{team('red')}{!end&&<Countdown r={r}/>}{team('blue')}</View>;
 const clue=<View style={[s.row,{minHeight:side?51:45,justifyContent:'center'}]}>
   {end?<Pulse key="victory" delay={r.action?.color==='assassin'?550:0} mode="score"><Text style={[s.title,{fontSize:side?17:21,color:r.winner==='blue'?A.blue:r.winner==='red'?A.red:A.gold}]}>{result}</Text></Pulse>:
    <Caption r={r} active={active} duo={duo}/>}
 </View>;
 const buttons=<View style={{gap:5}}>
   {!end&&<View style={[s.row,{justifyContent:'space-between',gap:6}]}>
     <Text numberOfLines={1} style={[a.label,{flexShrink:1,fontSize:12,color:ink[me.team??'green']}]}>{me.team&&teamName(me.team,duo)} · {duo?'Duo':me.role==='spy'?'Espion':'Agent'}</Text>
     <Text numberOfLines={1} style={[s.label,{flexShrink:1,fontSize:12}]}>{status}</Text>
   </View>}
   <View style={s.wrap}>
     {archive}
     {!end&&!!privateKey&&!penalty&&<Chip label={keyOn?'Cacher clé':'Voir clé'} active={keyOn} color={A.gold} onPress={()=>toggle(!keyOn)}/>}
     {!end&&state.canClue&&<Chip label="Donner l’indice" active color={A.green} disabled={locked} onPress={()=>{clearError();open('clue');}}/>}
     {!end&&selected!==null&&(state.canGuess||penalty)?<>
       <Chip label={'Valider · '+r.board[selected].word} disabled={locked} active color={A.gold} onPress={()=>{send(penalty?'penaltyCard':'guess',{index:selected});select(null);}}/>
       <Chip label="Annuler" onPress={()=>select(null)}/>
     </>:<>
       {!end&&state.canGuess&&r.stage==='guess'&&<Chip label="Passer" disabled={locked||!r.guesses} onPress={()=>send('pass')}/>}
       {!end&&penalty&&<Chip label="Renoncer" disabled={locked} onPress={()=>send('penaltySkip')}/>}
       <Chip label={end?'Bilan':'Infos'} onPress={()=>open('info')}/>
     </>}
     {!end&&canMark&&selected===null&&!side&&!small&&<Chip label="Invalide ?" onPress={()=>open('penalty')}/>}
   </View>
 </View>;
 const info=<View style={{gap:7}}>
   {end?<><Text style={a.label}>{r.reason}</Text><Text style={a.body}>{winners.map(p=>p.name).join(' · ')}{r.score!==null?' · Score '+r.score:''}</Text></>:
   <Text style={a.body}>{duo?'Chaque côté utilise sa clé pour donner les indices. Les réponses se jouent sur la clé du partenaire.':'Les espions donnent les indices. Les agents répondent.'}</Text>}
   {r.clue&&<Text style={a.label}>{r.clue.word} × {r.clue.number==='unlimited'?'∞':r.clue.number} · {r.guesses} essais</Text>}
   {duo&&<Text style={a.body}>{r.innocent} témoins · {r.closed} affaires classées {r.remaining?.redDone?' · A terminé':''}{r.remaining?.blueDone?' · B terminé':''}</Text>}
   {r.players.map(p=><View key={p.id} style={[s.row,winners.includes(p)&&{backgroundColor:'#40334A',padding:5}]}><SkinAvatar skin={p.skin} size={28}/><Text style={[a.label,{color:ink[p.team??'green']}]}>{winners.includes(p)?'★ ':''}{p.name} · {duo?(p.team==='red'?'A':'B'):p.role==='spy'?'Espion':'Agent'}{p.connected?'':' · absent'}</Text></View>)}
   {canMark&&!end&&<Chip label="Déclarer l’indice invalide" onPress={()=>open('penalty')}/>}
 </View>;
 return <View testID="code-mission" style={[s.play,{padding:small||side?5:12,gap:rail?12:0,flexDirection:'row'}]}>
  <View style={{flex:1,minWidth:0,gap:side||small?5:10,flexDirection:side?'row':'column'}}>
   {!side&&<View style={[!small&&s.row,{gap:5}]}>
     <View style={!small?{flex:1}:undefined}>{teams}</View>
     <View style={!small?{flex:1}:undefined}>{clue}</View>
   </View>}
   <CodeGrid state={state} showKey={keyOn} selection={selected} choose={select} disabled={locked||end}/>
   <View style={side?{width:width<730?220:280,justifyContent:'space-evenly'}:undefined}>
     {side&&<>{teams}{clue}</>}
     {end?<View style={{gap:4}}>
       <Text style={[s.label,{color:A.gold}]} numberOfLines={1}>{r.reason} {winners.map(p=>p.name).join(' · ')}</Text>
       <View style={s.wrap}>{archive}<Chip label="Bilan" onPress={()=>open('info')}/></View>
     </View>:buttons}
   </View>
  </View>
   {rail?<CodeHistory rail room={r} team={me.team}/>:history&&<ArcadeDialog open title={historyTitle} onClose={()=>showHistory(false)}>
     <CodeHistory room={r} team={me.team}/>
   </ArcadeDialog>}
   {modal==='clue'&&state.canClue&&<Composer state={state} locked={locked} send={send} close={close} clearError={clearError} error={error}/>}
   {modal==='info'&&<ArcadeDialog open title={end?result:'Mission'} onClose={close}>{info}</ArcadeDialog>}
   {modal==='penalty'&&<ArcadeDialog open title="Indice invalide ?" onClose={close}>
     <Text style={a.body}>{duo?'Après accord du groupe, un jeton est retiré.':'Après accord du groupe, le tour prend fin et le camp adverse reçoit un bonus.'}</Text>
     <ArcadeButton label="CONFIRMER LA PÉNALITÉ" color={A.red} disabled={locked} onPress={()=>{send('invalidClue');close();}}/>
   </ArcadeDialog>}
 </View>;
}
const s=StyleSheet.create({
 play:{flex:1,minHeight:0,width:'100%',alignSelf:'center',maxWidth:2150},
 team:{flexDirection:'row',flex:1,borderRadius:6,borderWidth:1,paddingHorizontal:7,paddingVertical:4,alignItems:'center',gap:4},
 row:{flexDirection:'row',alignItems:'center',gap:6},
 wrap:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,flexWrap:'wrap'},
 title:{fontSize:21,fontFamily:A.bold,color:A.text,textAlign:'center'},
 label:{fontSize:14,fontFamily:A.bold,color:A.text,textAlign:'center'},
 small:{fontSize:11,color:'#D2C9E6',fontFamily:A.font},
});
