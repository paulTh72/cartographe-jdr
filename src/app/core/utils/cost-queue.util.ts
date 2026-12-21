/**
 * cost-queue.util
 * La file d'attente des recherches de proche en proche (champs, routes) : on explore toujours la case la moins chère.
 */

/** File de cases rangées par coût : on retire toujours la moins chère (tas binaire). */
export class CostQueue {
  private entries: [number, number][] = [];
  get size() {
    return this.entries.length;
  }
  push(index: number, cost: number) {
    const entries = this.entries;
    entries.push([index, cost]);
    let child = entries.length - 1;
    while (child > 0) {
      const parent = (child - 1) >> 1;
      if (entries[parent][1] <= cost) break;
      [entries[parent], entries[child]] = [entries[child], entries[parent]];
      child = parent;
    }
  }
  pop(): [number, number] {
    const entries = this.entries,
      top = entries[0],
      last = entries.pop();
    if (entries.length) {
      entries[0] = last;
      let parent = 0;
      for (;;) {
        const left = parent * 2 + 1,
          right = left + 1;
        let smallest = parent;
        if (left < entries.length && entries[left][1] < entries[smallest][1]) smallest = left;
        if (right < entries.length && entries[right][1] < entries[smallest][1]) smallest = right;
        if (smallest === parent) break;
        [entries[parent], entries[smallest]] = [entries[smallest], entries[parent]];
        parent = smallest;
      }
    }
    return top;
  }
}
