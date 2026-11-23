export type SolidBackgroundCover = {
  background: string;
  ink: string;
  dateStyle: 'condensed' | 'sans' | 'serif' | 'script';
};

// Match the cover's background (or a neutral fill for transparent product shots)
// and its lettering while displaying the original artwork.
export const solidBackgroundCovers: Readonly<Partial<Record<string, SolidBackgroundCover>>> = {
  'story-begins': { background: '#ffffff', ink: '#a1225a', dateStyle: 'script' },
  'page-two': { background: '#ffffff', ink: '#086772', dateStyle: 'sans' },
  'lane-two': { background: '#e95429', ink: '#1a0803', dateStyle: 'condensed' },
  signal: { background: '#0a1d3b', ink: '#f091af', dateStyle: 'condensed' },
  'twice-jp': { background: '#f4a8c2', ink: '#243562', dateStyle: 'sans' },
  twicetagram: { background: '#edeff0', ink: '#154f7c', dateStyle: 'script' },
  'merry-happy': { background: '#027953', ink: '#fff8de', dateStyle: 'serif' },
  'what-is-love': { background: '#fbf4f9', ink: '#821645', dateStyle: 'sans' },
  'yes-or-yes': { background: '#efeff9', ink: '#aa1019', dateStyle: 'script' },
  'more-and-more': { background: '#050306', ink: '#e9ca79', dateStyle: 'serif' },
  'eyes-wide-open': { background: '#cbc8c3', ink: '#303030', dateStyle: 'serif' },
  'cry-for-me': { background: '#000000', ink: '#f17f91', dateStyle: 'serif' },
  'taste-of-love': { background: '#ffffff', ink: '#173c87', dateStyle: 'serif' },
  'twice-four': { background: '#d1e8ee', ink: '#204853', dateStyle: 'sans' },
  'between': { background: '#f1d7bc', ink: '#6b2438', dateStyle: 'condensed' },
  'twice-five': { background: '#ffffff', ink: '#a73b06', dateStyle: 'condensed' },
  'ten': { background: '#f9f9f9', ink: '#831f25', dateStyle: 'condensed' },

  'seventeen-boys-be': { background: '#f8b8c8', ink: '#703444', dateStyle: 'sans' },
  'seventeen-love-letter': { background: '#f9dae0', ink: '#8a3a57', dateStyle: 'script' },
  'seventeen-going-seventeen': { background: '#c8c4a9', ink: '#28241a', dateStyle: 'serif' },
  'seventeen-al1': { background: '#f6f3f1', ink: '#30241e', dateStyle: 'sans' },
  'seventeen-teen-age': { background: '#f5f5f5', ink: '#263f71', dateStyle: 'condensed' },
  'seventeen-directors-cut': { background: '#f4f4f1', ink: '#384444', dateStyle: 'sans' },
  'seventeen-you-make-my-day': { background: '#d985a9', ink: '#302947', dateStyle: 'sans' },
  'seventeen-you-made-my-dawn': { background: '#d7d7d7', ink: '#2b365a', dateStyle: 'sans' },
  'seventeen-an-ode': { background: '#cfcde5', ink: '#272536', dateStyle: 'serif' },
  'seventeen-heng-garae': { background: '#050801', ink: '#e9ac63', dateStyle: 'script' },
  'seventeen-attacca': { background: '#d0131a', ink: '#fff1eb', dateStyle: 'serif' },
  'seventeen-sector-17': { background: '#ffd253', ink: '#155e30', dateStyle: 'serif' },

  'blackpink-square-one': { background: '#f4a7b9', ink: '#191014', dateStyle: 'sans' },
  'blackpink-square-two': { background: '#151515', ink: '#f4a7b9', dateStyle: 'sans' },
  'blackpink-square-up': { background: '#ed98a9', ink: '#361d2a', dateStyle: 'sans' },
  'blackpink-kill-this-love': { background: '#f6c4cd', ink: '#61243e', dateStyle: 'serif' },
  'blackpink-ice-cream': { background: '#f07b8f', ink: '#30151c', dateStyle: 'script' },
  'blackpink-the-album': { background: '#150a0e', ink: '#f9a1b6', dateStyle: 'serif' },
  'blackpink-pink-venom': { background: '#000000', ink: '#e38aa0', dateStyle: 'serif' },
  'blackpink-born-pink': { background: '#e8e8e8', ink: '#814657', dateStyle: 'serif' },

  'itzy-me': { background: '#0c2a60', ink: '#ffb259', dateStyle: 'script' },
  'itzy-gold': { background: '#edebee', ink: '#85234e', dateStyle: 'sans' },
  'itzy-girls-will-be-girls': { background: '#a2b8b9', ink: '#0c0e0e', dateStyle: 'script' },
  'itzy-motto': { background: '#d6d6d6', ink: '#205b66', dateStyle: 'sans' },

  'ilife-idol-life-starter-pack': { background: '#ffffff', ink: '#7d3467', dateStyle: 'sans' },
  'ilife-booster-pack': { background: '#ffb4e3', ink: '#46225e', dateStyle: 'condensed' },
  'ilife-nobishiro-glitter': { background: '#ffe7f3', ink: '#5d4387', dateStyle: 'script' },

  'izna-n-a': { background: '#fefad5', ink: '#231918', dateStyle: 'condensed' },
  'izna-beep': { background: '#4dafe2', ink: '#4c0f25', dateStyle: 'sans' },
};
