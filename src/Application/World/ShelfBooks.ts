import * as THREE from 'three';
import { batchHardware } from './BatchHardware';
import { canvasMap, finish, part, slab } from './Furniture';

const books = [
    { title: 'WAYS OF SEEING', author: 'JOHN BERGER', cover: '#873932', ink: '#fff0d6', width: 112, height: 495, depth: 315 },
    { title: 'THE CREATIVE ACT', author: 'RICK RUBIN', cover: '#d2b991', ink: '#2e2924', width: 161, height: 600, depth: 374 },
    { title: 'IN THE BLINK OF AN EYE', author: 'WALTER MURCH', cover: '#2d5554', ink: '#ebf1df', width: 115, height: 520, depth: 332 },
    { title: 'THE DESIGN OF EVERYDAY THINGS', author: 'DON NORMAN', cover: '#575174', ink: '#ffefd5', width: 151, height: 580, depth: 357 },
];

export function addShelfBooks(shelf: THREE.Group) {
    const row = new THREE.Group();
    row.name = 'Design and filmmaking bookshelf';
    shelf.add(row);
    const column = 128;
    const height = 512;
    const atlas = canvasMap(column * books.length, height, ctx => {
        for (const [index, book] of books.entries()) {
            const x = column * index;
            ctx.fillStyle = book.cover;
            ctx.fillRect(x, 0, column, height);
            ctx.fillStyle = '#ffffff14';
            ctx.fillRect(x + 5, 0, 8, height);
            ctx.fillStyle = '#0000002a';
            ctx.fillRect(x + column - 11, 0, 6, height);
            ctx.fillStyle = book.ink;
            for (const y of [27, 40, height - 40, height - 27]) ctx.fillRect(x + 19, y, column - 38, 2);
            ctx.save();
            ctx.translate(x + column / 2, height / 2);
            ctx.rotate(Math.PI / 2);
            ctx.textAlign = 'center';
            ctx.font = 'bold 26px Georgia, serif';
            ctx.fillText(book.title, 0, -8, height - 112);
            ctx.font = '600 15px system-ui, sans-serif';
            ctx.fillText(book.author, 0, 25);
            ctx.restore();
        }
    });
    const print = new THREE.MeshStandardMaterial({ map: atlas, roughness: .92, emissive: 0xffffff, emissiveMap: atlas, emissiveIntensity: .16 });
    const pageGrain = canvasMap(128, 128, ctx => {
        ctx.fillStyle = '#e8d8ba';
        ctx.fillRect(0, 0, 128, 128);
        for (let x = 1; x < 128; x += 2) {
            ctx.fillStyle = x % 5 === 0 ? '#ab95724a' : '#fff3d29c';
            ctx.fillRect(x, 0, 1, 128);
        }
    });
    const paper = new THREE.MeshStandardMaterial({ map: pageGrain, roughness: 1 });
    let left = -915;
    for (const [index, book] of books.entries()) {
        const { width, height, depth } = book;
        const volume = new THREE.Group();
        volume.name = book.title;
        const leans = index === books.length - 1;
        volume.position.set(left + (leans ? 50 : 0), 45, index % 2 ? 9 : 28);
        volume.rotation.z = leans ? .10 : 0;
        row.add(volume);
        const cloth = finish(Number.parseInt(book.cover.slice(1), 16), .92);
        const board = 9;
        for (const x of [board / 2, width - board / 2]) {
            slab(volume, cloth, x, height / 2, 0, board, height, depth, 3);
        }
        part(volume, new THREE.BoxGeometry(width - board * 2, height - 18, depth - 23), paper,
            width / 2, height / 2, 3);
        slab(volume, cloth, width / 2, height / 2, depth / 2 - 4, width, height, 14, 4);
        const label = new THREE.PlaneGeometry(width - 5, height - 6);
        const uv = label.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, (index + .02 + uv.getX(i) * .96) / books.length);
        part(volume, label, print, width / 2, height / 2, depth / 2 + 3.4);
        left += width + 17;
    }
    batchHardware(row);
}
