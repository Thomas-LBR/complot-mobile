import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArcadeBackdrop, ArcadeButton, ArcadePanel } from '../components/ArcadeUI';
import ArcadeEntry from '../components/ArcadeEntry';
import ArcadeLobby from '../components/ArcadeLobby';
import RoomControls from '../components/RoomControls';
import SkinAvatar from '../components/SkinAvatar';
import { PixelTitle } from '../components/PixelArt';
import Text from '../components/Text';
import { arcadeStyles as a, ARCADE as A } from '../game/arcade';
import { useSecretRoom } from '../game/undercover';

type Card = { id:number; rank:number; suit:number };
type Player = { id:string; name:string; count:number; connected:boolean; skin:React.ComponentProps<typeof SkinAvatar>['skin'] };
const ranks = ['3','4','5','6','7','8','9','10','V','D','R','A','2'];
const suits = ['♠','♥','♣','♦'];
const suitNames = ['pique','cœur','trèfle','carreau'];
const accent = '#FFD36B';
const rules = 'Vide ta main avant les autres. Ouvre avec une à quatre cartes de même valeur. Pour suivre, pose le même nombre de cartes et monte en valeur. Le 2 est la carte la plus forte. Si tous les autres passent, la dernière personne à avoir joué ouvre une nouvelle série. À la manche suivante, les deux premiers échangent leurs cartes les plus faibles contre les plus fortes des deux derniers.';

function PlayingCard({card, selected=false, onPress}: {card:Card; selected?:boolean; onPress?:()=>void}) {
  const ink = card.suit % 2 ? '#A22B4D' : '#1E1A36';
  const face = <><Text style={[s.rank,{color:ink}]}>{ranks[card.rank]}</Text><Text style={[s.suit,{color:ink}]}>{suits[card.suit]}</Text></>;
  return onPress
    ? <Pressable accessibilityRole="button" accessibilityState={{selected}}
        accessibilityLabel={ranks[card.rank]+' de '+suitNames[card.suit]} onPress={onPress}
        style={[s.card,selected&&s.selected]}>{face}</Pressable>
    : <View style={s.card}>{face}</View>;
}

