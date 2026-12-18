import test from 'node:test';
import assert from 'node:assert/strict';
import { phoneInterface, sameNetwork } from '../scripts/lan.mjs';
import { scenarioId } from '../src/storage.js';

test('phone mode chooses one private Wi-Fi address and restricts access to its subnet', () => {
  const networks = {
    'Wi-Fi': [{address:'192.168.7.38', netmask:'255.255.255.0'}],
    'Ethernet': [{address:'10.0.0.7', netmask:'255.255.255.0'}],
    'Unrelated': [{address:'198.51.100.2', netmask:'255.255.255.0'}]
  };
  const local = phoneInterface('', networks);
  assert.equal(local.address,'192.168.7.38');
  assert.equal(sameNetwork(local,'192.168.7.99'),true);
  for (const ip of ['192.168.8.1','127.0.0.1','::1','10.0.0.7','198.51.100.2']) assert.equal(sameNetwork(local,ip), false);
  assert.throws(() => phoneInterface('198.51.100.2', networks));
  assert.throws(() => phoneInterface('0.0.0.0', networks));
  assert.throws(() => phoneInterface('', {}));
});

test('phone bookmarks use a compatible unique ID on HTTP when randomUUID is unavailable', () => {
  const fallback = { getRandomValues: bytes => crypto.getRandomValues(bytes) };
  const first = scenarioId(fallback);
  assert.match(first, /^scenario:[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
  assert.notEqual(first, scenarioId(fallback));
});
