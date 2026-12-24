import {JournalButton,Timeline} from './MatchJournal';
import {Feedback} from './Feedback';
import { ArcadeDialog, InviteRoom } from './RoomParty';
import { ArcadeButton,useArcade } from './ArcadeUI';
import { ARCADE as A, arcadeStyles as a, ArcadeGameId, arcadeGame } from '../game/arcade';
import { endMatch, switchGroup } from '../game/groupSession';
import SkinAvatar from './SkinAvatar';
import {Skin} from '../game/skins';
import React,{useEffect,useState} from 'react';
import {Platform,Pressable,StyleSheet,useWindowDimensions,View} from 'react-native';
import {router} from 'expo-router';
import Text from './Text';
import {Feather} from '@expo/vector-icons';
import SkinPicker from './SkinPicker';
import {sansBold} from '../game/theme';
type Player={skin?:Skin;id:string;name?:string;username?:string;connected:boolean};
export function EndMatchButton({gameId,code,connected,compact=false}:{compact?:boolean;gameId:ArcadeGameId;code:string;connected:boolean}) {
 const [confirm,setConfirm]=useState(false),[sending,setSending]=useState(false),[error,setError]=useState('');
 const cancel=()=>{if(!sending){setConfirm(false);setError('');}};
 async function stop(){
   if(sending||!connected)return;
   setSending(true);
   setError('');
   try {
     await endMatch(gameId,code);
     setConfirm(false);
   } catch(e) {
     setError(e instanceof Error && e.message!=='operation has timed out' ? e.message : 'Le serveur ne répond pas. Réessaie.');
   } finally {setSending(false);}
 }
 return <>
   <Tool icon="stop-circle" title="Arrêter la partie" label={compact?undefined:'Arrêter'} danger action={()=>setConfirm(true)}/>
   {confirm&&<ArcadeDialog title="Arrêter la partie ?" open onClose={cancel}>
     <Text style={[a.body,{color:A.text}]}>Tout le groupe retourne au salon {code} avec les mêmes pseudos et skins. La partie en cours sera perdue.</Text>
     {(!connected||!!error)&&<Text accessibilityRole="alert" style={a.error}>{connected?error:'Reconnexion en cours…'}</Text>}
     <ArcadeButton color={A.red} label={sending?'RETOUR EN COURS…':'ARRÊTER ET RETOURNER AU SALON'} disabled={sending||!connected} onPress={stop}/>
     <ArcadeButton secondary label="CONTINUER LA PARTIE" disabled={sending} onPress={cancel}/>
   </ArcadeDialog>}
 </>;
}


type ToolProps={icon:React.ComponentProps<typeof Feather>['name']; title:string;label?:string;
 action:()=>void; disabled?:boolean; danger?:boolean; primary?:boolean};
function Tool({icon,title,label,action,disabled,danger,primary}:ToolProps){
 const tint=danger?A.red:primary?A.green:A.text;
 return <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityHint={title}
   ref={node=>{if(Platform.OS==='web'&&node)(node as unknown as HTMLElement).title=title}}
   disabled={disabled} onPress={action} style={({pressed})=>[s.button,danger&&{backgroundColor:'#432136',borderColor:'#A84F70'},
   primary&&{backgroundColor:'#193C3B',borderColor:'#398E80'},pressed&&{backgroundColor:'#514472'},disabled&&{opacity:.5}]}>
   <Feather name={icon} size={17} color={tint}/>
   {!!label&&<Text numberOfLines={1} style={[s.buttonText,{color:tint}]}>{label}</Text>}
 </Pressable>;
}
type Props={
 gameId?:ArcadeGameId;phase?:string;match?:Timeline;error?:string|null;code?:string;players?:Player[];
 hostId?:string;myId?:string|null;connected:boolean;busy?:boolean;onLeave:()=>void;onRemove:(id:string)=>void;
 onRestart?:()=>void;continues?:boolean;onRules?:()=>void;onScores?:()=>void;onSettings?:()=>void;
 onSkin?:(skin:Skin)=>void;caption?:string;compactMembers?:boolean;
};
type Panel='menu'|'players'|'invite'|'leave'|null;