export default function President() {
  const game = useSecretRoom('president');
  const [name,setName] = useState('');
  const [code,setCode] = useState('');
  const [join,setJoin] = useState(false);
  const [help,setHelp] = useState(false);
  const [picked,setPicked] = useState<number[]>([]);
  const room = game.state?.room;
  const myId = game.state?.myId;
  const players:Player[] = room?.players ?? [];
  const hand:Card[] = game.state?.hand ?? [];
  const active = players.find(p => p.id === room?.current);
  const pile = room?.pile as {playerId:string; cards:Card[]}|null|undefined;
  const turn = room?.phase === 'playing' && room.current === myId;
  const disabled = !game.connected || game.busy;
  const chosen = hand.filter(card => picked.includes(card.id));
  const canPlay = turn && !disabled && chosen.length > 0 &&
    (!pile || chosen.length === pile.cards.length && chosen[0].rank > pile.cards[0].rank);
  const send = (event:string,data:Record<string,unknown>={}) => game.send(event,data);

  useEffect(() => { setPicked([]); }, [room?.code, room?.round, room?.current]);

  function pick(card:Card) {
    if (!turn || disabled) return;
    if (picked.includes(card.id)) setPicked(picked.filter(id => id !== card.id));
    else setPicked(chosen[0]?.rank === card.rank ? [...chosen.map(c => c.id),card.id] : [card.id]);
  }
  function title(index:number) {
    if (index === 0) return 'Président';
    if (index === 1) return 'Vice-président';
    if (index === players.length - 2) return 'Secrétaire';
    if (index === players.length - 1) return 'Trou du cul';
    return 'Citoyen';
  }

  return <SafeAreaView style={a.page}><ArcadeBackdrop/>
    <RoomControls gameId="president" code={room?.code} players={room?.players} hostId={room?.hostId}
      myId={myId} connected={game.connected} busy={game.busy}
      onLeave={()=>send('leave')} onRemove={id=>send('remove',{id})}
      onRestart={room?.phase==='finished'?()=>send('rematch'):undefined}/>
    <ScrollView contentContainerStyle={a.container} keyboardShouldPersistTaps="handled">
      <View style={a.row}><View style={{flex:1,minWidth:160}}><PixelTitle text="PRESIDENT" color={accent} height={26}/></View>
        <ArcadeButton label="RÈGLES" secondary compact onPress={()=>setHelp(!help)}/></View>
      {help&&<ArcadePanel><Text style={a.body}>{rules}</Text></ArcadePanel>}
      {!!game.error&&<Text style={a.error}>{game.error}</Text>}
      {!room?<ArcadeEntry gameId="president" name={name} code={code} join={join}
        onName={setName} onCode={setCode} onJoin={setJoin} connected={game.connected} busy={game.busy}
        onSubmit={()=>send(join?'join':'create',{name,code})}/>:
      room.phase==='waiting'?<ArcadeLobby gameId="president" code={room.code} players={room.players}
        myId={myId} hostId={room.hostId} connected={game.connected} busy={game.busy}
        onReady={()=>send('ready')} onStart={()=>send('start')} onSkin={skin=>send('skin',{skin})}>
        <Text style={a.body}>4 à 8 joueurs · Videz votre main pour décrocher la présidence.</Text>
      </ArcadeLobby>:<>
        <ArcadePanel title={'MANCHE '+room.round}>
          <Text style={a.heading} accessibilityLiveRegion="polite">
            {room.phase==='finished' ? room.order.length ? 'Classement' : 'Manche interrompue'
              : turn ? 'À toi de jouer' : active?.name+' joue'}
          </Text>
          {room.phase==='playing'&&<>
            <Text style={a.body}>{pile
              ? (players.find(p=>p.id===pile.playerId)?.name)+' · '+pile.cards.length+' × '+ranks[pile.cards[0].rank]
              : 'Table libre · pose de une à quatre cartes de même valeur.'}</Text>
            {!!pile&&<View style={a.row}>{pile.cards.map(card=><PlayingCard key={card.id} card={card}/>)}</View>}
          </>}
          {room.phase==='finished'&&room.order.map((id:string,index:number)=><Text key={id} style={[a.label,index===0&&{color:accent}]}>
            {index+1}. {players.find(p=>p.id===id)?.name} · {title(index)}
          </Text>)}
        </ArcadePanel>
        {room.phase==='playing'&&<ArcadePanel title={'TA MAIN · '+hand.length}>
          <View style={s.hand}>{hand.map(card=><PlayingCard key={card.id} card={card} selected={picked.includes(card.id)}
            onPress={turn&&!disabled?()=>pick(card):undefined}/>)}</View>
          {!hand.length&&<Text style={a.body}>Tu as vidé ta main.</Text>}
          {turn&&<View style={a.row}><ArcadeButton label={'POSER'+(chosen.length?' · '+chosen.length:'')} color={accent} disabled={!canPlay}
            onPress={()=>send('play',{cards:chosen.map(c=>c.id)})}/>
            <ArcadeButton label="PASSER" secondary disabled={disabled||!pile} onPress={()=>send('pass')}/></View>}
        </ArcadePanel>}
        <ArcadePanel title="JOUEURS">
          <View style={a.row}>{players.map(p=><View key={p.id} style={[a.row,s.player,p.id===room.current&&{borderColor:accent}]}>
            <SkinAvatar skin={p.skin} size={28}/><Text style={a.label}>{p.name}</Text>
            <Text style={a.body}>{!p.connected?'Absent':room.order.includes(p.id)?'Classé':room.passed.includes(p.id)?'Passe':p.count+' cartes'}</Text>
          </View>)}</View>
        </ArcadePanel>
        <ArcadePanel title="JOURNAL">{[...room.history].reverse().slice(0,8).map((entry:{id:number;text:string})=>
          <Text key={entry.id} style={a.body}>{entry.text}</Text>)}</ArcadePanel>
      </>}
    </ScrollView>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  hand:{flexDirection:'row',flexWrap:'wrap',gap:8},
  card:{width:54,height:76,padding:5,alignItems:'center',justifyContent:'center',backgroundColor:'#F7EAD5',
    borderWidth:2,borderBottomWidth:5,borderColor:'#9A7F69',borderRadius:5},
  selected:{borderColor:'#A45119',backgroundColor:'#FFD36B'},
  rank:{fontSize:24,fontWeight:'bold',fontFamily:A.mono},
  suit:{fontSize:18,lineHeight:21},
  player:{padding:8,borderWidth:1,borderColor:A.line},
});
