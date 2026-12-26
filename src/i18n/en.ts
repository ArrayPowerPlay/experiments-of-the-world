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

  'lab.controls': 'Experiment controls',
  'lab.rope.0': 'Left rope',
  'lab.rope.1': 'Right rope',
  'lab.dropHeight': 'Drop height',
  'lab.metres': '{value} m',
  'lab.metresPerSecond': '{value} m/s',
  'lab.seconds': '{value} s',
  'lab.minutes': '{value} minutes',
  'lab.hours': '{value} hours',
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
  'object.hammer': 'Hammer',

  'story.label': 'The story',
  'story.steps': 'Steps of the story',
  'story.fold': 'Fold the story away',
  'story.unfold': 'Open the story',
  'story.now': 'Step {number}: {title}',

  'lesson.guess.title': 'Make a guess',
  'lesson.guess.question': 'You cut both ropes at the same moment. Which one lands first?',
  'lesson.guess.heavier': 'The {heavy} is {times} times as heavy as the {light}. Both hang {height} above the ground.',
  'lesson.guess.sameWeight': 'Both hang {height} above the ground.',
  'lesson.guess.place': '{rope} · {mass}',
  'lesson.guess.together': 'Both together',
  'lesson.guess.togetherNote': 'neither one wins',
  'lesson.guess.skip': 'Skip, just let me drop them',

  'lesson.do.title': 'Do it yourself',
  'lesson.do.yourGuess': 'Your guess:',
  'lesson.do.first': '{object} first',
  'lesson.do.cut': 'Swipe across both ropes in one stroke, as if you held a knife. Or press “{button}”.',
  'lesson.do.watch': 'Then watch the ground. Which one gets there first?',
  'lesson.do.noScene':
    'The ropes need the 3D scene, and this browser cannot show it. Make a guess instead: the drop is then worked out for you.',
  'lesson.do.show': 'Take me to the ropes',
  'lesson.do.more': 'You can also',
  'lesson.do.carry': 'pick an object up and let it go wherever you like',
  'lesson.do.height': 'pull the beam up or down to change the height',
  'lesson.do.choose': 'hang up something else: choose it on the paper tags',
  'lesson.do.slow': 'choose {speed} to watch the fall in slow motion',

  'lesson.explain.title': 'What just happened',
  'lesson.explain.empty':
    'Nothing has landed yet. Drop both objects first. Then you will find out here what your own drop showed.',
  'lesson.explain.fallTimes': 'How long each one fell',
  'lesson.explain.gap': 'Difference',
  'lesson.explain.from': 'from {height}',
  'lesson.explain.believedTitle': 'And in the world people believed in?',
  'lesson.explain.believed':
    'When the {heavy} lands, the {light} has sunk only {sunk}. It would need {time} for the whole way. In your real drop it needed {real}.',
  'lesson.explain.believedStill':
    'When the {heavy} lands, the {light} has hardly left its place. It would need {time} for the whole way. In your real drop it needed {real}.',
  'lesson.explain.believedNote':
    'These numbers are our own simple reading of the old belief: twice the weight, twice the speed. Aristotle never worked them out like this.',
  'lesson.explain.old': 'See it the way people used to think',
  'lesson.explain.feather': 'Try the feather',

  'lesson.deep.title': 'Dig deeper',
  'lesson.deep.note': 'with formulas',
  'lesson.deep.example': 'An example with numbers',
  'lesson.deep.simplified': 'Where the model is simpler than nature',

  'lesson.story.title': 'The true story',

  'lesson.change.title': 'How it changed the world',

  'lesson.next': 'Read on: {title}',
  'lesson.toEratosthenes': 'To Eratosthenes, who measured the Earth',
  'lesson.sources': 'Sources',
  'lesson.source': 'Source {number}: {label}',

  'lesson.prompt.guess': 'Which one lands first?',
  'lesson.prompt.do': 'Now cut the ropes',
  'lesson.prompt.falling': 'Watch the ground…',
  'lesson.prompt.together': 'Almost a tie! See why',
  'lesson.prompt.apart': 'Not together! See why',
  'lesson.prompt.landed': 'Both have landed. See why',

  'world.label': 'Which world to show',
  'world.real': 'Reality',
  'world.believed': 'What people believed',
  'world.imagined': 'imagined',
} as const;
