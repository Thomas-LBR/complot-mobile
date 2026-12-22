import {JournalButton,Timeline} from './MatchJournal';
import {Feedback} from './Feedback';
import { ArcadeDialog, NextGame } from './RoomParty';
import { ArcadeButton } from './ArcadeUI';
import { ARCADE as A, arcadeStyles as a, ArcadeGameId } from '../game/arcade';
import { endMatch } from '../game/groupSession';
import SkinAvatar from './SkinAvatar';
import {Skin} from '../game/skins';
import React,{useEffect,useState} from 'react';
import {Pressable,StyleSheet,useWindowDimensions,View} from 'react-native';
import {router} from 'expo-router';
import Text from './Text';
import {Sheet} from './BangSheet';
import {sansBold} from '../game/theme';
type Player={skin?:Skin;id:string;name?:string;username?:string;connected:boolean};
export function EndMatchButton({gameId,code,connected}:{gameId:ArcadeGameId;code:string;connected:boolean}) {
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
   <Pressable accessibilityRole="button" accessibilityLabel="Arrêter la partie" onPress={()=>setConfirm(true)}
     style={({pressed})=>[s.button,{alignSelf:'center',paddingHorizontal:10,backgroundColor:'#60253E',borderColor:A.red},pressed&&{transform:[{translateY:2}]}]}>
     <Text style={s.buttonText}>Arrêter</Text>
   </Pressable>
   {confirm&&<ArcadeDialog title="Arrêter la partie ?" open onClose={cancel}>
     <Text style={[a.body,{color:A.text}]}>Tout le groupe retourne au salon {code} avec les mêmes pseudos et skins. La partie en cours sera perdue.</Text>
     {(!connected||!!error)&&<Text accessibilityRole="alert" style={a.error}>{connected?error:'Reconnexion en cours…'}</Text>}
     <ArcadeButton color={A.red} label={sending?'RETOUR EN COURS…':'ARRÊTER ET RETOURNER AU SALON'} disabled={sending||!connected} onPress={stop}/>
     <ArcadeButton secondary label="CONTINUER LA PARTIE" disabled={sending} onPress={cancel}/>
   </ArcadeDialog>}
 </>;
}

export default function RoomControls({gameId,phase,match,error,code,players=[],hostId,myId,connected,busy,onLeave,onRemove,onRestart,continues=false}:{gameId?:ArcadeGameId;phase?:string;match?:Timeline;error?:string|null;code?:string;players?:Player[];hostId?:string;myId?:string|null;connected:boolean;busy?:boolean;onLeave:()=>void;onRemove:(id:string)=>void;onRestart?:()=>void;continues?:boolean}){
 const [open,setOpen]=useState(false),[remove,setRemove]=useState<string|null>(null),[leave,setLeave]=useState(false),[leaving,setLeaving]=useState(false);
 useEffect(()=>{if(!code){setOpen(false);setRemove(null);if(leaving){setLeaving(false);router.replace('/')}}},[code,leaving]);
 const target=players.find(p=>p.id===remove),host=hostId===myId;
 const canStop=!!myId&&host&&(phase==='playing'||phase==='drafting');
 const {width}=useWindowDimensions();
 const playing=!!match?.clock&&phase!=='waiting';
 const compact=width<560&&playing;
 const button=(label:string,action:()=>void,disabled=false,danger=false)=><Pressable accessibilityRole="button" disabled={disabled} onPress={action} style={({pressed})=>[s.button,compact&&{paddingHorizontal:7},danger&&{backgroundColor:'#65303F'},disabled&&{opacity:.4},pressed&&{transform:[{translateY:2}]}]}><Text style={s.buttonText}>{label}</Text></Pressable>;
 return <><Feedback message={error||(!connected&&code?'Reconnexion en cours…':null)} persistent={!connected}/>
 <View style={[s.bar,compact&&{gap:5,paddingHorizontal:6}]}>
   {button(compact&&width<400?'Accueil':'⌂ Accueil',()=>code?setLeave(true):router.replace('/'))}
   {code&&button(compact&&width<400?'Joueurs':'Joueurs · '+players.length,()=>setOpen(true))}
   {canStop&&gameId&&code&&<EndMatchButton key={code} gameId={gameId} code={code} connected={connected}/>}
   {playing&&<JournalButton data={match} small={compact}/>}
   {code&&(!compact||width>=465)&&<SkinAvatar skin={players.find(p=>p.id===myId)?.skin} size={32}/>}
   {code&&(!compact||width>=370||!canStop)&&<Text style={[s.code,compact&&{letterSpacing:1}]}>{code}</Text>}
 </View>
 {gameId&&code&&onRestart&&<NextGame gameId={gameId} code={code} players={players.length} host={host} disabled={!connected||!!busy} onReplay={onRestart}/>}
 <Sheet visible={open} onClose={()=>{setOpen(false);setRemove(null)}} title={'Joueurs · '+code} subtitle="L’hôte peut retirer un joueur connecté ou déconnecté, même pendant une pause."><View style={{gap:14}}>{target?<><Text style={s.body}>Retirer {target.name||target.username} ? {continues?'Ce retrait compte comme un abandon.':'Si une manche est en cours, elle sera interrompue ; vous pourrez rejouer dans cette salle.'}</Text>{button('Confirmer le retrait',()=>{onRemove(target.id);setRemove(null)},!connected||busy,true)}{button('Annuler',()=>setRemove(null))}</>:players.map(p=><View key={p.id} style={s.player}><SkinAvatar skin={p.skin}/><View style={{flex:1}}><Text style={s.name}>{p.name||p.username}{p.id===myId?' · vous':''}</Text><Text style={s.body}>{p.connected?'En ligne':'Déconnecté'}{p.id===hostId?' · hôte':''}</Text></View>{host&&p.id!==myId&&button('Retirer',()=>setRemove(p.id),!connected||busy,true)}</View>)}</View></Sheet>
 <Sheet visible={leave} onClose={()=>setLeave(false)} title="Revenir à l’accueil ?" subtitle={code?'Vous quitterez votre salle. En cours de jeu, cela compte comme un abandon ou interrompt la manche selon le jeu.':undefined}><View style={{gap:12}}>{button('Quitter la salle',()=>{setLeaving(true);setLeave(false);onLeave()},!connected||busy,true)}{button('Rester dans la salle',()=>setLeave(false))}</View></Sheet></>;
}
const s=StyleSheet.create({bar:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8,padding:10,backgroundColor:'#16162D',borderBottomWidth:2,borderColor:'#5F50A0'},button:{minHeight:42,paddingHorizontal:14,paddingVertical:10,backgroundColor:'#353052',borderWidth:1,borderColor:'#8B7DB1',borderRadius:5,justifyContent:'center'},buttonText:{fontFamily:sansBold,fontSize:12,color:'#FFF5DE'},code:{fontFamily:sansBold,fontSize:13,letterSpacing:3,color:'#F7D477',marginLeft:'auto'},body:{fontSize:15,lineHeight:23,color:'#493F35'},name:{fontFamily:sansBold,fontSize:16,color:'#493022'},player:{flexDirection:'row',alignItems:'center',gap:10,paddingBottom:12,borderBottomWidth:1,borderColor:'#D6CAB4'}});
