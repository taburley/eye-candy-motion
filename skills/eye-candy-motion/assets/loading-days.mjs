// Synthetic crate counts. Each row closes after arrivals, then the pickup.
export function loadingDays({ rackCapacity, pickups, delivery = 4 }) {
  if (![rackCapacity, delivery, ...pickups].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new RangeError('Capacity, production and pickups must be nonnegative whole crates.');
  }
  let stock = 0;
  let totalShipped = 0;
  let totalOutside = 0;
  return pickups.map((limit, i) => {
    const opening = stock;
    const stored = Math.min(rackCapacity - opening, delivery);
    const outside = delivery - stored;
    const shipped = Math.min(limit, opening + stored);
    stock = opening + stored - shipped;
    totalShipped += shipped;
    totalOutside += outside;
    return { day: i + 1, opening, stored, outside, shipped, stock, totalShipped, totalOutside };
  });
}

export const pickupPlans = {
  matched: { rackCapacity: 48, pickups: Array(14).fill(4) },
  slow: { rackCapacity: 48, pickups: Array(14).fill(1) },
  missed: { rackCapacity: 8, pickups: [4, 0, 0, ...Array(11).fill(4)] }
};
