import test from 'node:test';
import assert from 'node:assert/strict';
import { bodies, planets, sun, blackHole, orbitalPosition, displayPeriodSeconds } from '../src/data.mjs';

test('the atlas includes the Sun, eight planets and a fictional black hole', () => {
  assert.equal(planets.length, 8);
  assert.equal(bodies.length, 10);
  assert.equal(new Set(bodies.map((body) => body.id)).size, 10);
  assert.equal(bodies[0], sun);
  assert.equal(bodies.at(-1), blackHole);
});

test('planet data is ordered and physically valid', () => {
  for (const [index, planet] of planets.entries()) {
    assert.ok(planet.au > 0 && planet.days > 0 && planet.diameter > 0);
    assert.ok(planet.eccentricity >= 0 && planet.eccentricity < 1);
    if (index) {
      assert.ok(planet.au > planets[index - 1].au);
      assert.ok(planet.days > planets[index - 1].days);
    }
  }
});

test('Kepler positions have the expected perihelion and repeat after a revolution', () => {
  for (const planet of planets) {
    const start = orbitalPosition(planet, 0);
    const end = orbitalPosition(planet, Math.PI * 2);
    const radius = Math.hypot(start.x, start.y, start.z);
    assert.ok(Math.abs(radius - planet.orbit * (1 - planet.eccentricity)) < 1e-8);
    assert.ok(Math.hypot(start.x - end.x, start.y - end.y, start.z - end.z) < 1e-8);
    for (let angle = 0; angle < 7; angle += .13) {
      assert.ok(Object.values(orbitalPosition(planet, angle)).every(Number.isFinite));
    }
  }
});

test('display periods preserve the order of orbital periods', () => {
  assert.equal(displayPeriodSeconds(planets[2]), 16);
  for (let i = 1; i < planets.length; i++) {
    assert.ok(displayPeriodSeconds(planets[i]) > displayPeriodSeconds(planets[i - 1]));
  }
});
