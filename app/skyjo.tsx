import React,{useState} from 'react';
import {ScrollView,View,Pressable} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ArcadeBackdrop,ArcadeButton,ArcadePanel} from '../components/ArcadeUI';
import ArcadeEntry from '../components/ArcadeEntry';
import ArcadeLobby from '../components/ArcadeLobby';
import RoomControls from '../components/RoomControls';
import Text from '../components/Text';
import {arcadeStyles as a,ARCADE as A} from '../game/arcade';
import {useSecretRoom} from '../game/undercover';
export default function Skyjo(){
 const e=useSecretRoom('skyjo'),r=e.state?.room,id=e.state?.myId;
 const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[help,setHelp]=useState(false);
 const host=r?.hostId===id,turn=r?.activeId===id,disabled=!e.connected||e.busy;
 const send=(event:string,data:Record<string,unknown>={})=>e.send(event,data);
 const rules='Révèle deux cartes. Prends la défausse et échange-la, ou pioche puis échange ou jette la carte et révèle une carte cachée. Une colonne de trois valeurs identiques disparaît. Quand un joueur révèle tout son tableau, les autres jouent un dernier tour. Le premier à terminer double son score positif s’il n’a pas strictement le plus petit score. À 100 points cumulés, le plus petit total gagne.';
 return <SafeAreaView style={a.page}><ArcadeBackdrop/><RoomControls gameId="skyjo" code={r?.code} players={r?.players} hostId={r?.hostId} myId={id} connected={e.connected} busy={e.busy} onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})} onRestart={r?.phase==='finished'?()=>send('rematch'):undefined}/>
 <ScrollView contentContainerStyle={a.container}><View style={a.row}><Text style={a.heading}>SKYJO</Text><ArcadeButton label="RÈGLES" compact secondary onPress={()=>setHelp(!help)}/></View>{help&&<ArcadePanel><Text style={a.body}>{rules}</Text></ArcadePanel>}{!!e.error&&<Text style={a.error}>{e.error}</Text>}
 {!r?<ArcadeEntry gameId="skyjo" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin} connected={e.connected} busy={e.busy} onSubmit={()=>send(join?'join':'create',{name,code})}/>:
 r.phase==='waiting'?<ArcadeLobby gameId="skyjo" code={r.code} players={r.players} hostId={r.hostId} myId={id} connected={e.connected} busy={e.busy} onReady={()=>send('ready')} onStart={()=>send('start')} onSkin={skin=>send('skin',{skin})}><Text style={a.body}>2 à 8 joueurs · Vise le plus petit score.</Text></ArcadeLobby>:<>
 <ArcadePanel title={'MANCHE '+r.round}><Text accessibilityLiveRegion="polite" style={[a.heading,{color:A.green}]}>{r.stage==='setup'?'Retournez deux cartes':r.stage==='scores'?'Résultats de la manche':r.phase==='finished'?'Partie interrompue':turn?({draw:'À toi — choisis une pile',replace:'Choisis la carte à remplacer',reveal:'Retourne une carte cachée'} as Record<string,string>)[r.stage]:r.players.find((p:any)=>p.id===r.activeId)?.name+' joue'}</Text>
 {r.closer&&r.stage!=='scores'&&<Text style={a.body}>Dernier tour pour les autres joueurs.</Text>}
 {r.phase==='finished'&&r.stage==='scores'&&<Text style={a.heading}>{r.players.filter((p:any)=>p.total===Math.min(...r.players.map((q:any)=>q.total))).map((p:any)=>p.name).join(' et ')} gagne !</Text>}
 {r.stage==='scores'&&host&&r.phase==='playing'&&<ArcadeButton label="MANCHE SUIVANTE" disabled={disabled} onPress={()=>send('next')}/>}
 {r.phase==='playing'&&!['setup','scores'].includes(r.stage)&&<View style={a.row}><ArcadeButton label={'PIOCHE · '+r.deckCount} secondary color={A.blue} disabled={disabled||!turn||r.stage!=='draw'} onPress={()=>send('draw',{source:'deck'})}/><ArcadeButton label={'DÉFAUSSE · '+(r.discard??'—')} color={A.gold} disabled={disabled||!turn||r.stage!=='draw'||r.discard===null} onPress={()=>send('draw',{source:'discard'})}/></View>}
 {turn&&e.state.held!==null&&<><Text style={a.heading}>Ta carte · {e.state.held}</Text>{r.source==='deck'&&<ArcadeButton label="JETER ET RÉVÉLER" secondary disabled={disabled} onPress={()=>send('discard')}/>}</>}
 </ArcadePanel>
 {[...r.players].sort((p:any,q:any)=>Number(q.id===id)-Number(p.id===id)).map((p:any)=><ArcadePanel key={p.id} title={p.name+(p.id===id?' · TOI':'')}><Text style={a.body}>Visible {p.visibleTotal} · Total {p.total}{!p.connected?' · Absent':''}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:6,maxWidth:420,width:'100%',alignSelf:'center'}}>{p.grid.map((c:any,index:number)=>{
 const setup=r.stage==='setup'&&p.grid.filter((v:any)=>v?.open).length<2;
 const allowed=p.id===id&&r.phase==='playing'&&!disabled&&c&&(setup&&!c.open||turn&&(r.stage==='replace'||r.stage==='reveal'&&!c.open));
 const color=!c?.open?'#373050':c.value<0?A.blue:c.value===0?A.green:c.value<5?A.gold:c.value<9?'#FFAA84':A.pink;
 return <Pressable key={index} accessibilityRole="button" accessibilityLabel={'Carte '+(index+1)+', '+(!c?'retirée':c.open?c.value:'cachée')} disabled={!allowed} onPress={()=>send(setup||r.stage==='reveal'?'reveal':'replace',{index})} style={({pressed})=>({width:'23%',aspectRatio:.8,backgroundColor:c?color:'transparent',borderWidth:2,borderBottomWidth:5,borderColor:allowed?A.green:A.line,borderRadius:6,alignItems:'center',justifyContent:'center',opacity:c?1:.2,transform:[{scale:pressed?.94:1}]})}><Text style={{fontFamily:A.mono,fontWeight:'bold',fontSize:30,color:c?.open?'#111329':A.violet}}>{!c?'·':c.open?c.value:'?'}</Text></Pressable>})}</View><Text style={a.body}>Manches · {p.scores.join(' / ')||'—'}</Text></ArcadePanel>)}
 <ArcadePanel title="JOURNAL">{[...r.history].reverse().slice(0,8).map((h:any)=><Text key={h.id} style={a.body}>{h.text}</Text>)}</ArcadePanel></>}
 </ScrollView></SafeAreaView>;
}
