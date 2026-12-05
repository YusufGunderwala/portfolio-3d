import * as THREE from 'three';
import { CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';
import { tabletDisplay } from './StudioTablet';
import { mountScreenPreview } from './ScreenPreview';

export default class TabletScreen {
    readonly iframe=document.createElement('iframe');
    private readonly button=document.createElement('button');
    private readonly screen:CSS3DObject;
    constructor(private app:Application) {
        const surface=app.scene.getObjectByName('iPad screen')!;
        surface.updateWorldMatrix(true,false);
        const panel = document.createElement('div');
        this.screen=new CSS3DObject(panel);
        surface.getWorldPosition(this.screen.position);surface.getWorldQuaternion(this.screen.quaternion);
        const density=1194/tabletDisplay.width;
        this.iframe.id='tablet-screen';this.iframe.title='Yusuf’s iPad — social profiles and creative work';
        mountScreenPreview(this.iframe, panel, 'ipad', './tablet/', '#app-grid .app-tile');
        this.iframe.addEventListener('load',()=>this.syncTheme());
        Object.assign(panel.style,{width:'1194px',height:Math.round(tabletDisplay.height*density)+'px',borderRadius:tabletDisplay.radius*density+'px',backfaceVisibility:'hidden'});
        this.screen.scale.setScalar(1/density);app.cssScene.add(this.screen);
        this.fit();app.sizes.on('resize.tablet',this.fit);
        window.addEventListener('message',this.message);document.addEventListener('keydown',this.escape);
        UIEventBus.on('enterMonitor',this.label);UIEventBus.on('leftMonitor',this.label);
    }
    private active(){return this.app.camera.currentKeyframe===CameraKey.TABLET || this.app.camera.targetKeyframe===CameraKey.TABLET}
    private label=()=>{this.button.textContent=this.active()?'Back to desk':'Open iPad';this.button.setAttribute('aria-pressed',String(this.active()))};
    syncTheme(){
        if(this.iframe.contentDocument)this.iframe.contentDocument.documentElement.dataset.roomTheme=document.body.dataset.roomTheme || 'light';
    }
    private fit=()=>{
        const frame=this.app.camera.keyframes.tablet;
        const normal=new THREE.Vector3(0,0,1).applyQuaternion(this.screen.quaternion);
        frame.focalPoint.copy(this.screen.position);
        const tan=Math.tan(THREE.MathUtils.degToRad(this.app.camera.instance.getEffectiveFOV()/2));
        const aspect=this.app.sizes.width/this.app.sizes.height;
        const distance=Math.max(tabletDisplay.width/(.9*aspect),tabletDisplay.height/.79)/(2*tan);
        frame.position.copy(frame.focalPoint).addScaledVector(normal,distance);
        if(this.app.camera.currentKeyframe===CameraKey.TABLET){
            this.app.camera.position.copy(frame.position);this.app.camera.focalPoint.copy(frame.focalPoint);
            this.app.renderer.invalidate();
        }
    };
    private focus(enter:boolean){
        if(this.app.camera.freeCam)UIEventBus.dispatch('freeCamToggle',false);
        this.app.camera.transition(enter?CameraKey.TABLET:CameraKey.DESK,matchMedia('(prefers-reduced-motion: reduce)').matches?1:760);
        UIEventBus.dispatch(enter?'enterMonitor':'leftMonitor',{});
        if(!enter)(document.querySelector('#desk-explore') as HTMLElement)?.focus({preventScroll:true});
    }
    private message=(e:MessageEvent)=>{
        if(e.origin!==location.origin||e.source!==this.iframe.contentWindow)return;
        if(e.data==='tablet-focus'&&!this.active())this.focus(true);
        if(e.data==='tablet-exit'&&this.active())this.focus(false);
        if(e.data==='print-resume')this.app.world.printer.print();
    };
    private escape=(e:KeyboardEvent)=>{if(e.key==='Escape'&&this.active())this.focus(false)};
    destroy(){
        window.removeEventListener('message',this.message);document.removeEventListener('keydown',this.escape);
        this.app.sizes.off('resize.tablet');this.button.remove();this.app.cssScene.remove(this.screen);this.iframe.remove();
    }
}
