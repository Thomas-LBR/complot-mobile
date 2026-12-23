import React,{useState} from 'react';
import {View,ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArcadeBackdrop} from './ArcadeUI';
import {ArcadeDialog} from './RoomParty';
import ArcadeEntry from './ArcadeEntry';
import ArcadeLobby from './ArcadeLobby';
import RoomControls from './RoomControls';
import Text from './Text';
import {arcadeGame,arcadeStyles as a,ARCADE as A} from '../game/arcade';
import {useSecretRoom} from '../game/undercover';

type Standing={id:string;name:string;won:number;bid:number|null;lives:number;loss:number};
export type TableProps = ReturnType<typeof useSecretRoom> & {width:number;height:number};
export default function MatchTable({id,rules,Board,Settings}:{
  id:'skyjo'|'president'|'tarot'|'signal';Settings?:React.ComponentType<ReturnType<typeof useSecretRoom>>;rules:string;Board:React.ComponentType<TableProps>
}){
 const e=useSecretRoom(id), r=e.state?.room, myId=e.state?.myId, game=arcadeGame(id);
 const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[help,setHelp]=useState(false),[scores,setScores]=useState(false);
 const [size,measure]=useState({width:340,height:440});
 const send=e.send;
 const table=r&&r.phase!=='waiting';
 return <SafeAreaView style={a.page}><ArcadeBackdrop/>
 <RoomControls onRules={()=>setHelp(true)} caption={table?(id==='tarot'?'D':'M')+r.round:undefined}
 onScores={table&&(id==='tarot'||id==='president'&&r.roundHistory?.length)?()=>setScores(true):undefined} error={e.error} match={r} phase={r?.phase} gameId={id} code={r?.code} players={r?.players} hostId={r?.hostId} myId={myId}
 connected={e.connected} busy={e.busy} onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})}
 onRestart={r?.phase==='finished'&&id!=='president'?()=>send('rematch'):undefined}/>
 <ArcadeDialog title={game.title} open={help} onClose={()=>setHelp(false)}>
   <Text style={a.body}>{rules}</Text>
 </ArcadeDialog>
 <ArcadeDialog title="Scores" open={scores&&!!table} onClose={()=>setScores(false)}>
   {id==='tarot'&&table&&<>
    <Text style={a.label}>Donne {r.round} · plis / pari · vies</Text>
    {r.players.map((p:Standing)=><Text key={p.id} style={a.body}>{p.name} · {p.won}/{p.bid??'–'} · {p.lives} ♥</Text>)}
    {[...(r.results??[])].reverse().map((entry:{round:number;players:Standing[]})=>
     <View key={entry.round} style={{padding:10,backgroundColor:A.inset}}>
      <Text style={[a.label,{color:A.gold}]}>Donne {entry.round}</Text>
      {entry.players.map(p=><Text key={p.id} style={a.body}>{p.name} · {p.won}/{p.bid} · {p.loss?'−'+p.loss:'✓'} · {p.lives} ♥</Text>)}
     </View>)}
   </>}
   {id==='president'&&!!r?.roundHistory?.length&&<>
    <Text style={[a.label,{color:A.gold}]}>Historique des manches</Text>
    {[...r.roundHistory].reverse().map((entry:{series:number;round:number;ranking:{name:string;title:string;penalized:boolean}[]},index:number)=><View key={entry.series+'-'+entry.round+'-'+index} style={{padding:10,backgroundColor:A.inset,gap:5}}>
      <Text style={[a.label,{color:A.gold}]}>Partie {entry.series} · Manche {entry.round}</Text>
      {entry.ranking.map((p,i)=><Text key={i} style={a.body}>{i+1}. {p.name} · {p.title}{p.penalized?' · 2 final':''}</Text>)}
    </View>)}
   </>}
 </ArcadeDialog>
 {table?<View style={{flex:1,paddingHorizontal:7,paddingBottom:6}}>

   <View style={{flex:1}} onLayout={({nativeEvent:{layout:{width,height}}})=>measure({width,height})}>
    <Board {...e} {...size}/>
   </View>
 </View>:<ScrollView contentContainerStyle={a.container} keyboardShouldPersistTaps="handled">

   {!r?<ArcadeEntry gameId={id} name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin}
     connected={e.connected} busy={e.busy} onSubmit={()=>send(join?'join':'create',{name,code})}/>:
   <ArcadeLobby gameId={id} code={r.code} players={r.players} hostId={r.hostId} myId={myId} connected={e.connected}
     settingsKey={String(r.seconds??'')} busy={e.busy} onReady={()=>send('ready',id==='signal'?{readyAt:r.revision}:{})} onStart={()=>send('start')} onSkin={skin=>send('skin',{skin})}>
     <Text style={a.body}>{game.min} à {game.max} joueurs · {game.pitch}</Text>
     {Settings&&<Settings {...e}/> }
   </ArcadeLobby>}
 </ScrollView>}
 </SafeAreaView>;
}

