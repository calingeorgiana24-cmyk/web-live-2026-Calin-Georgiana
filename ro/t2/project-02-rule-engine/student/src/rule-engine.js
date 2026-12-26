export function compileRule(definition) {
  if (
    definition === null ||
    typeof definition !== 'object' ||
    Array.isArray(definition)
  ) {
    throw new TypeError('Definiția regulii trebuie să fie un obiect');
  }

  const keys = Object.keys(definition);

  // Reguli compuse: all și any
  if (Object.hasOwn(definition, 'all') ||
      Object.hasOwn(definition, 'any')) {
    if (keys.length !== 1) {
      throw new TypeError('Definiție de regulă ambiguă');
    }

    const type = keys[0];
    const children = definition[type];

    if (!Array.isArray(children) || children.length === 0) {
      throw new TypeError('Regula trebuie să conțină copii');
    }

    const predicates = children.map(child => compileRule(child));

    if (type === 'all') {
      return record => predicates.every(predicate => predicate(record));
    }

    return record => predicates.some(predicate => predicate(record));
  }

  // Regula de negare: not
  if (Object.hasOwn(definition, 'not')) {
    if (keys.length !== 1) {
      throw new TypeError('Definiție de regulă ambiguă');
    }

    const predicate = compileRule(definition.not);

    return record => !predicate(record);
  }

  // Reguli-frunză
  if (
    keys.length !== 3 ||
    !Object.hasOwn(definition, 'field') ||
    !Object.hasOwn(definition, 'operator') ||
    !Object.hasOwn(definition, 'value')
  ) {
    throw new TypeError('Definiție de regulă invalidă');
  }

  const { field, operator, value } = definition;

  if (typeof field !== 'string' || field.trim() === '') {
    throw new TypeError('Câmpul trebuie să fie un șir nevid');
  }

  if (operator === 'equals') {
    return record => record[field] === value;
  }

  if (operator === 'atLeast') {
    if (typeof value !== 'number') {
      throw new TypeError('Valoarea trebuie să fie numerică');
    }

    return record =>
      typeof record[field] === 'number' &&
      record[field] >= value;
  }

  if (operator === 'includes') {
    return record =>
      Array.isArray(record[field]) &&
      record[field].includes(value);
  }

  throw new TypeError('Operator neacceptat');
}

export function evaluateRecords(records, definition) {
  if (!Array.isArray(records)) {
    throw new TypeError('Înregistrările trebuie să fie un tablou');
  }

  const predicate = compileRule(definition);

  const matchedIds = [];
  const rejectedIds = [];

  for (const record of records) {
    if (predicate(record)) {
      matchedIds.push(record.id);
    } else {
      rejectedIds.push(record.id);
    }
  }

  return { matchedIds, rejectedIds };
}