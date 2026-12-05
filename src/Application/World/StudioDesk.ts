import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { keyBounds } from './AppleProfiles';
import * as THREE from 'three';
import { appleMark } from './AppleMark';
import { canvasMap, cylinder, finish, floorY, part, slab, surfaceY } from './Furniture';
import { studioWiring } from './StudioWiring';
import { studioTablet } from './StudioTablet';

function walnut() {
    const map=canvasMap(1024,512,ctx=>{
        ctx.fillStyle='#825739';ctx.fillRect(0,0,1024,512);
        for(let i=0;i<920;i++){
            const seed=Math.sin(i*37.17)*7139.7;
            const f=seed-Math.floor(seed);
            const y=i*.6-12;
            ctx.strokeStyle=i%3?'rgba(53,28,14,.22)':'rgba(235,182,128,.38)';
            ctx.lineWidth=.32+1.1*f;
            ctx.beginPath();
            for(let x=0;x<=1024;x+=8){
                const grain=y+5*Math.sin(x*.008+y*.027)+f*3+12*Math.sin(y*.016+x*.003)*Math.cos(x*.003);
                if(x===0)ctx.moveTo(x,grain);else ctx.lineTo(x,grain);
            }
            ctx.stroke();
        }
    });
    return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:1.05,roughness:.61});
}

function wallpaper(cool:boolean) {
    const map=canvasMap(640,400,ctx=>{
        const bg=ctx.createLinearGradient(0,0,640,400);
        bg.addColorStop(0,cool?'#131f31':'#302a33');bg.addColorStop(1,cool?'#678f92':'#986042');
        ctx.fillStyle=bg;ctx.fillRect(0,0,640,400);
        for(let i=0;i<5;i++){
            ctx.fillStyle=(cool?['#c4e0ce','#86b1a7','#467c85','#225666','#102d42']:['#efd3a3','#d8a47d','#b47461','#754c50','#3c3948'])[i];
            ctx.beginPath();ctx.moveTo(0,400);
            ctx.bezierCurveTo(145,335-i*7,280,25+i*53,640,42+i*49);
            ctx.lineTo(640,400);ctx.fill();
        }
    });
    return new THREE.MeshBasicMaterial({map});
}

// The lid has a large corner radius in front view and a much smaller edge bevel.
function panelOutline(width: number, height: number, radius: number) {
    const x = width / 2, y = height / 2;
    const outline = new THREE.Shape();
    outline.moveTo(-x + radius, -y);
    outline.lineTo(x - radius, -y);
    outline.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false);
    outline.lineTo(x, y - radius);
    outline.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false);
    outline.lineTo(-x + radius, y);
    outline.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false);
    outline.lineTo(-x, -y + radius);
    outline.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false);
    outline.closePath();
    return outline;
}

function connectorRail(mac: THREE.Group, side: number, alloy: THREE.Material) {
    // Local horizontal coordinates follow the edge of the chassis; depth points outward.
    const rail = new THREE.Group();
    rail.rotation.y = side * Math.PI / 2;
    rail.position.set(side * 558,418,0);
    mac.add(rail);
    const ports = side < 0
        ? [[-310,68,16],[-225,34,12],[-134,34,12],[-52,15,15]]
        : [[-310,54,17],[-205,34,12],[-58,93,8]];
    const profile = panelOutline(748,42,17);
    const recess = new THREE.MeshBasicMaterial({color:0x0c0d0f});
    for (const [z,width,height] of ports) {
        const x = -side*z;
        const opening = panelOutline(width,height,height/2-.1);
        const outline = new THREE.Path(opening.getPoints(12).map(p=>new THREE.Vector2(p.x+x,p.y)));
        profile.holes.push(outline);
        part(rail,new THREE.ShapeGeometry(opening),recess,x,0,1.5);
        if(width===34)slab(rail,alloy,x,0,5,width*.65,1.8,4,.8);
        if(width===68){
            for(const offset of [-14,-7,0,7,14])part(rail,new THREE.CircleGeometry(1.4,10),finish(0xb69a56,.35,.6),x+offset,0,4);
        }
    }
    part(rail,new THREE.ExtrudeGeometry(profile,{depth:11,bevelEnabled:true,bevelSegments:2,
        bevelSize:.8,bevelThickness:.8,curveSegments:8}),alloy,0,0,0);
}

