/**
 * Find the scroll distance that reveals an item inside an unobscured interval.
 * Inputs use one coordinate system (for example, getBoundingClientRect).
 * Leading and trailing insets include sticky headers or pinned labels.
 * When an item exceeds the available span, prefer its leading edge.
 */
export function revealDelta({itemStart,itemEnd,paneStart,paneEnd,leadingInset=0,trailingInset=0}){
  if(![itemStart,itemEnd,paneStart,paneEnd,leadingInset,trailingInset].every(Number.isFinite))return 0;
  const start=paneStart+leadingInset, end=paneEnd-trailingInset;
  if(itemEnd<=itemStart||end<=start||leadingInset<0||trailingInset<0)return 0;
  if(itemStart<start||itemEnd-itemStart>end-start)return itemStart-start;
  return itemEnd>end?itemEnd-end:0;
}
