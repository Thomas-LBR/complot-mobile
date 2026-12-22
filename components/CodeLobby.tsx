import {Chip} from './PlayTools';
import React,{useEffect,useRef,useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,TextInput,useWindowDimensions,View} from 'react-native';
import type {CNPlayer,CNState,Team,useCodenames} from '../game/codenames';
import {ARCADE as A,arcadeStyles as a} from '../game/arcade';
import SkinPicker from './SkinPicker';
import SkinAvatar from './SkinAvatar';
import {InviteRoom,NextGame,ArcadeDialog} from './RoomParty';
import {ArcadeButton} from './ArcadeUI';
import {duration} from './MatchJournal';
import {useValidation} from './Feedback';
import Text from './Text';

export {Chip} from './PlayTools';
export const ink={red:'#FF8588',blue:'#79CBFF',green:A.green,assassin:'#C6A6FF',neutral:'#EDDAB7'};
export const teamName=(t:Team,duo:boolean)=>duo?(t==='red'?'Côté A':'Côté B'):(t==='red'?'Rouges':'Bleus');
export type GameProps={state:CNState;send:ReturnType<typeof useCodenames>['send'];locked:boolean};

type Seat={team:Team|null;role:'spy'|'agent'};
// Use native HTML drag events on desktop. Every destination is also a tap target.
function Zone({id,drop,children}:{id?:string;drop?:(id:string)=>void;children:React.ReactNode}){
  const ref=useRef<View>(null);
  const [over,setOver]=useState(false);
  useEffect(()=>{
    if(Platform.OS!=='web'||!ref.current)return;
    const el=ref.current as unknown as HTMLElement;
    el.draggable=!!id;
    const start=(e:DragEvent)=>{if(id)e.dataTransfer?.setData('application/x-seat',id);};
    const hover=(e:DragEvent)=>{if(drop){e.preventDefault();setOver(true);}};
    const leave=()=>setOver(false);
    const receive=(e:DragEvent)=>{
      if(!drop)return;
      e.preventDefault();leave();
      const who=e.dataTransfer?.getData('application/x-seat');
      if(who)drop(who);
    };
    el.addEventListener('dragstart',start);
    el.addEventListener('dragover',hover);
    el.addEventListener('dragleave',leave);
    el.addEventListener('drop',receive);
    return ()=>{
      el.removeEventListener('dragstart',start);el.removeEventListener('dragover',hover);
      el.removeEventListener('dragleave',leave);el.removeEventListener('drop',receive);
    };
  },[drop,id]);
  return <View ref={ref} style={over&&{backgroundColor:'#31555D'}}>{children}</View>;
}
const presets=[0,30,60,90,120,180,300];
const timeLabel=(v:number)=>v?duration(v*1000):'Illimité';
function Limit({value,title,save,disabled}:{value:number;title:string;save:(seconds:number)=>void;disabled:boolean}){
  const [custom,setCustom]=useState(false),[raw,setRaw]=useState('');
  const check=useValidation();
  return <View style={{gap:8}}>
    <Text style={a.label}>{title} · {timeLabel(value)}</Text>
    <View style={s.wrap}>{presets.map(v=><Chip key={v} label={timeLabel(v)} active={v===value&&!custom} disabled={disabled}
      onPress={()=>{setCustom(false);save(v);}}/>)}
      <Chip label="Sur mesure" disabled={disabled} active={custom||!presets.includes(value)} onPress={()=>{setCustom(true);setRaw(value?String(value):'');}}/>
    </View>
    {custom&&<>
      <View style={s.wrap}><TextInput accessibilityLabel={title+' en secondes'} ref={check.field('custom')} keyboardType="number-pad" maxLength={4}
        placeholder="5 à 3 600 s" placeholderTextColor={A.muted} value={raw} onChangeText={v=>{check.clear();setRaw(v);}} style={[a.input,{flex:1,minWidth:100,padding:8}]}/>
        <Chip label="Appliquer" disabled={disabled} onPress={()=>{
          if(!/^\d+$/.test(raw)||+raw<5||+raw>3600)return check.invalid('custom','Entre 5 à 3 600 secondes.');
          save(+raw);setCustom(false);
        }}/></View>{check.message('custom')}
    </>}
  </View>;
}

