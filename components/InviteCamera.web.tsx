import React, { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { ARCADE as A, arcadeStyles as a } from '../game/arcade';
import { ArcadeButton } from './ArcadeUI';
import InviteCameraFrame from './InviteCameraFrame';
import Text from './Text';

export default function InviteCamera({ onScan }: { onScan: (data: string) => void }) {
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const callback = useRef(onScan);
  callback.current = onScan;
  const supported = typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

  useEffect(() => {
    const video = videoRef.current;
    if (!active || !video) return;
    let disposed = false;
    let stream: MediaStream | undefined;
    let timer: ReturnType<typeof setInterval> | undefined;

    async function start(preview: HTMLVideoElement) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
        if (disposed) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        preview.srcObject = stream;
        await preview.play();
        if (disposed) return;
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw Error('Canvas unavailable');
        timer = setInterval(() => {
          if (preview.readyState < 2 || !preview.videoWidth) return;
          const ratio = Math.min(1, 640 / Math.max(preview.videoWidth, preview.videoHeight));
          const width = Math.round(preview.videoWidth * ratio);
          const height = Math.round(preview.videoHeight * ratio);
          if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
          }
          context.drawImage(preview, 0, 0, width, height);
          const pixels = context.getImageData(0, 0, width, height);
          const code = jsQR(pixels.data, width, height, { inversionAttempts: 'dontInvert' });
          if (code) callback.current(code.data);
        }, 180);
      } catch {
        if (!disposed) {
          setError('Impossible d’accéder à la caméra. Vérifie l’autorisation du site ou saisis le code.');
          setActive(false);
        }
      }
    }

    void start(video);
    return () => {
      disposed = true;
      clearInterval(timer);
      stream?.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    };
  }, [active]);

  if (!supported) {
    return <Text style={a.body}>La caméra est indisponible sur cette page. Tu peux saisir le code du salon.</Text>;
  }
  if (active) {
    return (
      <InviteCameraFrame>
        <video ref={videoRef} autoPlay muted playsInline style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}/>
      </InviteCameraFrame>
    );
  }

  return (
    <>
      <Text style={a.body}>Autorise l’appareil photo pour lire le QR code du salon.</Text>
      {!!error && <Text accessibilityLiveRegion="polite" style={a.error}>{error}</Text>}
      <ArcadeButton label="ACTIVER LA CAMÉRA" compact color={A.blue} onPress={() => {
        setError('');
        setActive(true);
      }}/>
    </>
  );
}
