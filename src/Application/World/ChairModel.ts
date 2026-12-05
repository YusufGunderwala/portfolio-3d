import * as THREE from 'three';
import { batchHardware } from './BatchHardware';
import { canvasMap, cylinder, finish, floorY, part, slab, tube } from './Furniture';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);

/** Separate assemblies keep the wheelbase stationary during a swivel. */
export function createChair(){
    const root=new THREE.Group(),base=new THREE.Group(),swivel=new THREE.Group();
    root.name='Warm grey ergonomic office chair';base.name='Chair stationary wheelbase';swivel.name='Chair swivel assembly';
    root.position.set(1900,floorY,3200);root.rotation.y=2.65;
    root.add(base,swivel);
    const graphite=finish(0xb1b0a7,.5,.16),rubber=finish(0x444742,.87);
    const metal=finish(0xc4c5bf,.27,.82),trim=finish(0x92968f,.56);
    const fabric=canvasMap(128,128,ctx=>{
        ctx.fillStyle='#a5aaa0';ctx.fillRect(0,0,128,128);
        for(let i=0;i<128;i+=4){
            ctx.fillStyle='#d0d1c7';ctx.fillRect(i,0,1,128);
            ctx.fillStyle='#7b8278';ctx.fillRect(0,i,128,1);
        }
    });
    fabric.wrapS=fabric.wrapT=THREE.RepeatWrapping;fabric.repeat.set(7,7);
    const upholstery=new THREE.MeshStandardMaterial({map:fabric,bumpMap:fabric,bumpScale:.5,roughness:.93});
    // Paired soft casters, recessed hubs and curved aluminium five-star base.
    for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5,leg=new THREE.Group();leg.rotation.y=angle;base.add(leg);
        tube(leg,metal,[v(0,315,0),v(0,280,330),v(0,210,710),v(0,190,1030)],51);
        cylinder(leg,metal,0,180,1030,28,28,140,16);
        slab(leg,graphite,0,147,1030,135,90,150,28);
        for(const x of [-78,78]){
            const wheel=cylinder(leg,rubber,x,105,1060,105,105,64,24);wheel.rotation.z=Math.PI/2;
            const hub=cylinder(leg,trim,x+(x<0?-34:34),105,1060,53,53,7,20);hub.rotation.z=Math.PI/2;
        }
    }
    cylinder(base,graphite,0,431,0,107,137,384,32);
    cylinder(base,metal,0,872,0,59,59,580,24);
    cylinder(base,graphite,0,620,0,80,98,80,24);
    swivel.position.y=1135;
    slab(swivel,graphite,0,40,15,610,150,660,60);
    // Waterfall seat edge, slimmer shell and continuous upholstered cushion.
    slab(swivel,graphite,0,193,-25,1570,110,1440,54);
    const seat=slab(swivel,upholstery,0,286,-60,1538,180,1395,85);seat.name='Waterfall woven seat';
    const seam=slab(swivel,trim,0,206,-60,1548,18,1400,8);seam.name='Seat welt seam';
    tube(swivel,graphite,[v(0,80,310),v(0,110,610),v(0,450,720),v(0,970,720)],63);
    // Two adjustable arm posts with softly padded, front-to-back arm caps.
    for(const x of [-830,830]){
        tube(swivel,graphite,[v(x*.62,100,80),v(x,180,80),v(x,560,80)],46);
        slab(swivel,metal,x,625,80,64,270,92,22);
        slab(swivel,graphite,x,781,30,180,76,670,37);
        slab(swivel,trim,x,825,16,210,65,674,31);
        slab(swivel,trim,x+(x<0?-44:44),658,-4,22,69,40,10);
    }
    // A gridded surface follows the curved back instead of a flat rectangular panel.
    const surface=(u:number,t:number)=>{
        const y=1000+t*1030;
        const corner=160,dy=Math.min(t*1030,(1-t)*1030);
        const inset=dy<corner?corner-Math.sqrt(corner*corner-(corner-dy)*(corner-dy)):0;
        const half=635+55*Math.sin(t*Math.PI*.8)-inset;
        return v(u*half,y,670+135*t*t-120*(1-u*u));
    };
    const positions:number[]=[],uvs:number[]=[],indices:number[]=[],n=32;
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
        const p=surface(i/n*2-1,j/n);positions.push(p.x,p.y,p.z);uvs.push(i/n,j/n);
        if(i<n&&j<n){const k=j*(n+1)+i;indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}
    }
    const meshMap=canvasMap(64,64,ctx=>{
        ctx.fillStyle='#7f877c';ctx.fillRect(0,0,64,64);ctx.fillStyle='#c0c6b9';
        for(let i=0;i<64;i+=8){ctx.fillRect(i,0,3,64);ctx.fillRect(0,i,64,2);}
    });
    meshMap.wrapS=meshMap.wrapT=THREE.RepeatWrapping;meshMap.repeat.set(18,22);
    // Opaque micro-weave avoids noisy alpha aliasing at the room's viewing distance.
    const meshMaterial=new THREE.MeshStandardMaterial({map:meshMap,roughness:.88,side:THREE.DoubleSide});
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();
    const back=part(swivel,geo,meshMaterial,0,0,0);back.name='Contoured woven mesh back';
    for(const side of [-1,1])tube(swivel,graphite,Array.from({length:17},(_,i)=>surface(side,i/16)),38);
    for(const t of [0,1])tube(swivel,graphite,Array.from({length:17},(_,i)=>surface(i/8-1,t)),38);
    const meshPanel=(name:string,w:number,h:number,y:number,z:number,bulge:number)=>{
        const pts:number[]=[],uv:number[]=[],idx:number[]=[],count=24;
        const shape=(u:number,t:number)=>{
            const dy=Math.min(t*h,(1-t)*h),r=Math.min(130,h/3);
            const inset=dy<r?r-Math.sqrt(r*r-(r-dy)*(r-dy)):0;
            return v(u*(w/2-inset),y+(t-.5)*h,z-bulge*(1-u*u)*Math.sin(t*Math.PI));
        };
        for(let j=0;j<=count;j++)for(let i=0;i<=count;i++){
            const p=shape(i/count*2-1,j/count);pts.push(p.x,p.y,p.z);uv.push(i/count,j/count);
            if(i<count&&j<count){const k=j*(count+1)+i;idx.push(k,k+1,k+count+1,k+1,k+count+2,k+count+1);}
        }
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
        g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
        part(swivel,g,meshMaterial,0,0,0).name=name;
        for(const side of [-1,1])tube(swivel,graphite,Array.from({length:13},(_,i)=>shape(side,i/12)),29);
        for(const t of [0,1])tube(swivel,graphite,Array.from({length:13},(_,i)=>shape(i/6-1,t)),29);
    };
    meshPanel('Floating sculpted lumbar support',1190,500,695,590,150);
    meshPanel('Adjustable mesh headrest',830,425,2350,820,115);
    slab(swivel,upholstery,0,690,465,1060,370,110,52).name='Soft lumbar cushion';
    slab(swivel,upholstery,0,2350,720,730,325,105,48).name='Padded headrest';
    for(const x of [-600,600])tube(swivel,trim,[v(x,350,-500),v(x,372,-160),v(x,350,410)],5);

    for(const x of [-130,130]){
        tube(swivel,metal,[v(x,1860,860),v(x,2160,895),v(x,2370,865)],22);
        cylinder(swivel,trim,x,2260,874,48,48,45,20).rotation.x=Math.PI/2;
    }
    // Rear lumbar bridge and spine remain visible through the weave.
    tube(swivel,trim,[v(-595,840,640),v(-300,815,650),v(0,800,665),v(300,815,650),v(595,840,640)],33);
    slab(swivel,graphite,0,835,697,270,150,69,32);
    for(const x of [-480,480])tube(swivel,metal,[v(0,250,730),v(x*.75,710,820),v(x,1330,890),v(x*.65,1850,890)],36);
    cylinder(swivel,trim,0,690,790,68,68,36,24).rotation.x=Math.PI/2;
    // Height lever and tilt tension dial beneath the seat.
    tube(swivel,metal,[v(285,40,-40),v(590,30,-80),v(700,60,-130)],17);
    slab(swivel,rubber,720,65,-135,170,48,96,22);
    cylinder(swivel,rubber,0,-65,-170,80,80,100,24);
    // Batch each assembly independently: only a handful of draw calls while animating.
    batchHardware(base);batchHardware(swivel);
    return {root,base,swivel};
}

/** A single bounded swivel with zero velocity at both ends. */
export function chairAngle(progress:number){
    const t=THREE.MathUtils.clamp(progress,0,1);
    return Math.PI*.29*Math.pow(Math.sin(Math.PI*t),2);
}
