import SkinAvatar from './SkinAvatar';
import SkinPicker from './SkinPicker';
import {Skin} from '../game/skins';
import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { ARCADE as A, ArcadeGameId, arcadeStyles as a, arcadeGame } from '../game/arcade';
import { ArcadeButton, ArcadeEntrance, ArcadePanel, useArcade, useArcadeWidth } from './ArcadeUI';
import PixelArt, { PixelTitle } from './PixelArt';
import Text from './Text';
type Player={skin?:Skin;id:string;name?:string;username?:string;connected:boolean;ready:boolean;detail?:string};
export default function ArcadeLobby({dock=false,gameId,players,hostId,myId,connected,busy,minPlayers,canStart=true,reason,settingsKey='',onReady,onStart,onSkin,children}:{dock?:boolean;gameId:ArcadeGameId;code:string;players:Player[];hostId:string;myId?:string|null;connected:boolean;busy?:boolean;minPlayers?:number;canStart?:boolean;reason?:string;settingsKey?:string;onSkin:(skin:Skin)=>void;onReady:()=>void;onStart:()=>void;children?:React.ReactNode}){
 const game=arcadeGame(gameId),wide=useArcadeWidth()>=850,{beep}=useArcade(),me=players.find(p=>p.id===myId),host=hostId===myId;const [arrival,setArrival]=useState(''),[count,setCount]=useState<number|null>(null);const previous=useRef(players),signature=players.map(p=>`${p.id}:${p.ready}:${p.connected}`).join('|')+settingsKey,launchSignature=useRef(''),start=useRef(onStart);start.current=onStart;
 const ready=connected&&!busy&&players.length>=(minPlayers??game.min)&&players.every(p=>p.ready&&p.connected)&&canStart;
 useEffect(()=>{const old=previous.current;const added=players.filter(p=>!old.some(q=>q.id===p.id)),removed=old.filter(p=>!players.some(q=>q.id===p.id));if(added.length)setArrival(added.map(p=>p.name||p.username).join(', ')+' rejoint la borne.');else if(removed.length)setArrival(removed.map(p=>p.name||p.username).join(', ')+' quitte le salon.');previous.current=players},[players]);
 useEffect(()=>{if(!arrival)return;const t=setTimeout(()=>setArrival(''),4500);return()=>clearTimeout(t)},[arrival]);
 useEffect(()=>{if(count===null)return;if(!ready||!host||launchSignature.current!==signature){setCount(null);return}const t=setTimeout(()=>{if(count===1){setCount(null);start.current()}else setCount(count-1)},1000);return()=>clearTimeout(t)},[count,ready,host,signature]);
 const readyButton=<ArcadeButton compact={dock&&!wide} label={me?.ready?'✓ PRÊT · ANNULER':'JE SUIS PRÊT'} secondary={!!me?.ready} color={game.accent} disabled={!connected||busy||count!==null} onPress={()=>{beep('ready');onReady()}}/>;
 const startButton=<ArcadeButton compact={dock&&!wide} label={count===null?'LANCER LA PARTIE':`LANCEMENT DANS ${count}…`} color={game.accent} disabled={!ready||count!==null} onPress={()=>{launchSignature.current=signature;beep('launch');setCount(3)}}/>;
 const cancelButton=<ArcadeButton compact={dock&&!wide} label="ANNULER LE LANCEMENT" secondary onPress={()=>setCount(null)}/>;
 if(dock&&!wide)return <View style={{flex:1}}>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:12,padding:12}}>
   <View style={[a.row,{gap:6}]}>{players.map(p=><View key={p.id} style={[a.row,{gap:5,padding:5,borderRadius:6,backgroundColor:A.panel}]}>
    <SkinAvatar size={21} skin={p.skin}/><Text style={[a.label,{fontSize:12,color:!p.connected?A.red:p.ready?A.green:A.text}]}>{p.name}{p.ready?' ✓':''}</Text>
   </View>)}</View>
   <ArcadePanel title="CONFIGURATION">{children}</ArcadePanel>
   <SkinPicker value={me?.skin} onChange={onSkin} disabled={!connected||busy||count!==null}/>
  </ScrollView>
  <View style={{backgroundColor:A.panel,padding:8,borderTopWidth:2,borderColor:game.accent,gap:5}}>
   <Text style={[a.label,{fontSize:12}]}>{players.filter(p=>p.ready&&p.connected).length}/{players.length} prêts · {!canStart?reason:!host?'L’hôte lance la partie.':count!==null?'Lancement dans '+count+'…':'Tout le monde doit confirmer.'}</Text>
   <View style={{flexDirection:'row',gap:6}}>{count===null?<><View style={{flex:1}}>{readyButton}</View>{host&&<View style={{flex:1}}>{startButton}</View>}</>:<View style={{flex:1}}>{cancelButton}</View>}</View>
  </View>
 </View>;
 const main=<View style={{gap:20}}><View style={[s.banner,{borderColor:game.accent}]}><View style={{flex:1,gap:12,minWidth:180}}><Text style={[a.eyebrow,{color:game.accent}]}>MULTIJOUEUR / SALON PRIVÉ</Text><PixelTitle text={game.marquee} color={game.accent} height={28}/><Text style={a.body}>Rassemblez votre équipe devant la borne.</Text></View><View style={{width:110,height:80,borderWidth:3,borderColor:'#080A17'}}><PixelArt game={gameId} accent={game.accent}/></View></View>
 <View style={{flexDirection:wide?'row':'column',gap:20,alignItems:'flex-start'}}><View style={{flex:wide?1.5:undefined,width:wide?undefined:'100%',gap:18}}>
 <View style={[a.row,{justifyContent:'space-between'}]}><Text style={a.eyebrow}>PLAYER SELECT</Text><Text style={a.body}>{players.length}/{game.max} · {players.filter(p=>p.ready&&p.connected).length} prêts</Text></View>{!!arrival&&<ArcadeEntrance key={arrival}><Text accessibilityLiveRegion="polite" style={s.arrival}> {arrival}</Text></ArcadeEntrance>}
 <View style={s.slots}>
   {players.map((player, index) => (
     <View key={player.id} style={{width:wide?'48%':'100%'}}>
       <ArcadeEntrance>
         <View style={[s.slot,{borderColor:player.ready&&player.connected?game.accent:A.line}]}>
           <SkinAvatar skin={player.skin}/>
           <View style={{flex:1,gap:4}}>
             <Text numberOfLines={1} style={a.label}>{player.name||player.username}{player.id===myId?' · vous':''}</Text>
             <Text style={[a.body,{fontSize:10,lineHeight:16}]}>
               {player.id===hostId?'★ HÔTE · ':''}{player.detail||('JOUEUR '+String(index+1).padStart(2,'0'))}
             </Text>
             <Text style={{fontFamily:A.mono,fontSize:10,color:!player.connected?A.red:player.ready?A.green:A.gold}}>
               {!player.connected?'HORS LIGNE':player.ready?'✓ READY':'… PRÉPARATION'}
             </Text>
           </View>
         </View>
       </ArcadeEntrance>
     </View>
   ))}
 </View></View>
 <View style={{flex:wide?1:undefined,width:wide?undefined:'100%',gap:18}}><ArcadePanel title="CONFIGURATION DE LA PARTIE">{children||<Text style={a.body}>Règles du jeu de base. Les rôles et les cartes seront distribués au lancement.</Text>}</ArcadePanel><ArcadePanel title="VOTRE PERSONNAGE"><SkinPicker value={me?.skin} onChange={onSkin} disabled={!connected||busy||count!==null}/></ArcadePanel><ArcadePanel title="PRÊTS À JOUER ?">{readyButton}{host?<>{startButton}{count!==null&&{cancelButton}}</>:<Text style={a.body}>L’hôte lance la partie quand tout le monde est prêt.</Text>}{!ready&&<Text style={[a.body,{fontSize:12}]}>{!connected?'Reconnexion au serveur…':players.some(p=>!p.connected)?'Un ami est déconnecté. L’hôte peut gérer sa place via « Joueurs ».':players.length<(minPlayers??game.min)?`Invitez au moins ${(minPlayers??game.min)-players.length} autre(s) joueur(s).`:!canStart?reason||'Vérifiez la configuration.':'Chaque joueur doit confirmer sa préparation.'}</Text>}<Text style={[a.body,{fontSize:11}]}>Le lancement est annulé si la composition ou les réglages changent.</Text></ArcadePanel></View></View></View>;
 return dock?<ScrollView contentContainerStyle={a.container}>{main}</ScrollView>:main;
}
const s=StyleSheet.create({banner:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:20,padding:20,borderWidth:2,borderBottomWidth:5,backgroundColor:'#1E182F'},slots:{flexDirection:'row',flexWrap:'wrap',gap:10},slot:{flexDirection:'row',alignItems:'center',gap:12,padding:10,minHeight:64,borderWidth:2,backgroundColor:'#151323'},arrival:{fontFamily:A.mono,fontSize:12,lineHeight:20,color:A.green,padding:12,backgroundColor:'#153333'}});
