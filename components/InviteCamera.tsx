import React, { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import type { BarcodeSettings } from 'expo-camera';
import { ARCADE as A, arcadeStyles as a } from '../game/arcade';
import { ArcadeButton } from './ArcadeUI';
import InviteCameraFrame from './InviteCameraFrame';
import Text from './Text';

const qrOnly: BarcodeSettings = { barcodeTypes: ['qr'] };

export default function InviteCamera({ onScan }: { onScan: (data: string) => void }) {
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const [error, setError] = useState('');
  const [cameraError, setCameraError] = useState(false);
  const [requesting, setRequesting] = useState(false);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state === 'active') void getPermission().catch(() => {});
    });
    return () => subscription.remove();
  }, [getPermission]);

  async function allowCamera() {
    setRequesting(true);
    setError('');
    try {
      await requestPermission();
    } catch {
      setError('Impossible d’accéder à la caméra.');
    } finally {
      setRequesting(false);
    }
  }

  if (permission?.granted && !cameraError) {
    return (
      <InviteCameraFrame>
        {foreground && <CameraView style={StyleSheet.absoluteFill} facing="back"
          barcodeScannerSettings={qrOnly} onBarcodeScanned={({ data }) => onScan(data)}
          onMountError={() => setCameraError(true)}/>}
      </InviteCameraFrame>
    );
  }

  if (cameraError) {
    return <>
      <Text style={a.body}>La caméra n’a pas démarré. Vérifie son accès puis réessaie.</Text>
      <ArcadeButton label="RÉESSAYER" compact onPress={() => setCameraError(false)}/>
    </>;
  }

  return (
    <>
      <Text style={a.body}>Autorise l’appareil photo pour lire le QR code du salon.</Text>
      {permission?.canAskAgain === false ? (
        <ArcadeButton label="OUVRIR LES RÉGLAGES" compact onPress={() => {
          void Linking.openSettings().catch(() => setError('Ouvre les réglages du téléphone pour autoriser la caméra.'));
        }}/>
      ) : (
        <ArcadeButton label="ACTIVER LA CAMÉRA" compact color={A.blue}
          disabled={requesting || !permission} onPress={() => void allowCamera()}/>
      )}
      {!!error && <Text accessibilityLiveRegion="polite" style={a.error}>{error}</Text>}
    </>
  );
}
