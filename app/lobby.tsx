import React,{useState} from 'react';
import {ScrollView,View} from 'react-native';
import {Redirect} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import Text from '../components/Text';
import RoomControls from '../components/RoomControls';
import ArcadeLobby from '../components/ArcadeLobby';
import {ArcadeBackdrop,ArcadeButton} from '../components/ArcadeUI';
import RulesSheet from '../components/RulesSheet';
import {arcadeStyles as a} from '../game/arcade';
import {useEngine} from '../game/EngineContext';
export default function Lobby(){const e=useEngine(),[rules,setRules]=useState(false),r=e.room;if(!r)return <Redirect href="/"/>;if(r.phase!=='waiting')return <Redirect href="/game"/>;const host=r.host===e.myId;
return <SafeAreaView style={a.page}><ArcadeBackdrop/><RoomControls code={r.code} players={r.players} hostId={r.host} myId={e.myId} connected={e.connected} busy={e.busy} onLeave={e.leave} onRemove={e.removeDisconnected} continues/><ScrollView contentContainerStyle={a.container}><View style={[a.row,{justifyContent:'flex-end'}]}><ArcadeButton label="RÈGLES & RÔLES" secondary onPress={()=>setRules(true)}/></View>{!!e.error&&<Text style={a.error}>{e.error}</Text>}<ArcadeLobby onSkin={e.setSkin} gameId="complot" code={r.code} players={r.players} hostId={r.host} myId={e.myId} connected={e.connected} busy={e.busy} settingsKey={r.variant} onReady={e.setReady} onStart={e.startGame}><Text style={a.label}>Votre intrigue</Text>{(['Ambassadeur','Inquisiteur'] as const).map(v=><View key={v} style={{gap:8}}><ArcadeButton label={v==='Ambassadeur'?'Classique':'Inquisiteur'} secondary={r.variant!==v} disabled={!host||!e.connected||e.busy} onPress={()=>e.setVariant(v)}/><Text style={a.body}>{v==='Ambassadeur'?'L’Ambassadeur permet d’échanger des cartes.':'L’Inquisiteur permet d’inspecter une carte adverse ou d’échanger.'}</Text></View>)}<Text style={a.body}>{r.players.length===2?'Duel : une influence au hasard et une choisie. Le premier joueur commence avec une pièce.':'Deux influences et deux pièces. Le paquet passe à vingt cartes pour sept ou huit joueurs.'}</Text><Text style={a.body}>Un changement de variante réinitialise les confirmations.</Text></ArcadeLobby></ScrollView><RulesSheet visible={rules} onClose={()=>setRules(false)} variant={r.variant}/></SafeAreaView>}
