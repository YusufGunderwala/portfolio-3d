import * as THREE from 'three';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Preserve named objects and screen anchors, but draw static matching parts together. */
export function batchHardware(root: THREE.Group) {
    root.updateWorldMatrix(true,true);
    const inverse=root.matrixWorld.clone().invert();
    const deviceNames=['16-inch MacBook Pro on stand','Studio Display with aluminium stand','13-inch iPad Pro with Magic Keyboard','Studio headphones on stand'];
    const owner=(node:THREE.Object3D)=>{for(let p:THREE.Object3D|null=node;p;p=p.parent){if(p.userData.roomAction)return p.userData.roomAction;if(deviceNames.includes(p.name))return p.name;}return '';};
    const groups=new Map<string,THREE.Mesh[]>();
    root.traverse(node=>{
        if(!(node instanceof THREE.Mesh) || !node.visible || Array.isArray(node.material))return;
        if(!(node.material instanceof THREE.MeshStandardMaterial))return;
        // The printer's indicator and paper animate independently.
        for(let p:THREE.Object3D|null=node;p;p=p.parent)if(p.name==='Desktop printer'||p.userData.dynamic)return;
        const material=node.material;
        // Compare settings and texture identities without serializing large image payloads.
        const description=Object.keys(material).sort().filter(key=>
            !['id','uuid','name','version','userData','_listeners'].includes(key)).map(key=>{
            const value=(material as any)[key];
            if(value instanceof THREE.Texture)return [key,value.uuid];
            if(value instanceof THREE.Color)return [key,value.toArray()];
            if(value instanceof THREE.Vector2)return [key,value.toArray()];
            if(value===null || ['number','boolean','string','undefined'].includes(typeof value))return [key,value];
            // Unusual material extensions are kept separate rather than merged speculatively.
            return [key,material.uuid];
        });
        const attrs=Object.keys(node.geometry.attributes).sort().map(key=>{
            const a=node.geometry.attributes[key];return [key,a.itemSize,a.normalized];
        });
        const key=JSON.stringify([owner(node),description,attrs,!!node.geometry.index,node.castShadow,node.receiveShadow]);
        if(!groups.has(key))groups.set(key,[]);
        groups.get(key)!.push(node);
    });
    let before=0,after=0;
    for(const nodes of groups.values()){
        before+=nodes.length;after++;
        if(nodes.length<2)continue;
        const geometries=nodes.map(node=>node.geometry.clone().applyMatrix4(
            new THREE.Matrix4().multiplyMatrices(inverse,node.matrixWorld)));
        const merged=mergeBufferGeometries(geometries,false);
        geometries.forEach(g=>g.dispose());
        if(!merged){after+=nodes.length-1;continue;}
        merged.computeBoundingSphere();
        const mesh=new THREE.Mesh(merged,nodes[0].material);
        mesh.name='Static hardware batch';mesh.userData.device=owner(nodes[0]);mesh.castShadow=nodes[0].castShadow;mesh.receiveShadow=nodes[0].receiveShadow;
        nodes.forEach(node=>{node.visible=false});
        root.add(mesh);
    }
    root.userData.batching={before,after};
    return root.userData.batching as {before:number;after:number};
}
