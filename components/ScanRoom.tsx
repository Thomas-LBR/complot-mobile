import React, { useRef, useState } from 'react';
import { router } from 'expo-router';
import { ARCADE as A, arcadeStyles as a } from '../game/arcade';
import { readRoomInvite } from '../game/inviteLinks';
import { ArcadeButton } from './ArcadeUI';
import { ArcadeDialog } from './RoomParty';
import InviteCamera from './InviteCamera';
import Text from './Text';

export default function ScanRoom({ onManualJoin }: { onManualJoin: () => void }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <ArcadeButton label="SCANNER UN QR CODE" color={A.blue} onPress={() => setOpen(true)}/>
      <ArcadeDialog title="Scanner un QR code" open={open} onClose={close}>
        {open && <RoomCamera onJoined={close}/>}
        <ArcadeButton label="SAISIR LE CODE À LA PLACE" secondary compact onPress={() => {
          close();
          onManualJoin();
        }}/>
      </ArcadeDialog>
    </>
  );
}

function RoomCamera({ onJoined }: { onJoined: () => void }) {
  const [message, setMessage] = useState('');
  const handled = useRef(false);
  const lastValue = useRef('');

  function onScan(data: string) {
    if (handled.current || data === lastValue.current) return;
    lastValue.current = data;
    const invite = readRoomInvite(data);
    if (!invite) {
      setMessage('Ce QR code ne correspond pas à une invitation de La Table des Amis.');
      return;
    }
    handled.current = true;
    onJoined();
    router.push(invite);
  }

  return (
    <>
      <InviteCamera onScan={onScan}/>
      {!!message && <Text accessibilityLiveRegion="polite" style={a.error}>{message}</Text>}
    </>
  );
}