export default function RoomControls({gameId,phase,match,error,code,players=[],hostId,myId,connected,busy,
 onLeave,onRemove,onRestart,continues=false,onRules,onScores,onSettings,onSkin,caption,compactMembers}:Props){
 const [panel,setPanel]=useState<Panel>(null),[remove,setRemove]=useState<string|null>(null);
 const [moving,setMoving]=useState(false),[issue,setIssue]=useState('');
 const [leaving,setLeaving]=useState(false);
 const {width}=useWindowDimensions();
 const {sound,toggleSound}=useArcade();
 const wide=width>=860, labels=width>=1120, medium=width>=570;
 const close=()=>{setPanel(null);setRemove(null)};
 useEffect(()=>{setPanel(null);setRemove(null);setIssue('')},[phase,code]);
 useEffect(()=>{if(!code&&leaving){setLeaving(false);router.replace('/')}},[code,leaving]);
 const target=players.find(p=>p.id===remove),host=!!myId&&hostId===myId;
 const live=phase==='playing'||phase==='drafting';
 const waiting=!!code&&(!phase||phase==='waiting');
 const canBack=!!gameId&&host&&!!code&&(waiting||phase==='finished');
 const game=gameId&&arcadeGame(gameId),accent=game?.accent??A.green;
 const home=()=>code?setPanel('leave'):router.replace('/');
 const disabled=!connected||busy||moving;
 async function back(){
   if(!canBack||!code||!gameId||disabled)return;
   setMoving(true);setIssue('');
   try{await switchGroup(gameId,code,'salon')}
   catch(err){setIssue(err instanceof Error?err.message:'Retour impossible.')}
   finally{setMoving(false)}
 }
 const title=game?.title??'Salon';
 const showRules=onRules&&(medium||!code);
 const showPlayers=code&&medium&&!compactMembers;
 const finalButtons=!!onRestart&&host&&canBack;
 const showScores=onScores&&(!finalButtons||width>=400);
 const audio=Platform.OS==='web';
 const menuItem=(title:string,icon:ToolProps['icon'],action:()=>void,off=false)=>
   <Tool title={title} label={title} icon={icon} disabled={off} action={()=>{close();action()}}/>;
 return <>
  <Feedback message={issue||error||(!connected&&code?'Reconnexion en cours…':null)} persistent={!connected}/>
  <View testID="room-header" style={[s.bar,{borderBottomColor:accent}]}>
   {(wide||!code)&&<Tool icon="home" title="Accueil" label={labels?'Accueil':undefined} action={home}/>}
   <View style={{flex:1,minWidth:0,gap:1}}>
    <Text numberOfLines={1} style={{color:accent,fontFamily:A.bold,fontSize:wide?16:13}}>{title}</Text>
    {(!!code||!!caption)&&<Text numberOfLines={1} selectable accessibilityLabel={'Code du salon '+code} style={s.code}>{code}{caption?' · '+caption:''}</Text>}
   </View>
   {waiting&&<Tool icon="user-plus" title="Inviter · lien et QR code" label={width>=385?'Inviter':undefined} action={()=>setPanel('invite')} primary/>}
   {canBack&&<Tool icon="corner-up-left" title="RETOUR AU SALON" label={labels||(!medium&&!finalButtons)?'Salon':undefined} disabled={disabled} action={back}/>}
   {showPlayers&&<Tool icon="users" title="Joueurs" label={labels?String(players.length):undefined} action={()=>setPanel('players')}/>}
   {showRules&&<Tool icon="book-open" title="Règles" label={labels?'Règles':undefined} action={onRules}/>}
   {audio&&wide&&<Tool icon={sound?'volume-2':'volume-x'} title={sound?'Couper le son':'Activer le son'} action={toggleSound}/>}
   {onSettings&&<Tool icon="sliders" title="Régler les durées" label={labels?'Durées':undefined} action={onSettings}/>}
   {showScores&&<Tool icon="bar-chart-2" title="Scores" label={width>=720?'Scores':undefined} action={onScores}/>}
   {!!match?.clock&&<JournalButton data={match} small={!wide}/>}
   {live&&host&&gameId&&code&&<EndMatchButton gameId={gameId} code={code} connected={connected} compact={!wide}/>}
   {onRestart&&host&&<Tool icon="rotate-ccw" title="REJOUER" label={width>=350?'Rejouer':undefined} primary disabled={disabled} action={onRestart}/>}
   {code&&<Tool icon="menu" title="Menu du salon" label={labels?'Menu':undefined} action={()=>setPanel('menu')}/>}
  </View>
  {compactMembers&&code&&<Pressable accessibilityRole="button" accessibilityLabel="Joueurs" onPress={()=>setPanel('players')}
    style={{flexDirection:'row',minHeight:45,alignItems:'center',paddingHorizontal:10,gap:5}}>
    <Text style={{fontFamily:A.mono,fontSize:12,color:A.blue,flex:1}}>CATALOGUE</Text>
    {[...players].sort((a,b)=>Number(b.id===hostId)-Number(a.id===hostId)).slice(0,5).map(p=>
     <View key={p.id}><SkinAvatar size={24} skin={p.skin}/>
      {p.id===hostId&&<Text style={{position:'absolute',top:-11,left:5,fontSize:13,color:A.gold}}>♛</Text>}
      <View style={{position:'absolute',bottom:-1,right:-2,borderWidth:1,borderColor:A.bg,width:9,height:9,borderRadius:6,backgroundColor:p.connected?A.green:A.red}}/>
     </View>)}
    <Text style={[s.buttonText,{color:A.text}]}>{players.length>5?'+'+(players.length-5):players.length}</Text>
    <Feather name="users" size={16} color={A.text}/>
   </Pressable>}
  {panel==='menu'&&code&&<ArcadeDialog title={'Salon '+code} open onClose={close}>
   {onSkin&&waiting&&<SkinPicker value={players.find(p=>p.id===myId)?.skin} disabled={disabled} onChange={onSkin}/>}
   {!compactMembers&&!showPlayers&&menuItem('Joueurs','users',()=>setPanel('players'))}
   {onRules&&!showRules&&menuItem('Règles','book-open',onRules)}
   {onScores&&!showScores&&menuItem('Scores','bar-chart-2',onScores)}
   {!wide&&audio&&menuItem(sound?'Couper le son':'Activer le son',sound?'volume-2':'volume-x',toggleSound)}
   {live&&host&&<Text style={a.body}>Pour ramener tout le groupe au salon, utilise le bouton rouge d’arrêt dans la barre.</Text>}
   <Tool icon="log-out" title="Quitter et revenir à l’accueil" label="Quitter et revenir à l’accueil" danger action={home}/>
  </ArcadeDialog>}
  {panel==='invite'&&waiting&&code&&<InviteRoom gameId={gameId} code={code} onClose={close}/>}
  {panel==='players'&&<ArcadeDialog title={'Joueurs · '+code} open onClose={close}>
    {target?<><Text style={a.body}>Retirer {target.name||target.username} ? {live?(continues?'Ce retrait compte comme un abandon.':'La partie en cours sera interrompue.'):'Ce joueur quittera le salon.'}</Text>
      {host&&<ArcadeButton label="Confirmer le retrait" color={A.red} disabled={disabled} onPress={()=>{onRemove(target.id);close()}}/>}
      <ArcadeButton label="Annuler" secondary onPress={()=>setRemove(null)}/></>:players.map(p=>
      <View key={p.id} style={s.player}><SkinAvatar skin={p.skin}/><View style={{flex:1}}>
       <Text style={a.label}>{p.name||p.username}{p.id===myId?' · toi':''}</Text>
       <Text style={a.body}>{p.connected?'En ligne':'Absent'}{p.id===hostId?' · hôte':''}</Text>
      </View>{host&&p.id!==myId&&<Tool title={'Retirer '+(p.name||p.username)} label="Retirer" icon="user-minus" danger action={()=>setRemove(p.id)} disabled={disabled}/>}</View>)}
  </ArcadeDialog>}
  {panel==='leave'&&<ArcadeDialog title="Quitter le salon ?" open onClose={close}>
   <Text style={a.body}>{live?(continues?'Tu abandonneras cette partie.':'Ton départ interrompra la partie pour le groupe.'):'Tu quitteras le groupe et reviendras à l’accueil.'}</Text>
   <ArcadeButton label="Rester dans le salon" secondary onPress={close}/>
   <ArcadeButton label="Quitter le salon" color={A.red} disabled={disabled} onPress={()=>{close();setLeaving(true);onLeave()}}/>
  </ArcadeDialog>}
 </>;
}
const s=StyleSheet.create({
 bar:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:7,paddingVertical:4,backgroundColor:A.panel,borderBottomWidth:2},
 button:{minWidth:44,minHeight:44,paddingHorizontal:9,flexDirection:'row',gap:6,alignItems:'center',justifyContent:'center',borderRadius:6,borderColor:'#504378',borderWidth:1,backgroundColor:'#292345'},
 buttonText:{fontFamily:sansBold,fontSize:12},
 code:{fontFamily:A.mono,fontSize:12,color:A.gold,letterSpacing:1},
 player:{flexDirection:'row',alignItems:'center',gap:9,paddingBottom:8,borderBottomWidth:1,borderColor:A.line},
});