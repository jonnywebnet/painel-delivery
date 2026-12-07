type CustomerReferencedRecord = { customerId?: string };

function withoutCustomerReference<T extends CustomerReferencedRecord>(record: T): T {
  if (!record.customerId) return record;
  const detached = { ...record };
  delete detached.customerId;
  return detached;
}

export function detachMissingCustomerReferences<T extends CustomerReferencedRecord>(records: readonly T[], validCustomerIds: ReadonlySet<string>): T[] {
  return records.map((record) => record.customerId && !validCustomerIds.has(record.customerId) ? withoutCustomerReference(record) : record);
}
