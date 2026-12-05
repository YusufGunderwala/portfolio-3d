import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const floorY = -2984;
export const surfaceY = -445;

export function finish(hex: number, roughness = .55, metalness = 0) {
    return new THREE.MeshStandardMaterial({color: new THREE.Color(hex).convertSRGBToLinear(), roughness, metalness});
}

export function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material,
                     x: number, y: number, z: number) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x,y,z);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
}

export function slab(parent: THREE.Object3D, material: THREE.Material, x: number, y: number, z: number,
                     width: number, height: number, depth: number, radius: number) {
    return part(parent, new RoundedBoxGeometry(width,height,depth,2,radius), material, x,y,z);
}

export function cylinder(parent: THREE.Object3D, material: THREE.Material, x: number,y: number,z: number,
                         top: number, bottom: number, height: number, segments = 40) {
    return part(parent,new THREE.CylinderGeometry(top,bottom,height,segments),material,x,y,z);
}

export function tube(parent: THREE.Object3D, material: THREE.Material, points: THREE.Vector3[], radius: number) {
    return part(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,radius,8,false),material,0,0,0);
}

export function canvasMap(width: number,height: number, paint: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    paint(canvas.getContext('2d')!);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 4;
    return texture;
}
