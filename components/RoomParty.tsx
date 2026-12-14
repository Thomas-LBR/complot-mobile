import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Platform, Share, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ARCADE as A, ArcadeGameId, arcadeGame, arcadeStyles as a, GAME_CATALOG } from '../game/arcade';
import { switchGroup } from '../game/groupSession';
import { inviteOrigin } from '../game/inviteLinks';
import { ArcadeButton, ArcadePanel } from './ArcadeUI';
import Text from './Text';

// Use the browser-compatible matrix encoder directly, without the terminal renderer.
const QRCode = require('qrcode-terminal/vendor/QRCode') as new (version: number, level: number) => {
  addData: (data: string) => void;
  make: () => void;
  getModuleCount: () => number;
  isDark: (row: number, col: number) => boolean;
};
const qrLevel = require('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel').M as number;

export function ArcadeDialog({ title, open, onClose, children }: {
  title: string; open: boolean; onClose: () => void; children: React.ReactNode;
}) {
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={s.overlay}>
        <View accessibilityViewIsModal style={s.dialog}>
          <View style={[a.row, { justifyContent: 'space-between', marginBottom: 16 }]}>
            <Text accessibilityRole="header" style={[a.heading, { flexShrink: 1 }]}>{title}</Text>
            <ArcadeButton label="Fermer" compact secondary onPress={onClose}/>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            {children}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function InviteQR({ url }: { url: string }) {
  const { size, path } = useMemo(() => {
    const qr = new QRCode(-1, qrLevel);
    qr.addData(url);
    qr.make();
    const count = qr.getModuleCount();
    const modules: string[] = [];
    for (let row = 0; row < count; row++) {
      for (let col = 0; col < count; col++) {
        if (qr.isDark(row, col)) modules.push(`M${col + 4} ${row + 4}h1v1h-1z`);
      }
    }
    return { size: count + 8, path: modules.join(' ') };
  }, [url]);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel="QR code pour rejoindre le salon" style={s.qr}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`}>
        <Rect width={size} height={size} fill="white"/>
        <Path d={path} fill="#090A18"/>
      </Svg>
    </View>
  );
}

export function InviteRoom({ gameId, code }: { gameId: ArcadeGameId; code: string }) {
  const [open, setOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const game = arcadeGame(gameId);
  const origin = inviteOrigin();
  const url = `${origin.replace(/\/$/, '')}${game.route}?mode=join&code=${encodeURIComponent(code)}`;
  const share = async () => {
    try {
      if (Platform.OS === 'web') {
        await navigator.clipboard.writeText(url);
        setFeedback('Lien copié !');
      } else {
        await Share.share({ message: url });
      }
    } catch {
      setFeedback('Sélectionne le lien ci-dessous pour le copier.');
    }
  };

  return (
    <>
      <ArcadeButton label="INVITER · LIEN / QR" compact color={game.accent} onPress={() => {
        setFeedback('');
        setOpen(true);
      }}/>
      <ArcadeDialog title="Inviter au salon" open={open} onClose={() => setOpen(false)}>
        {open && <InviteQR url={url}/>}
        <Text style={a.body}>Scanne le QR code avec ton téléphone ou partage le lien. Le code du salon sera déjà rempli.</Text>
        <Text selectable style={s.link}>{url}</Text>
        {!!feedback && <Text accessibilityLiveRegion="polite" style={a.body}>{feedback}</Text>}
        <ArcadeButton label={Platform.OS === 'web' ? 'COPIER LE LIEN' : 'PARTAGER LE LIEN'} color={game.accent} onPress={share}/>
      </ArcadeDialog>
    </>
  );
}

export function NextGame({ gameId, code, players, host, disabled, onReplay }: {
  gameId: ArcadeGameId; code: string; players: number; host: boolean; disabled: boolean; onReplay?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const game = arcadeGame(gameId);

  useEffect(() => {
    if (!host) setOpen(false);
  }, [host]);

  async function choose(nextGame: ArcadeGameId) {
    setBusy(true);
    setError('');
    try {
      await switchGroup(gameId, code, nextGame);
      setOpen(false);
    } catch (reason) {
      setError(reason instanceof Error && !/timed out/.test(reason.message)
        ? reason.message : 'Le serveur n’a pas confirmé le changement. Réessaie.');
    } finally {
      setBusy(false);
    }
  }

  if (!host && !onReplay) return null;

  return (
    <View style={onReplay ? s.next : undefined}>
      {host ? (
        <View style={a.row}>
          {onReplay && <ArcadeButton label="REJOUER" compact color={game.accent} disabled={disabled || busy} onPress={onReplay}/>}
          <ArcadeButton label="CHANGER DE JEU" compact secondary={!!onReplay} color={game.accent} disabled={disabled || busy} onPress={() => {
            setError('');
            setOpen(true);
          }}/>
        </View>
      ) : <Text style={a.body}>L’hôte choisit la suite pour le groupe.</Text>}
      <ArcadeDialog title="Changer de jeu" open={open} onClose={() => { if (!busy) setOpen(false); }}>
        <Text style={a.body}>Le groupe de {players} rejoint ensemble le nouveau salon.</Text>
        {!!error && <Text accessibilityLiveRegion="polite" style={a.error}>{error}</Text>}
        {busy && <Text accessibilityLiveRegion="polite" style={a.body}>Ouverture du nouveau salon…</Text>}
        {GAME_CATALOG.filter(item => item.id !== gameId).map(item => (
          <ArcadePanel key={item.id}>
            <ArcadeButton label={item.title} secondary compact color={item.accent}
              disabled={disabled || busy || players > item.max} onPress={() => void choose(item.id)}/>
            <Text style={a.body}>
              {players > item.max ? `Limité à ${item.max} joueurs` : players < item.min
                ? `Invitez encore ${item.min - players} joueur(s) avant de lancer` : `${item.min}–${item.max} joueurs`}
            </Text>
          </ArcadePanel>
        ))}
      </ArcadeDialog>
    </View>
  );
}

const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#090A18DD', padding: 16, justifyContent: 'center' },
  dialog: { alignSelf: 'center', width: '100%', maxWidth: 480, maxHeight: '90%', backgroundColor: A.panel, borderWidth: 2, borderColor: A.line, padding: 16 },
  qr: { width: '100%', maxWidth: 260, aspectRatio: 1, alignSelf: 'center', backgroundColor: 'white' },
  link: { ...a.body, padding: 10, backgroundColor: A.inset, color: A.blue },
  next: { paddingHorizontal: 10, paddingVertical: 8, backgroundColor: A.panel, borderBottomWidth: 1, borderColor: A.line },
});
