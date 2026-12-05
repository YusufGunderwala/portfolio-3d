import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { appleMark } from './AppleMark';
import { keyBounds, mouseSections } from './AppleProfiles';
import { finish, part, slab, surfaceY } from './Furniture';

function magicKeyboard() {
    const board = new THREE.Group();
    board.name = 'Magic Keyboard with Touch ID and Numeric Keypad';
    board.position.set(-150,surfaceY+22,1180);
    board.rotation.x = .043;
    const width=1344, depth=369;
    const aluminum=finish(0xa9acaf,.29,.79);
    slab(board,aluminum,0,0,0,width,22,depth,10);
    const keys = keyBounds.map(([x,y,w,h]) => {
        const cx = (x+w/2)/1913*width-width/2;
        const cz = (y+h/2)/525*depth-depth/2;
        const geo = new RoundedBoxGeometry(w/1913*width,8,h/525*depth,2,3.5);
        geo.translate(cx,13,cz);
        const pos=geo.getAttribute('position'), uv=geo.getAttribute('uv');
        for(let i=0;i<pos.count;i++) {
            uv.setXY(i,pos.getX(i)/width+.5,.5-pos.getZ(i)/depth);
        }
        return geo;
    });
    const legends = new THREE.TextureLoader().load('images/magic-key-legends.webp');
    legends.encoding = THREE.sRGBEncoding;
    legends.anisotropy = 8;
    part(board,mergeBufferGeometries(keys),new THREE.MeshStandardMaterial({map:legends,roughness:.56,envMapIntensity:.25}),0,0,0);
    slab(board,finish(0x17191b),0,1,-depth/2,24,6,2,2);
    const mark=appleMark(board,78,0,-11.5,0);
    mark.rotation.x=Math.PI/2;
    return board;
}

function magicMouse() {
    const mouse=new THREE.Group();
    mouse.name='Magic Mouse, black Multi-Touch surface';
    mouse.position.set(865,surfaceY,1200);
    // Each transverse ring follows the product's overhead width and side elevation.
    const width=183, length=364, height=76;
    const n=32;
    const pts:number[]=[], topIndices:number[]=[], lowerIndices:number[]=[];
    const sections=[[.002,.26],...mouseSections,[.002,.22]];
    sections.forEach(([span,crown],row)=>{
        const t=row/(sections.length-1);
        const shoulder=11+9*Math.sin(t*Math.PI);
        for(let j=0;j<n;j++){
            const angle=2*Math.PI*j/n;
            const u=Math.cos(angle);
            const upper=j<=n/2;
            const x=width*.5*span*u*(upper?1:.96);
            const y=upper ? shoulder+(height*crown-shoulder)*Math.pow(Math.max(0,Math.sin(angle)),.72)
                          : shoulder+(shoulder-3)*Math.sin(angle);
            pts.push(x,y,(t-.5)*length);
            if(row){
                const k=row*n+j, next=row*n+(j+1)%n;
                (j<n/2?topIndices:lowerIndices).push(k-n,next-n,k,next-n,next,k);
            }
        }
    });
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    geometry.setIndex([...topIndices,...lowerIndices]);
    geometry.addGroup(0,topIndices.length,0);
    geometry.addGroup(topIndices.length,lowerIndices.length,1);
    geometry.computeVertexNormals();
    const glass=new THREE.MeshPhysicalMaterial({color:new THREE.Color(0x232426).convertSRGBToLinear(),
        roughness:.22,clearcoat:.85,clearcoatRoughness:.12,envMapIntensity:.41,side:THREE.DoubleSide});
    const lower=finish(0xa2a3a4,.3,.78);
    lower.side=THREE.DoubleSide;
    const housing=new THREE.Mesh(geometry,[glass,lower]);
    housing.castShadow=housing.receiveShadow=true;
    mouse.add(housing);
    const sectionIndex=39;
    const crown=mouseSections[sectionIndex][1]*height;
    const slope=(mouseSections[sectionIndex+1][1]-mouseSections[sectionIndex-1][1])*height/(2*length/(sections.length-1));
    const logo=appleMark(mouse,32,0,crown+1.6,((sectionIndex+1)/(sections.length-1)-.5)*length);
    logo.rotation.x=-Math.PI/2-Math.atan(slope);
    return mouse;
}

export function peripherals(){
    const group=new THREE.Group();
    group.add(magicKeyboard(),magicMouse());
    group.position.y=5; // Rest on the stitched desk mat.
    return group;
}
