const finite = value => typeof value === 'number' && Number.isFinite(value);

// The record and clock use the same seconds epoch. Speed is a nonnegative m/s reading.
export function beltFrame(record, clock, {maxAgeSeconds = 10, displayMaxMps = 2, reducedMotion = false, paused = false} = {}) {
  const base = {state: 'unavailable', speedMps: null, observedAt: null, visualFraction: 0, animate: false};
  if (!record || !finite(clock) || !finite(maxAgeSeconds) || maxAgeSeconds < 0 ||
      !finite(displayMaxMps) || displayMaxMps <= 0 || !finite(record.time) || record.time > clock ||
      !finite(record.speedMps) || record.speedMps < 0) return base;
  const stale = clock - record.time > maxAgeSeconds;
  const state = stale ? 'stale' : record.speedMps === 0 ? 'stopped' : 'running';
  return {state, speedMps: record.speedMps, observedAt: record.time,
    visualFraction: state === 'running' ? Math.min(1, record.speedMps / displayMaxMps) : 0,
    animate: state === 'running' && !reducedMotion && !paused};
}

// Each returned segment has monotonic sample time and no unobserved interval beyond maxGap.
export function trendSegments(records, maxGap) {
  if (!finite(maxGap) || maxGap <= 0) return [];
  const segments = [];
  let segment;
  for (const record of records) {
    if (!record || !finite(record.time) || !finite(record.speedMps) || record.speedMps < 0) {
      segment = undefined;
      continue;
    }
    const previous = segment?.at(-1);
    if (!previous || record.time <= previous.time || record.time - previous.time > maxGap) {
      segment = [];
      segments.push(segment);
    }
    segment.push({time: record.time, speedMps: record.speedMps});
  }
  return segments;
}
