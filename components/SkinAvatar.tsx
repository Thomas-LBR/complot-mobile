import React from 'react';
import {View} from 'react-native';
import Svg,{Rect} from 'react-native-svg';
import {AVATARS,COLORS,normalizeSkin,Skin} from '../game/skins';
export default function SkinAvatar({skin,size=44}:{skin?:Skin;size?:number}){const value=normalizeSkin(skin),avatar=AVATARS.find(a=>a.id===value.avatar)!,color=COLORS.find(c=>c.id===value.color)!.hex;const palette:Record<string,string>={'1':color,'2':'#F5F0E7','3':'#17172D','4':'#F1BF9F','8':'#85DFFF'};return <View accessible accessibilityLabel={'Skin '+avatar.name} style={{width:size,height:size,backgroundColor:'#101127',borderRadius:6,overflow:'hidden'}}><Svg accessible={false} width={size} height={size} viewBox="-1 -1 14 14">{avatar.art.flatMap((row,y)=>[...row].map((p,x)=>palette[p]?<Rect key={y+'-'+x} x={x} y={y} width={1} height={1} fill={palette[p]}/>:null))}</Svg></View>}
