function isValidCalendarDate(value) {
  const datePart = value.slice(0, 10);
  const date = new Date(`${datePart}T00:00:00Z`);

  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === datePart;
}

export function normalizeEvents(events) {
  if (!Array.isArray(events)) {
    throw new TypeError('events trebuie să fie un tablou');
  }

  const requiredFields = [
    'id',
    'occurredAt',
    'active',
    'durationMs',
  ];

  const normalized = events.map((event, index) => {
    if (
      event === null ||
      typeof event !== 'object' ||
      Array.isArray(event) ||
      !requiredFields.every(field => Object.hasOwn(event, field))
    ) {
      throw new TypeError(`eveniment invalid la indexul ${index}`);
    }

    const { id, occurredAt, active, durationMs } = event;

    if (
      typeof id !== 'string' ||
      typeof occurredAt !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(occurredAt) ||
      !Number.isFinite(Date.parse(occurredAt)) ||
      !isValidCalendarDate(occurredAt) ||
      typeof active !== 'boolean' ||
      !Number.isFinite(durationMs)
    ) {
      throw new TypeError(`eveniment invalid la indexul ${index}`);
    }

    return {
      id,
      occurredAt,
      active,
      durationMs,
    };
  });

  normalized.sort((a, b) => {
    const difference =
      Date.parse(a.occurredAt) - Date.parse(b.occurredAt);

    return difference || a.id.localeCompare(b.id);
  });

  return normalized;
}

export function summarizeEvents(events) {
  return events.reduce(
    (summary, event) => {
      if (event.active === true) {
        summary.activeCount += 1;
      }

      summary.totalDurationMs += event.durationMs;

      return summary;
    },
    { activeCount: 0, totalDurationMs: 0 }
  );
}