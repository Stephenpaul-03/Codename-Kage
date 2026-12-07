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
    restart: spins => createGarageRepository(storage, photos, spins),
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

const { isLogDate, logInput, OdometerWarning, timelineSections } = load('src/garage/logs/entries.ts');

const fill = {
  date: '2026-12-07', odometer: 501, cost: 0, title: '', notes: 'On the way home',
  fuel: { litres: 4.25, fullTank: false },
};
const service = {
  date: '2026-11-29', odometer: 420, cost: null, title: 'Chain clean', notes: 'Cleaned with brush', fuel: null,
};

test('logs save offline per bike, can be edited, and retain their category and fuel fields', async () => {
  const { restart, setRaw } = fixture();
  const repo = restart();
  const { vehicle: first } = await repo.save(ronin, undefined, null);
  const { vehicle: second } = await repo.save(splendor, undefined, null);
  const [firstSave] = await Promise.all([
    repo.saveLog(first.id, 'fuel', fill),
    repo.saveLog(second.id, 'service', { ...service, odometer: null }),
  ]);
  const entry = firstSave.logs[0];
  const restored = await restart().load();
  assert.equal(restored.logs.length, 2);
  assert.equal(restored.logs[1].vehicleId, second.id);
  assert.equal(restored.logs[0].cost, 0);
  await assert.rejects(repo.saveLog(second.id, 'service', service, entry.id), /no longer exists/);
  await repo.removeLog(second.id, entry.id);
  assert.equal((await repo.load()).logs.length, 2);

  setRaw(JSON.stringify({ ...restored, logTypes: restored.logTypes.filter(type => type.id !== 'fuel') }));
  const edited = await repo.saveLog(first.id, 'other', { ...fill, notes: 'Updated' }, entry.id);
  assert.deepEqual(edited.logs[0], { ...entry, notes: 'Updated' });
  await repo.removeLog(first.id, entry.id);
  assert.deepEqual((await restart().load()).logs, [restored.logs[1]]);
});

test('backdated odometer checks ignore later entries and require confirmation of the latest earlier reading', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  const { logs } = await repo.saveLog(vehicle.id, 'fuel', fill);
  await repo.saveLog(vehicle.id, 'service', service);
  const low = { ...service, date: '2026-12-01', odometer: 390 };
  await assert.rejects(repo.saveLog(vehicle.id, 'service', low), error => error instanceof OdometerWarning && error.previous === 420);
  await repo.saveLog(vehicle.id, 'service', { ...service, date: '2026-11-30', odometer: 450 });
  await assert.rejects(repo.saveLog(vehicle.id, 'service', low, undefined, 420), error => error instanceof OdometerWarning && error.previous === 450);
  await repo.saveLog(vehicle.id, 'service', low, undefined, 450);
  await repo.saveLog(vehicle.id, 'fuel', { ...fill, odometer: 480 }, logs[0].id);
  assert.equal((await restart().load()).logs.length, 4);
});

test('fuel validation rejects missing odometers, zero litres and invalid dates without saving', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  await assert.rejects(repo.saveLog(vehicle.id, 'fuel', { ...fill, odometer: null }), /odometer/);
  await assert.rejects(repo.saveLog(vehicle.id, 'fuel', { ...fill, fuel: { ...fill.fuel, litres: 0 } }), /litres/);
  await assert.rejects(repo.saveLog(vehicle.id, 'fuel', { ...fill, date: '2026-02-30' }), /valid date/);
  assert.equal((await repo.load()).logs.length, 0);
  assert.equal(isLogDate('2024-02-29'), true);
  assert.equal(isLogDate('2026-02-29'), false);
  assert.deepEqual(logInput({ ...fill, odometer: '0', cost: '', litres: '4,25', fullTank: true }, true), {
    ...fill, odometer: 0, cost: null, fuel: { litres: 4.25, fullTank: true },
  });
});

test('timeline groups by descending month and combines category with case-insensitive search', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  await repo.saveLog(vehicle.id, 'fuel', fill);
  await repo.saveLog(vehicle.id, 'service', service);
  const { logs, logTypes } = await repo.saveLog(vehicle.id, 'note', { ...service, date: '2026-12-01', title: 'Brush replacement' });
  assert.deepEqual(timelineSections(logs, logTypes, null, '').map(section => section.key), ['2026-12', '2026-11']);
  assert.deepEqual(timelineSections(logs, logTypes, null, ' BRUSH ').flatMap(s => s.data.map(row => row.typeId)), ['note', 'service']);
  assert.deepEqual(timelineSections(logs, logTypes, 'service', 'brush').flatMap(s => s.data.map(row => row.typeId)), ['service']);
  assert.deepEqual(timelineSections(logs, logTypes, 'fuel', 'brush'), []);
  assert.equal(timelineSections(logs, logTypes, null, 'fuel')[0].data[0].typeId, 'fuel');
});

