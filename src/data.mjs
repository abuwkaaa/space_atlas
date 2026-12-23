// Approximate mean orbital elements and equatorial diameters from the NASA/NSSDCA
// Planetary Fact Sheet. Display distances and radii are intentionally exaggerated.
export const planets = [
  { id: 'mercury', name: 'Mercury', kind: 'Rocky planet', diameter: 4879, au: 0.387, days: 88.0, eccentricity: 0.206, inclination: 7.0, tilt: 0.034, orbit: 4.2, radius: 0.27, phase: 0.65, node: 0.3, color: '#aaa8a4', description: 'The smallest planet and the closest to the Sun. Its heavily cratered surface resembles the Moon.' },
  { id: 'venus', name: 'Venus', kind: 'Rocky planet', diameter: 12104, au: 0.723, days: 224.7, eccentricity: 0.007, inclination: 3.4, tilt: 177.4, orbit: 5.7, radius: 0.39, phase: 3.1, node: 1.0, color: '#e3b875', description: 'A cloud-covered world with a dense carbon dioxide atmosphere and an intensely hot surface.' },
  { id: 'earth', name: 'Earth', kind: 'Rocky planet', diameter: 12756, au: 1.000, days: 365.2, eccentricity: 0.017, inclination: 0.0, tilt: 23.4, orbit: 7.3, radius: 0.43, phase: 4.35, node: 0.0, color: '#56a8ef', description: 'Our ocean-covered home is the only world known to support life.' },
  { id: 'mars', name: 'Mars', kind: 'Rocky planet', diameter: 6792, au: 1.524, days: 687.0, eccentricity: 0.094, inclination: 1.8, tilt: 25.2, orbit: 9.1, radius: 0.33, phase: 2.15, node: 0.55, color: '#cf7958', description: 'The Red Planet has iron-rich soil, polar ice and some of the largest volcanoes in the Solar System.' },
  { id: 'jupiter', name: 'Jupiter', kind: 'Gas giant', diameter: 142984, au: 5.203, days: 4331, eccentricity: 0.049, inclination: 1.3, tilt: 3.1, orbit: 12.6, radius: 0.94, phase: 5.55, node: 0.25, color: '#c79b78', description: 'The largest planet. Its banded atmosphere hosts the Great Red Spot, a long-lived giant storm.' },
  { id: 'saturn', name: 'Saturn', kind: 'Gas giant', diameter: 120536, au: 9.539, days: 10747, eccentricity: 0.052, inclination: 2.5, tilt: 26.7, orbit: 16.0, radius: 0.81, phase: 2.85, node: 0.8, color: '#dac394', description: 'A pale gas giant encircled by broad rings of ice and rock.' },
  { id: 'uranus', name: 'Uranus', kind: 'Ice giant', diameter: 51118, au: 19.191, days: 30589, eccentricity: 0.047, inclination: 0.8, tilt: 97.8, orbit: 19.5, radius: 0.62, phase: 0.1, node: 1.7, color: '#8ad5df', description: 'An ice giant with a striking sideways tilt and a cool, blue-green atmosphere.' },
  { id: 'neptune', name: 'Neptune', kind: 'Ice giant', diameter: 49528, au: 30.061, days: 59800, eccentricity: 0.010, inclination: 1.8, tilt: 28.3, orbit: 23.0, radius: 0.60, phase: 3.75, node: 1.1, color: '#547ce7', description: 'The outermost planet is a deep-blue ice giant with powerful atmospheric winds.' }
];

export const sun = { id: 'sun', name: 'Sun', kind: 'G-type star', diameter: 1392000, radius: 1.9, color: '#ffb54e', description: 'The star at the heart of our Solar System. Its gravity holds the planets in orbit.' };
export const blackHole = { id: 'black-hole', name: 'Black hole', kind: 'Stellar-mass black hole', radius: 1.1, color: '#ff9651', mass: 10, distance: 120, description: 'A fictional stellar-mass black hole beyond the planetary orbits. The glowing disk represents hot orbiting gas.' };
export const bodies = [sun, ...planets, blackHole];

// Solve Kepler's equation. The returned coordinates use the display orbit size.
export function orbitalPosition(planet, meanAnomaly) {
  const m = ((meanAnomaly % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  let eccentric = m;
  for (let i = 0; i < 7; i++) eccentric -= (eccentric - planet.eccentricity * Math.sin(eccentric) - m) / (1 - planet.eccentricity * Math.cos(eccentric));
  const x = planet.orbit * (Math.cos(eccentric) - planet.eccentricity);
  const z = planet.orbit * Math.sqrt(1 - planet.eccentricity ** 2) * Math.sin(eccentric);
  const inc = planet.inclination * Math.PI / 180;
  const zi = z * Math.cos(inc);
  return {
    x: x * Math.cos(planet.node) + zi * Math.sin(planet.node),
    y: z * Math.sin(inc),
    z: -x * Math.sin(planet.node) + zi * Math.cos(planet.node)
  };
}

// Compress the time scale so that even outer planets visibly move during a visit.
export function displayPeriodSeconds(planet) {
  return 16 * Math.pow(planet.days / 365.2, 0.45);
}
