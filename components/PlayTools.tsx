import React,{useState} from 'react';
import {Pressable,StyleSheet} from 'react-native';
import Text from './Text';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import {ArcadeDialog} from './RoomParty';

export function Chip({label,onPress,active=false,color=A.blue,disabled=false}:{label:string;onPress:()=>void;active?:boolean;color?:string;disabled?:boolean}){
  return <Pressable accessibilityRole="button" disabled={disabled} accessibilityState={{selected:active,disabled}} onPress={onPress}
    style={({pressed})=>[p.chip,{borderColor:active?color:A.line,backgroundColor:active?color:A.inset,opacity:disabled&&!active?.59:1},pressed&&{transform:[{translateY:2}]}]}>
    <Text style={[a.label,{fontSize:12,textAlign:'center',color:active?A.bg:A.text}]}>{label}</Text>
  </Pressable>;
}
export function Pocket({label,children,active=false}:{label:string;children:React.ReactNode;active?:boolean}){
 const [open,setOpen]=useState(false);
 return <>
  <Chip label={label} active={active} onPress={()=>setOpen(true)}/>
  {open&&<ArcadeDialog open title={label} onClose={()=>setOpen(false)}>{children}</ArcadeDialog>}
 </>;
}
export const p=StyleSheet.create({
 stage:{flex:1,minHeight:0,width:'100%',maxWidth:1140,alignSelf:'center',padding:8,gap:6,justifyContent:'center'},
 row:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
 wrap:{flexDirection:'row',alignItems:'center',justifyContent:'center',flexWrap:'wrap',gap:5},
 title:{fontFamily:A.bold,fontSize:17,textAlign:'center',color:A.gold},
 panel:{flex:1,backgroundColor:A.panel,borderWidth:1,borderColor:A.line,borderRadius:8,gap:8,padding:10,justifyContent:'center'},
 small:{fontFamily:A.bold,color:A.text,fontSize:12,textAlign:'center'},
 chip:{borderRadius:5,borderWidth:1,minHeight:40,paddingHorizontal:9,paddingVertical:6,alignItems:'center',justifyContent:'center'},
});
