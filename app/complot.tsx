import React,{useEffect,useState} from 'react';
import {Platform,ScrollView,View,KeyboardAvoidingView} from 'react-native';
import {Redirect,useLocalSearchParams} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import Text from '../components/Text';
import RoomControls from '../components/RoomControls';
import ArcadeEntry from '../components/ArcadeEntry';
import {ArcadeBackdrop,ArcadeButton} from '../components/ArcadeUI';
import RulesSheet from '../components/RulesSheet';
import {arcadeStyles as a} from '../game/arcade';
import {useEngine} from '../game/EngineContext';
export default function Complot(){const e=useEngine(),params=useLocalSearchParams<{code?:string}>();const [name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[rules,setRules]=useState(false);
useEffect(()=>{try{if(Platform.OS==='web')setName(localStorage.getItem('complot.name')||'')}catch{}if(params.code){setCode(String(params.code).slice(0,5).toUpperCase());setJoin(true)}},[params.code]);
if(e.room)return <Redirect href={e.room.phase==='waiting'?'/lobby':'/game'}/>;
return <SafeAreaView style={a.page}><ArcadeBackdrop/><RoomControls myId={e.myId} connected={e.connected} busy={e.busy} onLeave={e.leave} onRemove={e.removeDisconnected} continues/><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={a.container}><View style={[a.row,{justifyContent:'space-between'}]}><Text style={a.eyebrow}>BORNE COMPLOT</Text><ArcadeButton label="RÈGLES & RÔLES" secondary onPress={()=>setRules(true)}/></View>{!!e.error&&<Text style={a.error}>{e.error}</Text>}<ArcadeEntry gameId="complot" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin} connected={e.connected} busy={e.busy} onSubmit={()=>{try{if(Platform.OS==='web')localStorage.setItem('complot.name',name.trim())}catch{}if(join)e.joinRoom(code,name.trim());else e.createRoom(name.trim())}}/></ScrollView></KeyboardAvoidingView><RulesSheet visible={rules} onClose={()=>setRules(false)}/></SafeAreaView>}
