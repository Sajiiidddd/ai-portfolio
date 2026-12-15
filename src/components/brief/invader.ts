/** The drawers of the hospital wall are the pixels the invaders are made of, so both sets share one grid. */
export const CELL = { w: 0.62, h: 0.4 }, GRID = { x: 27, y: 15 };
const BUGS = [
  ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...'],
  ['...#####...', '.#########.', '###..#..###', '###########', '..##.#.##..', '.##.....##.', '..##...##..', '...........'],
];
export const bug = (kind: number) => BUGS[kind].flatMap((r, y) => [...r].flatMap((c, x): [number, number][] => (c === '#' ? [[x - 5, 3.5 - y]] : [])));
/** Where the two on the wall stand: [kind, column, row] of their middle, counted from the centre of the wall. */
export const WALL: [number, number, number][] = [[0, -6, 0.5], [1, 6, 0.5]];
