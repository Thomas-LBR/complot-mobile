import {useValidation} from '../components/Feedback';
import React,{useState,useRef} from 'react';
import {TextInput,ScrollView,StyleSheet,View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import Text from '../components/Text';
import SkinPicker from '../components/SkinPicker';
import {PixelTitle} from '../components/PixelArt';
import {ArcadeBackdrop,ArcadeButton,ArcadeSound,useArcade,useArcadeWidth} from '../components/ArcadeUI';
import {ARCADE as A,GAME_CATALOG,arcadeStyles as a} from '../game/arcade';

import ArcadeCabinet from '../components/ArcadeCabinet';
import RoomControls from '../components/RoomControls';
import SkinAvatar from '../components/SkinAvatar';
import {InviteRoom} from '../components/RoomParty';
import {useSecretRoom} from '../game/undercover';
import {switchGroup} from '../game/groupSession';
import type {Skin} from '../game/skins';

type Member={id:string;name:string;skin:Skin;connected:boolean};
export default function Salon(){
 const check=useValidation();
 const params=useLocalSearchParams<{code?:string;mode?:string}>();
 const [mounted,setMounted]=useState(false);
 React.useEffect(()=>setMounted(true),[]);
 const join=params.mode==='join'||!!params.code;
 const [name,setName]=useState(''),[code,setCode]=useState((params.code||'').toUpperCase());
 const [selected,setSelected]=useState(0),[moving,setMoving]=useState(false),[error,setError]=useState('');
 const scroll=useRef<ScrollView>(null),pageScroll=useRef<ScrollView>(null),selectionY=useRef(0);
 const width=useArcadeWidth(),mobile=width<700,cabinetWidth=mobile?Math.min(280,width-74):268;
 const {reduced,beep}=useArcade(),game=GAME_CATALOG[selected];
 const {state,connected,busy,send,error:issue}=useSecretRoom('salon');
 const room=state?.room,players:Member[]=room?.players||[],me=players.find(p=>p.id===state.myId);
 const host=!!room&&room.hostId===state.myId,disabled=busy||!connected||moving;
 async function choose(){
   setMoving(true);setError('');beep('launch');
   try {await switchGroup('salon',room.code,game.id);}
   catch(e){setError(e instanceof Error?e.message:'Réessaie.');setMoving(false);}
 }
 if(!mounted)return <SafeAreaView style={a.page}><ArcadeBackdrop/></SafeAreaView>;
 return <SafeAreaView style={a.page}><ArcadeBackdrop/>
 <RoomControls error={issue||error} code={room?.code} players={players} hostId={room?.hostId} myId={state?.myId} connected={connected} busy={busy}
 onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})}/>
 <ScrollView ref={pageScroll} keyboardShouldPersistTaps="handled" contentContainerStyle={[s.content,{paddingHorizontal:16}]}>

 {!room?<View style={[a.panel,{width:'100%',maxWidth:490,alignSelf:'center',borderColor:A.violet}]}>
   <PixelTitle text="SALON" height={34} color={A.pink}/>
   <Text style={a.heading}>{join?'Rejoindre le groupe':'Créer un salon'}</Text>
   <SkinPicker/>
   <Text style={a.label}>Ton pseudo</Text>
   <TextInput ref={check.field("name")} style={a.input} accessibilityLabel="Ton pseudo" maxLength={20} autoCorrect={false} value={name} onChangeText={v=>{check.clear();setName(v)}}/>{check.message("name")}
   {join&&<><Text style={a.label}>Code du salon</Text>
   <TextInput ref={check.field("code")} accessibilityLabel="Code du salon" autoCapitalize="characters" autoCorrect={false} maxLength={5} value={code}
    style={[a.input,{fontFamily:A.mono,letterSpacing:6,color:A.gold}]} onChangeText={v=>{check.clear();setCode(v.toUpperCase().replace(/[^A-Z0-9]/g,''))}}/>{check.message("code")}</>}
   <ArcadeButton label={!connected?'CONNEXION…':join?'REJOINDRE':'CRÉER LE SALON'} color={A.green}
   disabled={disabled} onPress={()=>{
       if(!name.trim())return check.invalid('name','Entre ton pseudo.');
       if(join&&code.length!==5)return check.invalid('code','Le code contient 5 caractères.');
       send(join?'join':'create',{name,code});
   }}/>
 </View>:<>
 <View style={s.top}>
  <View style={{gap:6}}><Text style={a.eyebrow}>CODE DU SALON</Text><Text selectable style={[s.credit,{letterSpacing:6,fontSize:32}]}>{room.code}</Text></View>
  <InviteRoom code={room.code}/><SkinPicker value={me?.skin} disabled={disabled} onChange={skin=>send('skin',{skin})}/><ArcadeSound/>
 </View>
 <View style={a.row}>{players.map(p=><View key={p.id} style={[a.row,{backgroundColor:A.panel,padding:8}]}>
 <SkinAvatar size={32} skin={p.skin}/><Text style={a.label}>{p.name}{p.id===room.hostId?' ★ Hôte':''}{!p.connected?' · absent':''}</Text></View>)}</View>
 <Text style={a.body}>{!connected?'Reconnexion…':host?'Choisis une borne puis ouvre sa configuration pour le groupe.':'Explore les jeux pendant que l’hôte choisit la borne.'}</Text>
<View style={s.section}><Text style={a.eyebrow}>CATALOGUE</Text><Text style={s.hint}>{mobile?'GLISSEZ POUR EXPLORER →':'SÉLECTIONNEZ UNE BORNE'}</Text></View>
 {mobile?<ScrollView ref={scroll} horizontal showsHorizontalScrollIndicator={false} snapToInterval={cabinetWidth+18} decelerationRate="fast" contentContainerStyle={{gap:18,paddingTop:10,paddingRight:width-cabinetWidth-32}} onMomentumScrollEnd={ev=>setSelected(Math.min(GAME_CATALOG.length-1,Math.max(0,Math.round(ev.nativeEvent.contentOffset.x/(cabinetWidth+18)))))}>{GAME_CATALOG.map((g,i)=><ArcadeCabinet key={g.id} game={g} index={i} width={cabinetWidth} selected={i===selected} onSelect={()=>{setSelected(i);scroll.current?.scrollTo({x:i*(cabinetWidth+18),animated:!reduced})}}/>)}</ScrollView>:<View style={s.hall}>{GAME_CATALOG.map((g,i)=><ArcadeCabinet key={g.id} game={g} index={i} width={cabinetWidth} selected={i===selected} onSelect={()=>{setSelected(i);pageScroll.current?.scrollTo({y:Math.max(0,selectionY.current-24),animated:!reduced})}}/>)}</View>}
 <View style={s.dots}>{GAME_CATALOG.map((g,i)=><View key={g.id} style={{width:i===selected?24:6,height:6,backgroundColor:i===selected?g.accent:'#4A3C59'}}/>)}</View>
 <View onLayout={ev=>{selectionY.current=ev.nativeEvent.layout.y}} style={[s.selection,{borderColor:game.accent}]}><View style={{flex:1,minWidth:220,gap:12}}><Text style={[a.eyebrow,{color:game.accent}]}>BORNE {String(selected+1).padStart(2,'0')} · {game.genre}</Text><PixelTitle text={game.marquee} color={game.accent} height={25}/><Text accessibilityRole="header" style={s.pitch}>{game.pitch}</Text><Text style={a.body}>{game.description}</Text><Text style={s.hint}>{game.min}–{game.max} JOUEURS · SALON PRIVÉ</Text></View><View style={{gap:12,width:mobile?'100%':260}}>
 {host?<ArcadeButton label={players.length>game.max?'GROUPE TROP GRAND':'CONFIGURER · '+game.title} color={game.accent} disabled={disabled||players.length>game.max} onPress={choose}/>:<Text style={a.label}>En attente de l’hôte…</Text>}
 {!!error&&<Text style={a.error}>{error}</Text>}
 </View></View></>}
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({
  content:{width:'100%',maxWidth:1240,alignSelf:'center',paddingTop:20,paddingBottom:40,gap:22},
  top:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12,paddingBottom:16,borderBottomWidth:1,borderColor:A.line},
  credit:{fontFamily:A.mono,fontSize:22,color:A.gold},
  section:{flexDirection:'row',justifyContent:'space-between',flexWrap:'wrap',gap:8},
  hint:{fontFamily:A.mono,fontSize:10,color:A.muted,letterSpacing:.5},
  hall:{flexDirection:'row',justifyContent:'center',flexWrap:'wrap',columnGap:36,rowGap:16,paddingTop:12},
  dots:{flexDirection:'row',justifyContent:'center',gap:8},
  selection:{backgroundColor:'#171426',padding:22,borderWidth:2,borderBottomWidth:6,flexDirection:'row',flexWrap:'wrap',gap:24,alignItems:'center'},
  pitch:{fontFamily:A.bold,fontSize:20,color:A.text,lineHeight:28}
});
