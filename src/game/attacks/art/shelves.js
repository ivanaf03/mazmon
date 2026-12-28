export function packShelves(cells, sheetWidth) {
  const cursor = { x: 0, y: 0, shelfHeight: 0 };
  const placed = cells.map((cell) => {
    if (cursor.x + cell.width > sheetWidth) {
      cursor.x = 0;
      cursor.y += cursor.shelfHeight;
      cursor.shelfHeight = 0;
    }
    const spot = { ...cell, x: cursor.x, y: cursor.y };
    cursor.x += cell.width;
    cursor.shelfHeight = Math.max(cursor.shelfHeight, cell.height);
    return spot;
  });
  return { cells: placed, width: sheetWidth, height: cursor.y + cursor.shelfHeight };
}
