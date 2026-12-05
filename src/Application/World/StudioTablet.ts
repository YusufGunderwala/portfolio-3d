import * as THREE from 'three';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { appleMark } from './AppleMark';
import { keyBounds } from './AppleProfiles';
import { cylinder, finish, part, slab, surfaceY } from './Furniture';

// 13-inch body proportions: 281.6 × 215.5 × 5.1 mm; landscape display 4:3.
export const tabletDisplay={width:875,height:656.25,radius:30};
function outline(w:number,h:number,r:number){
    const s=new THREE.Shape(),x=w/2,y=h/2;
    s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);
    s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);
    s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);return s;
}
function panel(parent:THREE.Object3D,material:THREE.Material,w:number,h:number,d:number,r:number,x:number,y:number,z:number){
    const geometry=new THREE.ExtrudeGeometry(outline(w,h,r),{depth:d,bevelEnabled:true,
        bevelSize:.8,bevelThickness:.8,bevelSegments:2,curveSegments:12});
    geometry.translate(0,0,-d/2);
    return part(parent,geometry,material,x,y,z);
}
export function studioTablet() {
    const tablet=new THREE.Group();tablet.name='13-inch iPad Pro with Magic Keyboard';
    tablet.position.set(1980,surfaceY,450);tablet.rotation.y=-.24;
    const alloy=finish(0x66686e,.37,.73),edge=finish(0x868990,.29,.7);
    const black=finish(0x17191e,.76),glass=finish(0x090b10,.22,.12);
    const base=panel(tablet,black,942,706,20,38,0,13,150);base.rotation.x=-Math.PI/2;
    const deck=panel(tablet,alloy,924,686,7,33,0,25,150);deck.rotation.x=-Math.PI/2;
    const keywell=panel(tablet,black,849,285,3,12,0,30,40);keywell.rotation.x=-Math.PI/2;
    const keys=keyBounds.filter(([x])=>x<1270).map(([x,y,w,h])=>{
        const geo=new RoundedBoxGeometry(w*.65,4,h*.52,2,1.5);
        geo.translate((x+w/2-635)*.65,34,(y+h/2-263)*.52+40);
        const p=geo.getAttribute('position'),uv=geo.getAttribute('uv');
        for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)/.65+635)/1913,1-((p.getZ(i)-40)/.52+263)/525);
        return geo;
    });
    const legends=new THREE.TextureLoader().load('images/magic-key-legends.webp');legends.encoding=THREE.sRGBEncoding;legends.anisotropy=4;
    part(tablet,mergeBufferGeometries(keys),new THREE.MeshStandardMaterial({map:legends,roughness:.7}),0,0,0);
    keys.forEach(geometry=>geometry.dispose());
    const trackpad=panel(tablet,black,362,182,2,13,0,30,330);trackpad.rotation.x=-Math.PI/2;
    const pad=panel(tablet,finish(0x74767b,.48,.5),356,176,2,11,0,31,330);pad.rotation.x=-Math.PI/2;
    const hinge=cylinder(tablet,alloy,0,46,-175,26,26,880,32);hinge.rotation.z=Math.PI/2;
    const body=new THREE.Group();body.position.set(0,451,-64);body.rotation.x=-.20;tablet.add(body);body.updateMatrix();
    const attach=new THREE.Vector3(0,-40,-28).applyMatrix4(body.matrix),foot=new THREE.Vector3(0,47,-175);
    const spine=slab(tablet,black,0,(attach.y+foot.y)/2,(attach.z+foot.z)/2,810,foot.distanceTo(attach),19,7);
    spine.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),attach.clone().sub(foot).normalize());
    panel(body,black,886,358,11,24,0,-135,-22);
    panel(body,alloy,925,708,16.75,40,0,0,0).name='Rounded iPad aluminium enclosure';
    panel(body,edge,924,707,2,40,0,0,8.2);
    panel(body,glass,921,704,3,39,0,0,10);
    const screen=part(body,new THREE.ShapeGeometry(outline(tabletDisplay.width,tabletDisplay.height,tabletDisplay.radius),16),
        new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:0,blending:THREE.NoBlending}),0,0,12.5);
    screen.name='iPad screen';screen.castShadow=screen.receiveShadow=false;
    part(body,new THREE.CircleGeometry(4,24),finish(0x243849,.14,.4),0,342,12.7).castShadow=false;
    part(body,new THREE.CircleGeometry(1.25,12),finish(0x6e91a5),1,343,12.9).castShadow=false;
    slab(body,edge,-464,270,0,4,43,7,2);
    for(const x of [-310,-255])slab(body,edge,x,356,0,38,4,7,2);
    for(const side of [-1,1])for(const start of [-240,190])for(let i=0;i<11;i++){
        const hole=part(body,new THREE.CircleGeometry(1.8,8),black,side*463,start+i*5,0);hole.rotation.y=side*Math.PI/2;
    }
    slab(body,black,463,0,0,2,29,7,2).name='iPad USB-C port';slab(body,edge,464,0,0,1,22,1.4,.6);
    for(const y of [-303,303])for(const side of [-1,1])slab(body,black,side*463,y,0,1,5,16,1);
    panel(body,edge,85,85,9,23,-391,282,-12);
    const rear=(radius:number,x:number,y:number,z:number,mat:THREE.Material)=>{const m=part(body,new THREE.CircleGeometry(radius,32),mat,x,y,z);m.rotation.y=Math.PI;return m};
    rear(23,-405,295,-18,black);rear(17,-405,295,-18.5,finish(0x102734,.12,.55));
    rear(6,-407,298,-18.8,finish(0x214d64,.16,.5));rear(15,-405,258,-18,black);
    rear(8,-370,275,-18,finish(0xc7c9c8,.27));rear(3,-370,303,-18,black);rear(2,-371,252,-18,black);
    appleMark(body,98,0,50,-9.5).rotation.y=Math.PI;
    for(const x of [-17,0,17])rear(5,x,-324,-9.5,finish(0xc2b7a1,.3,.7));
    const pencilMat=finish(0xeeeeec,.4);
    const pencil=cylinder(body,pencilMat,0,367,0,7.5,7.5,500,24);pencil.rotation.z=Math.PI/2;
    const tip=cylinder(body,finish(0xcacac7,.45),-258,367,0,2,7.5,17,16);tip.rotation.z=-Math.PI/2;
    part(body,new THREE.SphereGeometry(7.5,16,10),pencilMat,250,367,0);
    return tablet;
}
