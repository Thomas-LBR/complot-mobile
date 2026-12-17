import React from 'react';
import {Pressable,StyleSheet,View} from 'react-native';
import MatchTable,{TableProps} from '../components/MatchTable';
import Text from '../components/Text';
import {arcadeStyles as a,ARCADE as A} from '../game/arcade';

type Cell = {open:boolean;value:number}|null;
type Player = {name:string;id:string;connected:boolean;grid:Cell[];total:number;visibleTotal:number;scores:number[]};
const rules='Révèle deux cartes. Prends la défausse et échange-la, ou pioche puis échange ou jette la carte et révèle une carte cachée. Une colonne de trois valeurs identiques disparaît. Quand un joueur révèle tout son tableau, les autres jouent un dernier tour. Le premier à terminer double son score positif s’il n’a pas strictement le plus petit score. À 100 points cumulés, le plus petit total gagne.';
const tint=(v:number)=>v<0?A.blue:v===0?A.green:v<5?A.gold:v<9?'#FFAA84':A.pink;

function CardPile({kind,value,label,enabled,height,onPress}:{
  kind:'deck'|'discard'|'held';
  value:number|null;
  label:string;
  enabled:boolean;
  height:number;
  onPress:()=>void;
}){
  const back=kind==='deck';
  const empty=value===null;
  const stacked=kind!=='held'&&!empty;
  const cardH=Math.floor(height-23);
  const cardW=Math.round(cardH*.74);
  const color=back?A.blue:empty?A.muted:tint(value);
  const face=back?'#423662':empty?A.inset:color;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={back?'Pioche · '+value+' cartes':`${label} · ${empty?'vide':value}`}
    accessibilityState={{disabled:!enabled}}
    disabled={!enabled}
    onPress={onPress}
    style={({pressed})=>[s.pile,{height,transform:[{translateY:pressed?2:0}]}]}>
    <View pointerEvents="none" style={{width:cardW+7,height:cardH+5}}>
      {stacked&&[5,3].map(offset=><View key={offset} style={[s.cardLayer,{
        width:cardW,height:cardH,left:offset,top:offset,backgroundColor:back?'#242039':'#615B70',
      }]}/>)}
      <View style={[s.cardLayer,{
        width:cardW,height:cardH,left:0,top:0,backgroundColor:face,
        borderColor:enabled?A.green:empty?A.line:back?A.violet:color,
        borderWidth:enabled?2:1,borderStyle:empty?'dashed':'solid',
      }]}>
        {back?<View style={[s.backFrame,{borderColor:A.violet}]}>
          <Text style={{fontFamily:A.mono,color:A.blue,fontSize:Math.max(14,cardH*.36),lineHeight:Math.max(16,cardH*.39)}}>◆</Text>
          {cardH>=48&&<Text style={{fontFamily:A.bold,fontSize:9,color:A.text}}>SKYJO</Text>}
        </View>:<Text style={{fontFamily:A.bold,fontSize:Math.max(16,cardH*.55),color:empty?A.muted:A.bg}}>
          {empty?'—':value}
        </Text>}
      </View>
    </View>
    <Text numberOfLines={1} style={[s.pileLabel,{color:enabled?A.green:color}]}>{label}</Text>
  </Pressable>;
}

