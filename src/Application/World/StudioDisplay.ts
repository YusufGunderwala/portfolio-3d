import { appleMark } from './AppleMark';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

// Convert the 27-inch panel to room units. The CSS desktop uses one unit per pixel.
export const display = { width: 1920, height: 1080, y: 840, z: 140 };
const units = 3.21;
const deskY = -445;

export function studioDisplay(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'Studio Display with aluminium stand';
    const graphite = new THREE.MeshStandardMaterial({ color: 0xbcc0c4, roughness: .32, metalness: .72, envMapIntensity: .72 });
    const edge = new THREE.MeshStandardMaterial({ color: 0xd4d6d8, roughness: .24, metalness: .8, envMapIntensity: .68 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0x020304, roughness: .2, clearcoat: .7, envMapIntensity: .15 });
    function piece(name: string, w: number, h: number, d: number, radius: number,
                   x: number, y: number, z: number, material: THREE.Material) {
        const part = new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,radius), material);
        part.name = name;
        part.position.set(x,y,z);
        group.add(part);
        return part;
    }

    const width = 623 * units, height = 362 * units, depth = 33 * units;
    piece('Aluminium enclosure',width,height,depth,16,0,display.y,display.z-depth/2-7,graphite);
    piece('Edge-to-edge cover glass',width-7,height-7,7,3,0,display.y,display.z-5,glass);
    const camera=new THREE.Mesh(new THREE.CircleGeometry(5,20),new THREE.MeshBasicMaterial({color:0x101a24}));
    camera.name='Inset camera lens';camera.position.set(0,display.y+height/2-23,display.z-.6);group.add(camera);
    const baseDepth = 214 * units;
    piece('Stand foot',585,23,baseDepth,10,0,deskY+11.5,-27,graphite);
    piece('Stand column',349,810,61,16,0,deskY+422,-286,graphite);
    piece('Height adjustment slide',291,585,46,12,0,deskY+930,-271,edge);
    piece('Tilt hinge support',296,135,294,25,0,display.y,-121,graphite);
    const hinge = new THREE.Mesh(new THREE.CylinderGeometry(55,55,309,40),edge);
    hinge.rotation.z = Math.PI/2;
    hinge.position.set(0,display.y,display.z-depth-40);
    group.add(hinge);
    for(let i=0;i<4;i++)piece('Rear USB-C port '+(i+1),8,24,3,3,-710+i*38,display.y-height/2+91,display.z-depth-9,glass);
    appleMark(group,239,0,display.y+283,display.z-depth-9).rotation.y=Math.PI;
    return group;
}
