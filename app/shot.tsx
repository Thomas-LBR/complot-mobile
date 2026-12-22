import {Chip,Pocket,p as play} from '../components/PlayTools';
import React, { useState } from 'react';
import { ScrollView, View, Pressable, useWindowDimensions } from 'react-native';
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
  const {height}=useWindowDimensions();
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
    <RoomControls error={game.error} match={r} phase={r?.phase} gameId="shot" code={r?.code} players={r?.players} hostId={r?.hostId} myId={myId} connected={game.connected} busy={game.busy}
      onLeave={()=>game.send('leave')} onRemove={id=>game.send('remove',{id})} onRestart={r?.phase==='finished'?()=>game.send('rematch'):undefined}/>
    {r?.phase==='playing'?<View testID="shot-table" style={[play.stage,{flexDirection:height<500?'row':'column'}]}>
      <View style={[play.panel,{flex:height<500?1:undefined,alignItems:'center'}]}>
        <Text style={play.small}>CARTE {r.round} · {r.stage==='public'?'QUESTION PUBLIQUE':state.question?'POUR TES YEUX':'QUESTION SECRÈTE'}</Text>
        <Text style={[play.title,{color:accent}]}>{state.question||(r.stage==='pick'?playerName(r.reader)+' lit la carte…':playerName(r.reader)+' a désigné '+playerName(r.target)+'.')}</Text>
        {r.target&&<Text style={play.small}>{myId===r.target?'Tu es la personne désignée.':'Personne désignée · '+playerName(r.target)}</Text>}
        <Pocket label="Règles"><Text style={a.body}>{rules}</Text></Pocket>
      </View>
      <View style={{flex:height<500?1:undefined,gap:6,justifyContent:'center'}}>
        {r.stage==='pick'&&myId===r.reader&&<>
          <Text style={play.small}>Qui est ta réponse ?</Text>
          <View style={play.wrap}>{r.players.filter((p:{id:string;connected:boolean})=>p.id!==myId&&p.connected).map((p:{id:string;name:string;skin:React.ComponentProps<typeof SkinAvatar>['skin']})=>
            <Pressable key={p.id} accessibilityLabel={p.name} accessibilityRole="button" disabled={disabled} onPress={()=>game.send('pick',{id:p.id})}
              style={{width:height<500?'18%':'23%',height:height<500?41:49,alignItems:'center',justifyContent:'center',backgroundColor:'#43253E'}}>
              <SkinAvatar skin={p.skin} size={22}/><Text numberOfLines={1} ellipsizeMode="middle" style={play.small}>{p.name}</Text>
            </Pressable>)}</View>
        </>}
        {r.stage==='choice'&&<>
          <Text style={play.small}>{r.answers} / {r.eligibleVoters} réponses · Eau ou soft au choix</Text>
          {myId===r.reader?<Text style={play.small}>Les autres joueurs choisissent.</Text>:state.choice===null?
           <View style={play.wrap}>{action(myId===r.target?'J’AI BU · VOIR LA QUESTION':'J’AI BU','vote',{drink:true,round:r.round})}{action('JE PASSE','vote',{drink:false,round:r.round},true)}</View>
           :<Text style={play.small}>Ton choix est enregistré.</Text>}
        </>}
        <View style={play.wrap}>
          {(host||r.stage==='pick'&&myId===r.reader)&&<Chip label={r.stage==='pick'&&myId===r.reader?'Passer la question':'Carte suivante'} onPress={()=>game.send('next')} disabled={disabled}/>}
          {host&&<Chip label="Terminer" onPress={()=>game.send('finish')} disabled={disabled}/>}
        </View>
      </View>
    </View>:<ScrollView contentContainerStyle={a.container} keyboardShouldPersistTaps="handled">
      <View style={[a.row,{justifyContent:'space-between'}]}><Text style={a.heading}>À qui le shot ?</Text>
        <ArcadeButton label={showRules?'FERMER LES RÈGLES':'RÈGLES'} secondary compact onPress={()=>setShowRules(!showRules)}/></View>
      {showRules&&<ArcadePanel><Text style={a.body}>{rules}</Text></ArcadePanel>}

      {!r?<ArcadeEntry gameId="shot" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin} connected={game.connected} busy={game.busy}
        onSubmit={()=>game.send(join?'join':'create',{name,code})}/>:
      r.phase==='waiting'?<ArcadeLobby gameId="shot" code={r.code} players={r.players} myId={myId} hostId={r.hostId} connected={game.connected} busy={game.busy}
        onReady={()=>game.send('ready')} onStart={()=>game.send('start')} onSkin={skin=>game.send('skin',{skin})}><Text style={a.body}>{rules}</Text></ArcadeLobby>:
      <Text style={a.heading}>Partie terminée</Text>}
    </ScrollView>}</SafeAreaView>;
}
