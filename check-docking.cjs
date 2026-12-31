'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({});
for (const file of ['flight.js', 'assets/fleet/catalog.js', 'traffic.js', 'assets/solids/ship-hulls.js', 'traffic-collision.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context, {filename: file});
}
const [world, traffic] = vm.runInContext('Math.random = () => 0.62; [Farline, FarlineTraffic]', context);

function approach(port, model) {
  const ship = world.ships.findIndex(s => s.model === model);
  const game = world.create({...world.create().s, port, ship, owned: [ship]});
  const gate = world.gates[port];
  const heading = Math.atan2(-gate.y, -gate.x);
  // Begin on the gate side of the port, on the route across the active traffic lanes.
  game.depart({x: gate.x - 40 * Math.cos(heading), z: gate.y - 40 * Math.sin(heading), heading});
  assert.ok(game.harborGuidance());
  let hit = false;
  for (let i = 0; i < 45 * 60 && game.flight.auto; i++) {
    game.tick(1 / 60);
    if (game.takeEvent()?.kind === 'contact') hit = true;
  }
  assert.ok(game.readiness() && !game.flight.auto, model + ' failed to settle at ' + world.ports[port].name);
  if (port === 0) assert.ok(hit, 'Test route must encounter other traffic');
  game.action();
  if (traffic.playerBerth(port, game.ship).covered) {
    assert.equal(game.flight.dockPass, '入庫中');
    for (let i = 0; i < 7 * 60 && !game.flight.docked; i++) game.tick(1 / 60);
  }
  assert.ok(game.flight.docked);
  assert.equal(game.takeEvent()?.kind, 'dock');
}

approach(0, 'tsunagi');
approach(3, 'tsubame');
approach(3, 'beninagi');
console.log('Traffic contact, approach, hangar and exterior docking passed.');