function Board({state,busy,connected,send,width,height}:TableProps){
  const {room:r,myId,held}=state;
  const players:Player[]=r.players;
  const me=players.find(p=>p.id===myId)!;
  const others=players.filter(p=>p!==me);
  const scores=r.stage==='scores';
  const finished=r.phase==='finished';
  const setup=r.stage==='setup';
  const turn=!setup&&!scores&&!finished&&r.activeId===myId;
  const ready=me.grid.filter(c=>c?.open).length>=2;
  const active=players.find(p=>p.id===r.activeId);
  const draw=turn&&r.stage==='draw'&&!busy&&connected;
  const bestTotal=Math.min(...players.map(p=>p.total));
  const winners=players.filter(p=>p.total===bestTotal);
  const resultTitle=winners.length===1
    ? '★ '+winners[0].name+' gagne !'
    : '★ '+winners.length+' gagnants ex æquo';
  const wide=width>height*1.14;
  const summaryH=scores?42:0;
  const tableH=height-summaryH-(scores?6:0);
  const n=others.length;
  const cols=Math.max(1,n<=3?n:n===4?2:n<=6?3:4);
  const rows=Math.max(1,Math.ceil(n/cols));
  const side=wide?Math.floor(width*.50):width;
  const top=wide?tableH:Math.floor(tableH*(rows===1?.32:.44));
  const tileW=Math.floor((side-4*(cols-1))/cols);
  const tileH=Math.floor((top-4*(rows-1))/rows);
  const mineW=wide?width-side-8:width;
  const mineH=wide?tableH:tableH-top-6;
  const statusH=scores?0:22;
  const contentH=mineH-statusH-(scores?0:4);
  // On compact landscape screens the piles sit beside the player's tableau.
  const sidePiles=wide&&contentH<300;
  const barW=sidePiles?Math.min(116,Math.floor(mineW*.30)):mineW;
  const barH=sidePiles?contentH:Math.max(68,Math.min(114,Math.floor(contentH*.29)));
  const showHeld=turn&&held!=null;
  const pileCount=showHeld?3:2;
  const pileH=sidePiles?Math.min(104,Math.floor((barH-4*(pileCount-1))/pileCount)):barH;
  const ownGridW=sidePiles?mineW-barW-6:mineW;
  const ownGridH=sidePiles?contentH:contentH-barH-4;
  const msg=setup?(ready?'En attente des autres…':'Retourne deux cartes'):turn
    ? ({draw:'À toi · choisis une pile',replace:'Choisis une carte à remplacer',reveal:'Retourne une carte cachée'} as Record<string,string>)[r.stage]
    : active?.name+' joue';

  function grid(p:Player,w:number,h:number){
    const own=p===me;
    const won=scores&&finished&&p.total===bestTotal;
    const lit=!scores&&(setup?p.grid.filter(c=>c?.open).length<2:p===active);
    const gap=own?4:2;
    const headerH=scores?31:21;
    const ch=Math.max(8,Math.floor(Math.min((h-headerH-6-2*gap)/3,(w-8-3*gap)/4*1.32)));
    const cw=Math.max(8,Math.floor(Math.min((w-8-3*gap)/4,ch*(own?.82:1.05))));
    const fontSize=Math.max(8,Math.min(own?46:26,Math.floor(ch*.62),Math.floor(cw*.72)));
    const score=p.scores[p.scores.length-1];
    return <View key={p.id} testID="sky-grid" style={[s.grid,{
      width:w,height:h,borderColor:won?A.gold:lit?A.green:A.line,
      backgroundColor:won?'#362D2B':lit?'#173D42':A.panel,
    }]}>
      <View style={{width:'95%',height:headerH,justifyContent:'center'}}>
        <View style={s.playerLine}>
          <Text numberOfLines={1} style={[a.label,{flex:1,fontSize:w<120?10:13,color:won?A.gold:lit?A.green:A.text}]}>
            {won?'★ ':lit?'▶ ':''}{own?'Toi':p.name}{!p.connected?' · absent':''}
          </Text>
          {!scores&&<Text style={[a.label,{color:A.gold,fontSize:12}]}>{p.visibleTotal}{w>=146?' / '+p.total:''}</Text>}
        </View>
        {scores&&<Text numberOfLines={1}
          accessibilityLabel={`Score de manche ${score}, total ${p.total} points`}
          style={{fontFamily:A.bold,color:A.gold,fontSize:w<120?10:12,lineHeight:13,textAlign:'center'}}>
          {w>=145?'Manche ':''}{score} · {w>=145?'Total ':'Σ '}{p.total}
        </Text>}
      </View>
      <View style={{gap}}>
        {[0,1,2].map(row=><View key={row} style={{flexDirection:'row',gap}}>
          {p.grid.slice(row*4,row*4+4).map((c,i)=>{
            const index=row*4+i;
            const allowed=own&&!scores&&!finished&&connected&&!busy&&!!c
              &&(setup&&!ready&&!c.open||turn&&(r.stage==='replace'||r.stage==='reveal'&&!c.open));
            return <Pressable key={index} disabled={!allowed} accessibilityRole="button"
              accessibilityLabel={'Carte '+(index+1)+', '+(!c?'retirée':c.open?c.value:'cachée')}
              onPress={()=>send(setup||r.stage==='reveal'?'reveal':'replace',{index})}
              style={({pressed})=>({
                width:cw,height:ch,borderRadius:own?5:3,alignItems:'center',justifyContent:'center',
                borderWidth:allowed?2:0,borderColor:A.green,opacity:pressed?.7:1,
                backgroundColor:!c?A.inset:c.open?tint(c.value):'#423662',
              })}>
              <Text style={{fontFamily:A.bold,fontSize,lineHeight:fontSize+1,color:c?.open?A.bg:A.violet}}>
                {!c?'':c.open?c.value:'◆'}
              </Text>
            </Pressable>;
          })}
        </View>)}
      </View>
    </View>;
  }

  if(r.stage==='interrupted')return <Text style={a.heading}>Manche interrompue</Text>;

  return <View style={{flex:1,gap:6}} testID="sky-table">
    {scores&&<View style={[s.summary,{height:summaryH}]}>
      <View style={{flex:1,minWidth:0}}>
        <Text numberOfLines={1} accessibilityLiveRegion="polite" style={[a.label,{color:finished?A.gold:A.green}]}>
          {finished?resultTitle:'Manche terminée'}
        </Text>
        <Text numberOfLines={1} style={{color:A.muted,fontSize:10}}>
          {finished?'Partie terminée · scores finaux':'Points de manche · Σ Total'}
        </Text>
      </View>
      {!finished&&r.hostId===myId&&<Pressable accessibilityRole="button"
        disabled={busy||!connected} onPress={()=>send('next')}
        style={({pressed})=>[s.next,{opacity:busy||!connected ? 0.4 : pressed ? 0.75 : 1}]}>
        <Text style={[a.label,{color:A.bg,fontSize:12}]}>Manche suivante ▶</Text>
      </Pressable>}
    </View>}
    <View style={{flexDirection:wide?'row':'column',gap:wide?8:6,height:tableH}}>
      <View style={{width:side,height:top,flexDirection:'row',flexWrap:'wrap',gap:4,justifyContent:'center'}}>
        {others.map(p=>grid(p,tileW,tileH))}
      </View>
      <View style={{width:mineW,height:mineH,gap:4}}>
        {!scores&&<Text numberOfLines={1} accessibilityLiveRegion="polite"
          style={[a.label,{height:statusH,lineHeight:statusH,color:turn||setup?A.green:A.text,textAlign:'center'}]}>
          {r.closer&&!setup?'Dernier tour · ':''}{msg}
        </Text>}
        <View style={{height:contentH,flexDirection:sidePiles?'row':'column',gap:sidePiles?6:4}}>
          <View style={{width:barW,height:barH,flexDirection:sidePiles?'column':'row',alignItems:'center',justifyContent:'center',gap:4}}>
            <CardPile kind="deck" label={`PIOCHE · ${r.deckCount}`} value={r.deckCount} height={pileH}
              enabled={draw} onPress={()=>send('draw',{source:'deck'})}/>
            <CardPile kind="discard" label="DÉFAUSSE" value={r.discard} height={pileH}
              enabled={draw&&r.discard!=null} onPress={()=>send('draw',{source:'discard'})}/>
            {showHeld&&<CardPile kind="held" label={r.source==='deck'?'JETER ↓':'EN MAIN'} value={held} height={pileH}
              enabled={r.source==='deck'&&connected&&!busy} onPress={()=>send('discard')}/>}
          </View>
          {grid(me,ownGridW,ownGridH)}
        </View>
      </View>
    </View>
  </View>;
}

const s=StyleSheet.create({
  grid:{borderWidth:1,alignItems:'center',justifyContent:'center',gap:2},
  playerLine:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  pile:{minWidth:88,alignItems:'center',justifyContent:'center',gap:3},
  cardLayer:{position:'absolute',alignItems:'center',justifyContent:'center',borderRadius:5,borderWidth:1,borderColor:A.line},
  backFrame:{flex:1,alignSelf:'stretch',margin:3,borderWidth:1,borderRadius:3,alignItems:'center',justifyContent:'center',backgroundColor:'#2C2548'},
  pileLabel:{fontFamily:A.bold,fontSize:10,lineHeight:13,letterSpacing:.5,textAlign:'center'},
  summary:{flexDirection:'row',gap:8,alignItems:'center',paddingHorizontal:6,backgroundColor:A.panel,borderBottomWidth:1,borderColor:A.line},
  next:{height:38,justifyContent:'center',paddingHorizontal:10,backgroundColor:A.green,borderBottomWidth:3,borderColor:'#317165'},
});

export default function Skyjo(){
  return <MatchTable id="skyjo" rules={rules} Board={Board}/>;
}
