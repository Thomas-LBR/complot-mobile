import React,{useEffect,useRef,useState} from 'react';
import {Animated,Platform,Modal,Pressable,ScrollView,StyleSheet,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useArcade} from './ArcadeUI';
import Text from './Text';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';

export type MatchClock={startedAt:number;endedAt:number|null;serverNow:number;round:number;roundStartedAt:number;roundEndedAt:number|null;pausedMs:number};
type Entry={id:number;text:string;at?:number;elapsed?:number;kind?:string;actorId?:string|null};
export type Timeline={clock?:MatchClock|null;history?:Entry[]};
export function duration(ms:number) {
  const seconds=Math.max(0,Math.floor(ms/1000));
  const pad=(n:number)=>String(n).padStart(2,'0');
  return (seconds>=3600?pad(Math.floor(seconds/3600))+':':'')+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60);
}

// Resample the offset on each authoritative snapshot. Only the time labels tick.
const offsets=new WeakMap<MatchClock,number>();
export function useServerTime(clock?:MatchClock|null) {
  const [offset,setOffset]=useState(()=>clock?(offsets.get(clock)??(Date.now()-clock.serverNow)):0);
  const [,tick]=useState(0);
  useEffect(()=>{
    if(clock){
      const sample=offsets.get(clock)??(Date.now()-clock.serverNow);
      offsets.set(clock,sample);
      setOffset(sample);
    }
  },[clock]);
  const active=!!clock&&clock.endedAt===null;
  useEffect(()=>{
    if(!active)return;
    const t=setInterval(()=>tick(v=>v+1),250);
    return ()=>clearInterval(t);
  },[active]);
  return clock?.endedAt??Date.now()-offset;
}
function Time({clock,detail=false}:{clock?:MatchClock|null;detail?:boolean}){
  const now=useServerTime(clock);
  if(!clock)return null;
  return <Text testID="match-time" style={s.time}>{duration(now-clock.startedAt-clock.pausedMs)}
    {detail&&clock.round>0?'   ·   M'+clock.round+'  '+duration((clock.roundEndedAt??now)-clock.roundStartedAt):''}</Text>;
}
function marker(e:Entry):[string,string]{
  if(/assassin a été|explos|élimin|pénalité|perd |temps écoulé|interrompu/i.test(e.text))return ['!',A.red];
  if(/victoire|remporte|gagne|retrouvés|terminée|réussi/i.test(e.text))return ['★',A.gold];
  if(/manche |début|commence|distribution|donne [0-9]|tour [0-9]/i.test(e.text))return ['◆',A.violet];
  if(/contre|bloque|esquive/i.test(e.text))return ['◈',A.blue];
  if(e.kind==='attack'||/vise|dégaine|coupe/i.test(e.text))return ['◎',A.pink];
  return e.actorId?['▶',A.green]:['•',A.muted];
}
function wall(at:number){
  const date=new Date(at);
  return [date.getHours(),date.getMinutes(),date.getSeconds()].map(v=>String(v).padStart(2,'0')).join(':');
}
function LogRow({entry:e,mini,latest}:{entry:Entry;mini:boolean;latest:boolean}){
  const {reduced}=useArcade();
  const [icon,color]=marker(e);
  const enter=useRef(new Animated.Value(latest&&!reduced?0:1)).current;
  useEffect(()=>{
    if(reduced||!latest){enter.setValue(1);return;}
    const anim=Animated.timing(enter,{toValue:1,duration:190,useNativeDriver:Platform.OS!=='web'});
    anim.start();return ()=>anim.stop();
  },[enter,reduced,latest]);
  return <Animated.View testID={'event-'+e.id} style={{paddingLeft:7,borderLeftWidth:2,borderColor:color,gap:3,
    opacity:enter,transform:[{translateY:enter.interpolate({inputRange:[0,1],outputRange:[-6,0]})}]}}>
    <Text style={{fontFamily:A.mono,fontSize:mini?10:12,color}}>{icon} {duration(e.elapsed??0)}
      {!mini&&e.at?'   ·   '+wall(e.at)+'   ·   '+(e.actorId?'JOUEUR':'TABLE'):''}</Text>
    <Text style={{fontFamily:icon==='★'||icon==='!'?A.bold:A.font,fontSize:mini?11:14,color:icon==='★'?A.gold:A.text}}>{e.text}</Text>
  </Animated.View>;
}
export function LogList({data,mini=false}:{data:Timeline;mini?:boolean}) {
  const ref=useRef<ScrollView>(null);
  const [behind,setBehind]=useState(false);
  const entries=[...(data.history??[])].reverse();
  const first=entries[0]?.id;
  const ended=data.clock?.endedAt;
  // Anchor the previous first row, even when the server trims the tail.
  const anchor=useRef<{id:number;top:number}|null>(null);
  React.useLayoutEffect(()=>{
    if(Platform.OS!=='web'||!ref.current)return;
    const node=ref.current.getScrollableNode() as HTMLElement;
    node.style.setProperty('overflow-anchor','none');
    node.style.setProperty('overscroll-behavior','contain');
    const row=(id:number)=>node.querySelector<HTMLElement>('[data-testid="event-'+id+'"]');
    const old=anchor.current;
    const prior=old&&row(old.id);
    if(old&&prior&&node.scrollTop>6)node.scrollTop+=prior.offsetTop-old.top;
    else node.scrollTop=0;
    anchor.current=first===undefined?null:{id:first,top:row(first)?.offsetTop??0};
  },[first,ended]);
  const go=()=>{setBehind(false);ref.current?.scrollTo({y:0,animated:false});};
  return <View style={{flex:1,minHeight:0}}>
    <ScrollView testID="match-log" ref={ref} scrollEventThrottle={16} nestedScrollEnabled
      maintainVisibleContentPosition={Platform.OS==='web'?undefined:{minIndexForVisible:0,autoscrollToTopThreshold:6}}
      onScroll={({nativeEvent:n})=>setBehind(n.contentOffset.y>6)}
      contentContainerStyle={{paddingVertical:5,gap:mini?5:9}}>
      {data.clock&&ended!=null&&!mini&&<Text style={s.system}>{duration(ended-data.clock.startedAt-data.clock.pausedMs)}   ·   {wall(ended)}   ◆   Fin de partie</Text>}
      {entries.map((e,i)=><LogRow key={e.id} entry={e} mini={mini} latest={!i&&!behind}/>)}
      {data.clock&&!mini&&<Text style={s.system}>00:00   ·   {wall(data.clock.startedAt)}   ◆   Début de partie</Text>}
    </ScrollView>
    {behind&&<Pressable accessibilityRole="button" onPress={go} style={s.follow}><Text style={[a.label,{fontSize:mini?10:13}]}>↑ Dernières actions</Text></Pressable>}
  </View>;
}
export function JournalButton({data,small}:{data:Timeline;small:boolean}) {
  const [open,setOpen]=useState(false);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel="Journal de bord" onPress={()=>setOpen(true)} style={s.open}>
      <Text style={{color:A.blue,fontSize:10,fontFamily:A.bold}}>{small?'☰ Journal':'☰ JOURNAL'}</Text>
      <Time clock={data.clock}/>
    </Pressable>
    {open&&<Modal visible transparent animationType="none" onRequestClose={()=>setOpen(false)}>
      <SafeAreaView style={s.overlay}>
        <View style={s.panel}>
          <View style={s.header}>
            <View style={{flex:1,gap:4}}><Text style={a.label}>JOURNAL DE BORD</Text><Time clock={data.clock} detail/></View>
            <Pressable accessibilityRole="button" onPress={()=>setOpen(false)} style={s.open}><Text style={a.label}>Replier ↑</Text></Pressable>
          </View>
          <LogList data={data}/>
        </View>
      </SafeAreaView>
    </Modal>}
  </>;
}
const s=StyleSheet.create({
  open:{alignItems:'center',justifyContent:'center',backgroundColor:A.inset,borderWidth:1,borderColor:A.line,borderRadius:6,minHeight:42,paddingHorizontal:6},
  time:{fontSize:12,fontFamily:A.mono,color:A.gold},
  overlay:{flex:1,padding:12,backgroundColor:'#080918DD',justifyContent:'center'},
  panel:{height:'90%',maxHeight:740,alignSelf:'center',maxWidth:540,width:'100%',backgroundColor:A.panel,padding:12,borderWidth:2,borderColor:A.line},
  header:{flexDirection:'row',alignItems:'center',gap:6,paddingBottom:10,borderBottomWidth:1,borderColor:A.line},
  system:{color:A.gold,fontFamily:A.mono,fontSize:12},
  follow:{backgroundColor:'#453662',alignSelf:'center',paddingHorizontal:12,paddingVertical:8,borderRadius:6},
});
