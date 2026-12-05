import * as THREE from 'three';
import {finish,floorY,part,slab} from './Furniture';
import { doomSections, posters, PosterId } from './PosterArt';

export const studioWallFront=-3460;
export const roomOrbitLimit=Math.PI*.44;
// Keep the wall and its frames in shot while clipping furniture in front of them.
export const posterViewFront = studioWallFront + 205;

/** Solid architecture with framed artwork; no animated textures or extra lights. */
export function studioWall(textures: Record<string, THREE.Texture | undefined> = {}){
    const root=new THREE.Group();root.name='Studio architectural wall';
    const plaster=finish(0xbab6a8,1),sage=finish(0x788579,.96),walnut=finish(0x68503c,.85),edge=finish(0x343e36,.7),cream=finish(0xe7dfca,.95);
    const box=(material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number)=>{const mesh=part(root,new THREE.BoxGeometry(w,h,d).toNonIndexed(),material,x,y,z);mesh.castShadow=false;return mesh;};
    // Closed geometry has a front, back and edges; it cannot vanish through backface culling.
    const wall=box(plaster,0,floorY+30000,studioWallFront-100,100000,60000,200);wall.name='Solid studio wall';
    box(sage,0,floorY+1950,studioWallFront+10,100000,3900,20).name='Sage lower wall';
    box(edge,0,floorY+3900,studioWallFront+26,100000,28,52);
    box(walnut,0,floorY+75,studioWallFront+40,100000,150,80);
    // Recessed joinery and an intentionally asymmetric walnut acoustic panel.
    box(edge,-5010,1050,studioWallFront+28,2460,8070,48);
    for(let i=0;i<24;i++)box(walnut,-6160+i*100,1050,studioWallFront+75,64,8070,70);
    for(const x of [-3300,0,3300,6600])box(edge,x,floorY+1950,studioWallFront+22,12,3740,12);
    const paper = (map?: THREE.Texture) => new THREE.MeshStandardMaterial({
        map, color: map ? 0xffffff : 0x5c6258, roughness: 1, envMapIntensity: 0,
        emissive: map ? 0xffffff : 0, emissiveMap: map, emissiveIntensity: .22,
    });
    const doomPaper = paper(textures.doom);
    const rivalsPaper = paper(textures.rivals);
    const spiderPaper = paper(textures.spider);
    const tributePaper = paper(textures.tribute);
    type Corner = readonly [number, number];
    // Sample only the print from each supplied reference. The wall supplies its own frames.
    const art = (id: PosterId, name: string, x: number, y: number, width: number, height: number,
        material: THREE.MeshStandardMaterial, image: Corner,
        corners: readonly [Corner, Corner, Corner, Corner]) => {
        const group = new THREE.Group();
        group.name = name;
        group.userData.roomAction = 'poster-' + id;
        group.position.set(x, y, studioWallFront + 110);
        root.add(group);
        slab(group, edge, 0, 0, 0, width, height, 58, 6).castShadow = false;
        const [topLeft, topRight, bottomLeft, bottomRight] = corners;
        const printWidth = width - 68;
        const sections = id === 'doom' ? doomSections : [{ start: 0, end: 1, left: 0, width: 1 }];
        for (const section of sections) {
            const geometry = new THREE.PlaneGeometry(printWidth * section.width, height - 68, 8, 8);
            const uv = geometry.attributes.uv;
            for (let i = 0; i < uv.count; i++) {
                const u = THREE.MathUtils.lerp(section.start, section.end, uv.getX(i));
                const v = 1 - uv.getY(i);
                const coord = (axis: 0 | 1) => THREE.MathUtils.lerp(
                    THREE.MathUtils.lerp(topLeft[axis], topRight[axis], u),
                    THREE.MathUtils.lerp(bottomLeft[axis], bottomRight[axis], u), v,
                ) / image[axis];
                uv.setXY(i, coord(0), 1 - coord(1));
            }
            const center = printWidth * (section.left + section.width / 2 - .5);
            part(group, geometry, material, center, 0, 31).castShadow = false;
        }
    };
    const { doom, spider, captain, iron, tribute, thor, miles } = posters;
    art('spider', 'Spider-Man · Responsibility', -3000, 4560, 1200, 1680, spiderPaper, spider.sourceSize, spider.corners);
    art('miles', 'Miles Morales print', -3000, 2615, 1110, 1630, paper(textures.miles), miles.sourceSize, miles.corners);
    art('doom', 'Doctor Doom panoramic print', -680, 4550, 3150, 1700, doomPaper, doom.sourceSize, doom.corners);
    art('tribute', 'We Love You 3000 tribute', -680, 2600, 1000, 1600, tributePaper, tribute.sourceSize, tribute.corners);
    art('thor', 'Thor: Ragnarok print', 2260, 4375, 1390, 2050, paper(textures.thor), thor.sourceSize, thor.corners);
    art('captain', 'Captain America · Steve Rogers', 1650, 2525, 1030, 1450, rivalsPaper, captain.sourceSize, captain.corners);
    art('iron', 'Iron Man · Tony Stark', 2870, 2525, 1030, 1450, rivalsPaper, iron.sourceSize, iron.corners);
    const shelf=new THREE.Group();shelf.name='Floating display ledge';shelf.position.set(4800,2070,studioWallFront+290);root.add(shelf);
    slab(shelf,walnut,0,0,0,2460,90,540,10);
    // Small books and a sculptural loop keep the ledge distinct from another UI screen.
    for(let i=0;i<4;i++){
        const book=new THREE.Group();book.position.set(-830+i*125,320,0);book.rotation.z=i===3?-.12:0;shelf.add(book);
        slab(book,i%2?sage:cream,0,0,0,100,550+i*35,320,4);
        slab(book,edge,0,-180,164,58,8,3,1);
    }
    const ring=part(shelf,new THREE.TorusGeometry(230,45,8,32),cream,565,320,0);ring.castShadow=false;
    slab(shelf,edge,565,75,0,380,55,260,9).castShadow=false;
    root.traverse(n=>{if(n instanceof THREE.Mesh)n.castShadow=false;});
    return root;
}