function mobileDevices(desk:THREE.Group) {
    const alloy=finish(0x777a7e,.33,.76),black=finish(0x191b1d);
    const stand=new THREE.Group();
    stand.name='MacBook and stand';
    stand.position.set(-2020,surfaceY,125);
    stand.rotation.y=.22;
    desk.add(stand);
    slab(stand,alloy,0,22,0,790,28,690,23);
    for(const x of [-310,310])for(const z of [-265,265])
        slab(stand,black,x,6,z,105,12,72,12);
    const cradle=new THREE.Group();
    cradle.position.y=563;
    cradle.rotation.x=THREE.MathUtils.degToRad(18);
    stand.add(cradle);
    cradle.updateMatrix();
    for(const x of [-270,270]){
        // Work in the stand's local space; world matrices do not exist yet during assembly.
        const pivot=new THREE.Vector3(x,-50,-215).applyMatrix4(cradle.matrix);
        // A continuous curved aluminium section carries the cradle into the base.
        const profile=new THREE.Shape();
        profile.moveTo(200,39);
        profile.bezierCurveTo(40,39,-185,58,-205,230);
        profile.bezierCurveTo(-220,350,pivot.z-25,pivot.y-40,pivot.z-25,pivot.y);
        profile.lineTo(pivot.z+30,pivot.y);
        profile.bezierCurveTo(pivot.z+30,pivot.y-70,-160,345,-150,230);
        profile.bezierCurveTo(-135,105,45,90,200,90);
        profile.closePath();
        const arm=part(stand,new THREE.ExtrudeGeometry(profile,{depth:94,
            bevelEnabled:true,bevelSize:4,bevelThickness:4,bevelSegments:3,curveSegments:20}),alloy,x+47,0,0);
        arm.rotation.y=-Math.PI/2;
        arm.name='Curved aluminium laptop support';
        slab(cradle,alloy,x,-41,20,122,25,781,9);
        slab(cradle,black,x,-28,15,100,6,735,3);
        slab(cradle,alloy,x,-9,397,121,75,20,8);
        slab(cradle,black,x,-7,385,105,54,6,3);
    }
    slab(cradle,alloy,0,-42,-207,594,23,92,8);
    const mac=new THREE.Group();mac.name='16-inch MacBook Pro on stand';
    mac.position.y=-419;cradle.add(mac);
    const graphite = finish(0x494b50,.35,.72);
    slab(mac,graphite,0,419,0,1118,52,789,23);
    connectorRail(mac,-1,graphite);
    connectorRail(mac,1,graphite);
    slab(mac,black,0,447,-99,925,4,337,10);
    const deckKeys=keyBounds.filter(([x])=>x<1270).map(([x,y,w,h])=>{
        const key=new RoundedBoxGeometry(w*.718,5,h*.65,2,2);
        key.translate((x+w/2-635)*.718,450,(y+h/2-263)*.65-99);
        const positions=key.getAttribute('position'),uv=key.getAttribute('uv');
        for(let i=0;i<positions.count;i++)uv.setXY(i,(positions.getX(i)/.718+635)/1913,
            1-((positions.getZ(i)+99)/.65+263)/525);
        return key;
    });
    const legends=new THREE.TextureLoader().load('images/magic-key-legends.webp');
    legends.encoding=THREE.sRGBEncoding;legends.anisotropy=8;
    part(mac,mergeBufferGeometries(deckKeys),new THREE.MeshStandardMaterial({map:legends,roughness:.58,envMapIntensity:.25}),0,0,0);
    const holes=canvasMap(64,64,ctx=>{
        ctx.fillStyle='#828488';ctx.fillRect(0,0,64,64);ctx.fillStyle='#282b2d';
        for(let x=0;x<64;x+=8)for(let y=0;y<64;y+=8){ctx.beginPath();ctx.arc(x+3,y+3,2,0,Math.PI*2);ctx.fill();}
    });
    holes.wrapS=holes.wrapT=THREE.RepeatWrapping;holes.repeat.set(2,9);
    const grille=new THREE.MeshStandardMaterial({map:holes,roughness:.5,metalness:.45});
    for(const x of [-505,505]){
        part(mac,new THREE.PlaneGeometry(54,358),grille,x,447,-101).rotation.x=-Math.PI/2;

    }
    const hinge=cylinder(mac,black,0,445,-368,15,15,949);hinge.rotation.z=Math.PI/2;
    const pad = new THREE.Group();
    pad.rotation.x = -Math.PI/2;
    pad.position.set(0,445.4,210);
    mac.add(pad);
    part(pad,new THREE.ShapeGeometry(panelOutline(503,264,11)),black,0,0,0);
    part(pad,new THREE.ShapeGeometry(panelOutline(498,259,9)),finish(0x505258,.46,.62),0,0,.5);
    const touchID = cylinder(mac,black,424,453,-246,14,14,2,32);
    touchID.name = 'Touch ID sensor';
    const lid=new THREE.Group();lid.position.set(0,446,-370);
    lid.rotation.x=-cradle.rotation.x-.19;mac.add(lid);
    const enclosure = new THREE.ExtrudeGeometry(panelOutline(1135,755,32), {
        depth:17, bevelEnabled:true, bevelSegments:3, bevelSize:2.5, bevelThickness:2.5, curveSegments:12
    });
    part(lid,enclosure,graphite,0,380,-8.5);
    const glass = new THREE.ExtrudeGeometry(panelOutline(1131,751,30), {
        depth:3, bevelEnabled:false, curveSegments:12
    });
    part(lid,glass,finish(0x101114,.23,.12),0,380,11);
    const aperture=new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,blending:THREE.NoBlending});
    const screen=part(lid,new THREE.ShapeGeometry(panelOutline(1110,728,20),12),aperture,0,382,18);
    screen.name='MacBook screen';screen.castShadow=screen.receiveShadow=false;
    const cameraIsland=new THREE.Shape();
    cameraIsland.moveTo(-9,-12);
    cameraIsland.lineTo(9,-12);
    cameraIsland.absarc(9,0,12,-Math.PI/2,Math.PI/2,false);
    cameraIsland.lineTo(-9,12);
    cameraIsland.absarc(-9,0,12,Math.PI/2,3*Math.PI/2,false);
    const camera=part(lid,new THREE.ShapeGeometry(cameraIsland),new THREE.MeshBasicMaterial({color:0x070809}),0,729,20);
    camera.castShadow=false;camera.visible=false; // Interactive island is rendered by the screen UI.
    const lens=part(lid,new THREE.CircleGeometry(2.4,16),finish(0x22374f,.14,.5),9,729,20.5);
    lens.castShadow=false;lens.visible=false;
    appleMark(lid,145,0,365,-12.5).rotation.y=Math.PI;

    desk.add(studioTablet());
}

