import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Application from '../../Application';
import eventBus from '../EventBus';
import './startup.css';

export default function LoadingScreen() {
    const [progress, setProgress] = useState(0);
    const [entered, setEntered] = useState(false);
    const [ready,setReady]=useState(false);
    const [barVisible, setBarVisible] = useState(false);
    const [showLock, setShowLock] = useState(false);
    const [lockActive, setLockActive] = useState(false);
    const [leaving,setLeaving]=useState(false);
    const exitTimer=useRef<number>();
    const started = useRef(false);
    const enterButton = useRef<HTMLButtonElement>(null);

    function enter() {
        if (started.current || !lockActive) return;
        started.current = true;
        document.body.classList.add('room-entered');
        const ui = document.getElementById('ui');
        if (ui) ui.style.pointerEvents = 'none';
        setLeaving(true);
        exitTimer.current=window.setTimeout(()=>setEntered(true),matchMedia('(prefers-reduced-motion: reduce)').matches?0:550);
        eventBus.dispatch('loadingScreenDone', {});
    }

    useLayoutEffect(() => {
        const update = (event: Event) => setProgress(p=>Math.max(p,(event as CustomEvent).detail.progress*.72));
        const prepare=(event:Event)=>setProgress(.72+(event as CustomEvent).detail.progress*.28);
        const complete=()=>{setProgress(1);setReady(true);};
        document.addEventListener('loadedSource', update);
        document.addEventListener('studioPreparation',prepare);document.addEventListener('studioReady',complete);
        const app=new Application();
        setProgress(app.world.ready?1:app.world.preparationProgress? .72+app.world.preparationProgress*.28:(app.loading.progress||0)*.72);
        setReady(app.world.ready);
        return () => {document.removeEventListener('loadedSource',update);document.removeEventListener('studioPreparation',prepare);document.removeEventListener('studioReady',complete);clearTimeout(exitTimer.current);};
    }, []);

    useEffect(() => {
        if (!lockActive) return;
        if (new URLSearchParams(location.search).has('debug')) enter();
        else enterButton.current?.focus({ preventScroll: true });
    }, [lockActive]);

    useLayoutEffect(() => {
        const boot = document.getElementById('studio-initial-boot');
        if (!boot) return;
        const bar = boot.querySelector<HTMLElement>('.boot-track');
        const fill = bar?.querySelector('span');
        const phase = boot.querySelector('.boot-phase');
        bar?.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
        if (fill && barVisible) fill.style.transform = `scaleX(${progress})`;
        const label = progress < .72 ? 'Preparing your studio' : progress < .96 ? 'Arranging your workspace' : 'Finishing the lighting';
        if (phase && phase.textContent !== label) phase.textContent = label;
    }, [progress, barVisible]);

    useEffect(() => {
        const track = document.querySelector('#studio-initial-boot .boot-progress');
        let cancelled = false;
        const animations = track?.getAnimations?.() ?? [];
        Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
            if (!cancelled) setBarVisible(true);
        });
        return () => { cancelled = true; };
    }, []);

    useEffect(() => {
        if (!ready || !barVisible) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            setShowLock(true);
            return;
        }
        const fill = document.querySelector('#studio-initial-boot .boot-track span');
        let cancelled = false;
        let holdTimer: number | undefined;
        // Read after the transform has been committed so fast loads still visibly fill the track.
        const frame = requestAnimationFrame(() => {
            const animations = fill?.getAnimations?.() ?? [];
            Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
                if (!cancelled) holdTimer = window.setTimeout(() => setShowLock(true), 170);
            });
        });
        return () => { cancelled = true; cancelAnimationFrame(frame); clearTimeout(holdTimer); };
    }, [ready, barVisible]);

    useLayoutEffect(() => {
        if (!showLock) return;
        const boot = document.getElementById('studio-initial-boot');
        if (!boot || matchMedia('(prefers-reduced-motion: reduce)').matches) {
            if (boot) boot.hidden = true;
            setLockActive(true);
            return;
        }
        const finish = () => { boot.hidden = true; setLockActive(true); };
        const onFade = (event: TransitionEvent) => {
            if (event.target === boot && event.propertyName === 'opacity') finish();
        };
        boot.addEventListener('transitionend', onFade);
        boot.setAttribute('aria-hidden', 'true');
        boot.classList.add('is-finishing');
        const timer = window.setTimeout(finish, 500);
        return () => { clearTimeout(timer); boot.removeEventListener('transitionend', onFade); };
    }, [showLock]);

    if (entered || !showLock) return null;

    return (
        <main className={'studio-startup' + (ready ? ' is-ready' : '')+(leaving?' is-leaving':'')}>
            <section className="studio-account" aria-label="Studio welcome">
                <span className="studio-monogram" aria-hidden="true">YG</span>
                <h1>Yusuf Gundarwala</h1>
                <p>Editor · Thumbnail Designer · Developer</p>
                <button type="button" ref={enterButton} disabled={!lockActive} onClick={enter}>
                    Enter studio <span aria-hidden="true">→</span>
                </button>
            </section>
        </main>
    );
}
