import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import PosterCamera from './PosterCamera';
import { isPosterId } from './PosterArt';
import { posterViewFront } from './StudioWall';

/** Automatic foliage motion, plus direct cabinet/bin interactions. */
export default class StudioInteractions {
    private plants:THREE.Object3D[]=[];
    private elapsed=0;
    private frame=0;
    private reduced=matchMedia('(prefers-reduced-motion: reduce)');
    private ray=new THREE.Raycaster();
    private readonly posterCamera: PosterCamera;
    private start?:{x:number,y:number,id:number,action:string};
    constructor(private app:Application){
        this.posterCamera = new PosterCamera(app);
        app.scene.traverse(n=>{if(n.name==='Living foliage')this.plants.push(n);});
        document.addEventListener('pointerdown',this.down,true);document.addEventListener('pointerup',this.up,true);
        document.addEventListener('pointercancel',this.cancel,true);document.addEventListener('mousedown',this.block,true);window.addEventListener('blur',this.cancel);
    }
    private hit(e:PointerEvent){
        const freeCam = this.app.camera.freeCam;
        const view = this.app.camera.currentKeyframe;
        if(e.button!==0||(!freeCam&&!['desk','idle','posters'].includes(view!))||!document.body.classList.contains('room-entered')||document.body.classList.contains('workspace-open')||!(e.target instanceof Element)||e.target.closest('button,a,summary,nav,input,#ui-interactive'))return '';
        this.app.scene.updateMatrixWorld(true);
        this.ray.setFromCamera(new THREE.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),this.app.camera.instance);
        const nearest=this.ray.intersectObjects(this.app.scene.children,true).find(h=>{
            if(view === 'posters' && h.point.z > posterViewFront) return false;
            for(let p:THREE.Object3D|null=h.object;p;p=p.parent)if(!p.visible)return false;
            return true;
        });
        for(let n:THREE.Object3D|null=nearest?.object||null;n;n=n.parent){
            const action=n.userData.roomAction||n.userData.device;
            if(typeof action !== 'string') continue;
            if(action.startsWith('poster-') && isPosterId(action.slice(7))) return action;
            if(!freeCam && view !== 'posters' && /^(drawer-\d|bin)$/.test(action)) return action;
        }
        return '';
    }
    private down=(e:PointerEvent)=>{const action=this.hit(e);if(action){this.start={x:e.clientX,y:e.clientY,id:e.pointerId,action};e.stopPropagation();}};
    private block=(e:MouseEvent)=>{if(this.start)e.stopImmediatePropagation();};
    private cancel=()=>{this.start=undefined;};
    private up=(e:PointerEvent)=>{const start=this.start;if(!start||e.pointerId!==start.id)return;this.cancel();if(Math.hypot(e.clientX-start.x,e.clientY-start.y)>8||this.hit(e)!==start.action)return;e.stopPropagation();this.activate(start.action);};
    activate(action:string){
        if(action==='bin')this.app.world.storage.toggle();
        else if(action.startsWith('drawer-'))this.app.world.storage.toggleDrawer(Number(action.slice(-1)));
        else if(action.startsWith('poster-')){
            const id = action.slice(7);
            if(isPosterId(id)) this.posterCamera.focus(id);
        }
    }
    openPosterWall() { this.posterCamera.focus(); }
    update(){
        if (document.hidden || !document.body.classList.contains('room-entered') ||
            (!this.app.camera.freeCam && this.app.camera.currentKeyframe !== CameraKey.DESK)) return;
        if(this.reduced.matches){
            if(this.plants.some(p=>p.rotation.x!==0||p.rotation.z!==0)){
                this.plants.forEach(p=>p.rotation.set(0,0,0));this.app.renderer.invalidate();
            }
            return;
        }
        const dt=Math.min(this.app.time.delta,50);this.elapsed+=dt;this.frame+=dt;
        if(this.frame<1000/30)return;this.frame%=1000/30;
        const t=this.elapsed/1000,fade=Math.min(1,t/3);
        this.plants.forEach((p,i)=>{
            p.rotation.z=(Math.sin(t*.55+i*1.7)*.012+Math.sin(t*.91+i)*.003)*fade;
            p.rotation.x=Math.sin(t*.41+i*2.1)*.006*fade;
        });
        // Tiny foliage motion retains cached shadows instead of rerendering shadow maps.
        this.app.renderer.invalidate(true);
    }
    destroy(){
        this.posterCamera.destroy();
        document.removeEventListener('pointerdown',this.down,true);document.removeEventListener('pointerup',this.up,true);
        document.removeEventListener('pointercancel',this.cancel,true);document.removeEventListener('mousedown',this.block,true);window.removeEventListener('blur',this.cancel);
        this.plants.forEach(p=>p.rotation.set(0,0,0));
    }
}
