import React from 'react';
import {ScrollView,StyleSheet,View} from 'react-native';
import {resumeRoute} from '../game/groupSession';
import {Redirect,router,useLocalSearchParams,useFocusEffect} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import Text from '../components/Text';
import SkinPicker from '../components/SkinPicker';
import {PixelTitle} from '../components/PixelArt';
import {ArcadeBackdrop,ArcadeButton,ArcadeSound,useArcadeWidth} from '../components/ArcadeUI';
import {ARCADE as A,arcadeStyles as a,GAME_CATALOG} from '../game/arcade';
import ScanRoom from '../components/ScanRoom';
import InstallApp from '../components/InstallApp';
import {useEngine} from '../game/EngineContext';
export default function Home(){
 const mobile=useArcadeWidth()<700,e=useEngine(),params=useLocalSearchParams<{code?:string}>();
 const [resume,setResume]=React.useState<ReturnType<typeof resumeRoute>>();
 useFocusEffect(React.useCallback(()=>{setResume(resumeRoute())},[]));
 const enter=(mode:'create'|'join')=>router.push({pathname:'/salon',params:{mode}});
 if(params.code)return <Redirect href={{pathname:'/salon',params:{mode:'join',code:String(params.code)}}}/>;
 return <SafeAreaView style={a.page}><ArcadeBackdrop/><ScrollView contentContainerStyle={[s.content,{maxWidth:940,paddingHorizontal:18}]}>
<View style={s.top}><Text style={s.brand}>✦ LA TABLE DES AMIS</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:10,alignItems:'center'}}><SkinPicker/><ArcadeSound/></View></View><View style={s.hero}><View style={{gap:14,flex:1}}><Text style={a.eyebrow}>{GAME_CATALOG.length} UNIVERS · UNE SEULE SALLE</Text><PixelTitle text="ARCADE" height={mobile?48:78} color={A.pink}/><View style={a.row}><Text style={s.subtitle}>Les meilleures parties commencent ici.</Text><Text style={s.live}>● FREE PLAY</Text></View></View>{!mobile&&<View style={s.heroAside}><Text style={s.credit}>CREDIT  ∞</Text><Text style={a.body}>Pas de compte. Pas de pièces.{ '\n' }Juste votre bande d’amis.</Text></View>}</View>

 <View style={[s.selection,{borderColor:A.violet}]}>
   <View style={{flex:1,minWidth:210,gap:12}}>
     <Text style={a.eyebrow}>01 / SALON MULTIJEUX</Text>
     <Text style={s.pitch}>Un code pour toute la soirée.</Text>
     <Text style={a.body}>Réunissez votre bande, puis choisissez un jeu ensemble. Changez de borne sans perdre le groupe.</Text>
   </View>
   <View style={{width:mobile?'100%':285,gap:12}}>
    <ArcadeButton label="CRÉER UN SALON  ▶" onPress={()=>enter('create')} color={A.green}/>
    <ArcadeButton label="REJOINDRE AVEC UN CODE" secondary color={A.blue} onPress={()=>enter('join')}/>
    <ScanRoom onManualJoin={()=>enter('join')}/>
   </View>
 </View>
 {resume&&!e.room&&<ArcadeButton label="REPRENDRE MON SALON" color={A.gold} secondary onPress={()=>router.push(resume)}/>}
 {e.room&&<ArcadeButton label={'REPRENDRE COMPLOT · '+e.room.code} onPress={()=>router.push(e.room?.phase==='waiting'?'/lobby':'/game')} secondary color={A.green}/>}
 <InstallApp/><Text style={s.end}>LA TABLE DES AMIS   /   PRESS PLAY TOGETHER</Text>
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({
  content:{width:'100%',maxWidth:1240,alignSelf:'center',paddingTop:20,paddingBottom:40,gap:22},
  top:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:12,paddingBottom:16,borderBottomWidth:1,borderColor:A.line},
  brand:{fontFamily:A.bold,fontSize:12,letterSpacing:2,color:A.gold},
  hero:{flexDirection:'row',gap:32,paddingVertical:20,alignItems:'center'},
  subtitle:{fontSize:15,color:A.text,lineHeight:24},
  live:{fontFamily:A.mono,fontSize:10,color:A.green,borderWidth:1,borderColor:'#317165',padding:7},
  heroAside:{paddingLeft:25,borderLeftWidth:2,borderColor:A.line,gap:10},
  credit:{fontFamily:A.mono,fontSize:22,color:A.gold},
  selection:{backgroundColor:'#171426',padding:22,borderWidth:2,borderBottomWidth:6,flexDirection:'row',flexWrap:'wrap',gap:24,alignItems:'center'},
  pitch:{fontFamily:A.bold,fontSize:20,color:A.text,lineHeight:28},
  end:{fontFamily:A.mono,fontSize:9,color:A.muted,textAlign:'center',letterSpacing:1}
});
