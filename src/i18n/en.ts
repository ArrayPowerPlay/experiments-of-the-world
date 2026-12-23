/**
 * English interface texts. This file defines which keys exist: vi.ts must have exactly the same ones,
 * otherwise TypeScript reports an error.
 */
export const en = {
  'site.name': 'Experiments of the World',
  'site.pageTitle': '{page} · Experiments of the World',
  'site.loading': 'Setting up the model…',
  'site.loadError': 'The 3D scene could not be shown. Check your connection, then load the page again.',
  'site.reload': 'Load again',
  'site.noWebGL.title': 'This browser cannot draw the 3D scene',
  'site.noWebGL.body':
    'The experiment needs WebGL 2. Update your browser, or turn on “hardware acceleration” in its settings, then load the page again.',

  'galileo.title': 'Galileo and the falling objects',
  'galileo.hint': 'Swipe across a rope to cut it, or pick up an object and let it go.',

  'lab.controls': 'Experiment controls',
  'lab.rope.0': 'Left rope',
  'lab.rope.1': 'Right rope',
  'lab.dropHeight': 'Drop height',
  'lab.metres': '{value} m',
  'lab.metresPerSecond': '{value} m/s',
  'lab.seconds': '{value} s',
  'lab.kilograms': '{value} kg',
  'lab.grams': '{value} g',
  'lab.cut': 'Cut the ropes',
  'lab.reset': 'Start over',
  'lab.pause': 'Pause',
  'lab.play': 'Play',
  'lab.speed': 'Playback speed',
  'lab.speedValue': '{value}×',
  'lab.height': 'Height',
  'lab.fallSpeed': 'Speed',
  'lab.landing': 'Fall time',
  'lab.notLanded': 'not landed yet',
  'lab.landedMessage': '{object} hit the ground after {time}.',

  'object.cannonball': 'Cannonball',
  'object.musketBall': 'Musket ball',
  'object.apple': 'Apple',
  'object.basketball': 'Basketball',
  'object.pingPongBall': 'Ping-pong ball',
  'object.feather': 'Feather',
} as const;
