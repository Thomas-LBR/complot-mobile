import React, { useMemo, useState } from 'react';
import { Modal, Platform, Share, useWindowDimensions, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ARCADE as A, ArcadeGameId, arcadeGame, arcadeStyles as a } from '../game/arcade';
import { inviteOrigin } from '../game/inviteLinks';
import { ArcadeButton } from './ArcadeUI';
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
  const short=useWindowDimensions().height<510;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <SafeAreaView style={[s.overlay,short&&{padding:5}]}>
        <View accessibilityViewIsModal style={[s.dialog,short&&{padding:8,maxHeight:'100%',maxWidth:680}]}>
          <View style={[a.row, { justifyContent: 'space-between', marginBottom: short?5:16 }]}>
            <Text accessibilityRole="header" style={[a.heading, { flexShrink: 1 }]}>{title}</Text>
            <ArcadeButton label="Fermer" compact secondary onPress={onClose}/>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ gap: short?6:12 }}>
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

export function InviteRoom({ gameId, code, onClose }: { gameId?: ArcadeGameId; code: string; onClose:()=>void }) {
  const [feedback, setFeedback] = useState('');
  const game = gameId ? arcadeGame(gameId) : {accent:A.green};
  const origin = inviteOrigin();
  const url = `${origin.replace(/\/$/, '')}/salon?mode=join&code=${encodeURIComponent(code)}`;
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

  async function copyCode(){
    try{
      if(Platform.OS==='web'){await navigator.clipboard.writeText(code);setFeedback('Code copié !');}
      else await Share.share({message:code});
    }catch{setFeedback('Sélectionne le code pour le copier.');}
  }
  return <ArcadeDialog title="Inviter au salon" open onClose={onClose}>
    <View style={[a.row,{justifyContent:'space-between'}]}>
      <Text selectable style={{fontFamily:A.mono,fontSize:23,letterSpacing:3,color:game.accent}}>{code}</Text>
      <ArcadeButton label={Platform.OS==='web'?'COPIER LE CODE':'PARTAGER LE CODE'} compact secondary onPress={copyCode}/>
    </View>
    <ArcadeButton label={Platform.OS==='web'?'COPIER LE LIEN':'PARTAGER LE LIEN'} compact color={game.accent} onPress={share}/>
    {!!feedback&&<Text accessibilityLiveRegion="polite" style={a.label}>{feedback}</Text>}
    <InviteQR url={url}/>
    <Text selectable style={s.link}>{url}</Text>
  </ArcadeDialog>;
}
const s = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#090A18DD', padding: 16, justifyContent: 'center' },
  dialog: { alignSelf: 'center', width: '100%', maxWidth: 480, maxHeight: '90%', backgroundColor: A.panel, borderWidth: 2, borderColor: A.line, padding: 16 },
  qr: { width: '100%', maxWidth: 260, aspectRatio: 1, alignSelf: 'center', backgroundColor: 'white' },
  link: { ...a.body, padding: 10, backgroundColor: A.inset, color: A.blue },

});
