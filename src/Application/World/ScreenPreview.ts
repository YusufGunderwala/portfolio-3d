/** Paint a small snapshot while the workspace document starts up. */
export function mountScreenPreview(
    frame: HTMLIFrameElement,
    panel: HTMLElement,
    preview: 'macbook' | 'display' | 'ipad',
    path: string,
    readySelector: string,
) {
    panel.classList.add('room-screen-preview');
    panel.dataset.screenDevice = preview === 'display' ? 'monitor' : preview === 'macbook' ? 'laptop' : 'tablet';
    panel.style.setProperty('--screen-preview', `url("./images/screen-preview/${preview}.webp")`);
    panel.dataset.screenState = 'preview';
    if (preview !== 'ipad') {
        try {
            const power = JSON.parse(localStorage.getItem('studio-mac-power') || 'null');
            if (power && ['off', 'stopping', 'starting', 'restarting'].includes(power.state)) {
                panel.dataset.screenState = 'waiting-off';
            }
        } catch { /* Continue with the ordinary preview if storage is unavailable. */ }
    }
    frame.inert = true;
    panel.appendChild(frame);

    const url = new URL(path, location.href).href;
    frame.addEventListener('load', () => {
        const document = frame.contentDocument;
        if (document?.URL === url && (
            document.querySelector(readySelector) || document.body?.classList.contains('mac-powered-off')
        )) panel.dataset.screenState = 'live';
    });
    // Renderer starts this document only after its camera settles.
    frame.dataset.workspaceSrc = url;
}