const { documentsByExpiry, expiryDays, vehicleInsights } = load('src/garage/overview/metrics.ts');
const { formatLogCost } = load('src/garage/preferences.ts');

test('mileage includes partial fills between full tanks and spending stays scoped to one bike', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  const { vehicle: second } = await repo.save(splendor, undefined, null);
  const fills = [
    { date: '2026-11-29', odometer: 220, fuel: { litres: 3, fullTank: false }, cost: 200 },
    { date: '2026-11-30', odometer: 250, fuel: { litres: 9, fullTank: true }, cost: 900 },
    { date: '2026-12-01', odometer: 350, fuel: { litres: 2, fullTank: false }, cost: 200 },
    { date: '2026-12-02', odometer: 500, fuel: { litres: 8, fullTank: true }, cost: 800 },
    { date: '2026-12-03', odometer: 650, fuel: { litres: 5, fullTank: true }, cost: 500 },
  ];
  for (const input of fills) await repo.saveLog(vehicle.id, 'fuel', { ...fill, ...input });
  await repo.saveLog(second.id, 'service', { ...service, cost: 1000, odometer: null });
  const { logs } = await repo.retireLogType('fuel');
  const stats = vehicleInsights(vehicle, [...logs].reverse(), '2026-12-05');
  assert.equal(stats.odometer, 650);
  assert.equal(stats.distance, 458);
  assert.deepEqual([...stats.mileageById.values()], [25, 30]);
  assert.equal(stats.averageMileage, 27.5);
  assert.equal(stats.lastMileage, 30);
  assert.equal(stats.totalSpent, 2600);
  assert.equal(stats.monthSpent, 1500);
  assert.equal(stats.costPerKm, 2600 / 458);
  assert.equal(vehicleInsights(second, logs, '2026-12-05').costPerKm, null);
});

test('documents sort by expiry, use calendar days, and can only be changed on their own bike', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  const { vehicle: second } = await repo.save(splendor, undefined, null);
  const { documents: [insurance] } = await repo.saveDocument(vehicle.id, 'Insurance', '2026-12-17');
  await repo.saveDocument(vehicle.id, 'Registration', null);
  await repo.saveDocument(vehicle.id, 'PUC', '2026-12-06');
  await assert.rejects(repo.saveDocument(second.id, 'Insurance', null, insurance.id), /no longer exists/);
  await assert.rejects(repo.saveDocument(vehicle.id, 'Invalid', '2026-02-30'), /expiry date/);
  await repo.removeDocument(second.id, insurance.id);
  const { documents } = await restart().load();
  assert.deepEqual(documentsByExpiry(documents).map(doc => doc.name), ['PUC', 'Insurance', 'Registration']);
  assert.equal(expiryDays('2026-12-06', '2026-12-07'), -1);
  assert.equal(expiryDays('2026-12-07', '2026-12-07'), 0);
  assert.equal(expiryDays('2027-01-06', '2026-12-07'), 30);
  await repo.saveDocument(vehicle.id, 'Renewed insurance', '2027-12-17', insurance.id);
  assert.ok((await repo.load()).documents.some(doc => doc.id === insurance.id && doc.name === 'Renewed insurance'));
});

test('legacy garages default to rupees and display preferences do not change saved amounts', async () => {
  const { restart, setRaw } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  const stored = await repo.saveLog(vehicle.id, 'expense', { ...service, cost: 1250.5 });
  delete stored.currencySymbol;
  setRaw(JSON.stringify(stored));
  assert.equal((await restart().load()).currencySymbol, '₹');
  await repo.setCurrencySymbol(' USD ');
  const data = await restart().load();
  assert.equal(data.currencySymbol, 'USD');
  assert.equal(data.logs[0].cost, 1250.5);
  assert.equal(formatLogCost(data.logs[0].cost, data.currencySymbol), 'USD 1,250.5');
});

test('custom categories can change their setup while retired entries remain visible under Other', async () => {
  const { restart } = fixture();
  const repo = restart();
  const { vehicle } = await repo.save(ronin, undefined, null);
  const input = { name: '  Touring fuel  ', color: '#5A6B7C', icon: 'fuel', fuel: true };
  const { logTypes } = await repo.saveLogType(input);
  const type = logTypes.at(-1);
  assert.equal(type.name, 'Touring fuel');
  const { logs: [prior] } = await repo.saveLog(vehicle.id, type.id, fill);
  await repo.saveLogType({ ...input, name: 'Touring expense', fuel: false }, type.id);
  await repo.saveLog(vehicle.id, type.id, { ...service, odometer: null });
  const retired = await repo.retireLogType(type.id);
  assert.deepEqual(retired.logs[0], prior);
  assert.equal(retired.logs[1].fuel, null);
  assert.equal(timelineSections(retired.logs, retired.logTypes, 'other', 'other').flatMap(section => section.data).length, 2);
  await assert.rejects(repo.saveLog(vehicle.id, type.id, fill), /no longer available/);
});

