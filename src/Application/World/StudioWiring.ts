import * as THREE from 'three';
import { display } from './StudioDisplay';
import { finish, floorY, part, slab, surfaceY } from './Furniture';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function studioWiring(desk: THREE.Group) {
    const wires = new THREE.Group();
    wires.name = 'Workstation cabling';
    desk.add(wires);
    const rubber = finish(0x29292a, .74);
    const graphite = finish(0x4b4b50, .62);
    const braid = finish(0xc6c4b9, .88);
    const metal = finish(0xa2a4a6, .37, .65);
    const shell = finish(0xebe6d9, .43);
    const back = v(0, 0, -1);
    const up = v(0, 1, 0);
    const top = surfaceY + 12;
    const panelBack = display.z - 33 * 3.21 - 7;
    const mac = desk.getObjectByName('16-inch MacBook Pro on stand')!;
    const printer = desk.getObjectByName('Desktop printer')!;
    mac.updateWorldMatrix(true, false);
    printer.updateWorldMatrix(true, false);

    // Each plug starts at the actual port and returns the end of its strain relief.
    function plug(origin: THREE.Vector3, direction: THREE.Vector3, width: number,
                  height: number, length: number, material: THREE.Material) {
        const group = new THREE.Group();
        group.position.copy(origin);
        group.quaternion.setFromUnitVectors(v(0, 0, 1), direction);
        wires.add(group);
        slab(group, metal, 0, 0, 4, width * .72, height * .65, 12, 3);
        slab(group, material, 0, 0, length / 2 + 7, width, height, length, 6);
        slab(group, material, 0, 0, length + 16, width * .53, height * .72, 24, 5);
        return origin.clone().addScaledVector(direction, length + 26);
    }

    // Round each bend locally. Flat runs stay against the desk or inside the tray.
    function cable(name: string, material: THREE.Material, radius: number, points: THREE.Vector3[]) {
        const curve = new THREE.CurvePath<THREE.Vector3>();
        let last = points[0];
        for (let i = 1; i < points.length - 1; i++) {
            const p = points[i];
            const amount = Math.min(100, p.distanceTo(points[i - 1]) * .36, p.distanceTo(points[i + 1]) * .36);
            const a = p.clone().addScaledVector(points[i - 1].clone().sub(p).normalize(), amount);
            const b = p.clone().addScaledVector(points[i + 1].clone().sub(p).normalize(), amount);
            curve.add(new THREE.LineCurve3(last, a));
            curve.add(new THREE.QuadraticBezierCurve3(a, p, b));
            last = b;
        }
        curve.add(new THREE.LineCurve3(last, points[points.length - 1]));
        const segments = Math.ceil(curve.getLength() / 22);
        part(wires, new THREE.TubeGeometry(curve, segments, radius, 8, false), material, 0, 0, 0).name = name;
    }
    function monitorPort(x: number, y: number, power = false) {
        slab(wires, rubber, x, y, panelBack - 1, power ? 83 : 43, power ? 62 : 23, 4, 2);
        return plug(v(x, y, panelBack), back, power ? 68 : 38, power ? 51 : 20, power ? 82 : 61, rubber);
    }

    // A slotted tray below the rear lip supports the long parallel runs.
    slab(wires, graphite, -50, -810, -1090, 5660, 17, 233, 7);
    for (const x of [-2730, -1270, 440, 2170, 2650]) {
        slab(wires, graphite, x, -679, -999, 34, 255, 20, 6);
        slab(wires, graphite, x, -779, -1197, 38, 53, 15, 5);
    }
    // Horizontal power strip sits on the tray, with sockets facing upwards.
    slab(wires, rubber, -1970, -750, -1100, 1150, 100, 184, 22);
    const outlet = (x: number) => v(x, -696, -1100);
    const brick = outlet(-2350);
    slab(wires, shell, brick.x, brick.y + 70, brick.z, 226, 140, 119, 22);
    const charger = plug(v(brick.x - 113, brick.y + 76, brick.z), v(-1, 0, 0), 37, 22, 53, shell);
    const left = v(-1, 0, 0).transformDirection(mac.matrixWorld);
    const laptopCharge = plug(mac.localToWorld(v(-570, 418, -310)), left, 69, 16, 26, metal);
    cable('Braided MacBook charging lead', braid, 9, [laptopCharge,
        laptopCharge.clone().addScaledVector(left, 115), v(-2830, -230, -175), v(-2860, top, -440),
        v(-2940, top, -850), v(-2780, top, -1180), v(-2770, top, -1295),
        v(-2680, -630, -1380), v(-2630, -688, -1210), v(-2580, charger.y, charger.z), charger]);

    const right=v(1,0,0).transformDirection(mac.matrixWorld);
    const laptopVideo = plug(mac.localToWorld(v(570, 418, -310)), right, 59, 22, 62, graphite);
    slab(wires,rubber,-591,449,panelBack-1,70,29,4,3);
    const video = plug(v(-591,449,panelBack),back,59,24,68,graphite);
    cable('HDMI extended display connection', graphite, 10, [laptopVideo,
        laptopVideo.clone().addScaledVector(right, 150), v(-1150, top+90, -300), v(-1000, top, -500),
        v(-1050, top, -663),
        v(-759, -361, -631), v(-611, 78, -358), v(video.x, video.y, -164), video]);

    const displayPower = monitorPort(0, 452, true);
    // Leave clearance behind the stand assembly for the central power inlet.
    const ac = plug(outlet(-2020), up, 98, 76, 90, rubber);
    cable('Studio Display AC cord', rubber, 13, [displayPower, v(0, 452, -144),
        v(145, 341, -452), v(242, -182, -567), v(260, top, -803),
        v(170, top, -1190), v(130, top, -1300), v(110, -678, -1430),
        v(-40, -785, -1150), v(-1480, -785, -1147), v(-1740, -705, -1150),
        v(-1910, -578, -1080), v(ac.x, -570, ac.z), ac]);

    const printerData = plug(printer.localToWorld(v(-400, 285, -481)), back, 44, 43, 65, graphite);
    const hub = monitorPort(-484, 449);
    cable('Printer USB data cable to display hub', graphite, 8, [printerData,
        v(printerData.x, printerData.y, -884), v(3495, -809, -1014), v(3140, -816, -1100),
        v(2600, -790, -1113), v(950, -790, -1113), v(470, -754, -1200),
        v(360, -660, -1350), v(343, top, -1340), v(328, top, -1205),
        v(-248, top, -850), v(-434, -349, -623), v(-483, 145, -340),
        v(hub.x, hub.y, -156), hub]);
    const printerPower = plug(printer.localToWorld(v(395, 173, -481)), back, 59, 41, 72, rubber);
    const printerAC = plug(outlet(-1730), up, 91, 71, 81, rubber);
    cable('Printer AC cord', rubber, 11, [printerPower, v(4420, -803, -960),
        v(4140, -931, -1130), v(3500, -1040, -1170), v(2850, -823, -1140),
        v(2610, -783, -1162), v(-1270, -783, -1162),
        v(-1520, -687, -1140), v(-1640, -578, -1100), v(printerAC.x, -570, printerAC.z), printerAC]);

    const lampAC = plug(outlet(-1495), up, 76, 66, 75, graphite);
    cable('Floor lamp power cord', graphite, 8, [v(-3990, floorY + 43, -195),
        v(-4030, floorY + 10, -410), v(-3810, floorY + 10, -1140), v(-3270, floorY + 10, -1250),
        v(-3135, floorY + 130, -1150), v(-3130, -1500, -1100), v(-2900, -805, -1130),
        v(-2700, -781, -1070), v(-1840, -785, -1055), v(-1580, -578, -1090),
        v(lampAC.x, -570, lampAC.z), lampAC]);
    const floorBox = v(-3430, floorY + 25, -1780);
    slab(wires, metal, floorBox.x, floorBox.y, floorBox.z, 270, 40, 214, 14);
    const mains = plug(v(floorBox.x,floorBox.y + 21,floorBox.z), up, 88, 77, 71, rubber);
    cable('Power strip mains lead', rubber, 13, [v(-2540, -747, -1100),
        v(-2870, -745, -1120), v(-3150, -885, -1130), v(-3160, -1700, -1115),
        v(-3175, floorY + 136, -1150), v(-3230, floorY + 15, -1340),
        v(-3280, floorY + 15, -1670), v(-3330, mains.y + 30, -1780),
        v(mains.x, mains.y + 35, mains.z), mains]);
}
