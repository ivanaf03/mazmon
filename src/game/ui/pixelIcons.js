const PATTERNS = {
  boss: ['.#####.', '#######', '#..#..#', '#######', '.##.##.', '..###..', '..#.#..'],
  guardian: ['#######', '###.###', '#.....#', '###.###', '.##.##.', '..###..', '...#...'],
  exit: ['..###..', '..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
  rest: ['.##.##.', '#######', '#######', '#######', '.#####.', '..###..', '...#...'],
  stone: ['...#...', '..###..', '.#.###.', '#.#####', '.#####.', '..###..', '...#...'],
  ally: ['..###..', '.#####.', '##...##', '#..#..#', '##...##', '.#...#.', '..###..'],
  clock: ['..###..', '.#...#.', '#..#..#', '#..##.#', '#.....#', '.#...#.', '..###..'],
};

const FILLED = '#';

export const PIXEL_ICON_SIZE = 7;

export function drawPixelIcon(graphics, name, { x, y, pixel = 1, color }) {
  graphics.fillStyle(color);
  PATTERNS[name].forEach((row, rowIndex) => {
    [...row].forEach((mark, columnIndex) => {
      if (mark !== FILLED) return;
      graphics.fillRect(x + columnIndex * pixel, y + rowIndex * pixel, pixel, pixel);
    });
  });
}
