import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from './Application';
import Sizes from './Utils/Sizes';
import Camera, { CameraKey } from './Camera/Camera';
import { smallWorkspace } from './World/CompactWorkspace';
const deviceScreens = new Map<CameraKey, string>([
    [CameraKey.LAPTOP, 'laptop-screen'],
    [CameraKey.MONITOR, 'computer-screen'],
    [CameraKey.TABLET, 'tablet-screen'],
]);

export default class Renderer {
    application: Application;
    sizes: Sizes;
    scene: THREE.Scene;
    cssScene: THREE.Scene;
    camera: Camera;
    instance: THREE.WebGLRenderer;
    cssInstance: CSS3DRenderer;
    private lastCssPosition = new THREE.Vector3(Infinity,Infinity,Infinity);
    private lastCssQuaternion = new THREE.Quaternion();
    private screens = new Map<CameraKey, HTMLIFrameElement>();
    private settledScreen?: CameraKey;
    private openingScreen?: CameraKey;
    private warmupScheduled = false;
    private warmupComplete = false;
    private nextWarmupAt = 0;
    private dirty=true;
    private ambientFrame=false;
    private lastDrawPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
    private lastDrawQuaternion=new THREE.Quaternion();
    private lastDrawTime=0;
    private wasMoving = false;
    private slowMotionMs = 0;
    private fastMotionFrames = 0;
    private quality=1;
    private readonly compactRendering = window.matchMedia('(pointer: coarse)');

    private pixelRatio(){
        // Allocate fewer shaded pixels on touch hardware; HTML stays at native resolution.
        return Math.min(this.sizes.pixelRatio,1.5,Math.sqrt((this.compactRendering.matches?650000:1200000)/(this.sizes.width*this.sizes.height)))*this.quality;
    }

    constructor() {
        this.application = new Application();
        this.sizes = this.application.sizes;
        this.scene = this.application.scene;
        this.cssScene = this.application.cssScene;
        this.camera = this.application.camera;

        this.setInstance();
    }

