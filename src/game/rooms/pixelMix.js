export function mix(data, index, color, amount) {
  for (let channel = 0; channel < color.length; channel += 1) {
    data[index + channel] = Math.round(
      data[index + channel] * (1 - amount) + color[channel] * amount,
    );
  }
}
