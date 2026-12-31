const VIEW_OFFSET = { x: 80, y: 45 };

export const HALL = { width: 640, height: 360, floorY: 223 };

export const ARCH = {
  x: VIEW_OFFSET.x + 352,
  halfWidth: 42,
  springY: VIEW_OFFSET.y + 108,
  baseY: HALL.floorY,
  stones: 13,
};

export const TORCHES = [-124, 12, 284, 420, 556].map((x) => ({
  x: VIEW_OFFSET.x + x,
  y: VIEW_OFFSET.y + 104,
}));

export const COLUMNS = [-56, 220, 484].map((x) => VIEW_OFFSET.x + x);

export const BANNERS = [252, 446].map((x) => ({ x: VIEW_OFFSET.x + x, y: VIEW_OFFSET.y + 52 }));

export const POTS = { x: VIEW_OFFSET.x + 459, y: HALL.floorY + 6 };

export const SHADOWS = [
  { x: 254, y: 214, radiusX: 26, radiusY: 5 },
  { x: 424, y: 206, radiusX: 22, radiusY: 4 },
  { x: 464, y: 183, radiusX: 18, radiusY: 4 },
].map((shadow) => ({ ...shadow, x: VIEW_OFFSET.x + shadow.x, y: VIEW_OFFSET.y + shadow.y }));
