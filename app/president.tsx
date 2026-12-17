import React,{useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,View} from 'react-native';
import MatchTable,{TableProps} from '../components/MatchTable';
import {useArcade} from '../components/ArcadeUI';
import Text from '../components/Text';
import {arcadeStyles as a,ARCADE as A} from '../game/arcade';

type Card={id:number;rank:number;suit:number};
type Player={id:string;name:string;count:number;connected:boolean};
type Cut={id:number;text:string;cards:Card[]};
const ranks=['3','4','5','6','7','8','9','10','V','D','R','A','2'];
const suits=['♠','♥','♣','♦'];
const rules='Vide ta main avant les autres. Ouvre avec une à quatre cartes de même valeur. Suis avec autant de cartes, à valeur égale ou supérieure. Le 2 est le plus fort. Si tous les autres passent, le dernier à avoir joué ouvre une nouvelle série. À tout moment, complète quatre cartes consécutives de même valeur pour couper et reprendre la main. À la manche suivante, les deux premiers échangent leurs cartes les plus faibles contre les plus fortes des deux derniers.';
function Board({state,busy,connected,send,width,height}:TableProps){
 const {room:r,myId}=state, hand:Card[]=state.hand, players:Player[]=r.players;
 const currentId=r.current;
 const [picked,setPicked]=useState<number[]>([]);
 const [notice,show]=useState<Cut|null>(null),last=useRef(r.cut?.id);
 const motion=useRef(new Animated.Value(0)).current,{reduced}=useArcade();
 useEffect(()=>setPicked([]),[currentId,r.round,r.cut?.id]);
 useEffect(()=>{
   if(!r.cut||last.current===r.cut.id)return;
   last.current=r.cut.id;
   show(r.cut);
   motion.setValue(0);
   Animated.timing(motion,{toValue:1,duration:reduced?0:430,useNativeDriver:Platform.OS!=='web'}).start();
 },[r.cut,motion,reduced]);
 useEffect(()=>{
   if(!notice)return;
   const timer=setTimeout(()=>show(null),1500);
   return ()=>clearTimeout(timer);
 },[notice]);
 const pile=r.pile,run:Card[]=pile?.run||[],turn=r.current===myId,enabled=connected&&!busy;
 const matching=hand.filter(c=>c.rank===run[0]?.rank);
 const cut=matching.length>0&&matching.length+run.length===4;
 const chosen=hand.filter(c=>picked.includes(c.id));
 const legal=chosen.length>0&&(!pile||chosen.length===pile.cards.length&&chosen[0].rank>=run[0].rank);
 const player=(id:string)=>players.find(p=>p.id===id)?.name;
 function title(i:number){
   return i===0?'Président':i===1?'Vice-président':i===players.length-2?'Secrétaire':i===players.length-1?'Trou du cul':'Citoyen';
 }
 const compact=height<340;
 const columns=width>=690?Math.max(hand.length,1):Math.min(7,Math.max(hand.length,1));
 const rows=Math.max(1,Math.ceil(hand.length/columns));
 const cardW=Math.floor(Math.min(96,(width-4*(columns-1))/columns,(height*.43/rows-5)*.75));
 function face(c:Card,w:number,held=false){
   const selected=held&&picked.includes(c.id),highlight=held&&cut&&matching.includes(c);
   const ink=c.suit%2?'#A22B4D':'#1E1A36';
   return <Pressable key={c.id} accessibilityRole="button" accessibilityState={{selected}}
    accessibilityLabel={ranks[c.rank]+' '+suits[c.suit]+(highlight?' · coupe':'')}
    disabled={!held||!turn||!enabled}
    onPress={()=>setPicked(selected?picked.filter(id=>id!==c.id):chosen[0]?.rank===c.rank?[...picked,c.id]:[c.id])}
    style={{width:w,height:Math.round(w*1.3),alignItems:'center',justifyContent:'center',borderRadius:5,borderWidth:2,
     borderColor:highlight?A.green:selected?A.gold:'#B69975',backgroundColor:selected?A.gold:highlight?A.green:'#F7EAD5',transform:[{translateY:selected?-5:0}]}}>
    <Text style={{fontFamily:A.bold,fontSize:Math.floor(w*.5),color:ink}}>{ranks[c.rank]}</Text>
    <Text style={{fontSize:Math.floor(w*.39),lineHeight:Math.floor(w*.46),color:ink}}>{suits[c.suit]}</Text>
   </Pressable>;
 }
 function button(label:string,allowed:boolean,action:()=>void,color:string){
   return <Pressable accessibilityRole="button" disabled={!enabled||!allowed} onPress={action} style={({pressed})=>({flex:1,maxWidth:260,height:42,alignItems:'center',justifyContent:'center',backgroundColor:color,opacity:!allowed||!enabled?.45:pressed?.75:1,borderBottomWidth:4,borderColor:'#0004'})}>
     <Text style={[a.label,{color:A.bg}]}>{label}</Text>
   </Pressable>;
 }
 const info=<Text numberOfLines={1} accessibilityLiveRegion="polite" style={[a.label,{color:A.green,textAlign:'center',lineHeight:21}]}>{notice?.text||(!pile?'Table libre':player(pile.playerId)+' · '+pile.cards.length+' × '+ranks[run[0].rank]+' · série '+run.length+'/4')}</Text>;
 if(r.phase==='finished')return <View style={{flex:1}}>
  <Text style={[a.label,{color:A.gold}]}>{notice?.text||(r.order.length?'Classement':'Manche interrompue')}</Text>
  <View style={{flexDirection:'row',flexWrap:'wrap'}}>{r.order.map((id:string,i:number)=><Text key={id} style={[a.label,{width:compact?'50%':'100%',padding:6}]}>{i+1}. {player(id)} · {title(i)}</Text>)}</View>
 </View>;
 const pileW=Math.max(27,Math.min(82,Math.floor((height*.48-(compact?55:82))/1.3)));
 return <View style={{flex:1,gap:5,justifyContent:'space-between'}} testID="president-table">
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:3}}>
   {players.map(p=><View key={p.id} style={{width:Math.floor(width/(width>=780?8:4))-4,backgroundColor:p.id===r.current?'#493956':A.panel,padding:4,flexDirection:'row'}}>
    <Text numberOfLines={1} style={[a.label,{flex:1,color:p.id===r.current?A.gold:A.text,fontSize:12}]}>{p.id===r.current?'▶ ':''}{p.id===myId?'Toi':p.name}</Text>
    <Text style={[a.label,{fontSize:12,color:A.blue}]}>{!p.connected?'…':!p.count?'✓':r.passed.includes(p.id)?'Passe':p.count}</Text>
   </View>)}
  </View>
  <View style={{flex:1,justifyContent:'center',alignItems:'center',backgroundColor:A.panel}}>
   <Text numberOfLines={1} style={[a.label,{color:A.gold}]}>{turn?'À toi de jouer':player(r.current)+' joue'}</Text>
   {info}
   <View style={{flexDirection:'row',gap:4}}>{run.map(c=>face(c,pileW))}</View>
   {notice&&!reduced&&<Animated.View pointerEvents="none" style={{position:'absolute',flexDirection:'row',gap:4,opacity:motion.interpolate({inputRange:[0,1],outputRange:[1,0]}),transform:[{translateX:motion.interpolate({inputRange:[0,1],outputRange:[0,65]})},{rotate:'9deg'}]}}>
    {notice.cards.map(c=>face(c,pileW))}
   </Animated.View>}
  </View>
  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:4,paddingTop:5}}>
   {hand.map(c=>face(c,cardW,true))}
   {!hand.length&&<Text style={a.label}>Tu as vidé ta main.</Text>}
  </View>
  <View style={{flexDirection:'row',justifyContent:'center',gap:5}}>
    {cut&&button('Couper !',true,()=>send('cut',{cards:matching.map(c=>c.id)}),A.green)}
    {turn&&button('POSER · '+chosen.length,legal,()=>send('play',{cards:chosen.map(c=>c.id)}),A.gold)}
    {turn&&button('PASSER',!!pile,()=>send('pass'),A.violet)}
  </View>
 </View>;
}
export default function President(){return <MatchTable id="president" rules={rules} Board={Board}/>}
