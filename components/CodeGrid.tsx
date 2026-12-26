import React,{memo,useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,View} from 'react-native';
import Svg,{Path,Text as Lettering} from 'react-native-svg';
import Text from './Text';
import {ARCADE as A} from '../game/arcade';
import type {CNState,Identity,Team} from '../game/codenames';
import {useArcade} from './ArcadeUI';
import {ink} from './CodeLobby';

const fill={red:'#A72F49',blue:'#2357A4',neutral:'#665842',green:'#116854',assassin:'#20122F'};
const archived={red:'#592C41',blue:'#243C63',neutral:'#403945',green:'#204940',assassin:'#20122F'};
const symbol={red:'R',blue:'B',green:'A',neutral:'○',assassin:'×'};
const labels={red:'Rouge',blue:'Bleu',green:'Agent',neutral:'Civil',assassin:'Assassin'};
const native=Platform.OS!=='web';

export function Pulse({children,delay=0,mode='rise'}:{children:React.ReactNode;delay?:number;mode?:'rise'|'score'|'side'}){
 const {reduced}=useArcade();
 const v=useRef(new Animated.Value(reduced?1:0)).current;
 useEffect(()=>{
   if(reduced){v.setValue(1);return;}
   const anim=Animated.timing(v,{toValue:1,duration:330,delay,useNativeDriver:native});
   anim.start();
   return ()=>anim.stop();
 },[v,reduced,delay]);
 return <Animated.View style={{opacity:v.interpolate({inputRange:[0,1],outputRange:[.65,1]}),transform:[
   {translateX:mode==='side'?v.interpolate({inputRange:[0,1],outputRange:[-18,0]}):0},
   {translateY:mode==='rise'?v.interpolate({inputRange:[0,1],outputRange:[10,0]}):0},
   {scale:mode==='score'?v.interpolate({inputRange:[0,.48,1],outputRange:[.76,1.26,1]}):1},
 ]}}>{children}</Animated.View>;
}
function Badge({color,size}:{color:Identity;size:number}){
 return <Svg width={size} height={size} viewBox="0 0 16 16">
 <Path fill="#FFF6E6" d={color==='assassin'?'M4 1H12V3H14V10H12V14H10V12H9V14H7V12H6V14H4V10H2V3H4ZM4 5V8H7V5ZM9 5V8H12V5Z':color==='neutral'?'M5 1H11V7H5ZM3 9H13V11H15V15H1V11H3Z':'M5 1H11V4H13V5H15V7H1V5H3V4H5ZM3 8H7V10H3ZM9 8H13V10H9ZM1 15V12H5L8 15L11 12H15V15Z'} fillRule="evenodd"/>
 </Svg>;
}
type TileProps={word:string;id:number;face:Identity|null;archivedKey:boolean;revealed:boolean;missed:string;selected:boolean;allowed:boolean;width:number;height:number;onPick:(i:number)=>void;wrong:boolean};
const Tile=memo(function Tile({word,id,face,archivedKey,revealed,missed,selected,allowed,width,height,onPick,wrong}:TileProps){
 const {reduced}=useArcade();
 const [hover,setHover]=useState(false);
 const progress=useRef(new Animated.Value(reduced?1:0)).current;
 const old=useRef({revealed,missed});
 const flip=useRef(new Animated.Value(1)).current;
 const civilian=!!missed&&!revealed;
 const tint=face?ink[face]:civilian?ink.neutral:'#CFBFB9';
 const compact=height<62||width<85;
 const font=Math.max(11,Math.floor(Math.min(32,height*.34,width*.2)));
 const wordWidth=[...word].reduce((sum,c)=>sum+(/[IWML]/.test(c)?(c==='I'?.35:c==='L'?.6:1):.76),0);
 const split=width<94&&wordWidth*8.15>width-8&&height>=56;
 const mid=Math.ceil(word.length/2);
 const lines=split?[word.slice(0,mid),word.slice(mid)]:[word];
 const labelWidth=Math.max(...lines.map(line=>[...line].reduce((sum,c)=>sum+('IWML'.includes(c)?(c==='I'?.35:c==='L'?.6:1):.76),0)))*100;
 const size=Math.min(font,(height-19)/(split?2.45:1.28));
 useEffect(()=>{
   if(reduced){progress.setValue(1);return;}
   const animation=Animated.timing(progress,{toValue:1,delay:id*15,duration:230,useNativeDriver:native});
   animation.start();return ()=>animation.stop();
 },[progress,id,reduced]);
 useEffect(()=>{
   const changed=old.current.revealed!==revealed||old.current.missed!==missed;
   old.current={revealed,missed};
   if(!changed||reduced){flip.setValue(1);return;}
   flip.setValue(0);
   const sequence=Animated.timing(flip,{toValue:1,duration:570,useNativeDriver:native});
   sequence.start();return ()=>sequence.stop();
 },[revealed,missed,flip,reduced]);
 const neutral=face==='neutral'||civilian;
 const shake=wrong&&!neutral;
 const lift=useRef(new Animated.Value(0)).current;
 useEffect(()=>{
   if(reduced){lift.setValue(0);return;}
   const animation=Animated.timing(lift,{toValue:selected?-4:hover&&allowed?-2:0,duration:115,useNativeDriver:native});
   animation.start();return ()=>animation.stop();
 },[lift,reduced,selected,allowed,hover]);
 const dark=revealed||!!face;
 const accent=selected?A.gold:archivedKey?(face==='neutral'?'#948781':tint+'88'):hover&&allowed?A.green:tint;
 return <Animated.View style={{flex:1,minWidth:0,height:'100%',opacity:progress,transform:[
    {perspective:750},{translateY:progress.interpolate({inputRange:[0,1],outputRange:[12,0]})},
    {translateY:lift},{rotateZ:neutral?flip.interpolate({inputRange:[0,.4,.65,1],outputRange:['0deg','0deg','-7deg','0deg']}):'0deg'},
    {rotateY:flip.interpolate({inputRange:[0,.2,.6,1],outputRange:['0deg','90deg','0deg','0deg']})},
    {translateX:shake?flip.interpolate({inputRange:[0,.42,.55,.67,.8,1],outputRange:[0,0,-6,5,-3,0]}):0},
    {scale:flip.interpolate({inputRange:[0,.22,.52,1],outputRange:neutral?[1,.82,.94,1]:[1,.88,1.06,1]})}
 ]}}>
   <Pressable testID={'code-tile-'+id} accessibilityRole="button" disabled={!allowed}
    accessibilityLabel={word+(face?', '+labels[face]:'')+(revealed?', identifié':'')+(missed?', essai '+missed:'')}
    accessibilityState={{selected,disabled:!allowed}} onHoverIn={()=>setHover(true)} onHoverOut={()=>setHover(false)}
    onPress={()=>onPick(id)} style={({pressed})=>[s.tile,{
      backgroundColor:selected?'#FFE8AB':face?(archivedKey?archived[face]:fill[face]):civilian?'#E7D7B5':'#F7F1DE',
      borderColor:accent,borderWidth:selected?3:2,borderBottomWidth:archivedKey?2:compact?3:5,
      transform:[{translateY:reduced?0:pressed?3:0}],
    }]}>
    <View pointerEvents="none" style={[s.top,{top:compact?1:4}]}>
      <Text style={{fontFamily:A.mono,fontSize:compact?8:11,color:dark&&!selected?'#FFF5EB':'#645672'}}>{String(id+1).padStart(2,'0')}</Text>
      <Text style={{fontFamily:A.bold,fontSize:compact?9:12,color:dark&&!selected?'#FFF5EB':'#4F4166'}}>{selected?'◆':archivedKey?'✓ '+(face?symbol[face]:''):face?symbol[face]:'···'}</Text>
    </View>
    <View pointerEvents="none">{lines.map((line,i)=><Svg key={i} width={Math.max(1,width-8)} height={Math.max(1,size*1.25)}
      viewBox={'0 0 '+Math.max(labelWidth,100*(width-8)/Math.max(size,1))+' 125'} preserveAspectRatio="none">
       <Lettering x="50%" y={97} textAnchor="middle" fontFamily={A.bold} fontSize={100} fill={archivedKey&&!selected?'#D4CAD7':dark&&!selected?'#FFF7E9':'#211936'}>{line}</Lettering>
    </Svg>)}</View>
    <View pointerEvents="none" style={s.mark}>
      {archivedKey&&face==='neutral'&&<View style={{width:16,height:2,backgroundColor:ink.neutral}}/>}
      {revealed&&face&&(!archivedKey||face!=='neutral')&&<Badge size={compact?9:Math.min(height*.21,24)} color={face}/>}
      {(!compact||!!missed||!!face&&height>=72&&width>=72)&&<Text style={{fontFamily:A.bold,fontSize:compact?8:10,color:dark&&!selected?A.text:'#594472'}}>
        {revealed&&face?labels[face].toUpperCase():missed?'○ '+missed:selected?'CHOIX':face?(compact?'':'CLÉ · ')+labels[face].toUpperCase():''}
      </Text>}
    </View>
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{borderWidth:4,borderColor:neutral?ink.neutral:shake?A.gold:ink[face??'green'],opacity:flip.interpolate({inputRange:[0,.4,1],outputRange:[0,1,0]})}]}/>
   </Pressable>
 </Animated.View>;
});

