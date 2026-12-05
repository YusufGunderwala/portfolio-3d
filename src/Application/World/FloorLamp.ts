import * as THREE from 'three';
import Application from '../Application';
import { cylinder, finish, floorY, part, tube } from './Furniture';
import { batchHardware } from './BatchHardware';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const storageKey='studio-floor-lamp';
const offSky=new THREE.Color(0x273247).convertSRGBToLinear();
const onSky=new THREE.Color(0xc9c6be).convertSRGBToLinear();

export default class FloorLamp {
    private readonly group=new THREE.Group();
    private readonly shade=new THREE.MeshStandardMaterial({color:0xf1dfbc,roughness:.66,side:THREE.DoubleSide,
        emissive:0xffba6d,emissiveIntensity:0});
    private readonly bulb=new THREE.MeshBasicMaterial();
    private readonly beam=new THREE.SpotLight(0xffd29a,1,24500,1.12,.68,2);
    private readonly spill=new THREE.PointLight(0xffc08b,1,16900,2);
    private readonly sky=new THREE.HemisphereLight(0xd8e5ff,0xc3a48a,1);
    private readonly shadeCenter=v(-2950,2460,-410);
    private readonly button=document.createElement('button');
    private readonly reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    private readonly pointer=new THREE.Vector2();
    private readonly ray=new THREE.Raycaster();
    private readonly reflective=new Map<THREE.MeshStandardMaterial,number>();
    private on=true;
    private level=1;
    private from=1;
    private elapsed=1;
    private pickStart?:THREE.Vector2;
    private readonly pull=new THREE.Group();

