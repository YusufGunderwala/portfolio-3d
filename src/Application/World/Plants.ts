import * as THREE from 'three';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cylinder, finish, floorY, part, surfaceY } from './Furniture';

// One shared, baked vein texture: no extra leaf meshes or per-frame texture work.
let leafTexture:THREE.CanvasTexture;
function veins(){
    if(leafTexture)return leafTexture;
    const canvas=document.createElement('canvas');canvas.width=256;canvas.height=512;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#d9e1cf';ctx.fillRect(0,0,256,512);
    for(let i=0;i<28;i++){
        const y=12+i*18;
        for(const side of [-1,1]){
            ctx.strokeStyle='rgba(87,115,69,.20)';ctx.lineWidth=1;
            ctx.beginPath();ctx.moveTo(128,y);ctx.quadraticCurveTo(128+side*58,y+20,128+side*128,y+57);ctx.stroke();
            ctx.strokeStyle='rgba(255,255,219,.28)';ctx.beginPath();ctx.moveTo(128,y+2);ctx.quadraticCurveTo(128+side*58,y+22,128+side*128,y+59);ctx.stroke();
        }
    }
    ctx.strokeStyle='#eef0ca';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(128,0);ctx.lineTo(128,512);ctx.stroke();
    leafTexture=new THREE.CanvasTexture(canvas);leafTexture.encoding=THREE.sRGBEncoding;
    return leafTexture;
}

function plant(height: number, spread: number, broad: boolean, potColor: number) {
    const group = new THREE.Group();
    const potHeight = height * .22;
    const rim = Math.min(spread * .41, potHeight * .61);
    const ceramic = finish(potColor,.86);
    cylinder(group,ceramic,0,potHeight/2,0,rim,rim*.77,potHeight);
    cylinder(group,ceramic,0,potHeight,0,rim*1.025,rim*1.025,potHeight*.055);
    cylinder(group,finish(0x332a20),0,potHeight*1.034,0,rim*.94,rim*.94,potHeight*.012);
    const stems: THREE.BufferGeometry[] = [];
    const leaves: THREE.BufferGeometry[] = [];
    const count = broad ? 13 : 21;
    const center = new THREE.Vector3(0,potHeight,0);
    for (let i = 0; i < count; i++) {
        const angle = i*2.39996;
        const tier = i/(count-1);
        const outward = new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
        const across = new THREE.Vector3(-outward.z,0,outward.x);
        const reach = spread*(1.08-.50*tier);
        const base = outward.clone().multiplyScalar(reach*(broad?.42:.22));
        base.y = height*(.33+.47*tier);
        const midStem = base.clone().multiplyScalar(.30);
        midStem.y = (potHeight + base.y)*.53;
        stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([center, midStem, base]),8,
            height*(broad?.0042:.0038),5,false).toNonIndexed());
        const vertices: number[] = [], colors: number[] = [],uv:number[]=[];
        const indices: number[] = [];
        const green = new THREE.Color().setHSL((broad?.245:.291)+.019*Math.sin(i),.37+.08*Math.sin(i*4),
            .27+.06*Math.sin(i*9)).convertSRGBToLinear();
        const ribs=[-1,-.82,-.55,-.26,-.035,0,.035,.26,.55,.82,1];
        for (let row=0;row<=14;row++) {
            const t=row/14;
            const profile=Math.pow(Math.sin(Math.PI*t), broad?.65:.84);
            for (const u of ribs) {
                const v=base.clone().addScaledVector(outward,reach*t);
                const split=broad && Math.abs(u)>.8 && (row+i*3)%9===0 ? .77 : 1;
                v.addScaledVector(across,profile*u*reach*(broad?.31:.39)*split*(1+.035*Math.sin(t*21+i))+reach*.15*Math.sin(i+1)*t*t);
                v.y+=height*((broad?.15:.075)*Math.sin(t*Math.PI*.91)+t*(tier*.19-.04+.06*Math.cos(i)))
                    -Math.abs(u)*profile*reach*.11+u*t*reach*.20*Math.sin(i*4.1);
                v.y+=Math.pow(Math.abs(u),2)*profile*reach*.025*Math.sin(t*19+i);
                vertices.push(v.x,v.y,v.z);uv.push((u+1)/2,t);
                const shade=green.clone().multiplyScalar(u===0?1.22:1+.12*Math.cos(row*2.5+Math.abs(u)*7+i)-.12*Math.abs(u));
                colors.push(shade.r,shade.g,shade.b);
            }
            if(row) for(let c=0;c<ribs.length-1;c++) {
                const j=row*ribs.length+c, k=j-ribs.length;
                indices.push(k,j,k+1,k+1,j,j+1);
            }
        }
        const leaf=new THREE.BufferGeometry();
        leaf.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
        leaf.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
        leaf.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
        leaf.setIndex(indices);
        leaf.computeVertexNormals();
        leaves.push(leaf);
    }
    const foliage=new THREE.Group();foliage.name='Living foliage';foliage.position.y=potHeight;foliage.userData.dynamic=true;group.add(foliage);
    part(foliage,mergeBufferGeometries(stems),finish(0x486044),0,-potHeight,0);
    part(foliage,mergeBufferGeometries(leaves),new THREE.MeshStandardMaterial({
        map:veins(),vertexColors:true,side:THREE.DoubleSide,roughness:.48,envMapIntensity:.22
    }),0,-potHeight,0);
    return group;
}

export function studioPlants() {
    const plants=new THREE.Group();
    const rubber=plant(3830,1050,false,0x9a725d);
    rubber.name='Rubber plant';
    rubber.position.set(-4760,floorY,-1680);
    const bird=plant(5020,1310,true,0xab9b84);
    bird.name='Bird of paradise';
    bird.position.set(5310,floorY,-1950);
    const peperomia=plant(470,170,false,0xb9b098);
    peperomia.name='Desktop peperomia';
    peperomia.position.set(1430,surfaceY,-640);
    plants.add(rubber,bird,peperomia);
    return plants;
}
