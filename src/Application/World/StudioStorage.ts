import * as THREE from 'three';
import Application from '../Application';
import {finish,slab,cylinder,part,floorY} from './Furniture';

export default class StudioStorage {
    readonly root=new THREE.Group();
    private lid=new THREE.Group();
    private button=document.createElement('button');
    private opened=false;
    private target=0;
    private shadowElapsed=0;
    readonly drawers:{group:THREE.Group,target:number,button:HTMLButtonElement}[]=[];
    constructor(private app:Application){
        this.root.name='Compact cabinet and smart paper bin';
        const shell=finish(0xa6aaa0,.7),dark=finish(0x30352f,.65),wood=finish(0x866348,.65),paper=finish(0xe9e4d8,.95);
        const cabinet=new THREE.Group();cabinet.position.set(-2280,floorY,100);cabinet.name='Two-drawer under-desk cabinet';this.root.add(cabinet);
        // 1280 / 6740 desk width: less than one quarter, with clear central legroom.
        slab(cabinet,dark,0,60,0,1160,120,1100,12);
        // Hollow carcass: open drawers reveal an actual interior, not a solid block.
        slab(cabinet,shell,-615,970,0,50,1820,1180,12);
        slab(cabinet,shell,615,970,0,50,1820,1180,12);
        slab(cabinet,shell,0,970,-565,1180,1820,50,12);
        slab(cabinet,dark,0,985,0,1180,28,1100,5);
        slab(cabinet,wood,0,1900,0,1300,55,1200,15);
        for(const [index,y] of [565,1405].entries()){
            const drawer=new THREE.Group();drawer.name=index?'Upper storage drawer':'Lower storage drawer';drawer.position.y=y;drawer.userData.roomAction='drawer-'+index;cabinet.add(drawer);
            slab(drawer,shell,0,0,616,1150,770,35,12);
            slab(drawer,dark,0,240,648,360,30,35,9);
            slab(drawer,dark,0,-350,80,1080,30,1000,5);
            for(const x of [-530,530])slab(drawer,shell,x,-100,80,25,500,1000,5);
            slab(drawer,shell,0,-100,-405,1080,500,25,5);
            for(let n=0;n<3;n++)slab(drawer,index?paper:wood,-190+n*130,-318+n*12,280,420,20,480,3);
            const button=document.createElement('button');button.type='button';button.textContent='Open '+(index?'upper':'lower')+' drawer';button.setAttribute('aria-expanded','false');button.onclick=()=>this.toggleDrawer(index);
            document.querySelector('#room-device-controls')?.append(button);this.drawers.push({group:drawer,target:0,button});
        }
        const bin=new THREE.Group();bin.name='Smart paper bin';bin.userData.roomAction='bin';bin.position.set(-910,floorY,520);this.root.add(bin);
        const body=part(bin,new THREE.CylinderGeometry(285,245,860,24,1,true),shell,0,460,0);(body.material as THREE.MeshStandardMaterial).side=THREE.DoubleSide;
        cylinder(bin,dark,0,50,0,245,245,60,24);
        const rim=part(bin,new THREE.TorusGeometry(282,16,6,32),dark,0,890,0);rim.rotation.x=Math.PI/2;
        cylinder(bin,dark,0,700,0,267,267,10,24);
        for(let i=0;i<5;i++){const ball=part(bin,new THREE.IcosahedronGeometry(65+i*7,0),paper,Math.cos(i*2.4)*130,760+(i%2)*50,Math.sin(i*2.4)*130);ball.rotation.set(i*.7,i*.8,i*.3);ball.scale.set(1,.8,1.1);}
        this.lid.position.set(0,905,-275);bin.add(this.lid);
        cylinder(this.lid,shell,0,0,275,294,294,40,32);
        slab(this.lid,dark,0,24,440,95,8,42,8);
        slab(this.lid,finish(0x8fbda3,.35),0,30,440,22,3,10,2);
        this.button.id='bin-control';this.button.type='button';this.button.textContent='Open bin';this.button.setAttribute('aria-pressed','false');this.button.onclick=this.toggle;
        document.querySelector('#room-device-controls')?.append(this.button);
        app.scene.add(this.root);app.renderer.instance.shadowMap.needsUpdate=true;app.renderer.invalidate();
    }
    toggle=()=>{this.opened=!this.opened;this.target=this.opened?-1.85:0;this.button.textContent=this.opened?'Close bin':'Open bin';this.button.setAttribute('aria-pressed',String(this.opened));this.app.world?.audioManager?.playInteraction('click');if(matchMedia('(prefers-reduced-motion: reduce)').matches)this.lid.rotation.x=this.target;this.app.renderer.instance.shadowMap.needsUpdate=true;this.app.renderer.invalidate();};
    toggleDrawer(index:number){
        const selected=this.drawers[index],open=selected.target===0;
        this.drawers.forEach((d,i)=>{d.target=i===index&&open?620:0;d.button.textContent=(d.target?'Close ':'Open ')+(i?'upper':'lower')+' drawer';d.button.setAttribute('aria-expanded',String(d.target>0));if(matchMedia('(prefers-reduced-motion: reduce)').matches)d.group.position.z=d.target;});
        this.app.world?.audioManager?.playInteraction('drawer');this.app.renderer.instance.shadowMap.needsUpdate=true;this.app.renderer.invalidate();
    }
    update(){
        const dt=Math.min(this.app.time.delta,50),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let active=false;
        const delta=this.target-this.lid.rotation.x;
        if(Math.abs(delta)>.0001){this.lid.rotation.x+=delta*Math.min(1,dt/130);if(reduced||Math.abs(this.target-this.lid.rotation.x)<.001)this.lid.rotation.x=this.target;active=true;}
        for(const d of this.drawers){const distance=d.target-d.group.position.z;if(distance===0)continue;d.group.position.z+=distance*(1-Math.exp(-dt/105));if(reduced||Math.abs(d.target-d.group.position.z)<.1)d.group.position.z=d.target;active=true;}
        if(!active)return;this.shadowElapsed+=dt;if(this.shadowElapsed>=65||(this.lid.rotation.x===this.target&&this.drawers.every(d=>d.group.position.z===d.target))){this.app.renderer.instance.shadowMap.needsUpdate=true;this.shadowElapsed=0;}this.app.renderer.invalidate();
    }
    destroy(){this.button.remove();this.drawers.forEach(d=>d.button.remove());}
}
