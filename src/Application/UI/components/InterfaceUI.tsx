import React, { useEffect, useState } from 'react';
import InfoOverlay from './InfoOverlay';

export default function InterfaceUI() {
    const [ready, setReady] = useState(() => document.body.classList.contains('room-entered'));
    const [visible, setVisible] = useState(() => document.body.classList.contains('room-entered'));
    useEffect(() => {
        const reveal = () => { setReady(true); setVisible(true); };
        const hide = () => setVisible(false);
        const show = () => setVisible(true);
        document.addEventListener('loadingScreenDone', reveal);
        document.addEventListener('enterMonitor', hide);
        document.addEventListener('leftMonitor', show);
        return () => {
            document.removeEventListener('loadingScreenDone', reveal);
            document.removeEventListener('enterMonitor', hide);
            document.removeEventListener('leftMonitor', show);
        };
    }, []);
    if (!ready) return null;
    return (
        <div className={'interface-wrapper room-identity-shell' + (visible ? ' is-visible' : '')}
            aria-hidden={!visible} onMouseDown={event => event.stopPropagation()}>
            <InfoOverlay visible={visible} />
        </div>
    );
}