/**
 * SkillFloor HQ: the small pixel icons on the top bar, drawn as square cells so
 * they stay sharp and look the same in light and dark. Colour comes from `color`.
 */
const GRIDS = {
  folder: ['........', 'XXX.....', 'XXXXXXXX', 'X......X', 'X......X', 'X......X', 'XXXXXXXX', '........'],
  plus: ['........', '...XX...', '...XX...', '.XXXXXX.', '.XXXXXX.', '...XX...', '...XX...', '........'],
  coin: ['..XXXX..', '.X....X.', 'X..XX..X', 'X.X....X', 'X.X....X', 'X..XX..X', '.X....X.', '..XXXX..'],
  gear: ['....XXXX....', '.XX.XXXX.XX.', '.XXXXXXXXXX.', '..XXXXXXXX..', 'XXXXX..XXXXX', 'XXXX....XXXX',
    'XXXX....XXXX', 'XXXXX..XXXXX', '..XXXXXXXX..', '.XXXXXXXXXX.', '.XX.XXXX.XX.', '....XXXX....'],
  moon: ['..XXX...', '.XX.....', 'XX......', 'XX......', 'XX......', 'XX....X.', '.XXXXXX.', '..XXXX..'],
  sun: ['X..X..X.', '.X.X.X..', '..XXX...', 'XXXXXXX.', '..XXX...', '.X.X.X..', 'X..X..X.', '........'],
  expand: ['XXX..XXX', 'X......X', 'X......X', '........', '........', 'X......X', 'X......X', 'XXX..XXX'],
  collapse: ['..X..X..', '..X..X..', 'XXX..XXX', '........', '........', 'XXX..XXX', '..X..X..', '..X..X..']
} as const;

export type PixelIconName = keyof typeof GRIDS;

export function PixelIcon({ name, color = 'currentColor', size = 16 }: { name: PixelIconName; color?: string; size?: number }) {
  const rows = GRIDS[name];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${rows.length} ${rows.length}`} fill={color} shapeRendering="crispEdges" aria-hidden focusable="false" style={{ flexShrink: 0 }}>
      {rows.flatMap((row, y) => [...row].map((c, x) => (c === 'X' ? <rect key={`${x}.${y}`} x={x} y={y} width={1} height={1} /> : null)))}
    </svg>
  );
}
