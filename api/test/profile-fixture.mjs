import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { openIntegrationStore } from '../storage/integration-store.js';

export function readProfile(dataDir, uid) {
  const store = openIntegrationStore(join(dataDir, 'profiles.sqlite'));
  try { return store.getProfile(uid)?.state; }
  finally { store.close(); }
}

export function writeProfile(dataDir, uid, state) {
  const store = openIntegrationStore(join(dataDir, 'profiles.sqlite'));
  try { return store.commitProfile(uid, store.getRevision(uid) ?? 0, state); }
  finally { store.close(); }
}

export function deleteProfile(dataDir, uid) {
  const store = openIntegrationStore(join(dataDir, 'profiles.sqlite'));
  try { return store.deleteProfile(uid); }
  finally { store.close(); }
}

export function addManagedBody(dataDir, uid, date) {
  const store = openIntegrationStore(join(dataDir, 'profiles.sqlite'));
  const id = randomUUID();
  try {
    store.createConnection(uid, { id, peer_origin: 'https://sf.example', peer_user_id: 'sf-owner', scopes: ['body_definition', 'body_measurement'] });
    store.activateConnection(uid, id, { ciphertext: 's', iv: 'i', tag: 't' });
    const add = (metric_id, value, unit, source_cursor) => store.receiveBody(uid, Buffer.from(JSON.stringify({
      version: 1, connection_id: id, event_id: randomUUID(), producer: 'sparkyfitness', resource: 'body_measurement',
      entity_id: metric_id, operation: 'upsert', revision: 1, source_cursor, occurred_at: date + 'T12:00:00.000Z',
      payload: { metric_id, date, value, unit, measured_at: null, timezone: 'UTC',
        definition: { label: metric_id, value_type: unit === 'kg' ? 'mass' : 'length', builtin: true } }
    })));
    add('weight', 78, 'kg', 1);
    add('waist', 72, 'cm', 2);
  } finally { store.close(); }
}
