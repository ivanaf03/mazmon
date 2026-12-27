export function apply({ rows, offset }, point) {
  return rows.map(
    (row, axis) => row[0] * point[0] + row[1] * point[1] + row[2] * point[2] + offset[axis],
  );
}

export function compose(outer, inner) {
  const rows = outer.rows.map((row) =>
    [0, 1, 2].map(
      (column) =>
        row[0] * inner.rows[0][column] +
        row[1] * inner.rows[1][column] +
        row[2] * inner.rows[2][column],
    ),
  );
  return { rows, offset: apply(outer, inner.offset) };
}

export function chain(...transforms) {
  return transforms.reduce(compose);
}

export function translate(offset) {
  return scale([1, 1, 1], offset);
}

export function scale([x, y, z], offset = [0, 0, 0]) {
  return {
    rows: [
      [x, 0, 0],
      [0, y, 0],
      [0, 0, z],
    ],
    offset,
  };
}

function rotateAxis(axis, angle) {
  const [first, second] = [(axis + 1) % 3, (axis + 2) % 3];
  const { rows, offset } = scale([1, 1, 1]);
  rows[first][first] = Math.cos(angle);
  rows[first][second] = -Math.sin(angle);
  rows[second][first] = Math.sin(angle);
  rows[second][second] = Math.cos(angle);
  return { rows, offset };
}

export function rotate([x, y, z]) {
  return chain(rotateAxis(2, z), rotateAxis(1, y), rotateAxis(0, x));
}

export function around(pivot, transform) {
  return chain(translate(pivot), transform, translate(pivot.map((value) => -value)));
}

export function invertRows([a, b, c]) {
  const cross = (u, v) => [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const columns = [cross(b, c), cross(c, a), cross(a, b)];
  const determinant = a[0] * columns[0][0] + a[1] * columns[0][1] + a[2] * columns[0][2];
  return [0, 1, 2].map((row) => columns.map((column) => column[row] / determinant));
}
