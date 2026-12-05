import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArcadeBackdrop, ArcadeButton, ArcadePanel } from '../components/ArcadeUI';
import ArcadeEntry from '../components/ArcadeEntry';
import ArcadeLobby from '../components/ArcadeLobby';
import RoomControls from '../components/RoomControls';
import SkinAvatar from '../components/SkinAvatar';
import Text from '../components/Text';
import { arcadeStyles as a } from '../game/arcade';
import { useSecretRoom } from '../game/undercover';

const accent = '#FFAA84';
const rules = 'Une personne tirée au sort lit une question en secret et désigne quelqu’un. La personne désignée peut confirmer son shot pour lire la question. Si tous les joueurs sauf le lecteur confirment, la carte se retourne pour toute la table. Eau ou soft bienvenus, et chacun peut passer.';

export default function Shot() {
  const game = useSecretRoom('shot');
  const params = useLocalSearchParams<{code?:string}>();
  const [name,setName] = useState('');
  const [code,setCode] = useState(params.code || '');
  const [join,setJoin] = useState(!!params.code);
  const [showRules,setShowRules] = useState(false);
  const state = game.state, r = state?.room, myId = state?.myId;
  const host = r?.hostId === myId;
  const playerName = (id:string) => r?.players?.find((p:{id:string})=>p.id===id)?.name || 'Joueur';
  const disabled = !game.connected || game.busy;
  const action = (label:string,event:string,data:Record<string,unknown>={},secondary=false) =>
    <ArcadeButton label={label} color={accent} secondary={secondary} disabled={disabled} onPress={()=>game.send(event,data)}/>;

  return <SafeAreaView style={a.page}><ArcadeBackdrop/>
    <RoomControls code={r?.code} players={r?.players} hostId={r?.hostId} myId={myId} connected={game.connected} busy={game.busy}
      onLeave={()=>game.send('leave')} onRemove={id=>game.send('remove',{id})} onRestart={r?.phase==='finished'?()=>game.send('rematch'):undefined}/>
    <ScrollView contentContainerStyle={a.container} keyboardShouldPersistTaps="handled">
      <View style={[a.row,{justifyContent:'space-between'}]}><Text style={a.heading}>À qui le shot ?</Text>
        <ArcadeButton label={showRules?'FERMER LES RÈGLES':'RÈGLES'} secondary compact onPress={()=>setShowRules(!showRules)}/></View>
      {showRules&&<ArcadePanel><Text style={a.body}>{rules}</Text></ArcadePanel>}
      {!!game.error&&<Text accessibilityLiveRegion="polite" style={a.error}>{game.error}</Text>}
      {!r?<ArcadeEntry gameId="shot" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin} connected={game.connected} busy={game.busy}
        onSubmit={()=>game.send(join?'join':'create',{name,code})}/>:
      r.phase==='waiting'?<ArcadeLobby gameId="shot" code={r.code} players={r.players} myId={myId} hostId={r.hostId} connected={game.connected} busy={game.busy}
        onReady={()=>game.send('ready')} onStart={()=>game.send('start')} onSkin={skin=>game.send('skin',{skin})}><Text style={a.body}>{rules}</Text></ArcadeLobby>:
      r.phase==='finished'?<ArcadePanel title="FIN DE PARTIE">{host?action('RETOUR AU SALON','rematch'):<Text style={a.body}>L’hôte peut rouvrir le salon.</Text>}</ArcadePanel>:
      <View style={{gap:16}}>
        <ArcadePanel title={'CARTE '+r.round}>
          <Text style={a.eyebrow}>{r.stage==='public'?'QUESTION PUBLIQUE':state.question?'POUR VOS YEUX SEULEMENT':'QUESTION SECRÈTE'}</Text>
          <Text accessibilityLiveRegion="polite" style={[a.heading,{color:accent}]}>{state.question || (r.stage==='pick'?playerName(r.reader)+' lit la carte…':playerName(r.reader)+' a désigné '+playerName(r.target)+'.')}</Text>
          {r.stage==='pick'&&myId===r.reader&&<><Text style={a.body}>Qui est ta réponse ?</Text>{r.players.filter((p:{id:string;connected:boolean})=>p.id!==myId&&p.connected).map((p:{id:string;name:string;skin:React.ComponentProps<typeof SkinAvatar>['skin']})=><View key={p.id} style={a.row}><SkinAvatar skin={p.skin} size={32}/>{action(p.name,'pick',{id:p.id})}</View>)}{action('PASSER CETTE QUESTION','next',{},true)}</>}
          {r.target&&<Text style={a.body}>{myId===r.target?'Tu es la personne désignée.':'Personne désignée · '+playerName(r.target)}</Text>}
        </ArcadePanel>
        {r.stage==='choice'&&<ArcadePanel title="RÉVÉLATION">
          <Text style={a.body}>{myId===r.target?'Tu peux découvrir la question en privé.':'Si tous les joueurs sauf le lecteur participent, la question sera visible par tous.'} Eau ou soft au choix.</Text>
          {myId===r.reader?<Text style={a.body}>Tu as lu la carte. Les autres joueurs font leur choix.</Text>:state.choice===null?<>{action(myId===r.target?'J’AI BU · VOIR LA QUESTION':'J’AI BU','vote',{drink:true,round:r.round})}{action('JE PASSE','vote',{drink:false,round:r.round},true)}</>:<Text style={a.label}>Ton choix est enregistré.</Text>}
          <Text style={a.body}>{r.answers} / {r.eligibleVoters} réponses</Text>
        </ArcadePanel>}
        {host&&<View style={a.row}>{(r.stage!=='pick'||myId!==r.reader)&&action('CARTE SUIVANTE','next')}{action('TERMINER','finish',{},true)}</View>}
      </View>}
    </ScrollView></SafeAreaView>;
}
