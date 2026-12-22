import React,{useEffect,useRef,useState} from 'react';
import {Platform,Pressable,TextInput,View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Text from './Text';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import {useArcade} from './ArcadeUI';

export function Feedback({message,persistent=false,onClose}:{message?:string|null;persistent?:boolean;onClose?:()=>void}){
  const inset=useSafeAreaInsets();
  const [closed,setClosed]=useState(false);
  useEffect(()=>{
    setClosed(false);
    if(!message||persistent)return;
    const t=setTimeout(()=>setClosed(true),6500);
    return ()=>clearTimeout(t);
  },[message,persistent]);
  if(!message||closed)return null;
  return <View pointerEvents="box-none" style={{position:'absolute',top:inset.top+58,left:inset.left+8,right:inset.right+8,zIndex:1000,alignItems:'center'}}>
    <Pressable testID="feedback" accessibilityRole="button" accessibilityLabel={'Fermer · '+message}
      onPress={()=>{setClosed(true);onClose?.();}}
      style={{width:'100%',maxWidth:540,padding:12,borderWidth:2,borderColor:A.red,backgroundColor:'#401F37',flexDirection:'row',gap:10,alignItems:'center'}}>
      <Text accessibilityLiveRegion="assertive" accessibilityRole="alert" style={[a.label,{flex:1}]}>!  {message}</Text>
      <Text style={a.label}>×</Text>
    </Pressable>
  </View>;
}

export function useValidation(){
  const {reduced}=useArcade();
  const [issue,setIssue]=useState<{field:string;message:string}|null>(null);
  const fields=useRef<Record<string,TextInput|null>>({});
  function invalid(field:string,message:string){
    setIssue({field,message});
    requestAnimationFrame(()=>{
      const input=fields.current[field];
      if(!input)return;
      if(Platform.OS==='web'){
        const element=input as unknown as HTMLElement;
        element.focus({preventScroll:true});
        const rect=element.getBoundingClientRect();
        if(rect.top<85||rect.bottom+45>(window.visualViewport?.height??window.innerHeight)){
          element.scrollIntoView({block:'center',behavior:reduced?'instant':'smooth'});
        }
      } else input.focus();
    });
  }
  return {
    invalid, clear:()=>setIssue(null),
    field:(key:string)=>(input:TextInput|null)=>{fields.current[key]=input;},
    message:(key:string)=>issue?.field===key?<Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[a.label,{color:A.red}]}>{issue.message}</Text>:null,
  };
}
