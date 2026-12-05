import * as THREE from 'three';
import Application from '../Application';
import { CameraKey } from '../Camera/Camera';
import UIEventBus from '../UI/EventBus';

export default class ResumePrinter {
    private readonly sheet: THREE.Mesh;
    private readonly download = document.createElement('a');
    private readonly status = document.createElement('div');
    private readonly label = document.createElement('span');
    private readonly progress = document.createElement('progress');
    private readonly actions = document.createElement('div');
    private readonly tray:THREE.Object3D;
    private readonly pagePositions:Float32Array;
    private readonly led: THREE.MeshStandardMaterial;
    private started = 0;
    private ready = false;
    constructor(private app: Application) {
        const printer = app.scene.getObjectByName('Desktop printer')!;
        this.tray=printer.getObjectByName('Motorized output tray')!;
        this.led = (printer.getObjectByName('Printer status light') as THREE.Mesh).material as THREE.MeshStandardMaterial;
        const page = new THREE.TextureLoader().load('./laptop/resume-page.png?v=20261205');
        page.encoding = THREE.sRGBEncoding;
        page.anisotropy = 8;
        const geometry = new THREE.PlaneGeometry(625, 884,1,32);
        geometry.rotateX(-Math.PI / 2);
        geometry.translate(0, 0, -442);
        this.pagePositions=new Float32Array(geometry.getAttribute('position').array);
        this.sheet = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({map:page,roughness:.9,side:THREE.DoubleSide}));
        this.sheet.position.set(0,136,484);
        this.sheet.visible = false;
        printer.add(this.sheet);
        const view = app.camera.keyframes.printer;
        view.focalPoint.copy(printer.localToWorld(new THREE.Vector3(0,250,450)));
        view.position.copy(view.focalPoint).add(new THREE.Vector3(410,1250,2450));
        this.download.id='printed-resume';
        this.download.href='./laptop/Yusuf-Gundarwala-Resume.pdf';
        this.download.download='Yusuf-Gundarwala-Resume.pdf';
        this.download.textContent='Download printed résumé';
        this.download.hidden=true;
        this.status.id='resume-print-status';
        this.status.hidden=true;
        this.label.setAttribute('role','status');
        this.progress.max=100;
        this.progress.setAttribute('aria-label','Résumé printing progress');
        this.status.append(this.label,this.progress);
        this.actions.id='resume-print-actions';this.actions.hidden=true;
        const physical=document.createElement('a');physical.href='./laptop/print.html?v=20261205';physical.target='_blank';physical.rel='noopener';physical.textContent='Print / Save PDF';
        const skip=document.createElement('button');skip.textContent='Skip animation';skip.onclick=()=>{this.started=performance.now()-6400;this.update();};
        this.status.append(skip);
        this.actions.append(this.download,physical);document.body.append(this.status,this.actions);
        window.addEventListener('click',this.pick,true);
    }
    preview(){
        let dialog=document.querySelector('#resume-preview') as HTMLDialogElement;
        if(!dialog){
            dialog=document.createElement('dialog');dialog.id='resume-preview';dialog.setAttribute('aria-label','Résumé preview');
            dialog.innerHTML='<button type="button" class="resume-close">Close preview</button><h2>Your copy of my résumé.</h2><img src="./laptop/resume-page.png?v=20261205" alt="Yusuf Gundarwala résumé preview"><div><button type="button" class="resume-animate">Print animation</button><a href="./laptop/Yusuf-Gundarwala-Resume.pdf" download>Download PDF</a><a href="./laptop/print.html?v=20261205" target="_blank" rel="noopener">Print</a></div>';
            document.body.append(dialog);
            dialog.querySelector('.resume-close')!.addEventListener('click',()=>dialog.close());
            dialog.querySelector('.resume-animate')!.addEventListener('click',()=>{dialog.close();this.print();});
            dialog.addEventListener('keydown',e=>e.stopPropagation());
            dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
        }
        if(!dialog.open)dialog.showModal();
    }
    print(){
        if(this.sheet.visible && !this.ready)return;
        this.sheet.visible=true;
        this.sheet.position.z=484;
        this.ready=false;
        this.download.hidden=true;
        this.actions.hidden=true;
        this.status.hidden=false;
        this.label.textContent='Preparing your colour résumé…';
        this.progress.value=0;
        this.progress.hidden=false;
        this.started=performance.now();
        const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(reduced)this.started-=6400;
        this.app.camera.transition(CameraKey.PRINTER,reduced?1:700);
        UIEventBus.dispatch('enterMonitor',{});
    }
    update(){
        if(!this.sheet.visible)return;
        const wasReady=this.ready;
        const elapsed=performance.now()-this.started;
        const trayT=THREE.MathUtils.smoothstep(elapsed,350,1350);
        this.tray.scale.z=.12+.88*trayT;
        const t=THREE.MathUtils.clamp((elapsed-1350)/4600,0,1);
        // Feed in small eased roller advances, without moving the camera or whole machine.
        const feed=t===1?1:t-Math.sin(t*Math.PI*18)*.004;
        this.sheet.position.z=484+865*feed;
        if(!wasReady){
            const positions=this.sheet.geometry.getAttribute('position');
            for(let i=0;i<positions.count;i++){
                const z=this.pagePositions[i*3+2],visible=Math.max(0,z+865*feed);
                positions.setY(i,visible>0?Math.sin(visible/865*Math.PI)*18*(1-t):0);
            }
            positions.needsUpdate=true;this.sheet.geometry.computeVertexNormals();
        }
        if(elapsed<1350)this.label.textContent=elapsed<350?'Preparing your colour résumé…':'Opening output tray…';
        if(t>0 && !this.ready){
            this.label.textContent=t===1?'Your colour résumé is ready. Click the page or download below.':'Printing in colour · 1 page';
            this.progress.value=Math.round(t*100);
        }
        this.ready=t===1;
        this.progress.hidden=this.ready;
        this.led.color.setHex(this.ready?0x83e5ba:0xffce73);
        this.led.emissive.setHex(this.ready?0x35c58a:0xf3a43b);
        this.led.emissiveIntensity=this.ready?.45:.6+Math.sin(elapsed/180)*.25;
        const atPrinter=this.app.camera.currentKeyframe===CameraKey.PRINTER;
        this.status.hidden=!atPrinter;
        this.download.hidden=!(this.ready && atPrinter);
        this.actions.hidden=this.download.hidden;
        (this.status.querySelector('button') as HTMLButtonElement).hidden=this.ready;
        if(!wasReady)this.app.renderer.invalidate();
    }
    private pick=(e:MouseEvent)=>{
        if(this.download.hidden || (e.target instanceof Element && e.target.closest('a,button')))return;
        const ray=new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(e.clientX/window.innerWidth*2-1,1-e.clientY/window.innerHeight*2),this.app.camera.instance);
        if(ray.intersectObject(this.sheet).length)this.download.click();
    };
    destroy(){window.removeEventListener('click',this.pick,true);this.actions.remove();this.status.remove();}
}
