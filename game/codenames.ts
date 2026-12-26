import type {MatchClock} from '../components/MatchJournal';
import { readRoomSession, registerRoomSocket, saveRoomSession } from './groupSession';
import {trackPresence} from './presence';
import {getSkin,Skin} from './skins';
import {useEffect,useRef,useState} from 'react';
import {io,Socket} from 'socket.io-client';
import {SERVER_URL} from './setup';
export type Team='red'|'blue';
export type Identity=Team|'green'|'neutral'|'assassin';
export type CNPlayer={skin?:Skin;id:string;name:string;team:Team|null;role:'spy'|'agent';ready:boolean;connected:boolean};
export type ClueEntry={
 turn:number;team:Team;author:string;by:string;word:string;number:number|'unlimited';invalid?:boolean;
 picks:{index:number;word:string;color:Identity}[];
};
export type CNState={myId:string;privateKey:Identity[]|null;allKeys:Record<Team,Identity[]>|null;canClue:boolean;canGuess:boolean;room:{
 clueHistory:ClueEntry[];turn:number;clock:MatchClock|null;phaseId:number;phaseStartedAt:number;deadline:number|null;
 clueSeconds:number;guessSeconds:number;problems:string[];
 action?:{id:number;kind:'clue'|'guess'|'invalid'|'pass'|'timeout';index?:number;actor?:string;team:Team|null;color?:Identity}|null;
 code:string;hostId:string;mode:'classic'|'duo';turns:number;errors:number;phase:string;stage:string;team:Team|null;board:{word:string;revealed:Identity|null;missed:Team[]}[];clue:{by:string;word:string;number:number|'unlimited';team:Team}|null;guesses:number;limit:number|null;innocent:number;closed:number;sudden:boolean;winner:string|null;reason:string;history:{id:number;text:string}[];revision:number;penalized:boolean;remaining:{red?:number;blue?:number;total?:number;redDone?:boolean;blueDone?:boolean}|null;score:number|null;paused:boolean;players:CNPlayer[]}};
export function useCodenames(){
 const [state,setState]=useState<CNState|null>(null),[connected,setConnected]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const pending=useRef(false);
 const ref=useRef<Socket|null>(null),latest=useRef<CNState|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>{const s=io(SERVER_URL+'/codenames',{transports:['websocket'],auth:{token:readRoomSession('codenames')},timeout:45000,reconnection:true,reconnectionDelayMax:4000});ref.current=s;const stopPresence=trackPresence(s);
  const clear=()=>{pending.current=false;setBusy(false);if(timer.current)clearTimeout(timer.current);};
  s.on('connect',()=>{setConnected(true);setError('');});s.on('disconnect',()=>{setConnected(false);clear();});
  s.on('connect_error',(e:Error)=>{setConnected(false);clear();setError(e.message==='Invalid namespace'?'Le serveur en ligne ne contient pas encore Codenames. Il faut déployer la nouvelle version de complot-server sur Render.':'Connexion au serveur en cours. Un serveur Render en veille peut prendre une minute à démarrer.');});
  s.on('session',(v:string)=>{saveRoomSession('codenames', v);s.auth={token:v};});s.on('state',(v:CNState)=>{latest.current=v;setState(v);clear();});s.on('errorMessage',(v:string)=>{setError(v);clear();});
  const reset=()=>{saveRoomSession('codenames', '');s.auth={};latest.current=null;setState(null);clear();};s.on('left',reset);s.on('expired',()=>{reset();setError('La salle a expiré. Créez ou rejoignez une nouvelle salle.');});
  const stopRoomSocket = registerRoomSocket('codenames', s, reset);
 return()=>{stopRoomSocket();stopPresence();clear();s.disconnect();ref.current=null;};
 },[]);
 const send=(event:string,data:Record<string,unknown>={})=>{if(!ref.current?.connected||busy||pending.current)return;pending.current=true;setError('');setBusy(true);ref.current.emit('command',{event,data:(event==='create'||event==='join')?{...data,skin:getSkin()}:data,revision:latest.current?.room.revision});if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>{pending.current=false;setBusy(false);setError('Le serveur ne répond pas. Votre action n’est pas confirmée.');ref.current?.emit('command',{event:'sync'});},8000);};
 return {state,connected,error,busy,send,clearError:()=>setError('')};
}
