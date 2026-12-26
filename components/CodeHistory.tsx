import React,{useState} from 'react';
import {ScrollView,StyleSheet,View} from 'react-native';
import type {CNState,ClueEntry,Identity,Team} from '../game/codenames';
import {ARCADE as A} from '../game/arcade';
import {Chip,ink,teamName} from './CodeLobby';
import {Pulse} from './CodeGrid';
import Text from './Text';

export const historyTitle='Historique des indices';
function outcome(color:Identity,team:Team){
 if(color==='neutral')return '○ Civil';
 if(color==='assassin')return '☠ Assassin';
 return color==='green'||color===team?'✓ Allié':'× Adversaire';
}

export function ChosenWords({entry}:{entry:ClueEntry}){
 if(!entry.picks.length)return null;
 return <ScrollView horizontal style={{flexGrow:0,maxWidth:'100%'}} contentContainerStyle={{gap:6}} showsHorizontalScrollIndicator={false}>
  {entry.picks.slice().reverse().map(p=><Pulse key={p.index} mode="side">
   <Text style={[s.meta,{color:ink[p.color]}]}>{outcome(p.color,entry.team).split(' ')[0]} {p.word}</Text>
  </Pulse>)}
 </ScrollView>;
}

function RecordCard({entry:e,active,duo}:{entry:ClueEntry;active:boolean;duo:boolean}){
 const tint=ink[e.team];
 return <View style={[s.card,{borderLeftColor:tint},active&&{backgroundColor:'#342B4C',borderColor:A.gold,borderLeftColor:tint}]}>
  <View style={s.line}>
   <Text style={[s.meta,{color:tint}]}>{teamName(e.team,duo)} · Tour {e.turn}</Text>
   <Pulse key={String(active)} mode="side"><Text style={[s.meta,{color:active?A.gold:A.muted}]}>{active?'▶ En cours':'Terminé'}</Text></Pulse>
  </View>
  <Text style={[s.title,{color:active?A.gold:A.text}]}>{e.word} × {e.number==='unlimited'?'∞':e.number}</Text>
  <Text style={s.author}>{e.author}{e.invalid?' · Indice invalidé':''}</Text>
  {!e.picks.length&&!active&&<Text style={s.author}>Aucune proposition</Text>}
  {e.picks.map(p=><Pulse key={p.index}>
    <View style={[s.line,{borderTopWidth:1,borderColor:A.line,paddingTop:5}]}>
     <Text style={[s.meta,{flex:1}]}>{p.word}</Text>
     <Text style={[s.meta,{color:ink[p.color]}]}>{outcome(p.color,e.team)}</Text>
    </View>
  </Pulse>)}
 </View>;
}

export default function CodeHistory({room:r,team,rail=false}:{room:CNState['room'];team:Team|null;rail?:boolean}){
 const [mine,setMine]=useState(false);
 const duo=r.mode==='duo';
 const list=(r.clueHistory??[]).filter(e=>!mine||e.team===team).reverse();
 const entries=list.map(e=><RecordCard key={e.turn} entry={e} duo={duo} active={r.phase==='playing'&&r.stage==='guess'&&r.turn===e.turn}/>);
 return <View testID="code-history" style={rail?s.rail:{gap:10}}>
   {rail&&<Text style={s.title}>{historyTitle}</Text>}
   <View style={{flexDirection:'row',gap:6}}>
    <Chip label="Tous" active={!mine} onPress={()=>setMine(false)}/>
    <Chip label={duo?'Mon côté':'Mon équipe'} active={mine} color={team?ink[team]:A.green} onPress={()=>setMine(true)}/>
   </View>
   {!list.length&&<Text style={s.author}>Aucun indice annoncé pour le moment.</Text>}
   {rail?<ScrollView style={{flex:1}} contentContainerStyle={{gap:9}}>{entries}</ScrollView>:entries}
 </View>;
}

const s=StyleSheet.create({
 rail:{width:'26%',minWidth:272,maxWidth:370,gap:12,padding:12,backgroundColor:A.panel,borderWidth:1,borderColor:A.line,borderRadius:10},
 card:{padding:10,borderRadius:7,borderWidth:1,borderLeftWidth:4,borderColor:A.line,gap:6,backgroundColor:A.inset},
 line:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:4},
 meta:{fontFamily:A.bold,fontSize:12,color:A.text},
 author:{fontFamily:A.font,fontSize:13,color:'#D6CCE7'},
 title:{fontFamily:A.bold,fontSize:17,color:A.text},
});