export default function CodeGrid({state,showKey,selection,choose,disabled}:{state:CNState;showKey:boolean;selection:number|null;choose:(i:number)=>void;disabled:boolean}){
 const {room:r,myId,privateKey}=state;
 const me=r.players.find(p=>p.id===myId)!;
 const penalty=r.stage==='penalty'&&me.team===r.team&&me.role==='spy';
 const [box,setBox]=useState({width:346,height:360});
 const gap=box.width<500||box.height<310?3:box.width>1100?10:6;
 const width=(box.width-4*gap)/5,height=(box.height-4*gap)/5;
 const {reduced}=useArcade();
 const shock=useRef(new Animated.Value(1)).current;
 const hit=r.action?.color==='assassin';
 useEffect(()=>{
   if(!hit||reduced){shock.setValue(1);return;}
   shock.setValue(0);
   const anim=Animated.timing(shock,{toValue:1,duration:980,useNativeDriver:native});
   anim.start();return ()=>anim.stop();
 },[hit,reduced,shock]);
 return <View style={{flex:1,gap,minHeight:0,minWidth:0}} testID="code-grid" onLayout={({nativeEvent:{layout}})=>setBox({width:layout.width,height:layout.height})}>
   {[0,1,2,3,4].map(y=><View key={y} style={{flex:1,flexDirection:'row',gap,minHeight:0}}>
     {r.board.slice(y*5,y*5+5).map((b,x)=>{
       const i=y*5+x;
       const allowed=!disabled&&!b.revealed&&!!me.team&&!b.missed.includes(me.team)&&(state.canGuess||penalty&&privateKey?.[i]===me.team);
       const face=b.revealed??(showKey||penalty?privateKey?.[i]??null:null);
       return <Tile key={i} id={i} word={b.word} width={width} height={height} face={face}
          archivedKey={!!privateKey&&(showKey||penalty)&&(!!b.revealed||b.missed.some(t=>t!==me.team))}
          revealed={!!b.revealed}
          wrong={b.revealed==='neutral'||b.revealed==='assassin'||(r.mode==='classic'&&r.action?.index===i&&r.action.team!==b.revealed)}
          missed={b.missed.map((t:Team)=>t==='red'?'A':'B').join('+')} selected={selection===i} allowed={allowed} onPick={choose}/>;
     })}
   </View>)}
   {hit&&!reduced&&<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,s.blackout,{opacity:shock.interpolate({inputRange:[0,.2,.68,1],outputRange:[0,1,1,0]})}]}>
     <Animated.View style={{alignItems:'center',transform:[{scale:shock.interpolate({inputRange:[0,.38,1],outputRange:[.3,1.2,1]})}]}}>
       <Badge color="assassin" size={76}/><Text style={{fontFamily:A.bold,color:A.red,fontSize:26,letterSpacing:4}}>ASSASSIN</Text>
     </Animated.View>
   </Animated.View>}
 </View>;
}
const s=StyleSheet.create({
 tile:{flex:1,alignItems:'center',justifyContent:'center',borderRadius:6},
 top:{position:'absolute',left:4,right:4,flexDirection:'row',justifyContent:'space-between'},
 mark:{position:'absolute',bottom:1,flexDirection:'row',alignItems:'center',gap:4},
 blackout:{backgroundColor:'#100A1FDF',alignItems:'center',justifyContent:'center'},
});
