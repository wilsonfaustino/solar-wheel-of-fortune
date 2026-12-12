import type { Cycle, Name, NameList, SpecialEvent } from '../types/name';
import type { ParsedSharedList } from './shareList';

function mergeNames(target: Name[], shared: ParsedSharedList) {
  const byValue = new Map<string, Name>();
  // Lists may contain duplicate names. Imports and history use the first match.
  for (const name of target) {
    if (!byValue.has(name.value)) byValue.set(name.value, name);
  }
  for (const entry of shared.names) {
    const existing = byValue.get(entry.value);
    if (!existing) {
      const added = { ...entry, id: crypto.randomUUID() };
      target.push(added);
      byValue.set(added.value, added);
    } else {
      existing.weight = entry.weight;
      if (shared.includesState) {
        existing.isExcluded = entry.isExcluded;
        existing.selectionCount = entry.selectionCount;
        existing.lastSelectedAt = entry.lastSelectedAt;
      }
    }
  }
  return byValue;
}

function samePeriod(a: Omit<Cycle | SpecialEvent, 'id'>, b: Cycle | SpecialEvent) {
  return a.name === b.name && a.start === b.start && a.end === b.end;
}

export function mergeSharedList(target: NameList, shared: ParsedSharedList) {
  const names = mergeNames(target.names, shared);
  target.cycles ??= [];
  for (const cycle of shared.cycles) {
    const known = target.cycles.find((existing) => samePeriod(cycle, existing));
    if (known) known.cooldownWeeks = cycle.cooldownWeeks;
    else target.cycles.push({ ...cycle, id: crypto.randomUUID() });
  }
  target.events ??= [];
  for (const event of shared.events) {
    if (!target.events.some((existing) => samePeriod(event, existing))) {
      target.events.push({ ...event, id: crypto.randomUUID() });
    }
  }

  const seen = new Set(
    target.history.map((record) => `${record.nameId}:${new Date(record.timestamp).getTime()}`)
  );
  for (const record of shared.history) {
    const name = names.get(record.nameValue);
    if (!name) continue;
    const timestamp = new Date(record.timestamp);
    const key = `${name.id}:${timestamp.getTime()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    target.history.push({
      id: crypto.randomUUID(),
      nameId: name.id,
      nameValue: record.nameValue,
      listId: target.id,
      timestamp,
      sessionId: record.sessionId ?? '',
      spinDuration: record.spinDuration ?? 0,
      selectionMethod: record.selectionMethod,
    });
  }
  target.history.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}
