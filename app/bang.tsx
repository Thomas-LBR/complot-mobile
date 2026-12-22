import BangMarket from '../components/BangMarket';
import SkinAvatar from '../components/SkinAvatar';
import ArcadeLobby from '../components/ArcadeLobby';
import ArcadeEntry from '../components/ArcadeEntry';
import {ArcadeBackdrop,ArcadeButton} from '../components/ArcadeUI';
import {arcadeStyles as arcade} from '../game/arcade';
import RoomControls from '../components/RoomControls';
import React,{useEffect,useState} from 'react';
import {Platform,Pressable,ScrollView,StyleSheet,useWindowDimensions,View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import Text from '../components/Text';
import BangCard from '../components/BangCard';
import BangDrawChoice from '../components/BangDrawChoice';
import BangEffects, { BangActionToast, Point, useBangEffects } from '../components/BangEffects';
import BangPiles from '../components/BangPiles';
import {Chip,Pocket,p as ui} from '../components/PlayTools';
import { Sheet } from '../components/BangSheet';
import BangArt from '../components/BangArt';
import {BangPlayer,ROLE_HELP,useBang} from '../game/bang';
import {sansBold,serif} from '../game/theme';

const palette={bg:'#F5DEAF',panel:'#FFF8E8',gold:'#92491F',text:'#493022',muted:'#785B45',red:'#B34232',blue:'#286F6B'};
function Button({label,onPress,disabled=false,tone='gold'}:{label:string;onPress:()=>void;disabled?:boolean;tone?:string}){return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,{backgroundColor:tone==='gold'?'#F2C358':tone==='red'?'#E28A68':'#E7EACF',opacity:disabled?.4:pressed?.7:1,transform:[{translateY:pressed?3:0},{scale:pressed?.98:1}],borderBottomWidth:pressed?2:5}]}><Text style={{fontFamily:sansBold,fontSize:12,textAlign:'center',color:tone==='gold'?'#302417':palette.text}}>{label}</Text></Pressable>;}
export default function Bang(){
 const e=useBang(),{width,height}=useWindowDimensions(),wide=width>=1000,params=useLocalSearchParams<{code?:string}>();
 const [sidMode,setSidMode]=useState(false),[name,setName]=useState(''),[code,setCode]=useState(''),[join,setJoin]=useState(false),[hidden,setHidden]=useState(false),[selected,setSelected]=useState<string[]>([]),[targeting,setTargeting]=useState(false),[inspect,setInspect]=useState<string|null>(null),[help,setHelp]=useState(false),[quit,setQuit]=useState(false),[pileInfo,setPileInfo]=useState<'deck'|'discard'|null>(null);
 const r=e.state?.room,me=r?.players.find(p=>p.id===e.state?.myId),a=r?.pending,hand=e.state?.hand||[],card=hand.find(c=>c.id===selected[0]);
 const [aim,setAim]=useState<{cardId:string;targetId:string;zone?:string;targetCardId?:string}|null>(null);
 const effects=useBangEffects(r,e.connected);
 const [tableSize,setTableSize]=useState({width:0,height:0}),[anchors,setAnchors]=useState<Record<string,Point>>({});
 const anchor=(id:string,x:number,y:number)=>setAnchors(old=>old[id]?.x===x&&old[id]?.y===y?old:{...old,[id]:{x,y}});
 const mine=a?.targetId===me?.id,myTurn=r?.activeId===me?.id,canPlay=myTurn&&!a&&r?.stage==='play',blocked=!e.connected||e.busy||r?.paused;
 const detail=r?.players.find(p=>p.id===inspect),attacker=r?.players.find(p=>p.id===a?.actorId),target=r?.players.find(p=>p.id===a?.targetId);
 useEffect(()=>{if(params.code){setCode(String(params.code).toUpperCase().slice(0,5));setJoin(true);}try{if(Platform.OS==='web')setName(window.localStorage.getItem('complot.name')||'');}catch{/* Optional preference. */}},[params.code]);
 useEffect(()=>{setSelected([]);setTargeting(false);setSidMode(false);setAim(null);},[r?.turn,r?.stage,a?.type,a?.targetId]);
 const send=(event:string,data:object={})=>{setSelected([]);setTargeting(false);setSidMode(false);setAim(null);e.send(event,data);};
 const selectionLimit=sidMode?2:myTurn&&r?.stage==='discard'?Math.max(1,hand.length-(me?.hp||0)):mine&&a?.type==='dying'?Math.max(1,a.needed||1):1;
 const select=(id:string)=>setSelected(v=>v.includes(id)?v.filter(x=>x!==id):selectionLimit===1?[id]:v.length<selectionLimit?[...v,id]:v);
 const equipmentSymbol=(type:string)=>({mustang:'♞',scope:'⊕',barrel:'◉',jail:'▥',dynamite:'✷'}[type]||'⌖');
 const isBang=!!card&&(card.type==='bang'||(me?.character?.name==='Calamity Janet'&&card.type==='missed'));
 const needsTarget=isBang||!!card&&['duel','jail','panic','cat'].includes(card.type);
 const validTarget=(p:BangPlayer)=>{if(!p.alive||p.id===me?.id||!card)return false;if(isBang)return p.distance<=(me?.range||1);if(card.type==='jail')return p.role!=='Shérif'&&!p.equipment.some(c=>c.type==='jail');if(card.type==='panic')return p.distance<=1&&!!(p.handCount||p.equipment.length);if(card.type==='cat')return !!(p.handCount||p.equipment.length);return true;};
 const fire=(targetId?:string,zone?:string,targetCardId?:string)=>send('play',{cardId:card?.id,targetId,zone,targetCardId});
 const chooseAim=(targetId:string,zone?:string,targetCardId?:string)=>{if(card)setAim({cardId:card.id,targetId,zone,targetCardId});};
 const [answer,setAnswer]=useState(false);
 const respond=(data:object)=>{setAnswer(false);send('respond',data);};
 let headline='Le saloon vous attend.',subline='Créez une table ou rejoignez vos amis.';
 if(r){headline=r.phase==='waiting'?'Rassemblez votre bande.':r.phase==='finished'?'Victoire : '+r.winner:r.players.find(p=>p.id===r.activeId)?.name+' a la main.';subline=r.phase==='waiting'?'4 à 7 joueurs · Tous prêts avant de dégainer.':myTurn?'Choisissez une carte, puis jouez-la.':'Observez la table et gardez vos défenses.';
 if(r.stage==='discard'){headline=(myTurn?'Vous devez défausser':r.players.find(p=>p.id===r.activeId)?.name+' défausse')+'.';subline='En fin de tour, votre main ne doit pas dépasser vos points de vie.';}
 if(a){headline=a.type==='attack'?attacker?.name+' → '+target?.name+' : '+({bang:'BANG !',gatling:'Gatling',duel:'Duel',indians:'Indiens !'}[a.kind||'']||'Attaque'):a.type==='dying'?target?.name+' doit se sauver !':a.type==='market'?target?.name+' choisit au Magasin':a.type==='check'?target?.name+' dégaine':target?.name+' prépare sa pioche';subline=a.type==='attack'?(a.kind==='duel'||a.kind==='indians'?'Répondez avec un BANG ! ou perdez une vie.':(a.remaining||1)+' défense(s) encore nécessaire(s). Raté !, Planque ou acceptez la blessure.'):a.type==='dying'?'Il faut récupérer '+a.needed+' vie(s) pour survivre.':a.type==='kit'?'Kit Carlson garde deux cartes et remet la troisième sur la pioche.':a.type==='check'?'Lucky Duke choisit le résultat de son dégaine.':'Le jeu attend ce choix.';}
 if(r.paused){headline='Partie en pause';subline='Un joueur se reconnecte. L’hôte peut retirer un absent depuis sa fiche.';}}

 const responsePanel=mine&&a&&a.type!=='market'&&<View style={s.response}>
 <Text style={s.label}>À VOUS DE RÉPONDRE</Text>
 {a.type==='attack'&&<><View style={s.wrap}>{hand.filter(c=>a.kind==='duel'||a.kind==='indians'?c.type==='bang'||(me?.character?.name==='Calamity Janet'&&c.type==='missed'):c.type==='missed'||(me?.character?.name==='Calamity Janet'&&c.type==='bang')).map(c=><Button key={c.id} label={'Répondre : '+c.name} disabled={blocked} onPress={()=>respond({cardId:c.id})}/>)}{['bang','gatling'].includes(a.kind||'')&&me?.equipment.some(c=>c.type==='barrel')&&!a.barrelUsed?.includes('barrel')&&<Button label="Tenter la Planque" tone="blue" disabled={blocked} onPress={()=>respond({choice:'barrel',source:'barrel'})}/>}{['bang','gatling'].includes(a.kind||'')&&me?.character?.name==='Jourdonnais'&&!a.barrelUsed?.includes('character')&&<Button label="Pouvoir de Jourdonnais" tone="blue" disabled={blocked} onPress={()=>respond({choice:'barrel',source:'character'})}/>}</View><Button label="Accepter la blessure (−1 vie)" tone="red" disabled={blocked} onPress={()=>respond({choice:'take'})}/></>}
 {a.type==='dying'&&<><Text style={s.body}>Sélectionnez vos Bières dans votre main, puis validez. Sid peut utiliser son pouvoir ci-dessous.</Text><Button label="Boire les Bières sélectionnées" disabled={blocked||!selected.length} onPress={()=>respond({cardIds:selected})}/><Button label="Renoncer et être éliminé" tone="red" disabled={blocked} onPress={()=>respond({choice:'giveup'})}/></>}
 {a.type==='drawChoice'&&<><Button label="Piocher normalement" disabled={blocked} onPress={()=>respond({choice:'deck'})}/>{me?.character?.name==='Pedro Ramirez'&&r?.discardTop&&<Button label={'Prendre '+r.discardTop.name+' dans la défausse'} disabled={blocked} onPress={()=>respond({choice:'discard'})}/>}{me?.character?.name==='Jesse Jones'&&r?.players.filter(p=>p.id!==me.id&&p.alive&&p.handCount>0).map(p=><Button key={p.id} label={'Première carte chez '+p.name} tone="dark" disabled={blocked} onPress={()=>respond({choice:'steal',targetId:p.id})}/>)}</>}
 {['check','kit'].includes(a.type)&&<BangDrawChoice key={(a.cards||[]).map(c=>c.id).join(':')} cards={a.cards||[]} kit={a.type==='kit'} disabled={!!blocked} onConfirm={id=>respond({cardId:id})}/>}
 </View>;
 const [page,setPage]=useState(0);
 const side=width>height||wide, short=height<510;
 const handWidth=side?Math.min(490,Math.floor(width*.46)):width-16;
 const capacity=Math.max(2,Math.floor((handWidth+5)/(wide?96:81)))*(height>760?2:1);
 const pages=Math.max(1,Math.ceil(hand.length/capacity)),shown=Math.min(page,pages-1);
 useEffect(()=>{setAnswer(false);setPage(0)},[a?.type,a?.targetId,r?.turn,r?.phase]);
 const [victim,setVictim]=useState<string|null>(null);
 const marked=r?.players.find(p=>p.id===victim);
 const closeAim=()=>{setAim(null);setTargeting(false);setVictim(null)};
 useEffect(()=>{setVictim(null)},[targeting,r?.phase]);
 const onMarket=a?.type==='market';
 const seatHeight=Math.min(140,Math.max(47,onMarket?(tableSize.height-112)/2:(tableSize.height-66)/2.8));
 return <SafeAreaView style={[s.page,(!r||r.phase==='waiting')&&arcade.page]}>{(!r||r.phase==='waiting')?<ArcadeBackdrop/>:<LinearGradient colors={['#F9E9C6','#ECCD91']} style={StyleSheet.absoluteFill}/>}<RoomControls error={e.error} match={r} phase={r?.phase} gameId="bang" onRestart={r?.phase==='finished'?()=>e.send('rematch'):undefined} code={r?.code} players={r?.players} hostId={r?.hostId} myId={e.state?.myId} connected={e.connected} busy={e.busy} onLeave={()=>e.send('leave')} onRemove={id=>e.send('remove',{id})} continues/>
 {r&&me&&r.phase==='playing'?<View style={[ui.stage,{maxWidth:1440,padding:6}]}>
  {short&&effects.event&&!a?<BangActionToast inline event={effects.event} players={r.players}/>:<Text numberOfLines={1} adjustsFontSizeToFit style={[ui.title,{color:palette.text,fontFamily:serif,fontSize:short?16:19}]}>{headline}</Text>}
  <View style={{flex:1,minHeight:0,flexDirection:side?'row':'column',gap:6}}>
   <View onLayout={ev=>{const {width,height}=ev.nativeEvent.layout;setTableSize(old=>old.width===width&&old.height===height?old:{width,height})}}
    style={{flex:1,minHeight:0,borderWidth:4,borderColor:'#995634',borderRadius:18,backgroundColor:'#286F63',justifyContent:'center',alignItems:'center'}}>
    {r.players.map((p,i)=>{
      const count=r.players.length,seat=(i-r.players.indexOf(me)+count)%count;
      const bottom=seat<Math.ceil(count/2),n=bottom?Math.ceil(count/2):Math.floor(count/2);
      const slot=bottom?seat:count-1-seat;
      const w=Math.min(156,(tableSize.width-14)/n-4);
      const current=p.id===r.activeId,aimed=p.id===a?.targetId;
      return <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={'Inspecter '+p.name}
       onLayout={ev=>{const l=ev.nativeEvent.layout;anchor(p.id,l.x+l.width/2,l.y+l.height/2)}} onPress={()=>setInspect(p.id)}
       style={[s.seat,{position:'absolute',left:(tableSize.width-8)/2+(slot-n/2)*(w+4)+2,
        top:bottom?undefined:4,bottom:bottom?4:undefined,width:Math.max(1,w),height:seatHeight,padding:1,gap:0,borderRadius:9,
        justifyContent:'center',opacity:p.alive?1:.52,borderWidth:2,borderColor:aimed?'#DA3C20':current?'#FFC244':'#69492C',backgroundColor:current?'#FFE29A':'#FFF3D4'}]}>
       {seatHeight>91&&<SkinAvatar skin={p.skin} size={seatHeight>110?36:24}/>}
       <Text numberOfLines={1} style={{fontFamily:sansBold,color:palette.text,fontSize:12,maxWidth:'100%'}}>{aimed?'⊕ ':current?'▶ ':''}{p.role==='Shérif'?'★':''}{p.name}</Text>
       {seatHeight>76&&<Text numberOfLines={1} style={{fontSize:11,maxWidth:'100%',color:palette.text}}>{p.character?.name}</Text>}
       <Text style={{fontSize:11,color:palette.red}}>{p.alive?'♥ '+p.hp+'   ▤ '+p.handCount+'   '+(p===me?'⌖ '+p.range:'↔ '+p.distance):'Éliminé'}</Text>
       <Text numberOfLines={1} style={{fontSize:11,fontFamily:sansBold,color:palette.blue,maxWidth:'100%'}}>{!p.connected?'Absent':p.equipment.map(c=>equipmentSymbol(c.type)).join(' ')||(p===me?'Vous':p.role||'—')}</Text>
      </Pressable>
    })}
    {onMarket?<BangMarket mini={tableSize.height-2*seatHeight<390||tableSize.width<420} cards={a.cards||[]} chooser={target?.name||''} mine={mine} disabled={!!blocked} onChoose={cardId=>respond({cardId})}/>:
     <View style={{transform:[{scale:Math.min(1,Math.max(.4,(tableSize.height-2*seatHeight-20)/148))}]}} pointerEvents="box-none">
      <BangPiles count={r.deckCount} top={r.discardTop} onDeck={()=>setPileInfo('deck')} onDiscard={()=>setPileInfo('discard')}/>
     </View>}
    <BangEffects event={effects.event} progress={effects.progress} anchors={anchors} size={tableSize} reduced={effects.reduced}/>
   </View>
   <View style={{width:handWidth,alignSelf:'center',gap:short?5:10}}>
    <View style={ui.row}>
     <Chip label={hidden?'Voir':'Masquer'} onPress={()=>{setHidden(!hidden);setSelected([])}}/>
     <Pocket label={hidden||handWidth<315?'Rôle':e.state?.role||'Rôle'}><Text style={ui.small}>{e.state?.role} · {ROLE_HELP[e.state?.role||'']}</Text><Text style={ui.small}>{me.character?.name} · {me.character?.description}</Text></Pocket>
     <Chip label="Règles" onPress={()=>setHelp(true)}/>
     {!!card&&!hidden&&<Pocket label="Effet"><Text style={ui.small}>{card.name} · {card.description}</Text></Pocket>}
    </View>
    <View style={[ui.wrap,{rowGap:10,paddingTop:5}]}>{hand.slice(shown*capacity,(shown+1)*capacity).map(c=><BangCard key={c.id} card={c} small={wide} compact={!wide} hidden={hidden} selected={selected.includes(c.id)} onPress={()=>select(c.id)}/>)}</View>
    {pages>1&&<View style={ui.row}><Chip label="‹" disabled={!shown} onPress={()=>setPage(shown-1)}/><Text style={s.label}>{shown+1} / {pages} · {hand.length} cartes</Text><Chip label="›" disabled={shown+1===pages} onPress={()=>setPage(shown+1)}/></View>}
    {!short&&<View style={{height:38,justifyContent:'center'}}>{effects.event&&!card&&!a?<BangActionToast inline event={effects.event} players={r.players}/>:<Text style={[s.body,{textAlign:'center'}]} numberOfLines={2}>{selectionLimit>1?selected.length+' / '+selectionLimit+' cartes sélectionnées':card&&!hidden?card.name+' · '+card.description:subline}</Text>}</View>}
    <View style={ui.row}>
     {responsePanel&&!sidMode&&<Chip label={a?.type==='kit'||a?.type==='drawChoice'?'Piocher':'Répondre'} active onPress={()=>setAnswer(true)}/>}
     <View style={ui.row}>{canPlay&&!sidMode&&<><Chip label={needsTarget?'Cibler':'Jouer'} disabled={blocked||selected.length!==1||hidden} onPress={()=>needsTarget?setTargeting(true):fire()}/><Chip label="Fin du tour"  disabled={blocked} onPress={()=>send('end')}/></>}{myTurn&&!sidMode&&r.stage==='discard'&&<Chip label={'Défausser '+Math.max(0,hand.length-(me?.hp||0))+' carte(s)'} disabled={blocked||selected.length!==Math.max(0,hand.length-(me?.hp||0))} onPress={()=>send('discard',{cardIds:selected})}/>}{me?.alive&&me.character?.name==='Sid Ketchum'&&r.phase==='playing'&&<><Chip label={sidMode?"Annuler Sid":"Sid"}  disabled={blocked||me.hp>=me.maxHp} onPress={()=>{setSidMode(!sidMode);setSelected([]);}}/>{sidMode&&<Chip label="+1 vie"  disabled={blocked||selected.length!==2||me.hp>=me.maxHp} onPress={()=>send('sid',{cardIds:selected})}/>}</>}</View>
    </View>
   </View>
  </View>
  <Sheet visible={answer&&!!responsePanel} onClose={()=>setAnswer(false)} title={headline} subtitle={subline}>{responsePanel}</Sheet>
 </View>:<ScrollView contentContainerStyle={{padding:wide?24:12,gap:14,width:'100%',maxWidth:1440,alignSelf:'center'}} keyboardShouldPersistTaps="handled">
 {(!r||r.phase==='waiting')?<View style={[arcade.row,{justifyContent:'flex-end'}]}><ArcadeButton label="RÈGLES" secondary onPress={()=>setHelp(true)}/></View>:<View style={s.header}><View><View style={{flexDirection:'row',alignItems:'center',gap:6}}><BangArt size={48}/><Text style={{fontFamily:serif,color:palette.text,fontSize:40}}>BANG!</Text></View><Text style={s.eyebrow}>LE SALOON DES FILOUS</Text></View><View style={[s.wrap,{justifyContent:'flex-end',flex:1}]}><Text accessibilityLabel={e.connected?'Connecté':'Connexion en cours'} style={{color:e.connected?'#286F6B':palette.gold,fontSize:11}}>{e.connected?'● En ligne':'○ Connexion…'}</Text><ArcadeButton label="RÈGLES" secondary onPress={()=>setHelp(true)}/></View></View>}

 {!r?<ArcadeEntry gameId="bang" name={name} code={code} join={join} onName={setName} onCode={setCode} onJoin={setJoin} connected={e.connected} busy={e.busy} onSubmit={()=>send(join?'join':'create',{name:name.trim(),code})}/>:<>
 {r.phase!=='waiting'&&<View style={[s.signal,{borderColor:a?'#BC5737':'#493022'}]}><Text style={s.eyebrow}>{r.code} · {r.phase==='waiting'?'SALLE PRIVÉE':'TOUR '+r.turn}</Text><Text accessibilityRole="header" style={s.title}>{headline}</Text><Text style={s.body}>{subline}</Text></View>}
 {r.phase==='waiting'?<ArcadeLobby onSkin={skin=>e.send('skin',{skin})} gameId="bang" code={r.code} players={r.players} hostId={r.hostId} myId={e.state?.myId} connected={e.connected} busy={e.busy} onReady={()=>send('ready')} onStart={()=>send('start')} ><Text style={arcade.body}>Jeu de base · 16 personnages · 80 cartes. Les rôles seront distribués au hasard. Le Shérif sera public, les autres rôles resteront secrets.</Text></ArcadeLobby>:<>
 {r.phase==='finished'&&<View style={s.response}><Text style={s.title}>{r.winner} remporte la partie.</Text><Text style={s.body}>Tous les rôles sont maintenant révélés sur la table.</Text></View>}
 <View style={s.wrap}>{r.players.map(p=><Button key={p.id} label={p.name+' · '+p.role} onPress={()=>setInspect(p.id)}/>)}</View></>}
 </>}
 </ScrollView>}
 <Sheet visible={!!pileInfo} onClose={()=>setPileInfo(null)} title={pileInfo==='deck'?'La pioche':'La défausse'} subtitle={pileInfo==='deck'?String(r?.deckCount||0)+' cartes restantes':'Dernière carte défaussée'}><View style={{gap:16,alignItems:'center'}}>{pileInfo==='discard'&&r?.discardTop?<><BangCard card={r.discardTop}/><Text style={s.body}>{r.discardTop.description}</Text></>:<Text style={s.body}>{pileInfo==='deck'?'La pioche reste face cachée. Les cartes sont distribuées automatiquement au début du tour et selon les effets joués. Quand elle est vide, la défausse est remélangée. Les choix de pioche et les pouvoirs se jouent depuis votre main.':'Aucune carte dans la défausse pour le moment. Les cartes utilisées ou défaussées apparaissent ici.'}</Text>}</View></Sheet>
 <Sheet visible={targeting&&!!card&&!!canPlay} onClose={closeAim} title={card?.name||'Cible'}>
  <View style={{gap:8}}>
   {aim&&card?.id===aim.cardId?<><Text style={s.body}>{card.name} → {marked?.name} · {aim.zone==='hand'?'carte au hasard':aim.zone==='equipment'?marked?.equipment.find(c=>c.id===aim.targetCardId)?.name:'confirmer le tir'}</Text>
    <View style={ui.wrap}><Button label="Confirmer cette cible" disabled={blocked||!marked||!validTarget(marked)} onPress={()=>send('play',aim)}/>
     <Button label="Changer de cible" tone="dark" onPress={()=>{setAim(null);setVictim(null)}}/></View></>:
    marked?<><Text style={s.body}>{marked.name} · quelle carte ?</Text><View style={ui.wrap}>
     <Chip label="Main au hasard" disabled={blocked||!marked.handCount} onPress={()=>chooseAim(marked.id,'hand')}/>
     {marked.equipment.map(c=><Chip key={c.id} label={c.name} disabled={!!blocked} onPress={()=>chooseAim(marked.id,'equipment',c.id)}/>)}
     <Chip label="Retour" onPress={()=>setVictim(null)}/></View></>:
    <><Text style={s.body}>{card?.type==='panic'?'Braquage · distance corrigée de 1, hors armes.':'Choisissez une cible · portée '+me?.range}</Text>
     <View style={ui.wrap}>{r?.players.filter(p=>p.id!==me?.id&&p.alive).map(p=>
      <Chip key={p.id} label={p.name+' · ↔ '+p.distance} active={validTarget(p)} disabled={blocked||!validTarget(p)}
       onPress={()=>{setVictim(p.id);if(card&&!['panic','cat'].includes(card.type))chooseAim(p.id)}}/>)}</View></>}
  </View>
 </Sheet>
 <Sheet visible={!!detail} onClose={()=>setInspect(null)} title={detail?.name||''} subtitle={detail?.character?.name}><View style={{gap:12}}><Text style={s.body}>{detail?.character?.description}</Text><Text style={s.body}>{detail?.role||'Son rôle est secret.'} · {detail?.hp}/{detail?.maxHp} vies · {detail?.handCount} cartes en main</Text><Text style={s.body}>Portée de tir : {detail?.range}. Distance depuis vous : {detail?.distance}.</Text>{detail?.equipment.map(c=><Text key={c.id} style={s.body}>{c.name} : {c.description}</Text>)}{r?.hostId===me?.id&&detail&&!detail.connected&&<Button label="Retirer ce joueur déconnecté" tone="red" onPress={()=>{send('remove',{id:detail.id});setInspect(null);}}/>}</View></Sheet>
 <Sheet visible={quit} onClose={()=>setQuit(false)} title="Quitter le saloon ?" subtitle="En cours de partie, quitter vous élimine. Fermer la page permet de se reconnecter."><Button label="Quitter la table" tone="red" onPress={()=>{send('leave');setQuit(false);}}/></Sheet>
 <Sheet visible={help} onClose={()=>setHelp(false)} title="Les règles de Bang!" subtitle="Jeu de base · 4 à 7 joueurs · sans extensions"><View style={{gap:14}}>{Object.entries(ROLE_HELP).map(([role,text])=><View key={role}><Text style={s.label}>{role}</Text><Text style={s.body}>{text}</Text></View>)}<Text style={s.body}>Le Shérif commence et possède une vie de plus. À votre tour : piochez 2 cartes, jouez vos cartes, puis défaussez jusqu’à avoir autant de cartes que de vies.</Text><Text style={s.body}>Un BANG ! maximum par tour, sauf Volcanic ou Willy. Chaque joueur ne peut avoir qu’une arme et un exemplaire de chaque équipement. Les joueurs éliminés ne comptent plus dans les distances.</Text><Text style={s.body}>Raté ! et Planque protègent des tirs. Duel et Indiens ! exigent un BANG !. Une Bière peut sauver d’une blessure mortelle, sauf lorsqu’il ne reste que deux joueurs.</Text><Text style={s.body}>Dynamite avant Prison, puis pioche. Le Shérif ne va jamais en Prison. Éliminer un Hors-la-loi rapporte 3 cartes. Si le Shérif tue un Adjoint, il perd toutes ses cartes.</Text><Text style={s.body}>Touchez un joueur pour consulter son personnage, ses équipements et sa distance. Sélectionnez une carte de votre main pour lire son effet avant de la jouer.</Text></View></Sheet>
 {r?.phase==='finished'&&<BangActionToast event={effects.event} players={r.players}/>}
 </SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:palette.bg},header:{flexDirection:'row',alignItems:'center',gap:12},wrap:{flexDirection:'row',flexWrap:'wrap',gap:8,alignItems:'center'},panel:{backgroundColor:palette.panel,borderWidth:1,borderColor:'#C7A36C',borderRadius:22,padding:16},signal:{backgroundColor:'#F9CF78',borderWidth:2,borderBottomWidth:5,borderRadius:20,padding:14,gap:5},response:{backgroundColor:'#FAE7B4',padding:14,borderRadius:16,borderWidth:2,borderColor:'#BC7340',gap:10},seat:{padding:8,backgroundColor:'#FFF3D4',borderRadius:16,alignItems:'center',gap:3,shadowColor:'#173F39',shadowOffset:{width:0,height:4},shadowOpacity:.3,shadowRadius:0,elevation:3},title:{fontFamily:serif,fontSize:28,color:palette.text},label:{fontFamily:sansBold,fontSize:12,color:palette.gold},eyebrow:{fontSize:9,letterSpacing:2,color:palette.gold},body:{fontSize:12,lineHeight:19,color:palette.muted},input:{backgroundColor:'#FFFCF3',borderWidth:2,borderColor:'#A88959',borderRadius:14,padding:14,color:palette.text,fontFamily:sansBold,fontSize:17},button:{paddingHorizontal:14,paddingVertical:13,minHeight:46,borderRadius:14,borderWidth:2,borderColor:'#674329',justifyContent:'center'},badge:{color:palette.gold,fontSize:11,borderWidth:1,borderColor:'#C7A36C',backgroundColor:'#F4E7C8',borderRadius:10,padding:8}});
