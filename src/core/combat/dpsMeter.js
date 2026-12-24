const MS_PER_SECOND = 1000;

export function createDpsMeter(windowMs) {
  return { windowMs, samples: [], total: 0, firstHitAt: null };
}

export function recordDamage(meter, amount, now) {
  const oldest = now - meter.windowMs;
  return {
    ...meter,
    samples: [...meter.samples.filter((sample) => sample.at > oldest), { amount, at: now }],
    total: meter.total + amount,
    firstHitAt: meter.firstHitAt ?? now,
  };
}

function perSecond(amount, elapsedMs) {
  return elapsedMs > 0 ? (amount * MS_PER_SECOND) / elapsedMs : 0;
}

export function readDps(meter, now) {
  if (meter.firstHitAt === null) return { recent: 0, average: 0, total: 0 };
  const oldest = now - meter.windowMs;
  const recentDamage = meter.samples
    .filter((sample) => sample.at > oldest)
    .reduce((sum, sample) => sum + sample.amount, 0);
  const elapsed = now - meter.firstHitAt;
  return {
    recent: perSecond(recentDamage, Math.min(meter.windowMs, elapsed)),
    average: perSecond(meter.total, elapsed),
    total: meter.total,
  };
}
