// Checks the grouping, order and limit of a review against the fields the host declares.
const exact = (value, fields) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
const text = value => typeof value === 'string' && value.length > 0 && value.isWellFormed();

export function validCollectionFields(fields) {
  const declared = ['collation', 'groups', 'sort', 'maxPerGroup'];
  const hasOutputs = Object.hasOwn(fields ?? {}, 'outputFields');
  return exact(fields, hasOutputs ? [...declared, 'outputFields'] : declared)
    && fields.collation === 'utf16-code-unit'
    && Array.isArray(fields.groups) && Array.from(fields.groups).every(text)
    && new Set(fields.groups).size === fields.groups.length
    && fields.sort !== null && typeof fields.sort === 'object' && !Array.isArray(fields.sort)
    && Object.entries(fields.sort).every(([field, type]) => text(field) && ['text', 'integer'].includes(type))
    && (!hasOutputs || fields.outputFields !== null && typeof fields.outputFields === 'object' && !Array.isArray(fields.outputFields)
      && Object.entries(fields.outputFields).every(([key, output]) => Object.hasOwn(fields.sort, key)
        && fields.sort[key] === 'integer' && text(output)))
    && Number.isSafeInteger(fields.maxPerGroup) && fields.maxPerGroup > 0;
}

export function validCollection(collection, declarations, sections) {
  if (!exact(collection, ['groupBy', 'order', 'limit'])) return false;
  if (!validCollectionFields(declarations)
      || !Array.isArray(sections) || sections.length < 1 || sections.length > 16
      || !Array.from(sections).every(section => text(section?.id) && text(section.label))
      || new Set(sections.map(section => section.id)).size !== sections.length) return false;
  const { groupBy, order, limit } = collection;
  return (groupBy === null || sections.length === 1 && text(groupBy) && declarations.groups.includes(groupBy))
    && (limit === null || Number.isSafeInteger(limit) && limit > 0 && limit <= declarations.maxPerGroup)
    && Array.isArray(order) && order.length <= 3
    && Array.from(order).every(key => exact(key, ['field', 'direction', 'missing'])
      && text(key.field) && Object.hasOwn(declarations.sort, key.field)
      && ['text', 'integer'].includes(declarations.sort[key.field])
      && ['asc', 'desc'].includes(key.direction) && ['first', 'last'].includes(key.missing))
    && new Set(order.map(key => key.field)).size === order.length;
}