export function studioDesk() {
    const desk=new THREE.Group();desk.name='Walnut studio workstation';
    const wood=walnut(),frame=finish(0x37383b,.41,.55);
    slab(desk,wood,-90,surfaceY-52,200,6740,104,2888,42);
    const legs=(x:number,z:number,top:number)=>{
        const h=top-floorY;
        slab(desk,frame,x,floorY+h/2,z,123,h,124,18);
    };
    for(const x of [-3180,2980]) for(const z of [-1010,1410])legs(x,z,surfaceY-102);
    slab(desk,frame,-90,surfaceY-158,-990,6230,130,120,12);
    const shelfY=surfaceY-510;
    slab(desk,wood,4050,shelfY-53,-156,1690,106,1750,44);
    for(const z of [-890,549])legs(4680,z,shelfY-97);
    slab(desk,frame,3300,shelfY-112,-275,1950,100,96,10);

    const printer=new THREE.Group();printer.name='Desktop printer';printer.position.set(4020,shelfY,-185);desk.add(printer);
    const shell=finish(0xd1d3ce,.38), slot=finish(0x25292a);
    slab(printer,shell,0,315,0,1280,620,961,62);
    slab(printer,slot,0,614,0,1258,16,940,7);
    slab(printer,shell,0,642,-6,1270,44,948,18);
    slab(printer,finish(0x42494b,.28,.5),0,668,-110,1130,9,610,26);
    slab(printer,shell,0,683,-110,1080,23,559,24);
    // Recessed front, cartridge seam and a flush touch display.
    slab(printer,slot,0,366,483,1190,242,10,18);
    slab(printer,shell,0,340,494,1156,164,12,14);
    const touch=canvasMap(512,160,ctx=>{
        ctx.fillStyle='#112126';ctx.fillRect(0,0,512,160);
        ctx.fillStyle='#7fe0bf';ctx.font='600 26px sans-serif';ctx.fillText('STUDIO / COLOUR',28,43);
        ctx.fillStyle='#f1f6f4';ctx.font='22px sans-serif';ctx.fillText('Résumé studio',28,88);
        ctx.fillStyle='#91a8ad';ctx.font='16px sans-serif';ctx.fillText('A4   ·   Full colour   ·   Ready',28,127);
    });
    part(printer,new THREE.PlaneGeometry(430,134),new THREE.MeshBasicMaterial({map:touch}),-220,448,492);
    for(let i=0;i<4;i++)slab(printer,finish([0x38b9d1,0xc83a83,0xe6c73c,0x20252a][i]),389+i*42,395,501,22,70,6,5);
    for(let i=0;i<10;i++)slab(printer,slot,642,265+i*17,-180,3,5,300,1);
    slab(printer,slot,0,152,484,955,124,12,5);
    const outputTray=new THREE.Group();outputTray.name='Motorized output tray';outputTray.position.z=484;printer.add(outputTray);
    slab(outputTray,slot,0,112,427,790,24,880,12);
    for(const x of [-390,390])slab(outputTray,shell,x,126,446,14,24,850,5);
    slab(outputTray,shell,0,126,871,790,24,16,5);
    outputTray.scale.z=.12;
    slab(printer,finish(0x223935),451,664,311,140,5,69,2);
    const led=new THREE.MeshStandardMaterial({color:0x83e5ba,emissive:0x35c58a,emissiveIntensity:.45});
    cylinder(printer,led,547,665,311,9,9,5,20).name='Printer status light';
    mobileDevices(desk);
    studioWiring(desk);

    const stoneware=finish(0x829680,.36);
    const mug=new THREE.Group();mug.position.set(-1380,surfaceY+12,1130);desk.add(mug);
    const profile=[[0,0],[89,0],[103,13],[128,226],[125,246],[116,247],[114,236],[97,32],[0,30]];
    part(mug,new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),56),stoneware,0,0,0);
    cylinder(mug,finish(0x3e281b,.2),0,218,0,115,115,4);
    const handle=part(mug,new THREE.TorusGeometry(72,19,10,32),stoneware,-118,127,0);
    handle.scale.y=1.13;
    const holder=finish(0x8e775c,.48,.38);
    cylinder(desk,holder,2620,surfaceY+135,-500,108,89,270);
    cylinder(desk,slot,2620,surfaceY+271,-500,91,91,4);
    [0x9e693b,0xbd5343,0x333f48,0xb4ab91].forEach((color,i)=>{
        const pen=new THREE.Group();desk.add(pen);pen.position.set(2570+i*29,surfaceY+260,-500+(i%2)*31);
        pen.rotation.z=.23-i*.14;
        cylinder(pen,finish(color,.32,.43),0,90,0,10,10,360,14);
        cylinder(pen,frame,0,265,0,8,11,30,14);
    });
    [0xb88d68,0xd3bf96].forEach((color,i)=>{
        const folder=new THREE.Group();desk.add(folder);folder.position.set(-2870+i*57,surfaceY+7+i*26,887+i*35);
        folder.rotation.y=-.14+i*.08;
        slab(folder,finish(color),0,0,0,625,12,771,5);
        slab(folder,finish(0xf0e9d7),0,10,0,611,11,753,3);
        slab(folder,finish(color),0,20,0,624,5,772,2);
        slab(folder,finish(0xe9dcc2),-130,24,-261,206,2,66,1);
    });
    return desk;
}
