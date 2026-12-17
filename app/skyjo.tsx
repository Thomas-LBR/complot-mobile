import React from 'react';
import {Pressable,View} from 'react-native';
import MatchTable,{TableProps} from '../components/MatchTable';
import Text from '../components/Text';
import {arcadeStyles as a,ARCADE as A} from '../game/arcade';

type Cell={open:boolean;value:number}|null;
type Player={name:string;id:string;connected:boolean;grid:Cell[];total:number;visibleTotal:number;scores:number[]};
const rules='Révèle deux cartes. Prends la défausse et échange-la, ou pioche puis échange ou jette la carte et révèle une carte cachée. Une colonne de trois valeurs identiques disparaît. Quand un joueur révèle tout son tableau, les autres jouent un dernier tour. Le premier à terminer double son score positif s’il n’a pas strictement le plus petit score. À 100 points cumulés, le plus petit total gagne.';
const tint=(v:number)=>v<0?A.blue:v===0?A.green:v<5?A.gold:v<9?'#FFAA84':A.pink;

function Board({state,busy,connected,send,width,height}:TableProps){
 const {room:r,myId,held}=state,players:Player[]=r.players;
 const me=players.find(p=>p.id===myId)!,others=players.filter(p=>p!==me);
 const setup=r.stage==='setup',turn=!setup&&r.activeId===myId,ready=me.grid.filter(c=>c?.open).length>=2;
 const active=players.find(p=>p.id===r.activeId),draw=turn&&r.stage==='draw'&&!busy&&connected;
 const wide=width>height*1.14, n=others.length;
 const cols=wide?(n<=2?n:n<=4?2:3):Math.min(n,n>6?4:n>2?3:2);
 const rows=Math.ceil(n/cols);
 const side=wide?Math.floor(width*.50):width;
 const top=wide?height:Math.floor(height*(rows===1?.32:.44));
 const tileW=Math.floor((side-4*(cols-1))/cols),tileH=Math.floor((top-4*(rows-1))/rows);
 const mineW=wide?width-side-8:width,mineH=wide?height:height-top-6;
 const barH=Math.max(42,Math.min(88,Math.floor(mineH*.20)));
 const msg=setup?(ready?'En attente des autres…':'Retourne deux cartes'):turn?
  r.stage==='draw'?'À toi · choisis une pile':r.stage==='replace'?'Choisis une carte à remplacer':'Retourne une carte cachée':active?.name+' joue';
 function grid(p:Player,w:number,h:number){
  const own=p===me,lit=setup?p.grid.filter(c=>c?.open).length<2:p===active;
  const gap=own?4:2;
  const ch=Math.floor(Math.min((h-27-2*gap)/3,(w-8-3*gap)/4*1.32));
  const cw=Math.floor(Math.min((w-8-3*gap)/4,ch*(own?.82:1.15)));
  const fontSize=Math.max(10,Math.min(own?46:26,Math.floor(ch*.62),Math.floor(cw*.72)));
  return <View key={p.id} style={{width:w,height:h,borderWidth:1,borderColor:lit?A.green:A.line,backgroundColor:lit?'#173D42':A.panel,alignItems:'center',justifyContent:'center',gap:2}}>
    <View style={{flexDirection:'row',width:'95%',alignItems:'center',justifyContent:'space-between'}}>
     <Text numberOfLines={1} style={[a.label,{flex:1,fontSize:w<120?11:13,color:lit?A.green:A.text}]}>{lit?'▶ ':''}{own?'Toi':p.name}{!p.connected?' · absent':''}</Text>
     <Text style={[a.label,{color:A.gold,fontSize:12}]}>{p.visibleTotal}{w>=146?' / '+p.total:''}</Text>
    </View>
    <View style={{gap}}>{[0,1,2].map(row=><View key={row} style={{flexDirection:'row',gap}}>
     {p.grid.slice(row*4,row*4+4).map((c,i)=>{
       const index=row*4+i;
       const allowed=own&&connected&&!busy&&!!c&&(setup&&!ready&&!c.open||turn&&(r.stage==='replace'||r.stage==='reveal'&&!c.open));
       return <Pressable key={index} disabled={!allowed} accessibilityRole="button"
        accessibilityLabel={'Carte '+(index+1)+', '+(!c?'retirée':c.open?c.value:'cachée')}
        onPress={()=>send(setup||r.stage==='reveal'?'reveal':'replace',{index})}
        style={({pressed})=>({width:cw,height:ch,borderRadius:own?5:3,alignItems:'center',justifyContent:'center',
          borderWidth:allowed?2:0,borderColor:A.green,opacity:pressed?.7:1,backgroundColor:!c?A.inset:c.open?tint(c.value):'#423662'})}>
         <Text style={{fontFamily:A.bold,fontSize,lineHeight:fontSize+2,color:c?.open?A.bg:A.violet}}>{!c?'':c.open?c.value:'◆'}</Text>
       </Pressable>;
     })}
    </View>)}</View>
  </View>;
 }
 if(r.stage==='interrupted')return <Text style={a.heading}>Manche interrompue</Text>;
 if(r.stage==='scores'){
   const sorted=[...players].sort((a,b)=>a.total-b.total);
   return <View style={{flex:1,gap:6}}>
    <Text style={[a.label,{color:A.green}]}>{r.phase==='finished'?'Victoire · '+sorted.filter(p=>p.total===sorted[0].total).map(p=>p.name).join(' et '):'Résultats de la manche'}</Text>
    <View style={{flex:1,flexDirection:'row',flexWrap:'wrap'}}>{sorted.map((p,i)=><Text key={p.id} style={[a.label,{width:wide?'50%':'100%',padding:6}]}>{i+1}. {p.name} · {p.scores[p.scores.length-1]} → {p.total} pts</Text>)}</View>
    {r.hostId===myId&&r.phase==='playing'&&<Pressable accessibilityRole="button" disabled={busy||!connected} onPress={()=>send('next')} style={{padding:12,backgroundColor:A.green}}><Text style={[a.label,{color:A.bg}]}>MANCHE SUIVANTE ▶</Text></Pressable>}
   </View>;
 }
 function pile(label:string,value:string|number,color:string,enabled:boolean,action:()=>void){
  return <Pressable accessibilityRole="button" disabled={!enabled} onPress={action} style={({pressed})=>({flex:1,alignItems:'center',justifyContent:'center',borderBottomWidth:3,borderWidth:1,borderColor:enabled?color:A.line,backgroundColor:pressed?A.line:A.panel})}>
    <Text style={[a.eyebrow,{letterSpacing:1,color:enabled?color:A.muted}]}>{label}</Text>
    <Text style={[a.label,{fontSize:barH<54?15:21,color}]}>{value}</Text>
  </Pressable>;
 }
 return <View testID="sky-table" style={{flex:1,flexDirection:wide?'row':'column',gap:wide?8:6}}>
   <View style={{width:side,height:top,flexDirection:'row',flexWrap:'wrap',gap:4,justifyContent:'center'}}>
    {others.map(p=>grid(p,tileW,tileH))}
   </View>
   <View style={{width:mineW,height:mineH,gap:4}}>
    <Text numberOfLines={1} accessibilityLiveRegion="polite" style={[a.label,{height:22,lineHeight:22,color:turn||setup?A.green:A.text,textAlign:'center'}]}>{r.closer?'Dernier tour · ':''}{msg}</Text>
    <View style={{height:barH,flexDirection:'row',gap:5}}>
      {pile('PIOCHE','◆ '+r.deckCount,A.blue,draw,()=>send('draw',{source:'deck'}))}
      {pile('DÉFAUSSE',r.discard??'—',A.gold,draw&&r.discard!=null,()=>send('draw',{source:'discard'}))}
      {turn&&held!=null&&pile(r.source==='deck'?'JETER ↓':'EN MAIN',held,tint(held),r.source==='deck'&&connected&&!busy,()=>send('discard'))}
    </View>
    {grid(me,mineW,mineH-barH-30)}
   </View>
 </View>;
}
export default function Skyjo(){return <MatchTable id="skyjo" rules={rules} Board={Board}/>}
