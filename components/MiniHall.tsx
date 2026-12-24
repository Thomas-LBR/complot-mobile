import React,{memo,useRef,useState} from 'react';
import {Pressable,ScrollView,StyleSheet,useWindowDimensions,View} from 'react-native';
import {Feather} from '@expo/vector-icons';
import {LinearGradient} from 'expo-linear-gradient';
import {ARCADE as A,ArcadeGame,GAME_CATALOG} from '../game/arcade';
import PixelArt,{PixelTitle} from './PixelArt';
import Text from './Text';
import {useArcade} from './ArcadeUI';

const filters:Record<string,string[]>={
 Tous:[],Cartes:['belote','poker','french','tarot','president','skyjo','chateau','complot','bang'],
 Stratégie:['chateau','bang','skyjo','codenames','complot','belote','poker'],
 Bluff:['undercover','signal','timebomb','complot','poker','bang','codenames'],
 Soirée:['shot','undercover','codenames','signal','timebomb','president','skyjo']
};
let bookmark={code:'',filter:'Tous',y:0,index:0};
export const lastSelection=(code:string)=>bookmark.code===code?bookmark.index:0;
const Art=memo(function Art({game:g}:{game:ArcadeGame}){return <View style={{height:'100%',aspectRatio:160/112,alignSelf:'center'}}><PixelArt game={g.id} accent={g.accent}/></View>});
const Cabinet=memo(function Cabinet({game:g,width,active,status,onPress,hostPick}:{game:ArcadeGame;width:number;active:boolean;status:string;onPress:()=>void;hostPick:boolean}){
 const tint=active?g.accent:'#59496F';
 return <Pressable testID={'cabinet-'+g.id} accessibilityRole="button" accessibilityLabel={'Sélectionner '+g.title} accessibilityState={{selected:active}}
  onPress={onPress} style={({pressed})=>({width,paddingVertical:4,transform:[{translateY:pressed?2:active?-2:0}]})}>
   <View style={[s.head,{backgroundColor:g.shade,borderColor:tint}]}>
    <View style={{flex:1}}><PixelTitle text={g.marquee} height={14} color={g.accent}/></View>
    {(active||hostPick)&&<Feather name={hostPick?'star':'check-circle'} size={14} color={hostPick?A.gold:g.accent}/>}
   </View>
   <View style={[s.case,{borderColor:tint}]}>
    <View style={[s.screen,{height:Math.min(96,Math.round(width*.46)),borderColor:g.accent+'75'}]}><Art game={g}/></View>
    <LinearGradient colors={['#504363','#282038']} style={[s.deck,{borderColor:tint}]}>
     <View style={{alignItems:'center'}}><View style={s.ball}/><View style={s.stem}/></View>
     <Text style={s.count}>{g.min===g.max?g.min:g.min+'–'+g.max} J</Text>
     <View style={s.row}>{[g.accent,A.pink,A.blue].map((c,i)=><View key={i} style={[s.dot,{backgroundColor:c}]}/>)}</View>
    </LinearGradient>
    <View style={s.base}>
     <Text numberOfLines={1} style={{color:status==='Disponible'?A.green:A.gold,fontFamily:A.bold,fontSize:11}}>{status}</Text>
    </View>
   </View>
   <View style={{height:3,marginHorizontal:5,backgroundColor:tint}}/>
 </Pressable>;
});
type Props={code:string;count:number;selected:number;host:boolean;preview?:string;disabled:boolean;choose:()=>void;select:(i:number)=>void};
export default function MiniHall({code,count,selected,host,preview,disabled,choose,select}:Props){
 const {width,height}=useWindowDimensions(),flat=height<510;
 const {beep}=useArcade();
 const handler=useRef(select);
 React.useEffect(()=>{handler.current=select},[select]);
 const choices=React.useMemo(()=>GAME_CATALOG.map((_,i)=>()=>{beep();handler.current(i)}),[beep]);
 const [filter,set]=useState(bookmark.code===code?bookmark.filter:'Tous');
 const saved=useRef(bookmark.code===code?bookmark.y:0);
 const ref=useRef<ScrollView>(null),offset=useRef(saved.current);
 const [space,resize]=useState(width-20);
 const game=GAME_CATALOG[selected],columns=space>=700?4:space>=510?3:space>=265?2:1;
 const item=Math.floor((space-10*(columns-1))/columns);
 const hostChoice=GAME_CATALOG.find(g=>g.id===preview);
 const status=(g:ArcadeGame)=>count>g.max?'Groupe trop grand':count<g.min?'Manque '+(g.min-count):'Disponible';
 const remember=()=>{bookmark={code,filter,y:offset.current,index:selected}};
 React.useEffect(()=>{return ()=>{bookmark={code,filter,y:offset.current,index:selected}}},[code,filter,selected]);
 return <View style={{flex:1,paddingHorizontal:9}}>
  <View style={[s.row,{height:flat?36:43,justifyContent:'space-between'}]}>
   {Object.keys(filters).map(k=><Pressable accessibilityRole="button" accessibilityState={{selected:k===filter}} key={k} onPress={()=>{
    set(k);saved.current=0;offset.current=0;ref.current?.scrollTo({y:0,animated:false});
   }} style={[s.filter,{borderColor:k===filter?A.green:A.line,backgroundColor:k===filter?'#163739':A.panel}]}>
    <Text numberOfLines={1} style={{fontSize:width<360?11:12,fontFamily:A.bold,color:k===filter?A.green:A.text}}>{k}</Text>
   </Pressable>)}
  </View>
  <ScrollView testID="arcade-grid" ref={ref} style={{flex:1}} contentContainerStyle={s.grid}
   onLayout={e=>resize(e.nativeEvent.layout.width)}
   onScroll={e=>{offset.current=e.nativeEvent.contentOffset.y}} scrollEventThrottle={32}
   onContentSizeChange={()=>{if(saved.current>0){ref.current?.scrollTo({y:saved.current,animated:false});saved.current=0}}}>
   {GAME_CATALOG.map((g,i)=>filter==='Tous'||filters[filter].includes(g.id)?
    <Cabinet key={g.id} game={g} width={item} active={selected===i} status={status(g)} hostPick={!host&&preview===g.id} onPress={choices[i]}/>:null)}
  </ScrollView>
  <View testID="arcade-dock" style={[s.dock,{borderColor:game.accent,flexDirection:flat?'row':'column'}]}>
   <View style={{gap:3,flex:flat?1:undefined}}>
    <View style={[s.row,{justifyContent:'space-between'}]}>
     <Text numberOfLines={1} style={{flexShrink:1,fontSize:15,fontFamily:A.bold,color:game.accent}}>{game.title}</Text>
     <Text style={s.count}>{status(game)}</Text>
    </View>
    <Text numberOfLines={1} style={s.pitch}>{game.pitch}</Text>
   </View>
   {host?<Pressable accessibilityRole="button" accessibilityLabel={'CONFIGURER · '+game.title} disabled={disabled||count>game.max}
    onPress={()=>{remember();choose()}} style={({pressed})=>[s.action,{backgroundColor:game.accent,opacity:disabled||count>game.max?.5:pressed?.75:1}]}>
    <Feather name="sliders" size={16} color={A.bg}/><Text style={{fontFamily:A.bold,color:A.bg}}>{count>game.max?'Groupe trop grand':'Configurer'}</Text>
    <Feather name="chevron-right" size={18} color={A.bg}/>
   </Pressable>:<Text style={[s.pitch,{color:A.gold}]}>{hostChoice?'★ Choix de l’hôte · '+hostChoice.title:'L’hôte choisit le jeu'}</Text>}
  </View>
 </View>;
}
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',gap:4},grid:{flexDirection:'row',flexWrap:'wrap',columnGap:10,rowGap:4,paddingTop:6,paddingBottom:10},
 head:{flexDirection:'row',gap:4,alignItems:'center',height:30,borderWidth:2,borderBottomWidth:4,paddingHorizontal:6,borderTopLeftRadius:5,borderTopRightRadius:5},
 case:{backgroundColor:'#221D32',marginHorizontal:5,borderLeftWidth:3,borderRightWidth:3,paddingTop:5},
 screen:{marginHorizontal:6,borderWidth:2,backgroundColor:'#0B0B16',padding:2},
 deck:{marginHorizontal:-6,marginTop:4,height:24,borderWidth:1,borderBottomWidth:3,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:9},
 ball:{width:10,height:10,borderRadius:6,backgroundColor:'#FF7899',borderBottomWidth:2,borderBottomColor:'#AB3263'},
 stem:{width:4,height:5,backgroundColor:A.muted},dot:{width:8,height:8,borderRadius:4,borderBottomWidth:2,borderBottomColor:'#151126'},
 count:{fontSize:11,color:A.text,fontFamily:A.mono},base:{alignItems:'center',justifyContent:'center',height:21},
 filter:{flexShrink:1,height:'90%',minWidth:40,justifyContent:'center',alignItems:'center',paddingHorizontal:7,borderWidth:1,borderRadius:7},
 dock:{borderTopWidth:2,backgroundColor:'#18152B',padding:8,gap:6,alignItems:'stretch',marginBottom:3},
 pitch:{fontSize:12,fontFamily:A.bold,color:'#D6CCE7'},action:{height:44,paddingHorizontal:12,borderRadius:8,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9}
});

