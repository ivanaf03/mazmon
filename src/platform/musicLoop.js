function foldTail(samples, loopLength) {
  const loop = samples.slice(0, loopLength);
  const tail = samples.subarray(loopLength, loopLength * 2);
  tail.forEach((value, index) => (loop[index] += value));
  return loop;
}

export function closeLoop(context, buffer, endSeconds) {
  const loopLength = Math.round(endSeconds * buffer.sampleRate);
  if (loopLength >= buffer.length) return buffer;
  const loop = context.createBuffer(buffer.numberOfChannels, loopLength, buffer.sampleRate);
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    loop.copyToChannel(foldTail(buffer.getChannelData(channel), loopLength), channel);
  }
  return loop;
}