const { orderSpinSources, validateSpinSources } = load('src/garage/spin/model.ts');
const { buildMotorcycleMesh, motorcycleVertexStride } = load('src/garage/spin/motorcycleMesh.ts');

const spinPhotos = [2, 10, 1, 5, 3, 4].map(number => ({
  uri: `file:///photos/${number}.png`, fileName: `angle-${number}.png`, width: 1000, height: 800,
}));

test('numbered views sort numerically and incomplete names keep picker order', () => {
  assert.deepEqual(orderSpinSources(spinPhotos).map(photo => photo.fileName), [
    'angle-1.png', 'angle-2.png', 'angle-3.png', 'angle-4.png', 'angle-5.png', 'angle-10.png',
  ]);
  const unnamed = [{ ...spinPhotos[0], fileName: null }, ...spinPhotos.slice(1)];
  assert.deepEqual(orderSpinSources(unnamed), unnamed);
  assert.throws(() => validateSpinSources(spinPhotos.slice(0, 5)), /between 6 and 120/);
  assert.throws(() => validateSpinSources([...spinPhotos, spinPhotos[0]]), /different photos/);
});

test('the 3D preference and per-bike spin survive a restart and ordinary vehicle edits', async () => {
  const { restart } = fixture();
  const copied = [];
  const removed = [];
  const spins = {
    async copy(photos) {
      copied.push(photos.map(photo => photo.fileName));
      return { id: `spin-${copied.length}`, frameCount: photos.length };
    },
    remove(spin) { removed.push(spin.id); },
  };
  const repo = restart(spins);
  const { vehicle } = await repo.save(ronin, undefined, null);
  const { vehicle: other } = await repo.save(splendor, undefined, null);
  assert.equal((await repo.load()).garageView, '2d');
  await repo.setGarageView('3d');
  await repo.setSpin(vehicle.id, spinPhotos);
  await repo.save({ ...ronin, name: 'New name' }, vehicle.id, undefined);
  const stored = await restart(spins).load();
  assert.equal(stored.garageView, '3d');
  assert.deepEqual(stored.vehicles[0].spin, { id: 'spin-1', frameCount: 6 });
  assert.equal(stored.vehicles[1].id, other.id);
  assert.equal(stored.vehicles[1].spin, undefined);
  assert.equal(copied[0][5], 'angle-10.png');
  await repo.remove(vehicle.id);
  assert.deepEqual(removed, ['spin-1']);
});

test('failed 360° replacements keep the current sequence and clean up the uncommitted copy', async () => {
  const { restart, failWrites } = fixture();
  let count = 0;
  const removed = [];
  const spins = {
    async copy(photos) { return { id: `spin-${++count}`, frameCount: photos.length }; },
    remove(spin) { removed.push(spin.id); },
  };
  const repo = restart(spins);
  const { vehicle } = await repo.save(ronin, undefined, null);
  await repo.setSpin(vehicle.id, spinPhotos);
  failWrites(true);
  await assert.rejects(repo.setSpin(vehicle.id, spinPhotos), /Write failed/);
  assert.equal((await repo.load()).vehicles[0].spin.id, 'spin-1');
  assert.deepEqual(removed, ['spin-2']);
  failWrites(false);
  await repo.setSpin(vehicle.id, null);
  assert.equal((await repo.load()).vehicles[0].spin, null);
  assert.deepEqual(removed, ['spin-2', 'spin-1']);
});

test('the fallback motorcycle is a finite triangle mesh with depth and normalized normals', () => {
  const mesh = buildMotorcycleMesh();
  assert.ok(mesh.length > 1000 && mesh.length % (motorcycleVertexStride * 3) === 0);
  let depth = 0;
  for (let offset = 0; offset < mesh.length; offset += motorcycleVertexStride) {
    assert.ok(mesh.subarray(offset, offset + motorcycleVertexStride).every(Number.isFinite));
    const length = Math.hypot(mesh[offset + 3], mesh[offset + 4], mesh[offset + 5]);
    assert.ok(Math.abs(1 - length) < 1e-6);
    depth = Math.max(depth, Math.abs(mesh[offset + 2]));
  }
  assert.ok(depth > 0.5);
});
