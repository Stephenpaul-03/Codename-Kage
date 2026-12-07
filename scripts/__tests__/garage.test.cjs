const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loader } = require('../test-support/load-ts.cjs');

const load = loader();
const { createGarageRepository } = load('src/garage/repository.ts');
const { currentOdometer } = load('src/garage/model.ts');
const ronin = { name: 'Ronin', model: 'TVS Ronin 225', year: 2026, registration: '', startingOdometer: 192 };
const splendor = { ...ronin, name: 'Splendor', model: 'Hero Splendor', startingOdometer: 3210 };

function fixture() {
  let saved = null;
  let fail = false;
  let nextPhoto = 0;
  const files = new Set();
  const storage = {
    async getItem() { return saved; },
    async setItem(key, value) {
      if (fail) throw new Error('Write failed');
      saved = value;
    },
  };
  const photos = {
    copy(uri, id) {
      const name = `${id}-${nextPhoto++}.jpg`;
      files.add(name);
      return name;
    },
    remove(name) { files.delete(name); },
  };
  return {
    files,
    restart: () => createGarageRepository(storage, photos),
    failWrites: value => { fail = value; },
    setRaw: value => { saved = value; },
  };
}

test('a fresh Garage is empty and restores multiple bikes, photo names and selection across restarts', async () => {
  const { restart, files } = fixture();
  const repo = restart();
  assert.deepEqual((await repo.load()).vehicles, []);
  const [first, second] = await Promise.all([
    repo.save(ronin, undefined, 'file:///cache/ronin.jpg'),
    repo.save(splendor, undefined, 'file:///cache/splendor.jpg'),
  ]);
  assert.notEqual(first.vehicle.id, second.vehicle.id);
  await repo.select(first.vehicle.id);

  const restored = await restart().load();
  assert.equal(restored.version, 1);
  assert.equal(restored.selectedVehicleId, first.vehicle.id);
  assert.deepEqual(restored.vehicles, [first.vehicle, second.vehicle]);
  assert.equal(restored.logTypes.length, 7);
  assert.ok(restored.vehicles.every(vehicle => files.has(vehicle.photoName)));
});

test('photo replacement and deletion preserve the current files when saving fails', async () => {
  const { restart, files, failWrites } = fixture();
  const repo = restart();
  const { vehicle: first } = await repo.save(ronin, undefined, 'file:///cache/ronin.jpg');
  failWrites(true);
  await assert.rejects(repo.save(ronin, first.id, 'file:///cache/new.jpg'), /Write failed/);
  await assert.rejects(repo.remove(first.id), /Write failed/);
  assert.deepEqual([...files], [first.photoName]);
  assert.deepEqual((await restart().load()).vehicles, [first]);

  failWrites(false);
  const { vehicle: renamed } = await repo.save({ ...ronin, name: 'New name' }, first.id, undefined);
  assert.equal(renamed.photoName, first.photoName);
  const { vehicle: second } = await repo.save(ronin, first.id, 'file:///cache/new.jpg');
  assert.deepEqual([...files], [second.photoName]);
  const { vehicle: cleared } = await repo.save(ronin, first.id, null);
  assert.equal(cleared.photoName, null);
  assert.equal(files.size, 0);
  assert.equal((await repo.remove(first.id)).selectedVehicleId, null);
});

test('a vehicle deletion removes only its own logs and documents', async () => {
  const { restart, setRaw } = fixture();
  const repo = restart();
  const { vehicle: first } = await repo.save(ronin, undefined, null);
  const { data, vehicle: second } = await repo.save(splendor, undefined, null);
  const logs = [{ vehicleId: first.id, odometer: 500 }, { vehicleId: second.id, odometer: 4000 }];
  const documents = [{ vehicleId: first.id }, { vehicleId: second.id }];
  setRaw(JSON.stringify({ ...data, logs, documents }));
  assert.equal(currentOdometer(first, logs), 500);
  const remaining = await repo.remove(first.id);
  assert.deepEqual(remaining.vehicles, [second]);
  assert.deepEqual(remaining.logs, [logs[1]]);
  assert.deepEqual(remaining.documents, [documents[1]]);
  assert.equal(remaining.selectedVehicleId, second.id);
});

test('an unsupported saved version cannot be overwritten by a new bike', async () => {
  const { restart, setRaw } = fixture();
  const repo = restart();
  setRaw(JSON.stringify({ version: 2, vehicles: [] }));
  await assert.rejects(repo.save(ronin, undefined, null), /Unsupported garage data/);
  await assert.rejects(repo.load(), /Unsupported garage data/);
});
