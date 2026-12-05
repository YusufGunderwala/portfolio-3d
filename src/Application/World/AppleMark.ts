import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
// Local vector artwork from Wikimedia Commons, File:Apple_logo_black.svg.
// @ts-ignore The raw loader returns the original SVG markup.
import appleSvg from '!!raw-loader!../../../static/images/apple-mark.svg';

const outline = new SVGLoader().parse(appleSvg).paths.flatMap(path => SVGLoader.createShapes(path));
const mark = new THREE.ShapeGeometry(outline,20);
mark.translate(-407,-500,0);
mark.scale(.001,-.001,1);
const inlay = new THREE.MeshStandardMaterial({color:0x08090a,metalness:.6,roughness:.22,
    side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});

export function appleMark(parent: THREE.Object3D, height:number, x:number,y:number,z:number) {
    const badge = new THREE.Mesh(mark,inlay);
    badge.name = 'Apple inlay';
    badge.scale.setScalar(height);
    badge.position.set(x,y,z);
    parent.add(badge);
    return badge;
}
