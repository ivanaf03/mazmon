function wallShapes(room, center) {
  const { width, height, wallThickness } = room;
  const offsetX = (width + wallThickness) / 2;
  const offsetY = (height + wallThickness) / 2;
  const fullWidth = width + wallThickness * 2;

  return [
    { x: center.x, y: center.y - offsetY, width: fullWidth, height: wallThickness },
    { x: center.x, y: center.y + offsetY, width: fullWidth, height: wallThickness },
    { x: center.x - offsetX, y: center.y, width: wallThickness, height },
    { x: center.x + offsetX, y: center.y, width: wallThickness, height },
  ];
}

export function createRoom(scene, room) {
  const center = { x: scene.scale.width / 2, y: scene.scale.height / 2 };
  scene.add.rectangle(center.x, center.y, room.width, room.height, room.floorColor);
  const walls = scene.physics.add.staticGroup();
  for (const shape of wallShapes(room, center)) {
    walls.add(scene.add.rectangle(shape.x, shape.y, shape.width, shape.height, room.wallColor));
  }
  return walls;
}