export default function CodeLobby({state,send,locked,error}:GameProps&{error:string}){
  const {room:r,myId}=state,me=r.players.find(p=>p.id===myId)!;
  const host=myId===r.hostId,duo=r.mode==='duo';
  const [selected,select]=useState<string|null>(null),[settings,show]=useState(false);
  const chosen=r.players.find(p=>p.id===selected);
  const {width,height}=useWindowDimensions();
  const wide=width>=760;
  const ready=r.players.filter(p=>p.ready&&p.connected).length;
  const issue=r.problems[0]|| (r.players.some(p=>!p.connected)?'Un joueur est déconnecté.':ready!==r.players.length?'En attente des confirmations.':'Tout le monde est prêt.');
  function place(seat:Seat,id?:string){
    if(locked)return;
    const who=id??chosen?.id??myId;
    if(who!==myId&&!host)return;
    send('seat',{...seat,id:who});select(null);
  }
  function player(p:CNPlayer){
    const canMove=host||p.id===myId;
    return <Zone key={p.id} id={canMove?p.id:undefined}>
      <Pressable accessibilityRole="button" accessibilityLabel={'Déplacer '+p.name} disabled={!canMove||locked}
        style={[s.player,selected===p.id&&{backgroundColor:'#493662',borderColor:A.gold}]}
        onPress={()=>select(selected===p.id?null:p.id)}>
        <SkinAvatar size={wide?32:24} skin={p.skin}/>
        <Text numberOfLines={1} style={[a.label,{flex:1,fontSize:wide?14:12,color:p.id===myId?A.gold:A.text}]}>{p.name}</Text>
        <Text style={[a.label,{color:!p.connected?A.red:p.ready?A.green:A.muted}]}>{!p.connected?'×':p.ready?'✓':'…'}</Text>
      </Pressable>
    </Zone>;
  }
  function seats(team:Team,role:Seat['role']){
    const group=r.players.filter(p=>p.team===team&&(duo||p.role===role));
    const spy=role==='spy',full=spy&&group.length>0;
    const seat={team,role};
    const name=spy?'Espion':'Agent';
    const target=chosen??me;
    const here=group.some(p=>p.id===target.id);
    return <Zone drop={id=>place(seat,id)}>
      <View style={{gap:6}}>
        <Text style={[a.label,{fontSize:12,color:ink[team]}]}>{duo?'PARTENAIRES':spy?'MAÎTRE-ESPION':'AGENTS'}</Text>
        {group.map(player)}
        {!group.length&&<Text style={s.missing}>{duo?'Côté vide':spy?'Espion manquant':'Agent manquant'}</Text>}
        {!here&&(!full||host)&&<Chip color={ink[team]} disabled={locked} label={full?'Remplacer':duo?'Rejoindre':'+ '+name} onPress={()=>place(seat)}/>}
      </View>
    </Zone>;
  }
  const save=(data:Record<string,unknown>)=>send('settings',data);
  return <>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
      <View style={[s.wrap,{justifyContent:'space-between'}]}>
        <Text style={[a.heading,{fontSize:20}]}>CODENAMES</Text>
        <View style={s.wrap}>{['classic','duo'].map(mode=><Chip key={mode} label={mode==='classic'?'Classique':'Duo'} active={mode===r.mode} disabled={!host||locked} onPress={()=>save({mode})}/>)}</View>
      </View>
      <View style={[s.wrap,{justifyContent:'space-between'}]}>
        <Text style={a.label}>{duo?'Deux clés · 15 agents à trouver':'Un espion et au moins un agent par équipe'}</Text>
        {host&&<View style={s.wrap}>{(['random','balance'] as const).map(method=><Chip key={method} label={method==='random'?'Mélanger':'Équilibrer'} disabled={locked} onPress={()=>{send('arrange',{method});select(null);}}/>)}</View>}
      </View>
      <Text style={[a.label,{color:chosen?A.gold:A.muted}]}>{chosen?'Déplacer '+chosen.name+' · choisis un poste.':host?'Choisis un joueur puis sa place, ou glisse son avatar.':'Choisis ta place sous le nom de ton équipe.'}</Text>
      <View style={{flexDirection:'row',gap:wide?16:6,alignItems:'flex-start'}}>
        {(['red','blue'] as Team[]).map(t=><View key={t} style={[s.team,{borderColor:ink[t],padding:wide?16:7}]}>
          <Text style={{fontFamily:A.bold,fontSize:17,color:ink[t]}}>{teamName(t,duo)} · {r.players.filter(p=>p.team===t).length}</Text>
          {!duo&&seats(t,'spy')}{seats(t,'agent')}
        </View>)}
      </View>
      <Zone drop={id=>place({team:null,role:'agent'},id)}><View style={[s.wrap,{backgroundColor:A.panel,padding:8}]}>
        <Text style={a.label}>Sans équipe · {r.players.filter(p=>!p.team).length}</Text>
        {r.players.filter(p=>!p.team).map(p=><View style={{width:155}} key={p.id}>{player(p)}</View>)}
        {(chosen??me).team&&<Chip label={chosen&&chosen.id!==myId?'Retirer de l’équipe':'Quitter mon équipe'} onPress={()=>place({team:null,role:'agent'})} disabled={locked}/>}
      </View></Zone>
      <View style={s.wrap}>
        <Text style={a.label}>Indice {timeLabel(r.clueSeconds)} · Recherche {timeLabel(r.guessSeconds)}</Text>
        {duo&&<Text style={a.label}>{r.turns} jetons · {r.errors} témoins</Text>}
        {host&&<Chip label="Régler les durées" active onPress={()=>show(true)}/>}
      </View>
      <View style={s.wrap}>
        <InviteRoom code={r.code} gameId="codenames"/>
        <SkinPicker value={me.skin} disabled={locked} onChange={skin=>send('skin',{skin})}/>
        <NextGame code={r.code} gameId="codenames" players={r.players.length} host={host} disabled={locked}/>
      </View>
    </ScrollView>
    <View style={[s.footer,{padding:height<450?4:10}]}>
      <Text style={[a.label,{color:r.problems.length?A.gold:A.muted,fontSize:12}]}>{ready}/{r.players.length} prêts · {issue}</Text>
      <View style={s.wrap}>
        <ArcadeButton compact label={me.ready?'✓ PRÊT · ANNULER':'JE SUIS PRÊT'} disabled={locked} secondary={me.ready} color={A.blue} onPress={()=>send('ready')}/>
        {host&&<ArcadeButton compact label="LANCER LA PARTIE" color={A.green} disabled={locked||!!r.problems.length||ready!==r.players.length} onPress={()=>send('start')}/>}
      </View>
    </View>
    {host&&settings&&<ArcadeDialog open title="Réglages" onClose={()=>show(false)}>
      {!!error&&<Text accessibilityRole="alert" style={a.error}>{error}</Text>}
      {duo&&<><Text style={a.label}>Jetons / témoins</Text><View style={s.wrap}>
        {[[9,9],[11,11],[9,5],[8,8]].map(([turns,errors])=><Chip key={turns+'-'+errors} label={turns+' / '+errors} active={turns===r.turns&&errors===r.errors} disabled={locked} onPress={()=>save({turns,errors})}/>)}
      </View></>}
      <Limit title="Indice" value={r.clueSeconds} disabled={locked} save={clueSeconds=>save({clueSeconds})}/>
      <Limit title="Recherche" value={r.guessSeconds} disabled={locked} save={guessSeconds=>save({guessSeconds})}/>
      <Text style={a.body}>Une modification annule les confirmations. {duo?'En mort subite, le temps est illimité.':'Le bonus utilise la durée de l’indice.'}</Text>
    </ArcadeDialog>}
  </>;
}
const s=StyleSheet.create({
 body:{width:'100%',maxWidth:1000,alignSelf:'center',padding:12,gap:12},
 wrap:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6},
 player:{flexDirection:'row',alignItems:'center',paddingHorizontal:4,minHeight:42,gap:5,backgroundColor:A.inset,borderWidth:1,borderColor:A.line,borderRadius:6},
 team:{flex:1,minWidth:0,gap:13,backgroundColor:A.panel,borderWidth:2,borderRadius:9},
 missing:{fontFamily:A.bold,fontSize:12,color:A.gold},
 footer:{alignItems:'center',backgroundColor:A.panel,borderTopWidth:1,borderColor:A.line,gap:5},
});
