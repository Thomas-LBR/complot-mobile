import React,{useState} from 'react';
import {View,Pressable,ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArcadeBackdrop} from './ArcadeUI';
import {ArcadeDialog} from './RoomParty';
import ArcadeEntry from './ArcadeEntry';
import ArcadeLobby from './ArcadeLobby';
import RoomControls from './RoomControls';
import Text from './Text';
import {arcadeGame,arcadeStyles as a,ARCADE as A} from '../game/arcade';
import {useSecretRoom} from '../game/undercover';

export type TableProps = ReturnType<typeof useSecretRoom> & {width:number;height:number};
export default function MatchTable({id,rules,Board}:{
  id:'skyjo'|'president'|'tarot';rules:string;Board:React.ComponentType<TableProps>
}){
 const e=useSecretRoom(id), r=e.state?.room, myId=e.state?.myId, game=arcadeGame(id);
 const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[help,setHelp]=useState(false);
 const [size,measure]=useState({width:340,height:440});
 const send=e.send;
 const table=r&&r.phase!=='waiting';
 const history=(r?.history||[]).slice().reverse();
 const header=<View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
   <Text style={[table?a.label:a.heading,{color:game.accent}]}>{game.title.toUpperCase()}{table?(id==='tarot'?' · D':'   /   M')+r.round:''}</Text>
   <Pressable accessibilityRole="button" onPress={()=>setHelp(true)} style={{padding:9}}>
    <Text style={a.label}>{table?(id==='president'?'Historique · ':'Journal · '):''}Règles ↗</Text>
   </Pressable>
 </View>;
 return <SafeAreaView style={a.page}><ArcadeBackdrop/>
 <RoomControls phase={r?.phase} gameId={id} code={r?.code} players={r?.players} hostId={r?.hostId} myId={myId}
 connected={e.connected} busy={e.busy} onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})}
 onRestart={r?.phase==='finished'&&id!=='president'?()=>send('rematch'):undefined}/>
 <ArcadeDialog title={game.title} open={help} onClose={()=>setHelp(false)}>
   <Text style={a.body}>{rules}</Text>
   {id==='president'&&!!r?.roundHistory?.length&&<>
    <Text style={[a.label,{color:A.gold}]}>Historique des manches</Text>
    {[...r.roundHistory].reverse().map((entry:{series:number;round:number;ranking:{name:string;title:string;penalized:boolean}[]},index:number)=><View key={entry.series+'-'+entry.round+'-'+index} style={{padding:10,backgroundColor:A.inset,gap:5}}>
      <Text style={[a.label,{color:A.gold}]}>Partie {entry.series} · Manche {entry.round}</Text>
      {entry.ranking.map((p,i)=><Text key={i} style={a.body}>{i+1}. {p.name} · {p.title}{p.penalized?' · 2 final':''}</Text>)}
    </View>)}
   </>}
   {history.map((h:{id:number;text:string})=><Text key={h.id} style={a.label}>{h.text}</Text>)}
 </ArcadeDialog>
 {table?<View style={{flex:1,paddingHorizontal:7,paddingBottom:6}}>
   {header}
   {(!e.connected||!!e.error)&&<Pressable onPress={e.clearError}><Text style={[a.label,{color:A.red}]}>{e.error||'Reconnexion…'}</Text></Pressable>}
   <View style={{flex:1}} onLayout={({nativeEvent:{layout:{width,height}}})=>measure({width,height})}>
    <Board {...e} {...size}/>
   </View>
 </View>:<ScrollView contentContainerStyle={a.container} keyboardShouldPersistTaps="handled">
   {header}
   {!!e.error&&<Text style={a.error}>{e.error}</Text>}
   {!r?<ArcadeEntry gameId={id} name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin}
     connected={e.connected} busy={e.busy} onSubmit={()=>send(join?'join':'create',{name,code})}/>:
   <ArcadeLobby gameId={id} code={r.code} players={r.players} hostId={r.hostId} myId={myId} connected={e.connected}
     busy={e.busy} onReady={()=>send('ready')} onStart={()=>send('start')} onSkin={skin=>send('skin',{skin})}>
     <Text style={a.body}>{game.min} à {game.max} joueurs · {game.pitch}</Text>
   </ArcadeLobby>}
 </ScrollView>}
 </SafeAreaView>;
}

