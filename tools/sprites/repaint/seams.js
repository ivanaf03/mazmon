import { PNG } from 'pngjs';

function sourceLines(size, { repeated = [], removed = [] }) {
  return Array.from({ length: size }, (unused, line) => line)
    .filter((line) => !removed.includes(line))
    .flatMap((line) => (repeated.includes(line) ? [line, line] : [line]));
}

function copyLines(frame, { columns, rows, left, top }) {
  const resized = new PNG({ width: frame.width, height: frame.height });
  rows.forEach((row, y) =>
    columns.forEach((column, x) => {
      const [targetX, targetY] = [x + left, y + top];
      if (targetX < 0 || targetX >= frame.width || targetY < 0 || targetY >= frame.height) return;
      PNG.bitblt(frame, resized, column, row, 1, 1, targetX, targetY);
    }),
  );
  return resized;
}

export function resizeBySeams(frame, seams, { marks, side, feet }) {
  const { center } = marks;
  const toColumns = (columns = []) => columns.map((column) => center.x + column * side);
  const columns = sourceLines(frame.width, {
    repeated: toColumns(seams.columns),
    removed: toColumns(seams.removedColumns),
  });
  const rows = sourceLines(frame.height, {
    removed: seams.removedRows.map((row) => center.y + row).filter((row) => row !== feet),
  });
  const left = Math.floor((frame.width - columns.length) / 2);
  const top = feet - rows.indexOf(feet);
  const moved = ({ x, y }) => {
    const row = rows.findIndex((source) => source >= y);
    const column = columns.findIndex((source) => source >= x);
    return { x: column + left, y: row + top };
  };
  return {
    frame: copyLines(frame, { columns, rows, left, top }),
    marks: { head: moved(marks.head), center: moved(center) },
  };
}
