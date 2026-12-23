import React,{useState} from 'react';
import {ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useLocalSearchParams} from 'expo-router';
import {useCodenames} from '../game/codenames';
import {arcadeStyles as a} from '../game/arcade';
import {ArcadeBackdrop} from '../components/ArcadeUI';
import {ArcadeDialog} from '../components/RoomParty';
import RoomControls from '../components/RoomControls';
import ArcadeEntry from '../components/ArcadeEntry';
import CodeLobby from '../components/CodeLobby';
import CodeMission from '../components/CodeMission';
import Text from '../components/Text';

export default function Codenames(){
 const {state,send,error,connected,busy,clearError}=useCodenames();
 const params=useLocalSearchParams<{code?:string}>();
 const [name,setName]=useState(''),[code,setCode]=useState(String(params.code||'').toUpperCase()),[join,setJoin]=useState(!!params.code);
 const [rules,setRules]=useState(false),[settings,show]=useState(false);
 const r=state?.room,locked=!connected||busy;
 return <SafeAreaView style={a.page}><ArcadeBackdrop/>
   <RoomControls onRules={()=>setRules(true)} onRestart={r?.phase==='finished'?()=>send('rematch'):undefined}
     onSettings={r?.phase==='waiting'&&r.hostId===state?.myId?()=>show(true):undefined} onSkin={skin=>send('skin',{skin})} gameId="codenames" match={r} error={error} phase={r?.phase} code={r?.code} players={r?.players}
     hostId={r?.hostId} myId={state?.myId} connected={connected} busy={busy} onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})}/>

   {!state?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={a.container}>
     <ArcadeEntry gameId="codenames" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin}
       connected={connected} busy={busy} onSubmit={()=>send(join?'join':'create',{name,code})}/>
   </ScrollView>:r?.phase==='waiting'?<CodeLobby settings={settings} show={show} error={error} state={state} send={send} locked={locked}/>:
     <CodeMission state={state} send={send} locked={locked} error={error} clearError={clearError}/>}
   {rules&&<ArcadeDialog open title="Codenames" onClose={()=>setRules(false)}>
     <Text style={a.label}>Classique · 4 à 12 joueurs</Text>
     <Text style={a.body}>Un espion par équipe connaît les identités. Il donne un seul mot et un nombre. Utilise le sens des mots, sans citer de carte visible. Le groupe arbitre les homonymes et les mots de même famille.</Text>
     <Text style={a.body}>Les agents proposent au moins un mot puis peuvent passer. La limite est le nombre annoncé plus un. Zéro et ∞ autorisent des essais illimités. Un civil ou un adversaire termine le tour. L’assassin fait perdre immédiatement. Trouvez tous vos agents en premier.</Text>
     <Text style={a.label}>Duo · 2 à 12 joueurs</Text>
     <Text style={a.body}>Deux côtés, deux clés de neuf agents et trois assassins. Retrouvez ensemble les 15 agents. Pour répondre, seule la clé de l’autre côté compte. Les bonnes réponses sont illimitées. Un civil marqué A ou B reste disponible pour l’autre côté.</Text>
     <Text style={a.body}>En passant, dépensez une affaire classée en priorité. Une erreur coûte un jeton témoin ou deux affaires classées. En mort subite, vous jouez sans indice, sans minuterie et sans droit à l’erreur.</Text>
     <Text style={a.label}>Temps de jeu</Text>
     <Text style={a.body}>Le journal mesure la partie entière. L’horloge du plateau indique le temps de la phase. Une limite atteinte termine le tour. Le bonus d’un indice invalide utilise la durée de l’indice.</Text>
   </ArcadeDialog>}
 </SafeAreaView>;
}
