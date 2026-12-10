import { CameraKey } from '../Camera/Camera';

export const smallWorkspace = matchMedia('(max-width: 820px), (max-height: 540px), (pointer: coarse)');

const screens = {
    [CameraKey.LAPTOP]: { device: 'MacBook', title: 'Creative library', url: './laptop/?workspace=compact' },
    [CameraKey.MONITOR]: { device: 'Studio Display', title: 'Development portfolio', url: './laptop/?device=studio-display&workspace=compact' },
    [CameraKey.TABLET]: { device: 'iPad', title: 'Social profiles', url: './tablet/?workspace=compact' },
};

type Screen = keyof typeof screens;
export function isWorkspaceScreen(key: CameraKey): key is Screen {
    return Object.prototype.hasOwnProperty.call(screens, key);
}

/** A full-viewport workspace for screens that cannot comfortably fit a projected desktop. */
export default class CompactWorkspace {
    private readonly dialog = document.createElement('dialog');
    private readonly frame = document.createElement('iframe');
    private readonly device = document.createElement('select');
    private readonly showScene = document.createElement('button');
    private readonly back = document.createElement('button');
    private readonly status = document.createElement('p');
    private readonly help = document.createElement('div');
    private readonly retry = document.createElement('button');
    private readonly external = document.createElement('a');
    private current?: Screen;
    private loadTimer?: number;

    constructor(
        private onDesk: () => void,
        private onScene: (key: Screen) => void,
        private onPrint: () => void,
    ) {
        this.dialog.id = 'compact-workspace';
        this.dialog.setAttribute('aria-label', 'Studio device workspace');
        this.device.setAttribute('aria-label', 'Switch device');
        for (const [key, screen] of Object.entries(screens)) {
            this.device.add(new Option(screen.device, key));
        }
        this.device.onchange = () => {
            const key = this.device.value as CameraKey;
            if (isWorkspaceScreen(key)) this.open(key);
        };
        this.back.type = this.showScene.type = 'button';
        this.back.textContent = 'Back to desk';
        this.showScene.textContent = '3D view';
        this.back.onclick = () => this.onDesk();
        this.showScene.onclick = () => { if (this.current) this.onScene(this.current); };

        const toolbar = document.createElement('header');
        toolbar.append(this.back, this.device, this.showScene);
        this.frame.allow = "geolocation 'self'; autoplay; fullscreen";
        this.frame.setAttribute('loading', 'eager');
        const viewport = document.createElement('div');
        viewport.className = 'workspace-viewport';
        this.status.setAttribute('role', 'status');
        this.retry.type = 'button';
        this.retry.textContent = 'Retry';
        this.retry.onclick = () => { if (this.current) this.load(this.current, true); };
        this.external.textContent = 'Open in new tab';
        this.external.target = '_blank';
        this.external.rel = 'noopener';
        this.help.className = 'workspace-load-status';
        this.help.append(this.status, this.retry, this.external);
        viewport.append(this.frame, this.help);
        this.dialog.append(toolbar, viewport);
        document.body.append(this.dialog);
        const reveal = () => {
            if (!this.opened || !this.current) return false;
            const child = this.frame.contentDocument;
            if (!child || child.URL !== this.frame.src) return false;
            const selector = this.current === CameraKey.LAPTOP ? '.finder-grid'
                : this.current === CameraKey.MONITOR ? '.dev-shell' : '#app-grid .app-tile';
            if (child.querySelector(selector) || child.body?.classList.contains('mac-powered-off')) {
                clearTimeout(this.loadTimer);
                this.help.hidden = true;
                this.frame.style.visibility = '';
                this.dialog.removeAttribute('aria-busy');
                return true;
            }
            return false;
        };
        this.frame.addEventListener('load', () => {
            if (this.opened && this.frame.contentDocument?.URL === this.frame.src && !reveal()) this.showRecovery();
        });

        this.dialog.addEventListener('cancel', event => {
            event.preventDefault();
            event.stopPropagation();
            this.onDesk();
        });
        window.addEventListener('message', event => {
            if (!this.dialog.open || event.origin !== location.origin || event.source !== this.frame.contentWindow) return;
            if (event.data === 'studio-workspace-ready') reveal();
            if (['desktop-exit', 'laptop-exit', 'tablet-exit'].includes(event.data)) this.onDesk();
            if (event.data === 'laptop-focus') this.open(CameraKey.LAPTOP);
            if (event.data === 'print-resume') this.onPrint();
        });
    }

    get opened() { return this.dialog.open; }

    open(key: Screen) {
        if (this.dialog.open && this.current === key) return;
        const alreadyOpen = this.opened;
        this.frame.title = screens[key].title;
        this.device.value = key;
        this.current = key;
        if (!alreadyOpen) {
            this.dialog.showModal();
            document.body.classList.add('workspace-open');
        }
        this.load(key);
        if (!alreadyOpen) this.back.focus({ preventScroll: true });
    }

    private load(key: Screen, retry = false) {
        clearTimeout(this.loadTimer);
        const url = new URL(screens[key].url, location.href);
        this.external.href = url.href;
        if (retry) url.searchParams.set('retry', String(Date.now()));
        this.frame.style.visibility = 'hidden';
        this.help.hidden = false;
        this.status.textContent = 'Opening ' + screens[key].title.toLowerCase() + '…';
        this.retry.hidden = this.external.hidden = true;
        this.dialog.setAttribute('aria-busy', 'true');
        this.frame.src = url.href;
        this.loadTimer = window.setTimeout(() => this.showRecovery(), 8000);
    }

    private showRecovery() {
        clearTimeout(this.loadTimer);
        this.dialog.removeAttribute('aria-busy');
        this.status.textContent = 'This view didn’t load.';
        this.retry.hidden = this.external.hidden = false;
    }

    close() {
        if (!this.dialog.open) return;
        this.dialog.close();
        clearTimeout(this.loadTimer);
        document.body.classList.remove('workspace-open');
        // Release the separate document and stop any playing video.
        this.frame.removeAttribute('src');
        this.current = undefined;
    }
}
