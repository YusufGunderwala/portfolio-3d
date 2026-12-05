type Point = readonly [number, number];

interface Poster {
    title: string;
    image: string;
    sourceSize: Point;
    size: Point;
    corners: readonly [Point, Point, Point, Point];
    credit?: { artist: string; url: string };
    detailFormat?: 'jpg';
}

export const posters = {
    spider: {
        title: 'Spider-Man', image: 'spider', sourceSize: [928, 1227], size: [777, 1105],
        corners: [[64, 65], [841, 65], [64, 1170], [841, 1170]],
    },
    doom: {
        title: 'Doctor Doom', image: 'doom', sourceSize: [1228, 777], size: [1193, 632],
        corners: [[17, 143], [1208, 31], [18, 721], [1211, 711]],
    },
    captain: {
        title: 'Captain America', image: 'rivals', sourceSize: [1336, 912], size: [605, 870],
        corners: [[19, 20], [624, 20], [19, 890], [624, 890]],
    },
    iron: {
        title: 'Iron Man', image: 'rivals', sourceSize: [1336, 912], size: [604, 870],
        corners: [[716, 20], [1320, 20], [716, 890], [1320, 890]],
    },
    tribute: {
        title: 'We Love You 3000', image: 'tribute', sourceSize: [1646, 1920], size: [965, 1625],
        corners: [[333, 143], [1298, 143], [333, 1768], [1298, 1768]],
    },
    thor: {
        title: 'Thor: Ragnarok', image: 'thor', sourceSize: [683, 1024], size: [683, 1024],
        corners: [[0, 0], [683, 0], [0, 1024], [683, 1024]],
        credit: { artist: 'Dániel Taylor', url: 'https://danieltaylor.hu/products/thor-ragnarok-screenprinted-poster' },
        detailFormat: 'jpg',
    },
    miles: {
        title: 'Miles Morales', image: 'miles', sourceSize: [1500, 2250], size: [1500, 2250],
        corners: [[0, 0], [1500, 0], [0, 2250], [1500, 2250]],
        credit: { artist: 'Sanford Greene', url: 'https://mondoshop.com/products/true-life-tales-of-spider-man-9-poster' },
        detailFormat: 'jpg',
    },
} as const satisfies Record<string, Poster>;

export type PosterId = keyof typeof posters;
export const posterOrder: readonly PosterId[] = ['spider', 'miles', 'doom', 'tribute', 'thor', 'captain', 'iron'];
export const isPosterId = (value: string): value is PosterId => Object.prototype.hasOwnProperty.call(posters, value);

// Skip the two photographed divider strips while keeping the three parts flush.
const doomIntervals = [[0, .292], [.304, .627], [.64, 1]] as const;
const doomWidth = doomIntervals.reduce((width, [start, end]) => width + end - start, 0);
export const doomSections = doomIntervals.map(([start, end], index) => ({
    start,
    end,
    left: doomIntervals.slice(0, index).reduce((width, [a, b]) => width + b - a, 0) / doomWidth,
    width: (end - start) / doomWidth,
}));
