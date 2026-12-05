import React, { useEffect, useState } from 'react';
import FreeCamToggle from './FreeCamToggle';
import MuteToggle from './MuteToggle';

export default function InfoOverlay({ visible }: { visible: boolean }) {
    const [now, setNow] = useState(() => new Date());
    useEffect(() => {
        if (!visible) return;
        const refresh = () => { if (!document.hidden) setNow(new Date()); };
        refresh();
        const timer = window.setInterval(refresh, 1000);
        document.addEventListener('visibilitychange', refresh);
        return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
    }, [visible]);
    return (
        <section className="room-identity" aria-label="Yusuf’s studio">
            <h1>Yusuf Gundarwala</h1>
            <p className="room-identity-role">Creative Technologist</p>
            <div className="room-identity-toolbar">
                <time dateTime={now.toISOString()} aria-label="Your local time">{now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })}</time>
                <div className="room-identity-controls"><MuteToggle /><FreeCamToggle /></div>
            </div>
        </section>
    );
}