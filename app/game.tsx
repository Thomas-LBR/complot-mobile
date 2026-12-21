import RoomControls, {EndMatchButton} from '../components/RoomControls';
import React, { useEffect, useState } from 'react';
import { Redirect } from 'expo-router';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import Text from '../components/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import ActionButton from '../components/ActionButton';
import Card from '../components/Card';
import { useTableTimeline } from '../game/useTableTimeline';
import ActionSignal from '../components/ActionSignal';
import { describeEvent, describePending } from '../game/actionPresentation';
import GameCompanion from '../components/GameCompanion';
import TableViewport from '../components/TableViewport';
import PlayerDetails from '../components/PlayerDetails';
import RoleHelp from '../components/RoleHelp';
import ActionTile from '../components/ActionTile';
import { Atmosphere, Coins, Divider, Icon, RoleIcon } from '../components/Visuals';
import { Header, Notice, Sheet } from '../components/GameUI';
import RulesSheet from '../components/RulesSheet';
import { actionInfo, blockRoles, ROLES, tableRoles } from '../game/cards';
import { useEngine } from '../game/EngineContext';
import { C, serif, ui } from '../game/theme';
import { ActionType, RoleName } from '../game/types';
import { isMyTurn, pendingLabel, stageLabel } from '../game/utils';