    constructor(private app:Application) {
        const scene=app.scene;
        const brass=finish(0xa4824e,.29,.78), dark=finish(0x34312b,.46,.5);
        this.group.name='Brushed brass adjustable task lamp';
        const base=v(-3990,floorY,250);
        cylinder(this.group,dark,base.x,floorY+22,base.z,435,435,44,64);
        cylinder(this.group,brass,base.x,floorY+82,base.z,405,446,122,64);
        cylinder(this.group,brass,base.x,floorY+157,base.z,99,144,76);
        tube(this.group,brass,[v(base.x,floorY+185,base.z),v(base.x,1400,base.z),v(base.x,2650,base.z),
            v(-3860,3020,190),v(-3430,3150,-100),v(-3010,2960,-370),v(-2950,2790,-410)],30);
        // Sliding outer sleeve, adjustment collars and machined thumb screws.
        cylinder(this.group,brass,base.x,100,base.z,45,45,1800);
        for(const y of [-780,975]){
            cylinder(this.group,brass,base.x,y,base.z,65,65,46);
            const screw=cylinder(this.group,brass,base.x+75,y,base.z,23,23,100,20);
            screw.rotation.z=Math.PI/2;
        }
        const head=new THREE.Group();head.position.set(-2950,2565,-410);head.rotation.z=-.18;
        this.group.add(head);
        const profile=[[65,300],[94,288],[103,220],[158,183],[218,150],[309,60],[405,-100],[449,-165]];
        const dome=part(head,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),64),brass,0,0,0);
        dome.name='Spun brass bell shade';dome.material.side=THREE.DoubleSide;
        part(head,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r-8,y-5)),64),this.shade,0,0,0);
        const rim=part(head,new THREE.TorusGeometry(445,10,8,64),brass,0,-165,0);rim.rotation.x=Math.PI/2;
        cylinder(head,dark,0,314,0,58,58,34);
        const globe=part(head,new THREE.SphereGeometry(75,24,16),this.bulb,0,-110,0);
        globe.castShadow=false;
        this.pull.position.set(-2700,2480,-340);
        cylinder(this.pull,brass,0,-236,0,5,5,470,12);
        cylinder(this.pull,brass,0,-490,0,16,12,70,20);
        batchHardware(this.group);
        this.group.add(this.pull);
        this.beam.position.copy(this.shadeCenter);
        this.beam.target.position.set(-1800,floorY,-120);
        this.beam.castShadow=true;
        this.beam.shadow.mapSize.set(1024,1024);
        this.beam.shadow.camera.near=110;
        this.beam.shadow.camera.far=24500;
        this.beam.shadow.radius=8;
        this.beam.shadow.bias=-.00012;
        this.beam.shadow.normalBias=2;
        this.spill.position.copy(this.shadeCenter);
        // The open shade sends a shadowed pool downwards. Transmitted linen light is much weaker.
        scene.add(this.group,this.beam,this.beam.target,this.spill,this.sky);
        const screenLight=new THREE.PointLight(0xa3bbef,630000,4900,2);
        screenLight.position.set(0,800,380);scene.add(screenLight);
        this.group.traverse(node=>{if(node instanceof THREE.Mesh)node.castShadow=false;});
        scene.background=onSky.clone();
        scene.fog=new THREE.Fog(onSky,22000,72000);
        scene.traverse(node=>{
            if(!(node instanceof THREE.Mesh))return;
            for(const material of ([] as THREE.Material[]).concat(node.material)){
                if(material instanceof THREE.MeshStandardMaterial && material.envMap) {
                    this.reflective.set(material,material.envMapIntensity);
                }
            }
        });
        try { this.on=localStorage.getItem(storageKey)!=='off'; } catch {}
        this.level=this.on?1:0;
        this.button.id='lamp-control';
        this.button.type='button';
        this.button.title='Switch the floor lamp';
        this.button.setAttribute('aria-label','Floor lamp');
        this.button.addEventListener('mousedown',e=>e.stopPropagation());
        this.button.addEventListener('click',()=>this.toggle());
        document.body.appendChild(this.button);
        this.syncMode();
        this.applyLight();
        document.addEventListener('pointerdown',this.pointerDown,true);
        document.addEventListener('mousedown',this.blockRoomClick,true);
        document.addEventListener('pointerup',this.pointerUp,true);
        document.addEventListener('pointercancel',this.cancelPick,true);
        this.app.renderer.instance.shadowMap.needsUpdate=true;
    }

    private hitsLamp(e:PointerEvent) {
        if(!document.body.classList.contains('room-entered') || document.body.classList.contains('poster-wall-view') || e.button!==0 || !(e.target instanceof Element) ||
            e.target.closest('button, a, #ui-interactive')) return false;
        this.pointer.set(2*e.clientX/window.innerWidth-1,1-2*e.clientY/window.innerHeight);
        this.ray.setFromCamera(this.pointer,this.app.camera.instance);
        const hit=this.ray.intersectObject(this.group,true)[0];
        if(!hit)return false;
        const nearest=this.ray.intersectObjects(this.app.scene.children,true).find(item=>{
            let node:THREE.Object3D|null=item.object;
            while(node){if(!node.visible)return false;node=node.parent;}
            return true;
        });
        return !nearest || nearest.distance+1>=hit.distance;
    }
    private pointerDown=(e:PointerEvent)=>{
        if(!this.hitsLamp(e))return;
        this.pickStart=new THREE.Vector2(e.clientX,e.clientY);
        e.stopPropagation();
    };
    private blockRoomClick=(e:MouseEvent)=>{if(this.pickStart)e.stopImmediatePropagation();};
    private cancelPick=()=>{this.pickStart=undefined;};
    private pointerUp=(e:PointerEvent)=>{
        if(!this.pickStart)return;
        const distance=this.pickStart.distanceTo(new THREE.Vector2(e.clientX,e.clientY));
        this.cancelPick();
        if(distance<10){e.stopPropagation();this.toggle();}
    };
    private syncMode(){
        document.body.dataset.roomTheme=this.on?'light':'dark';
        this.app.world.laptop.syncTheme();
        this.app.world.tablet.syncTheme();
        this.button.setAttribute('aria-pressed',String(this.on));
        this.button.textContent=this.on?'Lamp on':'Lamp off';
        const iframe=document.querySelector<HTMLIFrameElement>('#computer-screen');
        if(iframe?.contentDocument)iframe.contentDocument.documentElement.dataset.roomTheme=document.body.dataset.roomTheme;
    }
    private toggle(){
        this.app.world?.audioManager?.playInteraction('click');
        this.on=!this.on;this.from=this.level;this.elapsed=0;
        try {localStorage.setItem(storageKey,this.on?'on':'off');} catch {}
        this.syncMode();
        this.update();
    }
    private applyLight(){
        const level=this.level;
        this.shade.emissiveIntensity=level*.8;
        this.bulb.color.setRGB(.23+level*.77,.20+level*.67,.18+level*.42);
        this.beam.intensity=43000000*level;
        this.spill.intensity=4300000*level;
        this.sky.intensity=.38+.78*level;
        (this.app.scene.background as THREE.Color).copy(offSky).lerp(onSky,level);
        this.app.scene.fog!.color.copy(this.app.scene.background as THREE.Color);
        this.reflective.forEach((base,mat)=>{mat.envMapIntensity=base*(.3+.7*level);});
        this.app.renderer.invalidate();
    }
    update(){
        if(this.elapsed>=1)return;
        this.elapsed=Math.min(1,this.elapsed+(this.reduced.matches?1:this.app.time.delta/850));
        const t=this.elapsed;
        const eased=1-Math.pow(1-t,3);
        this.level=THREE.MathUtils.lerp(this.from,this.on?1:0,eased);
        this.pull.rotation.z=this.reduced.matches?0:Math.sin(t*Math.PI*3)*.14*(1-t);
        this.applyLight();
    }

    destroy(){
        document.removeEventListener('pointerdown',this.pointerDown,true);
        document.removeEventListener('mousedown',this.blockRoomClick,true);
        document.removeEventListener('pointerup',this.pointerUp,true);
        document.removeEventListener('pointercancel',this.cancelPick,true);
        this.button.remove();
    }
}
