import * as THREE from 'three';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';
import DeskNavigation from './DeskNavigation';
import { mountScreenPreview } from './ScreenPreview';

export default class LaptopScreen {
    readonly iframe=document.createElement('iframe');
    private readonly viewButton=document.createElement('button');
    private poweredOff=false;
    private powerButton=document.createElement('button');
    private powerHint=document.createElement('p');
    private fitView=()=>{};
    constructor(private app:Application) {
        const surface=this.app.scene.getObjectByName('MacBook screen')!;
        surface.updateWorldMatrix(true,false);
        const panel = document.createElement('div');
        const screen=new CSS3DObject(panel);
        surface.getWorldPosition(screen.position);
        surface.getWorldQuaternion(screen.quaternion);
        const width=1110, height=728;
        this.iframe.id='laptop-screen';
        this.iframe.title='MacBook Pro workspace';
        this.iframe.allow="geolocation 'self'";
        mountScreenPreview(this.iframe, panel, 'macbook', './laptop/?v=studio-local-7', '.finder-grid');
        this.iframe.style.border='0';
        this.iframe.style.backfaceVisibility='hidden';
        this.iframe.addEventListener('load',()=>this.syncTheme());
        this.app.cssScene.add(screen);
        const keyframe=this.app.camera.keyframes.laptop;
        const normal=new THREE.Vector3(0,0,1).applyQuaternion(screen.quaternion);
        const up=new THREE.Vector3(0,1,0).applyQuaternion(screen.quaternion);
        // Look slightly below the screen center to retain a strip of keyboard beneath the bezel.
        keyframe.focalPoint.copy(screen.position).addScaledVector(up,-height*.055);
        const fit=()=>{
            keyframe.focalPoint.copy(screen.position).addScaledVector(up,-height*(this.poweredOff?.35:.055));
            const {width:viewportWidth,height:viewportHeight}=this.app.sizes;
            const aspect=viewportWidth/viewportHeight;
            const tanY=Math.tan(THREE.MathUtils.degToRad(this.app.camera.instance.getEffectiveFOV()/2));
            const fitWidth=width/(.90*aspect);
            const fitHeight=height/(this.poweredOff?.48:.78);
            const distance=Math.max(fitWidth,fitHeight)/(2*tanY);
            keyframe.position.copy(keyframe.focalPoint).addScaledVector(normal,distance);
            if(this.app.camera.currentKeyframe===CameraKey.LAPTOP){
                this.app.camera.position.copy(keyframe.position);this.app.camera.focalPoint.copy(keyframe.focalPoint);
                this.app.renderer.invalidate();
            }
        };
        // A fixed logical desktop keeps system chrome proportional while the camera moves.
        const desktopWidth=1440;
        const density=desktopWidth/width;
        panel.style.width=desktopWidth+'px';
        panel.style.height=Math.round(height*density)+'px';
        panel.style.borderRadius=20*density+'px';
        screen.scale.setScalar(1/density);
        this.fitView=fit;
        // Transparent hit area follows the real key; no floating replacement control.
        this.powerButton.id='mac-power-key';this.powerButton.type='button';this.powerButton.setAttribute('aria-label','Turn on MacBook using the Touch ID key');this.powerButton.hidden=true;
        this.powerHint.id='mac-power-hint';this.powerHint.textContent='Click the Touch ID key at the top right of the keyboard to turn on.';this.powerHint.hidden=true;
        this.powerButton.setAttribute('aria-describedby','mac-power-hint');
        this.powerButton.onclick=()=>this.iframe.contentWindow?.postMessage('mac-power-key',location.origin);
        document.body.append(this.powerButton,this.powerHint);
        fit();
        this.app.sizes.on('resize',fit);
        new DeskNavigation(this.app);
        window.addEventListener('message',this.message);
        document.addEventListener('keydown',this.escape);
        UIEventBus.on('leftMonitor',()=>{this.viewButton.textContent='Open MacBook';});
        UIEventBus.on('enterMonitor',()=>{this.viewButton.textContent=(this.active() || this.atPrinter() || this.atDisplay())?'Back to desk':'Open MacBook';});
    }
    private atDisplay(){
        return this.app.camera.currentKeyframe===CameraKey.MONITOR || this.app.camera.targetKeyframe===CameraKey.MONITOR;
    }
    private atPrinter(){
        const camera=this.app.camera;
        return camera.currentKeyframe===CameraKey.PRINTER || camera.targetKeyframe===CameraKey.PRINTER;
    }
    private active() {
        const camera=this.app.camera;
        return camera.currentKeyframe===CameraKey.LAPTOP || camera.targetKeyframe===CameraKey.LAPTOP;
    }
    focus(enter:boolean){
        const camera=this.app.camera;
        if(camera.freeCam)UIEventBus.dispatch('freeCamToggle',false);
        camera.transition(enter?CameraKey.LAPTOP:CameraKey.DESK,window.matchMedia('(prefers-reduced-motion: reduce)').matches?1:760);
        UIEventBus.dispatch(enter?'enterMonitor':'leftMonitor',{});
        if(!enter)(document.querySelector('#desk-explore') as HTMLElement)?.focus({preventScroll:true});
    }
    private message=(e:MessageEvent)=>{
        if(e.origin!==location.origin || e.source!==this.iframe.contentWindow)return;
        if(e.data?.type==='mac-power-state'){const off=e.data.state==='off';if(off!==this.poweredOff){this.poweredOff=off;this.fitView();if(off)this.focus(true);}this.update();}
        if(e.data==='print-resume')this.app.world.printer.print();
        if(e.data==='laptop-focus' && !this.active())this.focus(true);
        if(e.data==='laptop-exit' && this.active())this.focus(false);
    };
    private escape=(e:KeyboardEvent)=>{if(e.key==='Escape' && (this.active() || this.atPrinter()))this.focus(false);};
    update(){
        const visible=this.poweredOff&&this.app.camera.currentKeyframe===CameraKey.LAPTOP;
        this.powerButton.hidden=this.powerHint.hidden=!visible;
        if(!visible)return;
        const sensor=this.app.scene.getObjectByName('Touch ID sensor');if(!sensor)return;
        sensor.updateWorldMatrix(true,false);
        const corners=[[-26,-26],[-26,26],[26,-26],[26,26]].map(([x,z])=>
            new THREE.Vector3(x,2,z).applyMatrix4(sensor.matrixWorld).project(this.app.camera.instance));
        const xs=corners.map(p=>(p.x+1)*innerWidth/2),ys=corners.map(p=>(1-p.y)*innerHeight/2);
        this.powerButton.style.left=Math.min(...xs)+'px';this.powerButton.style.top=Math.min(...ys)+'px';
        this.powerButton.style.width=(Math.max(...xs)-Math.min(...xs))+'px';this.powerButton.style.height=(Math.max(...ys)-Math.min(...ys))+'px';
    }
    syncTheme(){
        if(this.iframe.contentDocument)this.iframe.contentDocument.documentElement.dataset.roomTheme=document.body.dataset.roomTheme || 'light';
    }
    destroy(){
        window.removeEventListener('message',this.message);
        document.removeEventListener('keydown',this.escape);
        this.viewButton.remove();
        this.powerButton.remove();this.powerHint.remove();
    }
}
