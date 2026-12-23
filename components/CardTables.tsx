import React,{useEffect,useRef,useState} from 'react';
import {Animated,Platform,Pressable,StyleSheet,TextInput,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import MatchTable,{TableProps} from './MatchTable';
import {useServerTime,MatchClock} from './MatchJournal';
import {useArcade} from './ArcadeUI';
import SkinAvatar from './SkinAvatar';
import Text from './Text';
import {ARCADE as A,arcadeGame,arcadeStyles as a} from '../game/arcade';
import type {Skin} from '../game/skins';

type Game='belote'|'french'|'poker';
type Seat={id:string;name:string;skin:Skin;score:number;won:number;label:string;count:number;connected:boolean};
type Bet={bet:number;fold:boolean;out:boolean;cards?:string[];gain?:number;best?:{cards:string[];label:string}};
type Table={id:Game;players:Seat[];active:number|null;stage:string;deadline:number;clock:MatchClock;
 v:{dealer:number;best?:number;message:string;trick:{i:number;card:string}[];trump?:string;turn:number;offer?:string;
 taker?:number;partner?:number;contract:string;call?:string;dog?:string[];size:number;bank:number;points:number[];bonus:number[];
 handfuls?:{i:number;cards:string[]}[];slam?:boolean;shown?:string[];
 seats:Bet[];small:number;big:number;sb:number;bb:number;board:string[];price:number;pot:number;pots:number[];street:string;awards?:string[]}};
type Moves={choices?:string[];cards?:string[];amount?:number;forced?:number;levels?:number[];pool?:string[];shown?:string[];call:number;min:number;max:number;raise:boolean};
type Data={room:Table;hand:string[];moves:Moves;myId:string};
const help={
 belote:'Les partenaires se font face. Au premier tour, prenez la couleur proposée ou passez. Au second, choisissez une autre couleur. Huit passes donnent une nouvelle distribution.\n\nFournissez la couleur. À l’atout, montez si possible. À défaut de couleur, coupez et surcoupez si possible, sauf si votre partenaire tient le pli. À l’atout, le Valet puis le 9 dominent l’As.\n\nRoi et Dame d’atout ensemble rapportent automatiquement 20 points. Dernier pli +10 ou +100 au capot. Il faut dépasser la défense. À égalité, la part des preneurs est reportée. En chute, la défense marque les points du jeu, la belote reste acquise.',
 french:'Enchérissez ou passez. Prise ×1, Garde ×2, Sans ×4 (chien pour la prise), Contre ×6 (chien pour la défense). À cinq, appelez un Roi avant le chien. Avec les quatre Rois, vous pouvez descendre aux Dames, puis Cavaliers et Valets. Ne commencez pas dans la couleur appelée sauf avec la carte appelée.\n\nÉcartez sans Rois ni bouts et sans atouts sauf nécessité. Fournissez ou coupez, montez à l’atout. L’Excuse reste normalement à son camp sauf au dernier pli. Une poignée doit être montrée avant votre première carte.\n\nAvec 0, 1, 2 ou 3 bouts, il faut 56, 51, 41 ou 36 points. Petit au bout ±10 avant multiplication. Poignées 20, 30 ou 40 pour le camp gagnant. Chelem annoncé +400 ou −200, spontané +200.',
 poker:'Jetons de jeu uniquement. Composez la meilleure main de cinq cartes avec vos deux cartes et les cinq communes. Le bouton D tourne, les blindes sont automatiques. En tête-à-tête le bouton pose la petite blinde et parle en premier avant le flop.\n\nLe montant choisi inclut votre mise du tour. Un tapis court ne rouvre la relance que si la hausse cumulée le permet. Les pots sont partagés séparément, jetons impairs dans l’ordre après le bouton.\n\nDe faible à fort · hauteur, paire, double paire, brelan, quinte, couleur, full, carré, quinte flush, royale. En libre, les tapis vides sont rechargés au début de la main suivante.'
};
function Key({title,on,off=false,tint=A.green,small=false,caption}:{caption?:string;title:string;on:()=>void;off?:boolean;tint?:string;small?:boolean}){
 return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={off} onPress={on}
  style={({pressed})=>[s.key,{minHeight:small?35:43,borderColor:tint,opacity:off?.44:1,backgroundColor:pressed?tint:'#191933'}]}>
  {({pressed})=><Text numberOfLines={1} adjustsFontSizeToFit style={[s.bold,{color:pressed?A.bg:tint,fontSize:small?11:13}]}>{caption??title}</Text>}
 </Pressable>;
}
function Settings({state,send,busy,connected}:Pick<TableProps,'state'|'send'|'busy'|'connected'>){
 const {room:r,myId}=state;
 const o=r.options,locked=r.hostId!==myId||busy||!connected;
 const [custom,set]=useState<Record<string,string>>({});
 function group(k:string,label:string,values:(string|number)[],numeric=false){
  const change=(value:string|number)=>send('settings',{key:k,value});
  const name=(x:string|number)=>k==='partner'?r.players.find((p:Seat)=>p.id===x)?.name??'Aléatoire':x===0?(k==='every'?'Fixes':'Libre'):String(x);
  return <View style={{gap:6}}>
   <Text style={a.label}>{label} · {name(o[k])}</Text>
   <View style={[s.row,{flexWrap:'wrap'}]}>{values.map(x=><Key key={x} title={name(x)} tint={x===o[k]?A.green:A.muted} off={locked||x===o[k]} on={()=>change(x)}/>)}
    {numeric&&r.hostId===myId&&<><TextInput accessibilityLabel={label} keyboardType="number-pad" placeholder="Autre" placeholderTextColor={A.muted}
     value={custom[k]??''} onChangeText={x=>set({...custom,[k]:x.replace(/\D/g,'')})} style={s.input}/>
     <Key title="OK" off={locked||!custom[k]} on={()=>change(Number(custom[k]))}/></>}
   </View>
  </View>;
 }
 return <>
  {o.goal!==undefined&&<>
   {group('partner','Partenaire de l’hôte',['random',...r.players.filter((p:Seat)=>p.id!==r.hostId).map((p:Seat)=>p.id)])}
   {group('goal','Objectif',[501,701,1001],true)}
   <Text style={a.body}>Classique sans annonces supplémentaires · Belote-Rebelote automatique et litige.</Text>
  </>}
  {o.rounds!==undefined&&<>{group('rounds','Donnes jouées',[0,1,3,5,10],true)}<Text style={a.body}>Le nombre de joueurs détermine la taille du chien et les poignées. En libre, l’hôte arrête la partie.</Text></>}
  {o.stack!==undefined&&<>
   {group('mode','Format',['Tournoi','Libre'])}
   <Text style={a.body}>Jetons sans valeur. En libre, les joueurs à zéro repartent avec le tapis de départ.</Text>
   {group('stack','Tapis',[500,1000,2000],true)}
   {group('big','Grosse blinde · petite à moitié',[10,20,50],true)}
   {group('every','Doublement en mains',[0,5,10,20],true)}
  </>}
  {group('seconds','Temps par action (s)',[0,15,30,60,120,180])}
  <Text style={a.body}>Délai dépassé ou absence prolongée · {o.stack?'parole si possible, sinon abandon.':'passe, première carte autorisée ou écart automatique.'}</Text>
 </>;
}
function Motion({children,from=0,x=0,collect=false,delay=0,flip=false}:{children:React.ReactNode;from?:number;x?:number;collect?:boolean;delay?:number;flip?:boolean}){
 const {reduced}=useArcade(),p=useRef(new Animated.Value(reduced?1:0)).current;
 useEffect(()=>{
  if(reduced){p.setValue(1);return}
  p.setValue(0);
  const t=Animated.timing(p,{toValue:1,duration:collect?410:270,delay,useNativeDriver:Platform.OS!=='web'});
  t.start();return ()=>t.stop();
 },[p,reduced,collect,delay]);
 const tween=(n:number)=>p.interpolate({inputRange:[0,1],outputRange:collect&&!reduced?[0,n]:[n,0]});
 return <Animated.View style={{opacity:collect&&!reduced?p.interpolate({inputRange:[0,.8,1],outputRange:[1,1,0]}):p,
 transform:[{perspective:700},{translateY:tween(from)},{translateX:tween(x)},{rotateY:p.interpolate({inputRange:[0,1],outputRange:[flip?'88deg':'0deg','0deg']})}]}}>{children}</Animated.View>;
}
function Card({c,w,selected=false,h=w*1.4}:{c:string;w:number;selected?:boolean;h?:number}){
 const back=c==='?',special=c[0]==='T'||c==='EX';
 const ink=back?A.muted:special?A.gold:'♥♦'.includes(c[0])?'#B81E44':'#1C1A35';
 const font=Math.min(h*.45,w*.56);
 return <View style={{width:w,height:h,borderRadius:Math.min(7,w/7),borderWidth:selected?3:1,borderColor:selected?A.gold:back?'#76669E':special?'#BF91F3':'#E3D7C6',
  backgroundColor:back?'#282042':special?'#412D62':'#FFF6E6',alignItems:'center',justifyContent:'center'}}>
  {w>=32&&<View pointerEvents="none" style={{position:'absolute',inset:3,borderWidth:1,borderRadius:4,borderColor:back?'#736296':special?'#AA83CF':'#D6B78780'}}/>}
  {back&&<View style={{position:'absolute',width:w*.56,height:w*.56,borderWidth:1,borderColor:'#9D79BF',transform:[{rotate:'45deg'}]}}/>}
  <Text style={{fontFamily:A.bold,fontSize:font,color:ink,lineHeight:font*1.1}}>{back?'◇':c==='EX'?'EX':c.slice(1)}</Text>
  <Text style={{fontFamily:A.bold,fontSize:font*.88,color:ink,lineHeight:font}}>{back?'':special?'✦':c[0]}</Text>
 </View>;
}
function Timer({r}:{r:Table}){
 const now=useServerTime(r.clock);
 return <Text style={[s.note,{color:A.gold}]}>{Math.max(0,Math.ceil((r.deadline-now)/1000))}s</Text>;
}
function Betting({m,r,go,flat}:{m:Moves;r:Table;go:(d:Record<string,unknown>)=>void;flat:boolean}){
 const {v}=r,[raise,toggle]=useState(false),[raw,set]=useState(String(Math.min(m.min,m.max)));
 const low=Math.min(m.min,m.max),x=Number(raw);
 const [bar,size]=useState(120);
 if(!raise)return <View style={s.row}>
  <Key title="Se coucher" tint={A.red} on={()=>go({choice:'fold'})}/>
  <Key title={m.call?'Suivre '+m.call:'Parole'} on={()=>go({choice:'call'})}/>
  {m.raise&&<Key title={v.price?'Relancer':'Miser'} tint={A.gold} on={()=>toggle(true)}/>}
 </View>;
 const fraction=(x-low)/Math.max(1,m.max-low);
 const update=(pos:number)=>set(String(low+Math.round(Math.max(0,Math.min(1,pos/bar))*(m.max-low))));
 return <View style={{gap:3,flex:flat?1:undefined,width:flat?undefined:'100%',maxWidth:570}}>
  <View style={s.row}>
   {['Min','½ pot','¾ pot','Pot','Tapis'].map((t,i)=>{
    const amount=[low,...[.5,.75,1].map(f=>v.price+Math.floor(f*(v.pot+m.call))),m.max][i];
    return <Key key={t} title={t} small off={amount<low||amount>m.max} tint={i===4?A.gold:A.blue} on={()=>set(String(amount))}/>;
   })}
  </View>
  <View style={s.row}>
   <Key small title="×" on={()=>toggle(false)}/>
   <View accessibilityRole="adjustable" accessibilityLabel="Montant" style={{flex:1,height:40,justifyContent:'center'}}
    onLayout={e=>size(e.nativeEvent.layout.width)} onStartShouldSetResponder={()=>true} onResponderGrant={e=>update(e.nativeEvent.locationX)}
    onResponderMove={e=>update(e.nativeEvent.locationX)}>
    <View pointerEvents="none" style={{height:6,backgroundColor:A.line}}><View style={{height:6,width:Math.max(0,Math.min(1,fraction))*bar,backgroundColor:A.gold,borderRightWidth:5,borderColor:A.text}}/></View>
   </View>
   <TextInput accessibilityLabel="Mise totale" keyboardType="number-pad" style={s.input} value={raw} onChangeText={t=>set(t.replace(/\D/g,''))}/>
   <Key small title={x===m.max?'Tapis ✓':'Valider'} off={x<low||x>m.max} on={()=>go({choice:'raise',amount:x})}/>
  </View>
 </View>;
}
function PlayArea({data,go,w,h,flat,poker}:{data:Data;go:(d:Record<string,unknown>)=>void;w:number;h:number;flat:boolean;poker:boolean}){
 const {hand,moves:m,room:r}=data;
 const [chosen,set]=useState<string[]>([]),[level,announce]=useState(0);
 const amount=m.amount||level||1, multi=!!(level||m.amount);
 const cards=level?[...hand,...m.shown??[]]:hand;
 const allowed=level?m.pool:m.cards;
 const rows=poker?1:Math.max(1,Math.ceil(cards.length/Math.max(8,Math.floor(w/33))));
 const count=Math.ceil(cards.length/rows);
 const maxH=Math.floor(Math.min(poker&&flat?65:116,(h-(poker?flat?4:90:66))/rows-3));
 const cardW=Math.floor(Math.min(maxH*.76,(w-5)/Math.max(count,1)-3));
 const cardH=Math.min(maxH,Math.floor(cardW*1.65));
 const title=m.amount?'Écart '+chosen.length+'/'+amount:level?'Poignée '+chosen.length+'/'+level:chosen.length?'Jouer '+chosen[0]:'Jouer';
 const valid=chosen.length===amount&&(!m.amount||chosen.filter(c=>c.startsWith('T')).length===m.forced)&&(!level||!chosen.includes('EX')||m.pool?.length===level);
 const confirm=()=>go(multi?{cards:chosen}:{card:chosen[0]});
 const betting=m.call!==undefined;
 return <View style={[s.hand,{width:w,height:h,flexDirection:poker&&flat?'row':'column'}]}>
  <View style={{gap:3}}>
   {Array.from({length:rows},(_,j)=><View key={j} style={[s.row,{gap:3}]}>
    {cards.slice(j*count,(j+1)*count).map((c,k)=>{
     const enabled=allowed?.includes(c),selected=chosen.includes(c),gold=poker&&r.v.seats.some(b=>b.gain&&b.best?.cards.includes(c));
     return <Motion key={c} from={-22} delay={(j*count+k)*13}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Carte '+c} accessibilityState={{selected,disabled:!enabled}} disabled={!enabled}
       onPress={()=>set(selected?chosen.filter(x=>x!==c):!multi?[c]:chosen.length<amount?[...chosen,c]:chosen)}
       style={({pressed})=>({opacity:allowed&&!enabled?.48:1,transform:[{translateY:selected?-4:pressed?2:0}]})}>
       <Card c={c} w={cardW} h={cardH} selected={selected||gold}/>
      </Pressable>
     </Motion>;
    })}
   </View>)}
  </View>
  {betting?<Betting m={m} r={r} go={go} flat={flat}/>:allowed?<View style={s.row}>
   {!level&&m.levels?.map(x=><Key small key={x} title={'✦ '+x} on={()=>{set([]);announce(x)}}/>)}
   {!!level&&<Key title="Annuler" on={()=>{set([]);announce(0)}}/>}
   <Key title={title} off={!valid} on={confirm}/>
  </View>:<Text numberOfLines={1} style={[s.note,{flexShrink:1}]}>{poker&&r.v.message?r.v.message:r.stage==='end'?r.v.message:r.v.message&&r.stage==='trick'?r.v.message:m.choices?(r.stage==='call'?'Appelle ton partenaire':r.v.offer?'Prendre ou passer ?':'Choisis sur la table'):r.active!==null?r.players[r.active]?.name+' joue…':r.v.message||'Résolution…'}</Text>}
 </View>;
}
function Board({state,width,height,send,busy,connected,id}:TableProps&{id:Game}){
 const data:Data=state,{room:r,myId,moves:m}=data,{v,players}=r;
 const {beep}=useArcade();
 const poker=id==='poker',bel=id==='belote',n=players.length;
 const mine=players.findIndex(p=>p.id===myId);
 const w=Math.min(width,1340),flat=height<490&&width>=540;
 const side=flat&&!poker,ww=side?Math.floor(w*.53):w;
 const hh=side?height:Math.floor(height*(poker?(flat?.70:.69):id==='french'?.54:.64));
 const accent=arcadeGame(id).accent;
 const go=(d:Record<string,unknown>)=>{if(connected&&!busy){beep();send('act',d)}};
 const active=r.active===null?null:players[r.active];
 const relative=(i:number)=>(i-mine+n)%n;
 const compact=hh<320;
 const seatH=poker?Math.min(flat?52:82,Math.floor(hh*.21)):compact?44:56;
 const seatW=Math.min(poker?185:165,Math.floor(ww/(poker?Math.max(3,Math.ceil(n/2)):3.7))-3);
 function position(i:number){
  const k=relative(i);
  if(poker){
   const bottom=Math.floor(n/2),top=n-bottom;
   const start=-Math.floor((bottom-1)/2);
   const j=(k-start+n)%n;
   return j<bottom?{x:ww*(1-(j+.5)/bottom),y:hh-seatH/2-2}:{x:ww*(j-bottom+.5)/top,y:seatH/2+2};
  }
  if(!k)return {x:ww/2,y:hh-seatH/2-2};
  if(n===3)return {x:ww*(k===1?.26:.74),y:seatH/2+2};
  if(k===1||k===n-1)return {x:k===1?seatW/2+2:ww-seatW/2-2,y:hh/2};
  return {x:n===4?ww/2:ww*(k===2?.32:.68),y:seatH/2+2};
 }
 const midW=poker||n===3?ww-8:ww-seatW*2-8,midH=hh-seatH*2-8;
 const tableCard=Math.floor(Math.min((midW-10)/(poker?5:n)-3,90,(midH-(poker?45:50))*.63));
 const collected=r.stage==='trick'||r.stage==='score';
 const destination=v.best==null?null:position(v.best);
 const menu=m.choices;
 const status=poker?v.street+' · '+v.small+'/'+v.big:bel?(v.trump?'Atout '+v.trump:'Tour '+v.turn):v.contract+(v.call?' '+v.call:'')+(v.slam?' · Chelem':'');
 const who=(v.taker!=null?' · '+players[v.taker]?.name:'')+(v.partner!=null?' + '+players[v.partner]?.name:'');
 const result=destination&&r.stage==='trick'?players[v.best!]?.name+' remporte le pli':v.message||(active?active.name+' · '+(r.stage==='discard'?'écart':r.stage==='call'?'appel':r.stage==='slam'?'chelem ?':r.stage==='bid'?'enchères':'à jouer'):'');
 const compactSeat=seatW<106||seatH<50;
 return <View style={{alignSelf:'center',width:w,height,flexDirection:side?'row':'column'}} testID="card-table">
  <LinearGradient colors={poker?['#211F32','#173747','#211F32']:bel?['#122832','#1B5143','#122832']:['#201935','#463362','#201935']} style={{width:ww,height:hh,borderRadius:22}}>
   <View pointerEvents="none" style={{position:'absolute',inset:Math.min(33,hh*.1),borderWidth:2,borderRadius:Math.min(hh,ww)/2,borderColor:accent+'45'}}/>
   {players.map((p,i)=>{
    const {x,y}=position(i),b=v.seats?.[i],focus=i===r.active,win=v.best===i||!!b?.gain;
    const tone=win?A.gold:focus?accent:i===mine?A.blue:A.text;
    const tag=poker?(i===v.dealer?'D':'')+(i===v.sb?' SB':i===v.bb?' BB':''):bel?(i%2?'B':'A'):i===v.taker?'P':i===v.partner?'★':'';
    const sub=poker?b.out?'Sorti':b.fold?'Couché':b.gain?'+'+b.gain:!p.score?'Tapis '+b.bet:b.bet?'● '+b.bet:p.label: p.label||p.won+' plis · '+p.count+' c.';
    return <View key={p.id} style={[s.seat,{left:x-seatW/2,top:y-seatH/2,width:seatW,height:seatH,borderColor:focus||win?tone:'#565171',backgroundColor:focus?'#273948':'#121426'}]}>
     <View style={[s.row,{gap:2}]}>
      {seatH>=50&&!b?.cards&&<SkinAvatar skin={p.skin} size={compactSeat?16:21}/>}
      <Text numberOfLines={1} style={[s.bold,{flexShrink:1,color:tone,fontSize:compactSeat?11:13}]}>{focus?'▶':win?'★':''}{p.name}</Text>
     </View>
     <Motion key={p.score+'-'+tag} from={-5}><Text numberOfLines={1} style={[s.note,{color:tone,fontSize:compactSeat?10:12}]}>{tag} {p.score}{b?.gain&&!compactSeat?' +'+b.gain:''}</Text></Motion>
     {b?.cards?<Motion flip><View style={[s.row,{gap:2}]}>{b.cards.map(c=><Text key={c} style={{fontSize:seatH>60?14:10,fontFamily:A.bold,borderRadius:3,color:'♥♦'.includes(c[0])?'#AB163D':'#161830',backgroundColor:b.gain&&b.best?.cards.includes(c)?A.gold:'#FFF2DD'}}>{c}</Text>)}</View></Motion>:<Text numberOfLines={1} style={[s.note,{fontSize:compactSeat?10:12}]}>{!p.connected?'Absent':sub}</Text>}
    </View>;
   })}
   <View style={[s.hub,{width:midW,height:midH,top:seatH+4,left:(ww-midW)/2}]}>
    <View style={s.row}><Text adjustsFontSizeToFit numberOfLines={1} style={[s.bold,{color:accent,flexShrink:1}]}>{status+who}</Text>{!!r.deadline&&active&&<Timer r={r}/>}</View>
    {poker?<View style={s.row}>
     {Array.from({length:5},(_,k)=>{
      const c=v.board[k];
      return <Motion key={c??k} flip delay={k<3?k*55:0}><Card c={c??'?'} w={tableCard} selected={v.seats.some(b=>b.gain&&b.best?.cards.includes(c))}/></Motion>;
     })}
    </View>:v.trick.length?<View style={[s.row,{gap:2}]}>
     {v.trick.map(({i,card},k)=>{
      const source=position(i),offset=(k-(v.trick.length-1)/2)*(tableCard+2);
      return <Motion key={card} x={collected&&destination?destination.x-ww/2-offset:0} from={collected&&destination?destination.y-hh/2:0}
       collect={collected} delay={collected?r.stage==='score'?4300:2220:0}>
       <View style={{alignItems:'center',width:tableCard}}>
        <Motion from={source.y-hh/2} x={source.x-ww/2-offset}><Card c={card} w={tableCard} selected={v.best===i}/></Motion>
        <Text numberOfLines={1} style={[s.note,{maxWidth:'100%',color:v.best===i?A.gold:A.text,fontSize:10}]}>{players[i]?.name}</Text>
       </View>
      </Motion>;
     })}
    </View>:v.offer?<Motion flip><Card c={v.offer} w={Math.min(62,Math.max(30,(midH-93)*.61))}/></Motion>:
    v.dog?<View style={[s.row,{gap:2}]}>{v.dog.map(c=><Motion key={c} flip><Card c={c} w={Math.min(57,midW/v.size-3)}/></Motion>)}</View>:
    !menu&&<View style={{alignItems:'center',gap:6}}>
     {!bel&&<View style={[s.row,{gap:2}]}>{Array.from({length:v.size},(_,i)=><Motion key={i} delay={i*40} from={-20}><Card c="?" w={Math.min(32,midW/v.size-3)}/></Motion>)}</View>}
     <Text style={s.note}>{bel?'Atout '+(v.trump??'…'):r.stage==='discard'?'Aucun Roi ni bout':'Chien · '+v.size+' cartes'}</Text>
    </View>}
    {poker?<Text numberOfLines={1} style={[s.bold,{color:A.gold}]}>{v.awards?'Gains':'◉ '+v.pot+(v.pots.length>1?' · '+v.pots.join(' / '):'')}</Text>:
     menu?<View style={[s.row,{flexWrap:'wrap',gap:3}]}>{menu.map(c=><Key key={c} title={c} caption={bel&&v.turn===1&&c!=='Passer'?'Prendre '+c:c} small tint={c==='Passer'?A.muted:accent} on={()=>go({choice:c})}/>)}</View>:
     <Text style={s.note} numberOfLines={2}>{result}</Text>}
   </View>
   {poker&&v.seats.map((b,i)=>{
    const {x,y}=position(i);
    const top=y<hh/2;
    if(b.gain)return <View key={i+'win'} pointerEvents="none" style={{position:'absolute',left:x-9,top:top?seatH:hh-seatH-12}}><Motion x={ww/2-x} from={hh/2-y}><View style={s.chip}/></Motion></View>;
    if(!b.bet||b.cards)return null;
    return <View key={i+'-'+b.bet} style={{position:'absolute',left:x-7,top:top?seatH-2:hh-seatH-14}}>
     <Motion from={r.stage==='river'?hh/2-y:top?-30:30} x={r.stage==='river'?ww/2-x:0} collect={r.stage==='river'} delay={r.stage==='river'?400:0}><View style={s.chip}/></Motion>
    </View>;
   })}
  </LinearGradient>
  <PlayArea key={r.stage+'-'+r.active+'-'+v.handfuls?.length+'-'+data.hand.length} data={data} go={go} w={w-(side?ww:0)} h={side?height:height-hh} flat={flat} poker={poker}/>
 </View>;
}

export function cardGame(id:Game){
 function GameBoard(props:TableProps){return <Board {...props} id={id}/>}
 return function GameScreen(){return <MatchTable id={id} Board={GameBoard} Settings={Settings} rules={help[id]}/>};
}
const s=StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:5,maxWidth:'100%'},
 bold:{color:A.text,fontFamily:A.bold,fontSize:13,textAlign:'center'},
 note:{color:'#DDD7EC',fontFamily:A.bold,fontSize:12,textAlign:'center',maxWidth:'100%'},
 input:{width:75,height:40,fontFamily:A.mono,color:A.text,backgroundColor:A.inset,borderColor:A.violet,borderWidth:1,borderRadius:6,paddingHorizontal:5},
 key:{borderWidth:1,borderBottomWidth:3,borderRadius:7,justifyContent:'center',paddingHorizontal:7,minWidth:34,flexShrink:1},
 seat:{position:'absolute',borderRadius:9,borderWidth:1,alignItems:'center',justifyContent:'center',paddingHorizontal:2},
 hub:{position:'absolute',alignItems:'center',justifyContent:'space-evenly'},
 hand:{justifyContent:'space-evenly',alignItems:'center',backgroundColor:'#101024',borderRadius:12},
 chip:{width:15,height:15,borderRadius:8,borderColor:A.gold,borderWidth:3,backgroundColor:'#AE4564'}
});