export default function Game() {
  const e = useEngine(), wide = useWindowDimensions().width >= 1000;
  const timeline = useTableTimeline(e.room, e.connected);
  const [actionGroup, setActionGroup] = useState(0), [reactionOpen, setReactionOpen] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null), [actionsOpen, setActionsOpen] = useState(false), [handOpen, setHandOpen] = useState(false);
  const [signalOpen, setSignalOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false), [historyOpen, setHistoryOpen] = useState(false);
  const [helpRole, setHelpRole] = useState<RoleName | null>(null);
  const [rules, setRules] = useState(false), [hidden, setHidden] = useState(false);
  const [choice, setChoice] = useState<ActionType | null>(null), [target, setTarget] = useState('');
  const [targetRole, setTargetRole] = useState<RoleName | null>(null);
  const [selected, setSelected] = useState<number[]>([]), [confirmChallenge, setConfirmChallenge] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false), [removeId, setRemoveId] = useState<string | null>(null);
  useEffect(() => { setSelected([]); }, [e.room?.pendingAction?.id, e.room?.pendingAction?.stage]);
  useEffect(() => { setSignalOpen(false); setHelpRole(null); setActionsOpen(false); setReactionOpen(false); setHandOpen(false); setPlayerId(null); setChoice(null); setTarget(''); setTargetRole(null); setConfirmChallenge(null); }, [e.room?.turn, e.room?.pendingAction?.id, e.room?.pendingAction?.stage]);
  const r = e.room; if (!r) return <Redirect href="/" />;
  if (r.phase === 'waiting') return <Redirect href="/lobby" />;
  const inGame = r.phase === 'playing' || timeline.busy;
  const Frame = inGame ? View : ScrollView;
  const me = r.players.find(p => p.id === e.myId), host = r.host === e.myId, a = r.pendingAction;
  const stopMatch = host && <EndMatchButton gameId="complot" code={r.code} connected={e.connected}/>;
  const myTurn = isMyTurn(r, e.myId), forced = (me?.coins || 0) >= 10;
  const active = r.players[r.currentPlayerIndex];
  const eligible = !!a && a.eligibleIds.includes(e.myId || '') && !a.respondedIds.includes(e.myId || '');
  const unavailable = e.busy || !e.connected || r.paused;
  const needsTarget = choice && ['steal', 'assassinate', 'coup', 'inspect'].includes(choice);
  const needsRole = choice === 'assassinate' || choice === 'coup';
  const keep = e.exchangeOptions?.currentCards.length || 0;
  const pool = e.exchangeOptions ? [...e.exchangeOptions.currentCards, ...e.exchangeOptions.drawnCards] : [];
  const revealReasons = { challenge_lost: 'Le rôle annoncé a été prouvé. Votre contestation vous coûte une influence.', challenge_failed: 'Votre bluff a été démasqué. Choisissez l’influence que vous perdez.', assassinated: 'L’Assassin a deviné votre rôle. Vous devez révéler la carte visée.', coup: 'Votre adversaire a deviné votre rôle. Vous devez révéler la carte visée.' };
  const history = <View style={[ui.panel, { backgroundColor: '#0D211A' }]}><View style={ui.row}><Text style={[ui.eyebrow, { flex: 1 }]}>JOURNAL DE BORD</Text><Text style={{ color: C.muted, fontSize: 10 }}>PUBLIC</Text></View><ScrollView style={{ maxHeight: 300 }} contentContainerStyle={{ gap: 15 }}>{r.history.length ? [...r.history].reverse().slice(0, 30).map((entry, i) => <View key={entry.id} style={{ flexDirection: 'row', gap: 12 }}><Text style={{ color: i === 0 ? C.gold : '#71848D', fontSize: 10, width: 26, paddingTop: 3 }}>T{entry.turn}</Text><Text style={{ color: i === 0 ? C.text : C.muted, flex: 1, fontSize: 12, lineHeight: 19 }}>{entry.text}</Text></View>) : <Text style={ui.body}>Les actions de la partie apparaîtront ici.</Text>}</ScrollView></View>;
  const privateCards = <View style={[ui.panel, { borderColor: '#736747', backgroundColor: '#142A20' }]}>
    <View style={ui.row}><View style={{ flex: 1, gap: 4 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Icon name="lock" size={13}/><Text style={ui.eyebrow}>VOTRE MAIN SECRÈTE</Text></View><Text style={{ color: C.muted, fontSize: 11 }}>Ces cartes ne sont visibles que par vous.</Text></View><ActionButton label={hidden ? 'Afficher' : 'Masquer'} variant="ghost" small onPress={() => { setHelpRole(null); setHidden(!hidden); }} /></View>
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18, paddingVertical: 8 }}>{e.myCards.map((c, i) => {
      const concealed = hidden && !c.revealed;
      return <Pressable key={i} accessibilityRole="button" accessibilityLabel={concealed ? 'Carte masquée' : 'Rappel du rôle ' + c.role} accessibilityHint="Affiche le pouvoir et les contres de ce personnage" accessibilityState={{ disabled: concealed }} disabled={concealed} onPress={() => setHelpRole(c.role)} style={({ pressed }) => ({ alignItems: 'center', gap: 9, opacity: pressed ? 0.8 : 1 })}>
        <Card role={c.role} faceDown={concealed} revealed={c.revealed} width={120} height={180} glowing={myTurn && !concealed && !c.revealed}/>
        <Text style={{ fontSize: 10, color: c.revealed ? C.red : C.mint }}>{c.revealed ? 'Influence perdue' : concealed ? 'À l’abri des regards' : 'Influence en jeu'}</Text>
      </Pressable>;
    })}</View>
    <Text style={{ color: C.muted, fontSize: 11, textAlign: 'center' }}>{hidden ? 'Affichez votre main pour consulter les rôles.' : 'Cliquez sur une carte pour revoir son pouvoir.'}</Text>
    <Divider/><View style={[ui.row, { justifyContent: 'space-between' }]}><View style={{ gap: 4 }}><Text style={ui.eyebrow}>VOTRE TRÉSOR</Text><Text style={{ color: C.muted, fontSize: 10 }}>Faites-en bon usage.</Text></View><Coins amount={me?.coins || 0} large/></View>
  </View>;

  const pendingPanel = a ? <View style={[ui.panel, { borderColor: '#6F6248' }]}>
            <Text style={ui.eyebrow}>ACTION EN COURS</Text><Text style={[ui.title, { fontSize: 24 }]}>{pendingLabel(a, r.players)}</Text><Text style={ui.body}>{stageLabel(a)}</Text>
            {['challengeAction', 'challengeBlock', 'blockWindow'].includes(a.stage) && <View style={ui.row}>{a.eligibleIds.map(id => <Text key={id} style={[ui.badge, { color: a.respondedIds.includes(id) ? C.mint : C.muted }]}>{a.respondedIds.includes(id) ? '✓' : '○'} {r.players.find(p => p.id === id)?.username}</Text>)}</View>}
            {eligible && ['challengeAction', 'challengeBlock'].includes(a.stage) && <><Text style={ui.body}>En contestant, vous risquez une influence. Le bluff fait partie du jeu.</Text><View style={ui.row}><ActionButton label="J’accepte" variant="success" onPress={e.pass} disabled={unavailable} /><ActionButton label="Accuser de bluff" variant="danger" onPress={() => { setReactionOpen(false); setConfirmChallenge(a.id); }} disabled={unavailable} /></View></>}
            {eligible && a.stage === 'blockWindow' && <View style={ui.row}><ActionButton label="Laisser passer" variant="ghost" onPress={e.pass} disabled={unavailable} />{blockRoles(a.type, r.variant).map(role => <ActionButton key={role} label={`Contrer · ${role}`} variant="purple" onPress={() => e.block(role)} disabled={unavailable} />)}</View>}
            {!eligible && a.stage !== 'awaitingReveal' && <Text style={{ color: C.gold, fontSize: 12 }}>{a.respondedIds.includes(e.myId || '') ? 'Votre réponse est enregistrée.' : `En attente ${a.awaitingId ? `de ${r.players.find(p => p.id === a.awaitingId)?.username}` : 'des autres joueurs'}…`}</Text>}
          </View> : null;

  return <SafeAreaView style={ui.page}><Atmosphere/><RoomControls phase={r?.phase} gameId="complot" onRestart={r.phase==='finished'?()=>e.rematch():undefined} code={e.room?.code} players={e.room?.players} hostId={e.room?.host} myId={e.myId} connected={e.connected} busy={e.busy} onLeave={e.leave} onRemove={e.removeDisconnected} continues/>
    <Frame style={inGame ? { flex: 1, minHeight: 0, width: '100%', maxWidth: 1384, alignSelf: 'center', paddingHorizontal: wide ? 24 : 10, paddingVertical: 8, gap: 8 } : { flex: 1 }} {...(!inGame ? { contentContainerStyle: [ui.container, { padding: wide ? 28 : 16 }] } : {})}>
    {inGame ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Menu de la partie" onPress={() => setMenuOpen(true)} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="menu"/></Pressable>
      <View style={{ flex: 1, gap: 2 }}><Text style={{ color: C.gold, fontSize: 11 }}>TABLE {r.code} · TOUR {r.turn}</Text><Text numberOfLines={1} style={{ color: C.muted, fontSize: 10 }}>{r.players.filter(p => p.alive).length} en jeu · Manche {r.round}{!e.connected ? ' · Reconnexion…' : ''}</Text></View>
      <ActionButton label="Ma main" variant="ghost" small onPress={() => setHandOpen(true)} disabled={!!e.mustReveal || !!e.exchangeOptions || !!e.inspection}/>
    </View> : <Header connected={e.connected} onRules={() => setRules(true)}  />}
    {!!e.error && <Notice danger text={e.error} onClose={e.clearError} />}
    {!inGame && !e.connected && <Notice danger text="Connexion perdue. Votre place est conservée pendant la reconnexion."/>}
    {!inGame && r.paused && <View style={{ gap: 8 }}><Notice text="Partie en pause : un joueur se reconnecte."/><ActionButton label="Gérer la table" variant="ghost" onPress={() => setMenuOpen(true)}/></View>}
    {r.phase === 'finished' && !timeline.busy ? <>
      <View style={[ui.panel, { alignItems: 'center', paddingVertical: 36 }]}><RoleIcon role="Duchesse" size={60}/><Text style={ui.eyebrow}>FIN DE LA MANCHE {r.round}</Text><Text style={[ui.title, { fontSize: 38, textAlign: 'center' }]}>{r.winnerId === e.myId ? 'La victoire est à vous.' : `${r.players.find(p => p.id === r.winnerId)?.username || 'Personne'} remporte la partie.`}</Text><Text style={[ui.body, { textAlign: 'center' }]}>Les alliances passent. La réputation reste.</Text>
        {host ? <ActionButton label="Préparer la revanche  →" onPress={e.rematch} loading={e.busy} disabled={!e.connected} /> : <Text style={ui.body}>L’hôte peut proposer une revanche dans cette salle.</Text>}
      </View><View style={{ gap: 10 }}><Text style={ui.eyebrow}>CLASSEMENT DE LA MANCHE</Text>{[...r.players].sort((p, q) => (p.id === r.winnerId ? -1 : q.id === r.winnerId ? 1 : (q.eliminatedAt || 0) - (p.eliminatedAt || 0))).map((p, i) => <View key={p.id} style={[ui.panel, { flexDirection: 'row', alignItems: 'center', padding: 16 }]}><Text style={{ color: C.gold, fontFamily: serif, fontSize: 25, width: 32 }}>{i + 1}</Text><Text style={[ui.label, { flex: 1 }]}>{p.username}</Text><Text style={{ color: C.muted, fontSize: 12 }}>{p.wins} victoire{p.wins > 1 ? 's' : ''}</Text></View>)}</View>{history}
    </> : r.phase === 'drafting' ? <>
      <View style={{ gap: 8 }}><Text style={ui.eyebrow}>DUEL · PRÉPARATION SECRÈTE</Text><Text style={ui.title}>Choisissez votre seconde influence.</Text><Text style={ui.body}>Vous avez reçu une carte au hasard. Complétez votre main avec le personnage de votre choix.</Text></View>
      {privateCards}
      {e.draftRoles.length ? <View style={[ui.panel, { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' }]}>{e.draftRoles.map(role => <Pressable accessibilityRole="button" accessibilityLabel={`Choisir ${role}`} disabled={unavailable} key={role} onPress={() => e.draftRole(role)} style={{ gap: 10, alignItems: 'center', padding: 7, opacity: unavailable ? 0.4 : 1 }}><Card role={role} width={100} height={148} /><Text style={{ color: ROLES[role].color, fontSize: 12 }}>{role}</Text></Pressable>)}</View> : <Notice text="Votre choix est enregistré. En attente de votre adversaire…" />}
      <Text style={ui.body}>Premier joueur : {active?.username} · 1 pièce. L’autre joueur commence avec 2 pièces.</Text>
    </> : <>
      <ActionSignal room={r} myId={e.myId} event={timeline.current} onDetails={() => setSignalOpen(true)}/>
      <View style={{ flex: 1, minHeight: 0, flexDirection: wide ? 'row' : 'column', gap: 8 }}>
        <TableViewport timeline={timeline} room={r} myId={e.myId} onPlayerPress={setPlayerId}/>
        <GameCompanion wide={wide} cards={e.myCards} hidden={hidden} onToggle={() => { setHelpRole(null); setHidden(!hidden); }} onRole={setHelpRole} room={r} onHistory={() => setHistoryOpen(true)}/>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 }}>
        <Coins amount={me?.coins || 0}/>
        <ActionButton label={r.paused ? 'Partie en pause' : myTurn && !a ? forced ? 'Attaque obligatoire' : 'Jouer mon tour' : eligible ? 'Répondre' : a ? 'Action en cours' : 'En attente'} style={{ flex: 1 }} onPress={() => { if (eligible) setReactionOpen(true); else { setActionGroup(0); setActionsOpen(true); } }} disabled={unavailable || (!(myTurn && !a) && !eligible)}/>
      </View>
    </>}

    </Frame>
    <Sheet visible={signalOpen && !e.mustReveal && !e.exchangeOptions && !e.inspection} title="Ce qui se passe" onClose={() => setSignalOpen(false)}>
      <Text style={ui.label}>{timeline.current ? describeEvent(timeline.current, r) : describePending(r, e.myId)?.title || r.history.at(-1)?.text || 'La partie commence.'}</Text>
      {a && <><Text style={ui.body}>{r.players.find(p => p.id === a.actorId)?.username} joue {actionInfo[a.type].name}{a.targetId ? ' contre ' + r.players.find(p => p.id === a.targetId)?.username : ''}{a.targetRole ? ' et vise le rôle ' + a.targetRole : ''}.</Text><Text style={ui.body}>{describePending(r, e.myId)?.instruction}</Text></>}
      {(r.visualEvents || []).filter(event => (!a || event.actionId === a.id) && (event.kind === 'challenge' || event.kind === 'verdict')).slice(-2).map(event => <Text key={event.id} style={ui.body}>{describeEvent(event, r)}</Text>)}
      {eligible && <ActionButton label="Donner ma réponse" onPress={() => { setSignalOpen(false); setReactionOpen(true); }}/ >}
      {!Array.isArray(r.visualEvents) && <Notice danger text="Ce serveur utilise une ancienne version : les animations ne sont pas disponibles. L’hôte doit redémarrer le serveur Complot."/>}
    </Sheet>
    <Sheet visible={reactionOpen && eligible && !!a} title="Votre réponse" onClose={() => setReactionOpen(false)}>{pendingPanel}</Sheet>
    <PlayerDetails player={!e.mustReveal && !e.exchangeOptions && !e.inspection ? r.players.find(p => p.id === playerId) : undefined} onClose={() => setPlayerId(null)}/>
    <Sheet visible={handOpen && !e.mustReveal && !e.exchangeOptions && !e.inspection} title={helpRole || 'Votre main'} onClose={() => { setHandOpen(false); setHelpRole(null); }}>
      {helpRole ? <><RoleHelp role={helpRole}/><ActionButton label="Retour à ma main" variant="ghost" onPress={() => setHelpRole(null)}/></> : privateCards}
    </Sheet>
    <Sheet visible={!!helpRole && !handOpen && !e.mustReveal && !e.exchangeOptions && !e.inspection} title={helpRole || ''} subtitle="Le pouvoir de votre personnage, en un coup d’œil." onClose={() => setHelpRole(null)}>
      {helpRole && <RoleHelp role={helpRole}/>}
    </Sheet>
    <Sheet visible={actionsOpen && myTurn && !a} title="À vous de choisir." subtitle={forced ? 'À 10 pièces, l’attaque à 7 pièces est obligatoire.' : 'Choisissez votre objectif. Vous pourrez ensuite préciser votre action.'} onClose={() => setActionsOpen(false)}>
      <View style={[ui.row, { justifyContent: 'space-between' }]}><Text style={ui.eyebrow}>VOTRE TRÉSOR</Text><Coins amount={me?.coins || 0}/></View>
      {!forced && <View style={{ flexDirection: 'row', gap: 7 }}>{['Pièces', 'Attaque', 'Main & enquête'].map((label, i) => <Pressable key={label} accessibilityRole="tab" accessibilityState={{ selected: actionGroup === i }} onPress={() => setActionGroup(i)} style={{ flex: 1, minHeight: 44, padding: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: actionGroup === i ? C.gold : C.raised }}><Text style={{ color: actionGroup === i ? C.bg : C.text, fontSize: 11 }}>{label}</Text></Pressable>)}</View>}
      {([
        ['Gagner des pièces', ['income', 'foreign_aid', 'duchess', 'steal']],
        ['Attaquer un adversaire', ['assassinate', 'coup']],
        ['Changer sa main ou enquêter', ['exchange', 'inspect']],
      ] as [string, ActionType[]][]).map(([label, types], group) => {
        if (!forced && group !== actionGroup) return null;
        const visible = types.filter(type => (type !== 'inspect' || r.variant === 'Inquisiteur') && (!forced || type === 'coup'));
        return visible.length > 0 && <View key={label} style={{ gap: 10 }}><Text style={ui.label}>{label}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{visible.map(type => {
          const cost = type === 'coup' ? 7 : type === 'assassinate' ? 3 : 0;
          return <ActionTile key={type} type={type} variant={r.variant} wide={false} disabled={unavailable || (me?.coins || 0) < cost} onPress={() => { setActionsOpen(false); if(type === 'income') e.act(type); else { setChoice(type); setTarget(''); setTargetRole(null); } }}/>;
        })}</View></View>;
      })}
    </Sheet>
    <Sheet visible={!!choice && myTurn} title={choice ? actionInfo[choice].name : ''} subtitle={choice ? `${actionInfo[choice].detail}${actionInfo[choice].role ? ' Votre annonce peut être contestée.' : ''}` : ''} onClose={() => setChoice(null)}>
      {needsTarget && <View style={{ gap: 10 }}><Text style={ui.label}>Choisissez votre cible</Text>{r.players.filter(p => p.id !== e.myId && p.alive).map(p => <Pressable accessibilityRole="radio" accessibilityLabel={`Cibler ${p.username}`} accessibilityState={{ selected: target === p.id }} key={p.id} onPress={() => setTarget(p.id)} style={{ padding: 16, borderRadius: 10, borderWidth: 1, borderColor: target === p.id ? C.gold : C.line, backgroundColor: target === p.id ? C.raised : C.bg, flexDirection: 'row', gap: 10 }}><Text style={[ui.label, { flex: 1 }]}>{target === p.id ? '◉' : '○'} {p.username}</Text><Text style={{ color: C.gold, fontSize: 12 }}>{p.coins} ◉ · {p.influenceCount} influences</Text></Pressable>)}</View>}
      {needsRole && <View style={{ gap: 12 }}><Text style={ui.label}>Quel rôle pensez-vous qu’il cache ?</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{tableRoles(r.variant).map(role => <Pressable accessibilityRole="radio" accessibilityLabel={`Viser ${role}`} accessibilityState={{ checked: targetRole === role }} onPress={() => setTargetRole(role)} key={role} style={{ flexBasis: '45%', flexGrow: 1, padding: 14, borderWidth: 1, borderColor: targetRole === role ? C.gold : C.line, backgroundColor: targetRole === role ? C.raised : C.bg, borderRadius: 10, gap: 5 }}><RoleIcon role={role} size={24}/><Text style={{ color: C.text, fontSize: 13 }}>{targetRole === role ? '◉ ' : '○ '}{role}</Text></Pressable>)}</View></View>}
      {needsRole && <Notice text={`Coût : ${choice === 'coup' ? '7' : '3'} pièces. Si le rôle visé est absent ou déjà révélé, vous perdez vos pièces sans éliminer de carte.${choice === 'assassinate' ? ' La Comtesse peut contrer ; un bluff d’Assassin démasqué ne coûte pas les 3 pièces.' : ' Aucun contre possible.'}`} />}
      {needsRole && !!target && !!targetRole && <Text style={[ui.label, { color: C.gold }]}>Vous visez {targetRole} chez {r.players.find(p => p.id === target)?.username}.</Text>}
      <ActionButton label={needsRole ? 'Confirmer l’attaque' : 'Confirmer l’action'} disabled={unavailable || (!!needsTarget && !target) || (needsRole && !targetRole)} loading={e.busy} onPress={() => { if (choice) e.act(choice, target || undefined, needsRole ? targetRole || undefined : undefined); setChoice(null); }} />
    </Sheet>
    <Sheet visible={!!confirmChallenge && confirmChallenge === a?.id && eligible && ['challengeAction', 'challengeBlock'].includes(a?.stage || '')} title="Accuser ce joueur de bluff ?" subtitle={a ? 'Vous contestez ' + (r.players.find(p => p.id === (a.stage === 'challengeBlock' ? a.blockedBy : a.actorId))?.username || 'ce joueur') + ' sur le rôle ' + (a.stage === 'challengeBlock' ? a.blockRole : a.claimedRole) + '. Si ce rôle est prouvé, vous perdez une influence ; sinon, ce joueur en perd une.' : ''} onClose={() => setConfirmChallenge(null)}><ActionButton label="Oui, je conteste" variant="danger" disabled={unavailable} onPress={() => { e.challenge(); setConfirmChallenge(null); }} /></Sheet>
    <Sheet visible={!!e.mustReveal && !r.paused && !timeline.busy} title={e.mustReveal?.targetRole ? `${e.mustReveal.targetRole} a été trouvé !` : 'Une influence doit tomber.'} subtitle={e.mustReveal ? revealReasons[e.mustReveal.reason] : ''}>
      {stopMatch}
      <View style={{ flexDirection: 'row', gap: 18, justifyContent: 'center' }}>{e.myCards.map((c, i) => { const wrongRole = !!e.mustReveal?.targetRole && c.role !== e.mustReveal.targetRole; return !c.revealed && <Pressable accessibilityRole="button" accessibilityLabel={`Révéler ${c.role}`} accessibilityState={{ disabled: unavailable || wrongRole }} disabled={unavailable || wrongRole} key={i} onPress={() => e.reveal(i)} style={{ alignItems: 'center', gap: 10 }}><Card role={c.role} width={110} height={163} dimmed={wrongRole} /><Text style={{ color: wrongRole ? C.muted : C.red, fontSize: 12 }}>{wrongRole ? 'Ce rôle n’est pas visé' : `Révéler ${c.role}`}</Text></Pressable>; })}</View>
    </Sheet>
    <Sheet visible={!!e.exchangeOptions && !r.paused && !timeline.busy} title={`Gardez ${keep} influence${keep > 1 ? 's' : ''}.`} subtitle="Sélectionnez les cartes que vous souhaitez conserver. Les autres retournent à la Cour, qui est mélangée.">{stopMatch}
      <View style={{ flexDirection: 'row', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>{pool.map((c, i) => <Pressable accessibilityRole="checkbox" accessibilityLabel={`Garder ${c.role}, carte ${i + 1}`} accessibilityState={{ checked: selected.includes(i) }} disabled={unavailable} key={i} onPress={() => setSelected(s => s.includes(i) ? s.filter(n => n !== i) : s.length < keep ? [...s, i] : s)} style={{ padding: 6, borderRadius: 12, backgroundColor: selected.includes(i) ? '#355044' : 'transparent', gap: 7, alignItems: 'center' }}><Card role={c.role} width={96} height={142} glowing={selected.includes(i)} /><Text style={{ color: selected.includes(i) ? C.mint : C.muted, fontSize: 10 }}>{selected.includes(i) ? '✓ Sélectionnée' : i >= keep ? 'Piochée' : 'Votre main'}</Text></Pressable>)}</View>
      <ActionButton label={`Conserver ces cartes (${selected.length}/${keep})`} onPress={() => e.exchange(selected)} disabled={selected.length !== keep || unavailable} />
    </Sheet>
    <Sheet visible={a?.stage === 'inspectChoose' && a.targetId === e.myId && !r.paused} title="Montrez une carte à l’Inquisiteur." subtitle="Vous choisissez. Cette carte reste secrète pour tous les autres joueurs.">{stopMatch}<View style={{ flexDirection: 'row', justifyContent: 'center', gap: 18 }}>{e.myCards.map((c, i) => !c.revealed && <Pressable accessibilityRole="button" accessibilityLabel={`Montrer ${c.role}`} disabled={unavailable} key={i} onPress={() => e.inspectChoose(i)}><Card role={c.role} width={110} height={163} /></Pressable>)}</View></Sheet>
    <Sheet visible={!!e.inspection && !r.paused} title={`La carte de ${e.inspection?.targetName || ''}`} subtitle="Gardez ce secret. Vous pouvez rendre cette carte ou imposer son remplacement.">{stopMatch}{e.inspection && <View style={{ alignItems: 'center' }}><Card role={e.inspection.role} width={120} height={178} /></View>}<ActionButton label="Rendre la carte" variant="ghost" disabled={unavailable} onPress={() => e.inspectDecide(false)} /><ActionButton label="Faire remplacer la carte" disabled={unavailable} onPress={() => e.inspectDecide(true)} /></Sheet>
    <Sheet visible={leaving} title="Quitter la partie ?" subtitle={r.phase === 'finished' ? 'Vos victoires sont liées à votre place dans cette salle.' : 'Vous abandonnez cette manche. Vos influences seront révélées et vos pièces rendues au Trésor.'} onClose={() => setLeaving(false)}><ActionButton label="Quitter la table" variant="danger" onPress={e.leave} loading={e.busy} /></Sheet>
    <Sheet visible={!!removeId} title="Retirer ce joueur ?" subtitle="Ses influences seront perdues. Il ne pourra pas reprendre sa place dans cette manche." onClose={() => setRemoveId(null)}><ActionButton label="Retirer le joueur déconnecté" variant="danger" onPress={() => { if (removeId) e.removeDisconnected(removeId); setRemoveId(null); }} /></Sheet>
    <RulesSheet visible={rules} onClose={() => setRules(false)} variant={r.variant} />
    <Sheet visible={historyOpen} title="Journal de la partie" onClose={() => setHistoryOpen(false)}>{history}</Sheet>
    <Sheet visible={menuOpen} title="La table" subtitle={'Salle ' + r.code + ' · Manche ' + r.round} onClose={() => setMenuOpen(false)}>
      {!e.connected && <Notice danger text="Reconnexion en cours. Votre place et vos cartes sont conservées."/>}
      {r.paused && <Notice text="La partie reprendra lorsque les joueurs seront reconnectés."/>}
      {r.players.filter(p => !p.connected && (p.alive || r.phase === 'drafting')).map(p => <View key={p.id} style={ui.row}><Text style={[ui.body, { flex: 1 }]}>{p.username} est hors ligne.</Text>{host && <ActionButton label="Retirer" variant="danger" small onPress={() => { setMenuOpen(false); setRemoveId(p.id); }}/>}</View>)}
      <ActionButton label="Journal de la partie" variant="ghost" onPress={() => { setMenuOpen(false); setHistoryOpen(true); }}/>
      <ActionButton label="Règles et rôles" variant="ghost" onPress={() => { setMenuOpen(false); setRules(true); }}/>
      <ActionButton label="Quitter la table" variant="danger" onPress={() => { setMenuOpen(false); setLeaving(true); }}/>
    </Sheet>
  </SafeAreaView>;
}
