/** Show a desk preview at a distance and reveal the live workspace when it is interactive. */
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
    const status = document.createElement('div');
    status.className = 'room-screen-status';
    const label = document.createElement('span');
    label.setAttribute('role', 'status');
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = 'Retry';
    const separate = document.createElement('a');
    separate.textContent = 'Open in new tab';
    separate.target = '_blank';
    separate.rel = 'noopener';
    separate.href = path;
    status.append(label, retry, separate);
    panel.append(frame, status);

    const url = new URL(path, location.href).href;
    const screenName = preview === 'macbook' ? 'MacBook' : preview === 'display' ? 'Studio Display' : 'iPad';
    let timer: number | undefined;
    const showLoading = () => {
        label.textContent = 'Opening ' + screenName + '…';
        retry.hidden = separate.hidden = true;
    };
    showLoading();
    const markReady = () => {
        const child = frame.contentDocument;
        if (!child || child.URL !== frame.src ||
            !(child.querySelector(readySelector) || child.body?.classList.contains('mac-powered-off'))) return;
        clearTimeout(timer);
        if (document.body.dataset.roomTheme) child.documentElement.dataset.roomTheme = document.body.dataset.roomTheme;
        panel.dataset.screenState = 'live';
    };
    frame.addEventListener('load', markReady);
    window.addEventListener('message', event => {
        if (event.origin === location.origin && event.source === frame.contentWindow && event.data === 'studio-workspace-ready') markReady();
    });
    new MutationObserver(() => {
        if (!frame.hasAttribute('src') || panel.dataset.screenState === 'live') return;
        showLoading();
        clearTimeout(timer);
        timer = window.setTimeout(() => {
            label.textContent = screenName + ' is taking longer to open.';
            retry.hidden = separate.hidden = false;
        }, 8000);
    }).observe(frame, { attributes: true, attributeFilter: ['src'] });
    retry.onclick = () => {
        const retryURL = new URL(url);
        retryURL.searchParams.set('retry', String(Date.now()));
        frame.src = retryURL.href;
    };
    // Renderer starts this document only after its camera settles.
    frame.dataset.workspaceSrc = url;
}
