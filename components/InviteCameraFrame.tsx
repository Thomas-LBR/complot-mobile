import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ARCADE as A, arcadeStyles as a } from '../game/arcade';
import Text from './Text';

export default function InviteCameraFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Text style={a.body}>Place le QR code d’invitation dans le cadre.</Text>
      <View style={s.preview}>
        {children}
        <View pointerEvents="none" style={s.frame}/>
      </View>
    </>
  );
}

const s = StyleSheet.create({
  preview: { width: '100%', aspectRatio: 1.25, justifyContent: 'center', alignItems: 'center', backgroundColor: A.bg, overflow: 'hidden' },
  frame: { width: '58%', aspectRatio: 1, borderWidth: 3, borderColor: A.green, borderRadius: 12 },
});
