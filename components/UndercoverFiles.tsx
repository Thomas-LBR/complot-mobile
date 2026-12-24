import React,{useEffect,useRef,useState} from 'react';
import {Animated,AppState,Platform,Pressable,StyleSheet,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {Feather} from '@expo/vector-icons';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import type {Skin} from '../game/skins';
import {useArcade} from './ArcadeUI';
import {ArcadeDialog} from './RoomParty';
import {MatchClock} from './MatchJournal';
import SkinAvatar from './SkinAvatar';
import Text from './Text';

export type Player={ready:boolean;name:string;id:string;connected:boolean;alive:boolean;score:number;skin:Skin;camp:string|null;special:string[]};
type Clue={id:string;round:number;order:number;at:number;text:string;skipped:boolean};
type Settings={undercover:number;white:number;category:string;roles:string[];clueTime:number;talkTime:number;voteTime:number;whiteTime:number};
export type Room={players:Player[];phase:string;stage:string;hostId:string;code:string;match:string;settings:Settings;categories:string[];
 recommended:{undercover:number;white:number};round:number;order:string[];speaker:string;pending:{id:string}|null;mime:string;justice:string;tie:string[];
 clues:Clue[];eliminations:{id:string;round:number;camp:string;at:number}[];polls:{round:number;at:number;counts:Record<string,number>;reflected:boolean;ballot:number}[];
 voteCount:number;voterCount:number;ballot:number;deadline:number|null;clock:MatchClock;winner:string;reason:string;pair:string[]};
export type Data={room:Room;myId:string;hasVoted:boolean;secret:{word:string|null;special:string[];lover?:string;duelist?:string}};
export type Send=(event:string,data?:Record<string,unknown>)=>void;
export const camps:Record<string,string>={civil:'Civil',undercover:'Undercover',white:'Mr. White',infiltrators:'Infiltrés'};
export const accent='#C9A3FF';
export const stamp=(at:number)=>new Date(at).toTimeString().slice(0,8);
export const person=(r:Room,id:string)=>r.players.find(p=>p.id===id)?.name??'Agent parti';
const roles:Record<string,[string,string]>={justice:['Déesse de la Justice','Désignée publiquement, elle tranche les égalités même après son élimination.'],lovers:['Amoureux','Deux partenaires secrets : si l’un est éliminé, l’autre le suit. Dès 5 joueurs.'],mime:['Mr. Meme','À chaque tour, un joueur doit mimer. Jouez ensemble ou avec un appel vidéo.'],revenge:['Vengeuse','À son élimination, elle peut emporter un autre joueur. Dès 5 joueurs.'],duel:['Duellistes','Deux rivaux secrets : le premier éliminé perd 2 points, l’autre en gagne 2. Dès 5 joueurs.'],ghost:['Fantôme','Peut discuter et voter même après son élimination.'],boomerang:['Boomerang','Une fois, les votes qui le placent seul en tête sont renvoyés contre leurs auteurs.'],jester:['Fou de Joie','Gagne 4 points bonus s’il est le premier éliminé par vote.']};
export function Flash({children,delay=0,zoom=false}:{children:React.ReactNode;delay?:number;zoom?:boolean}){
 const {reduced}=useArcade();
 const t=useRef(new Animated.Value(reduced?1:0)).current;
 useEffect(()=>{
  if(reduced){t.setValue(1);return}
  const move=Animated.timing(t,{toValue:1,delay,duration:280,useNativeDriver:Platform.OS!=='web'});
  move.start();return ()=>move.stop();
 },[t,delay,reduced]);
 return <Animated.View style={{maxWidth:'100%',opacity:t,transform:[{translateY:t.interpolate({inputRange:[0,1],outputRange:[5,0]})},{scale:t.interpolate({inputRange:[0,1],outputRange:[zoom?.85:.98,1]})}]}}>{children}</Animated.View>
}
export function Button({title,on,disabled,color=accent,onState=false,icon,small=false}:{title:string;on:()=>void;disabled?:boolean;color?:string;onState?:boolean;icon?:React.ComponentProps<typeof Feather>['name'];small?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={on}
  style={({pressed})=>[s.button,{minHeight:small?37:43,opacity:disabled?.45:1,borderColor:color,backgroundColor:pressed||onState?color:'#201B36'}]}>
  {({pressed})=><>{icon&&<Feather name={icon} size={15} color={pressed||onState?A.bg:color}/>}<Text numberOfLines={1} style={{fontFamily:A.bold,fontSize:small?11:13,flexShrink:1,color:pressed||onState?A.bg:color}}>{title}</Text></>}
 </Pressable>
}
export function valid(r:Room){
 const {roles,undercover,white}=r.settings,n=r.players.length;
 return n>=3&&n<=20&&undercover+white>=1&&undercover+white<=n-2&&(n>=5||!roles.some(x=>['duel','lovers','revenge'].includes(x)));
}
export function Setup({r,disabled,send}:{r:Room;disabled:boolean;send:Send}){
 const o=r.settings,n=r.players.length,civil=n-o.undercover-o.white;
 const change=(patch:Partial<Settings>)=>send('settings',{...o,...patch});
 const limit=(key:'clueTime'|'talkTime'|'voteTime'|'whiteTime',label:string)=><View style={{gap:5}}>
  <Text style={a.label}>{label}</Text>
  <View style={s.wrap}>{[0,15,30,60,90,120,180].map(t=><Button small key={t} title={t?t+' s':'Libre'} onState={o[key]===t} disabled={disabled} on={()=>change({[key]:t})}/>)}</View>
 </View>;
 return <>
  <Text style={a.body}>Comparez les indices. Repérez les infiltrés avant qu’il ne reste qu’un Civil.</Text>
  <Text style={a.label}>Répartition · {n} agents</Text>
  <View style={s.wrap}>{r.players.map((p,i)=><View key={p.id} style={{borderRadius:8,borderWidth:2,padding:2,borderColor:i<civil?A.blue:i<n-o.white?A.pink:A.text}}><SkinAvatar size={24} skin={p.skin}/></View>)}</View>
  <Text style={a.body}>Aperçu des places · les rôles sont tirés au sort au lancement.</Text>
  <Text style={[a.label,{color:civil>=2?A.blue:A.red}]}>{civil} Civils · les places restantes</Text>
  {(['undercover','white'] as const).map(k=><View key={k} style={s.row}>
   <Text style={[a.label,{flex:1,color:k==='white'?A.text:A.pink}]}>{camps[k]} · {o[k]}</Text>
   <Button title="−" on={()=>change({[k]:o[k]-1})} disabled={disabled||o[k]<=0}/>
   <Button title="+" on={()=>change({[k]:o[k]+1})} disabled={disabled||o[k]>=(k==='white'?5:8)||civil<=2}/>
  </View>)}
  <Button title={'Répartition auto · '+r.recommended.undercover+' U / '+r.recommended.white+' W'} disabled={disabled} on={()=>change(r.recommended)}/>
  <Text style={a.label}>Catégorie de mots</Text>
  <View style={s.wrap}>{r.categories.map(c=><Button key={c} title={c} onState={c===o.category} disabled={disabled} on={()=>change({category:c})}/>)}</View>
  <Text style={a.eyebrow}>CHRONOS FACULTATIFS</Text>
  {limit('clueTime','Indice')}{limit('talkTime','Discussion')}{limit('voteTime','Vote et arbitrage')}{limit('whiteTime','Tentative de Mr. White')}
  <Text style={a.body}>À expiration, l’indice ou la tentative passe. La discussion ouvre le vote. Seuls les bulletins reçus comptent.</Text>
  <Text style={a.label}>Pouvoirs optionnels · {o.roles.length}</Text>
  {Object.entries(roles).map(([k,[title,body]])=><View key={k} style={{gap:6}}>
    <Button title={title} onState={o.roles.includes(k)} disabled={disabled} on={()=>change({roles:o.roles.includes(k)?o.roles.filter(x=>x!==k):[...o.roles,k]})}/>
    <Text style={a.body}>{body}</Text>
  </View>)}
 </>;
}
export function Rules(){
 return <>
  <Text style={a.body}>Les Civils partagent un mot, les Undercovers ont un mot voisin. Aucun ne connaît son camp. Mr. White n’a aucun mot. Il ne commence jamais.</Text>
  <Text style={a.body}>Décrivez votre mot sans le prononcer. Discutez puis votez en secret. En cas d’égalité, revotez entre les ex æquo ou laissez la Déesse trancher. Les éliminés révèlent leur camp. Mr. White peut gagner en retrouvant le mot des Civils avant sa vengeance éventuelle.</Text>
  <Text style={a.body}>Les Civils gagnent après avoir éliminé les infiltrés. Les infiltrés gagnent lorsqu’il reste au plus un Civil. Victoire · Civil +2, Undercover +10, Mr. White +6. Les pouvoirs peuvent se cumuler.</Text>
  {Object.values(roles).map(([t,b])=><View key={t}><Text style={a.label}>{t}</Text><Text style={a.body}>{b}</Text></View>)}
 </>;
}
export function Secret({data,close}:{data:Data;close:()=>void}){
 const {secret:q}=data;
 const {reduced}=useArcade();
 const t=useRef(new Animated.Value(0)).current;
 const [visible,set]=useState(false);
 const hide=()=>{t.stopAnimation();t.setValue(0);set(false);close()};
 useEffect(()=>{
  const sub=AppState.addEventListener('change',x=>{if(x!=='active')close()});
  return ()=>sub.remove();
 },[close]);
 const flip=()=>{
  if(visible)return hide();
  set(true);
  if(reduced)t.setValue(1);
  else Animated.timing(t,{toValue:1,duration:460,useNativeDriver:Platform.OS!=='web'}).start();
 };
 return <ArcadeDialog title="Mon dossier" open onClose={hide}>
  <Pressable accessibilityRole="button" accessibilityLabel={visible?'Masquer':'Retourner la carte'} onPress={flip}>
   <Animated.View style={{transform:[{perspective:900},{rotateY:t.interpolate({inputRange:[0,.49,.5,1],outputRange:['0deg','89deg','-89deg','0deg']})}]}}>
    <LinearGradient colors={visible&&!q.word?['#394A60','#13172A']:['#432F6D','#16142D']} style={s.card}>
     <View style={{position:'absolute',inset:8,borderColor:accent,borderWidth:1,borderRadius:10}}/>
     <Animated.View style={{opacity:t.interpolate({inputRange:[0,.49,.5,1],outputRange:[1,1,0,0]}),alignItems:'center',gap:15}}>
      <Text style={a.eyebrow}>ACCÈS CONFIDENTIEL</Text>
      <Feather name="lock" size={46} color={A.gold}/><Text style={a.label}>Retourner la carte</Text>
     </Animated.View>
     {visible&&<Animated.View style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',gap:10,padding:14,opacity:t.interpolate({inputRange:[0,.49,.5,1],outputRange:[0,0,1,1]})}]}>
      <Text style={a.eyebrow}>{q.word?'TON MOT':'AUCUN MOT'}</Text>
      <Text style={[a.heading,{color:A.gold,textAlign:'center'}]}>{q.word??'Mr. White'}</Text>
      <Text style={[a.body,{textAlign:'center'}]}>{q.word?'Ton camp reste inconnu.':'Écoute les autres et improvise.'}</Text>
      <Text style={a.label}>Toucher pour masquer</Text>
     </Animated.View>}
    </LinearGradient>
   </Animated.View>
  </Pressable>
  {visible&&q.special.map(k=><View key={k}><Text style={a.label}>{roles[k][0]} {k==='duel'?q.duelist:k==='lovers'?q.lover:''}</Text><Text style={a.body}>{roles[k][1]}</Text></View>)}
 </ArcadeDialog>
}
export function Compare({r,initial,mark,marks,close,myId}:{r:Room;initial:string;mark:(id:string,n:number)=>void;marks:Record<string,number>;close:()=>void;myId:string}){
 const [id,select]=useState(initial),[round,setRound]=useState(r.round);
 const [mode,tab]=useState(initial?'Agents':'Tours');
 const selected=r.players.find(p=>p.id===id);
 const clues=r.clues.filter(c=>mode==='Agents'?c.id===id:c.round===round);
 return <ArcadeDialog title="Enquête" open onClose={close}>
  <View style={s.wrap}>{['Tours','Agents','Votes'].map(m=><Button key={m} title={m} onState={m===mode} on={()=>{tab(m);if(!id)select(r.players[0].id)}}/>)}</View>
  {mode==='Agents'&&selected&&<>
   <View style={s.row}>
    <Button title="‹" on={()=>select(r.players[(r.players.indexOf(selected)+r.players.length-1)%r.players.length].id)}/>
    <View style={{flex:1}}><Text style={a.label}>{selected.name}</Text><Text style={a.body}>{selected.score} pts · {selected.camp?camps[selected.camp]:'En jeu'}</Text></View>
    <Button title="›" on={()=>select(r.players[(r.players.indexOf(selected)+1)%r.players.length].id)}/>
   </View>
   {id!==myId&&r.phase==='playing'&&<><Text style={a.body}>Mon avis privé · uniquement sur cet écran</Text>
    <View style={s.wrap}>{['Neutre','Suspect','Fiable'].map((t,i)=><Button small key={t} title={t} color={[accent,A.red,A.green][i]} onState={(marks[id]??0)===i} on={()=>mark(id,i)}/>)}</View></>}
   {selected.special.map(k=><Text key={k} style={a.label}>{roles[k][0]}</Text>)}
  </>}
  {mode==='Tours'&&<View style={[s.row,{justifyContent:'space-between'}]}>
   <Button title="‹" disabled={round<=1} on={()=>setRound(round-1)}/><Text style={a.label}>Tour {round} / {r.round}</Text>
   <Button title="›" disabled={round>=r.round} on={()=>setRound(round+1)}/>
  </View>}
  {mode!=='Votes'?<>
   {!clues.length&&<Text style={a.body}>Aucun indice pour le moment.</Text>}
   {clues.map(c=><Pressable key={c.id+c.round} onPress={()=>{select(c.id);tab('Agents')}} style={s.entry}>
    <Text style={a.label}>{person(r,c.id)} · T{c.round} · #{c.order}</Text>
    <Text selectable style={[a.body,{color:A.text}]}>{c.text}</Text><Text style={s.time}>{stamp(c.at)}</Text>
   </Pressable>)}
  </>:<>
   <Text style={a.label}>Éliminations</Text>
   {!r.eliminations.length&&<Text style={a.body}>Aucune élimination.</Text>}
   {r.eliminations.map(e=><Text key={e.id} style={a.body}>T{e.round} · {person(r,e.id)} · {camps[e.camp]} · {stamp(e.at)}</Text>)}
   {[...r.polls].reverse().map(p=><View key={p.ballot} style={s.entry}>
    <Text style={a.label}>Tour {p.round} · {stamp(p.at)} {p.reflected?'· Rebond':''}</Text>
    {r.players.map(q=><Text key={q.id} style={a.body}>{q.name} · {p.counts[q.id]??0} voix</Text>)}
   </View>)}
  </>}
 </ArcadeDialog>
}
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',gap:6},wrap:{flexDirection:'row',gap:5,flexWrap:'wrap'},
 button:{flexShrink:1,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:5,minWidth:39,borderRadius:8,borderWidth:1,borderBottomWidth:3,paddingHorizontal:9},
 card:{borderRadius:16,borderWidth:2,borderColor:accent,height:215,alignItems:'center',justifyContent:'center'},
 entry:{borderRadius:9,padding:12,backgroundColor:A.inset,gap:5,borderLeftWidth:3,borderColor:accent},
 time:{color:A.muted,fontFamily:A.mono,fontSize:11}
});