    setInstance() {
        this.instance = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
        });
        // Settings
        this.instance.physicallyCorrectLights = true;
        this.instance.outputEncoding = THREE.sRGBEncoding;
        this.instance.shadowMap.enabled = true;
        this.instance.shadowMap.type = this.compactRendering.matches?THREE.PCFSoftShadowMap:THREE.VSMShadowMap;
        this.instance.shadowMap.autoUpdate = false;
        this.instance.shadowMap.needsUpdate = true;
        // this.instance.toneMapping = THREE.ACESFilmicToneMapping;
        // this.instance.toneMappingExposure = 0.9;
        this.resizeDrawingBuffer();
        this.instance.setClearColor(0x000000, 0.0);

        // Style
        this.instance.domElement.style.position = 'absolute';
        this.instance.domElement.style.zIndex = '1';
        this.instance.domElement.style.top = '0px';
        this.instance.domElement.style.width = '100%';
        this.instance.domElement.style.height = '100%';

        document.querySelector('#webgl')?.appendChild(this.instance.domElement);

        this.cssInstance = new CSS3DRenderer();
        this.cssInstance.setSize(this.sizes.width, this.sizes.height);
        this.cssInstance.domElement.style.position = 'absolute';
        this.cssInstance.domElement.style.top = '0px';
        // Clip projected screens without creating a scroll container that focus can shift.
        this.cssInstance.domElement.style.overflow = 'clip';

        document
            .querySelector('#css')
            ?.appendChild(this.cssInstance.domElement);

    }

    invalidate(ambient = false) {
        this.ambientFrame = ambient && (!this.dirty || this.ambientFrame);
        this.dirty = true;
    }

    private resizeDrawingBuffer() {
        this.instance.setDrawingBufferSize(this.sizes.width, this.sizes.height, this.pixelRatio());
    }

    prepare() {
        // Populate the 3D canvas and mount the projected previews behind the boot overlay.
        this.camera.update();
        this.draw(performance.now());
        for (const [key, id] of deviceScreens) {
            const frame = document.getElementById(id) as HTMLIFrameElement | null;
            if (!frame) continue;
            this.screens.set(key, frame);
            frame.addEventListener('load', () => this.setScreenActivity(frame, this.settledScreen === key));
        }
    }

    private loadScreen(frame?: HTMLIFrameElement) {
        if (frame?.dataset.workspaceSrc && !frame.hasAttribute('src')) frame.src = frame.dataset.workspaceSrc;
    }

    waitForWorkspace(key: CameraKey, begin: () => void): (() => void) | undefined {
        const frame = this.screens.get(key);
        const panel = frame?.parentElement;
        const canOpen = () => panel?.dataset.screenState === 'live' || panel?.dataset.screenState === 'unavailable';
        if (!panel || canOpen()) {
            begin();
            return;
        }
        const observer = new MutationObserver(() => {
            if (!canOpen()) return;
            observer.disconnect();
            begin();
        });
        observer.observe(panel, { attributes: true, attributeFilter: ['data-screen-state'] });
        this.loadScreen(frame);
        return () => observer.disconnect();
    }

    private canWarmWorkspaces() {
        if (document.hidden || smallWorkspace.matches || this.camera.freeCam ||
            document.body.classList.contains('workspace-open')) return false;
        const view = this.camera.currentKeyframe;
        return view === CameraKey.INTRO || view === CameraKey.IDLE || view === CameraKey.DESK ||
            this.camera.targetKeyframe === CameraKey.IDLE;
    }

    private warmWorkspaces() {
        if (this.warmupScheduled || this.warmupComplete || !this.canWarmWorkspaces()) return;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
        if (connection?.saveData || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return;
        // Stagger document starts without making a slow device the gate for the other two.
        if (performance.now() < this.nextWarmupAt) return;
        this.warmupScheduled = true;
        const loadDuringIdle = () => {
            this.warmupScheduled = false;
            if (!this.canWarmWorkspaces()) return;
            for (const frame of this.screens.values()) {
                if (frame.hasAttribute('src')) continue;
                this.loadScreen(frame);
                this.nextWarmupAt = performance.now() + 150;
                return;
            }
            this.warmupComplete = true;
        };
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(loadDuringIdle, { timeout: 250 });
        else window.setTimeout(loadDuringIdle, 150);
    }

    private setScreenActivity(frame: HTMLIFrameElement, active: boolean) {
        if (!frame.hasAttribute('src')) return;
        frame.contentDocument?.documentElement.toggleAttribute('data-room-passive', !active);
        frame.contentWindow?.postMessage({ type: 'room-screen-activity', active }, location.origin);
    }

    resize() {
        this.resizeDrawingBuffer();

        this.cssInstance.setSize(this.sizes.width, this.sizes.height);

        this.invalidate();
        this.wasMoving = false;
        this.lastCssPosition.set(Infinity,Infinity,Infinity);
    }

    private updateScreenActivity(workspaceOpen: boolean) {
        const key = this.camera.currentKeyframe;
        const settled = !workspaceOpen && !this.camera.freeCam && key && this.screens.has(key) ? key : undefined;
        const target = this.camera.targetKeyframe ?? key;
        const opening = !workspaceOpen && !this.camera.freeCam && target && this.screens.has(target) ? target : undefined;
        if (opening !== this.openingScreen) {
            if (this.openingScreen) this.screens.get(this.openingScreen)?.parentElement?.removeAttribute('data-screen-focused');
            if (opening) {
                const next = this.screens.get(opening);
                next?.parentElement?.setAttribute('data-screen-focused', '');
            }
            this.openingScreen = opening;
        }
        if (settled === this.settledScreen) return;
        const previous = this.settledScreen && this.screens.get(this.settledScreen);
        if (previous) {
            previous.inert = true;
            this.setScreenActivity(previous, false);
        }
        this.settledScreen = settled;
        const frame = settled && this.screens.get(settled);
        if (!frame) return;
        frame.inert = false;
        this.setScreenActivity(frame, true);
    }

    update() {
        if (document.hidden || !this.application.world?.ready) return;
        const workspaceOpen = document.body.classList.contains('workspace-open');
        this.updateScreenActivity(workspaceOpen);
        if (workspaceOpen) return;
        this.warmWorkspaces();
        const now = performance.now();
        const cameraMoved=this.lastDrawPosition.distanceToSquared(this.camera.instance.position)>.01 ||
            1-Math.abs(this.lastDrawQuaternion.dot(this.camera.instance.quaternion))>1e-10;
        if(!this.dirty&&!cameraMoved)return;
        const ambientInterval=this.compactRendering.matches?65:40;
        if(this.ambientFrame&&!cameraMoved&&now-this.lastDrawTime<ambientInterval)return;
        // Measure consecutive moving frames so resting and ambient-only frames do not alter resolution.
        const frameMs = now - this.lastDrawTime;
        const continuousMotion = this.wasMoving && cameraMoved;
        this.wasMoving = cameraMoved;
        this.slowMotionMs = continuousMotion && frameMs > 29 ? this.slowMotionMs + Math.min(frameMs, 72) : 0;
        if (continuousMotion) {
            this.fastMotionFrames = frameMs <= 19.5 && this.quality < 1 ? this.fastMotionFrames + 1 : 0;
        }
        const nextQuality = this.slowMotionMs >= 105 ? Math.max(.65, this.quality - .15)
            : this.fastMotionFrames >= 120 ? Math.min(1, this.quality + .1) : this.quality;
        if (nextQuality !== this.quality) {
            this.quality = nextQuality;
            this.resizeDrawingBuffer();
            this.slowMotionMs = 0;
            this.fastMotionFrames = 0;
        }
        this.draw(now);
    }

    private draw(now: number) {
        this.lastDrawTime = now;
        this.instance.render(this.scene, this.camera.instance);
        // Reposition HTML screens only when the camera actually moves.
        if(!this.lastCssPosition.equals(this.camera.instance.position) ||
            !this.lastCssQuaternion.equals(this.camera.instance.quaternion)){
            this.cssInstance.render(this.cssScene, this.camera.instance);
            this.lastCssPosition.copy(this.camera.instance.position);
            this.lastCssQuaternion.copy(this.camera.instance.quaternion);
        }
        this.dirty = false;
        this.lastDrawPosition.copy(this.camera.instance.position);
        this.lastDrawQuaternion.copy(this.camera.instance.quaternion);
    }
}
