import * as THREE from 'three';
import {studioWall} from './StudioWall';
import { canvasMap, cylinder, finish, floorY, part, slab, surfaceY, tube } from './Furniture';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);

/** Static detail pass. Textures are painted once, and matching hardware is batched. */
export function studioDetails(textures: Parameters<typeof studioWall>[0] = {}){
    const root=new THREE.Group();root.name='Studio finishing details';
    const graphite=finish(0x343d38,.76),alloy=finish(0x9d9f98,.42,.68),leather=finish(0x303b34,.92);
    const paper=finish(0xece7da,.92),brass=finish(0x9a8056,.43,.7);
    const flat=(parent:THREE.Object3D,material:THREE.Material,x:number,y:number,z:number,w:number,h:number)=>{
        const mesh=part(parent,new THREE.PlaneGeometry(w,h),material,x,y,z);
        mesh.rotation.x=-Math.PI/2;mesh.castShadow=false;return mesh;
    };
    const matMap=canvasMap(1024,384,ctx=>{
        ctx.fillStyle='#414d42';ctx.fillRect(0,0,1024,384);
        for(let i=0;i<9000;i++){
            const x=(i*137.3)%1024,y=(i*71.7)%384;
            ctx.fillStyle=i%2?'#ffffff06':'#00000009';ctx.fillRect(x,y,1,1);
        }
        ctx.strokeStyle='#a5ab8a';ctx.lineWidth=1.3;ctx.setLineDash([4,5]);
        ctx.strokeRect(11,11,1002,362);ctx.setLineDash([]);
    });
    const matMaterial=new THREE.MeshStandardMaterial({map:matMap,roughness:.95});
    const mat=slab(root,graphite,120,surfaceY+2,1160,2300,4,780,2);mat.name='Olive stitched desk mat';
    flat(root,matMaterial,120,surfaceY+4.2,1160,2288,768);

    const headphones=new THREE.Group();headphones.name='Studio headphones on stand';
    headphones.position.set(-3020,surfaceY,-650);headphones.rotation.y=.3;root.add(headphones);
    slab(headphones,graphite,0,10,0,330,20,280,9);
    cylinder(headphones,alloy,0,310,0,15,15,600,16);
    slab(headphones,alloy,0,612,0,180,20,64,9);
    const arc=Array.from({length:17},(_,i)=>{const t=Math.PI*i/16;return v(Math.cos(t)*185,420+Math.sin(t)*215,0);});
    tube(headphones,alloy,arc,16);tube(headphones,leather,arc.map(p=>p.clone().add(v(0,-14,0))),22);
    for(const side of [-1,1]){
        const cup=new THREE.Group();cup.position.set(side*177,374,0);cup.rotation.z=-side*.12;headphones.add(cup);
        slab(cup,alloy,0,0,0,65,220,166,29);
        slab(cup,leather,-side*39,0,0,32,204,149,15);
        slab(cup,graphite,-side*57,0,0,3,122,82,1);
        cylinder(cup,brass,0,125,0,11,11,47,12);
    }
    // A loose, static lead stays on the desk instead of using a physics simulation.
    tube(headphones,graphite,[v(177,268,0),v(235,120,10),v(254,10,160),v(175,8,230),v(55,8,184)],5);

    // The existing mug is raised onto a cork coaster by StudioDesk.
    const corkMap=canvasMap(128,128,ctx=>{
        ctx.fillStyle='#9e7852';ctx.fillRect(0,0,128,128);
        for(let i=0;i<1900;i++){ctx.fillStyle=i%2?'#5c442a33':'#e4ba8133';ctx.fillRect((i*47.7)%128,(i*23.3)%128,2,2);}
    });
    const coaster=cylinder(root,new THREE.MeshStandardMaterial({map:corkMap,roughness:1}),-1380,surfaceY+6,1130,155,155,12,32);
    coaster.name='Cork cup coaster';

    const notebook=new THREE.Group();notebook.name='Ideas notebook finishing';
    notebook.position.set(-2813,surfaceY+57,922);notebook.rotation.y=-.06;root.add(notebook);
    const cover=canvasMap(512,512,ctx=>{
        ctx.fillStyle='#b3a281';ctx.fillRect(0,0,512,512);
        ctx.fillStyle='#4b5142';ctx.font='italic 46px Georgia';ctx.fillText('Ideas',54,100);
        ctx.strokeStyle='#666e5833';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(54,118);ctx.lineTo(196,114);ctx.stroke();
        ctx.fillStyle='#4c6250';ctx.fillRect(352,383,104,76);ctx.fillStyle='#eee9d7';ctx.font='600 24px sans-serif';ctx.fillText('YG',383,431);
    });
    flat(notebook,new THREE.MeshStandardMaterial({map:cover,roughness:.95}),0,1,0,610,750);
    for(let i=0;i<4;i++)slab(notebook,paper,0,-6-i*3,376,600,1,2,.4);
    const pen=new THREE.Group();pen.position.set(185,10,30);pen.rotation.x=Math.PI/2;pen.rotation.z=.12;notebook.add(pen);
    cylinder(pen,graphite,0,0,0,9,9,370,12);cylinder(pen,brass,0,192,0,1,9,28,12);
    slab(pen,brass,8,-115,0,3,81,5,1);

    const sheets=new THREE.Group();sheets.name='Printer paper stack';sheets.position.set(4320,surfaceY-510+707,-210);sheets.rotation.y=-.06;root.add(sheets);
    for(let i=0;i<3;i++)slab(sheets,paper,i*8,i*3,0,390,2,550,.7);
    const pageMap=canvasMap(256,360,ctx=>{
        ctx.fillStyle='#f0ecdf';ctx.fillRect(0,0,256,360);ctx.fillStyle='#3b6152';ctx.font='600 18px sans-serif';ctx.fillText('Yusuf Gundarwala',23,40);
        ctx.fillStyle='#89988a';for(let i=0;i<12;i++)ctx.fillRect(23,75+i*17,i%4===0?125:207,3);
        ctx.fillStyle='#b39b76';ctx.fillRect(23,309,46,4);
    });
    flat(sheets,new THREE.MeshStandardMaterial({map:pageMap,roughness:.94}),16,7.3,0,390,550);

    // Reuse the real cable tray, adding retaining straps and tidy edge clips.
    const routing=new THREE.Group();routing.name='Cable tray retaining clips';root.add(routing);
    for(const x of [-2560,-1000,780,2460]){
        slab(routing,graphite,x,-770,-1100,29,90,220,8);
        slab(routing,alloy,x,-720,-1100,34,8,210,3);
    }
    for(const x of [-2780,170,343])slab(routing,graphite,x,surfaceY+18,-1190,65,24,40,7);

    root.add(studioWall(textures));
    // Soft baked contact shading: six tiny planes, no extra shadow maps or lights.
    const shadowMap=canvasMap(64,64,ctx=>{
        const gradient=ctx.createRadialGradient(32,32,4,32,32,32);gradient.addColorStop(0,'rgba(0,0,0,.35)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
    });
    const shadow=new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
    for(const [x,y,z,w,d] of [[-1380,surfaceY+.7,1130,410,410],[-2020,surfaceY+.7,125,1050,900],[0,surfaceY+.7,120,1000,800],[-3020,surfaceY+.7,-650,460,410],[1900,floorY+1,3200,2450,2200]]){
        const contact=flat(root,shadow,x,y,z,w,d);contact.name='Baked contact shadow';contact.receiveShadow=false;contact.renderOrder=1;
    }
    root.userData.staticDetails=true;
    return root;
}
