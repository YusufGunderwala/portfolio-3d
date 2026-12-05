import * as THREE from 'three';
import { CSS3DRenderer } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from './Application';
import Sizes from './Utils/Sizes';
import Camera, { CameraKey } from './Camera/Camera';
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
    private monitorFrameDrawn = false;
    private lastCssPosition = new THREE.Vector3(Infinity,Infinity,Infinity);
    private lastCssQuaternion = new THREE.Quaternion();
    private lastDevice = '';
    private lastDeviceCheck = 0;
    private settledScreen?: CameraKey;
    private dirty=true;
    private ambientFrame=false;
    private lastDrawPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
    private lastDrawQuaternion=new THREE.Quaternion();
    private lastDrawTime=0;
    private slowFrames=0;
    private fastFrames=0;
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
        this.instance.setSize(this.sizes.width, this.sizes.height);
        this.instance.setPixelRatio(this.pixelRatio());
        this.instance.setClearColor(0x000000, 0.0);

        // Style
        this.instance.domElement.style.position = 'absolute';
        this.instance.domElement.style.zIndex = '1';
        this.instance.domElement.style.top = '0px';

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

    invalidate(ambient=false) { this.monitorFrameDrawn=false;if(!this.dirty)this.ambientFrame=ambient;else if(!ambient)this.ambientFrame=false;this.dirty=true; }

    resize() {
        this.instance.setSize(this.sizes.width, this.sizes.height);
        this.instance.setPixelRatio(this.pixelRatio());

        this.cssInstance.setSize(this.sizes.width, this.sizes.height);

        this.monitorFrameDrawn = false;
        this.dirty=true;
        this.lastCssPosition.set(Infinity,Infinity,Infinity);
    }

    update() {
        if(document.hidden || document.body.classList.contains('workspace-open') || !this.application.world?.ready)return;
        const settled = this.camera.freeCam ? undefined : this.camera.currentKeyframe;
        if (settled !== this.settledScreen) {
            const previousId = this.settledScreen && deviceScreens.get(this.settledScreen);
            const previous = previousId && document.querySelector<HTMLIFrameElement>('#' + previousId);
            if (previous) previous.inert = true;

            this.settledScreen = settled;
            const id = settled && deviceScreens.get(settled);
            const frame = id && document.querySelector<HTMLIFrameElement>('#' + id);
            if (frame) {
                frame.inert = false;
                if (frame.dataset.workspaceSrc && !frame.hasAttribute('src')) frame.src = frame.dataset.workspaceSrc;
            }
        }
        const device=String(this.camera.targetKeyframe || settled || '');
        const now=performance.now();
        if(device!==this.lastDevice || now-this.lastDeviceCheck>1000){
            this.lastDevice=device;this.lastDeviceCheck=now;
            for(const [id,key] of [['laptop-screen',CameraKey.LAPTOP],['computer-screen',CameraKey.MONITOR]]){
                document.querySelector<HTMLIFrameElement>('#'+id)?.contentWindow?.postMessage(
                    {type:'room-screen-activity',active:device===key},location.origin);
            }
        }
        // The desktop is live HTML. Once its camera settles, the compositor
        // can update the desktop without redrawing the surrounding 3D room.
        const focused = (this.camera.currentKeyframe === CameraKey.MONITOR || this.camera.currentKeyframe === CameraKey.LAPTOP || this.camera.currentKeyframe === CameraKey.TABLET) && !this.camera.freeCam;
        const cameraMoved=this.lastDrawPosition.distanceToSquared(this.camera.instance.position)>.01 ||
            1-Math.abs(this.lastDrawQuaternion.dot(this.camera.instance.quaternion))>1e-10;
        if(!this.dirty&&!cameraMoved)return;
        const ambientInterval=this.compactRendering.matches?65:40;
        if(this.ambientFrame&&!cameraMoved&&now-this.lastDrawTime<ambientInterval)return;
        // Ignore idle gaps and deliberately throttled ambient frames.
        const frameMs=now-this.lastDrawTime;
        const activeFrame=(!this.ambientFrame||cameraMoved)&&frameMs<120;
        this.slowFrames=activeFrame&&frameMs>29?this.slowFrames+1:0;
        this.fastFrames=activeFrame&&frameMs<=19.5&&this.quality<1?this.fastFrames+1:0;
        const nextQuality=this.slowFrames>=30?Math.max(.65,this.quality-.15):
            this.fastFrames>=120?Math.min(1,this.quality+.1):this.quality;
        if(nextQuality!==this.quality){
            this.quality=nextQuality;
            this.instance.setPixelRatio(this.pixelRatio());
            this.slowFrames=0;
            this.fastFrames=0;
        }
        this.lastDrawTime=now;
        this.instance.render(this.scene, this.camera.instance);
        // Reposition HTML screens only when the camera actually moves.
        if(!this.lastCssPosition.equals(this.camera.instance.position) ||
            !this.lastCssQuaternion.equals(this.camera.instance.quaternion)){
            this.cssInstance.render(this.cssScene, this.camera.instance);
            this.lastCssPosition.copy(this.camera.instance.position);
            this.lastCssQuaternion.copy(this.camera.instance.quaternion);
        }
        this.monitorFrameDrawn = focused;
        this.dirty=false;this.lastDrawPosition.copy(this.camera.instance.position);this.lastDrawQuaternion.copy(this.camera.instance.quaternion);
    }
}
