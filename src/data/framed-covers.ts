export type FramedCover = {
  background: string;
  ink: string;
  dateStyle: 'condensed' | 'sans' | 'serif' | 'script';
};

// These covers place portraits inside frames on a solid ground. Use the actual
// cover as the image and match its ground and lettering in the surrounding layout.
export const framedCovers: Readonly<Partial<Record<string, FramedCover>>> = {
  'story-begins': { background: '#ffffff', ink: '#a1225a', dateStyle: 'script' },
  'page-two': { background: '#ffffff', ink: '#086772', dateStyle: 'sans' },
  'lane-two': { background: '#e95429', ink: '#1a0803', dateStyle: 'condensed' },
  signal: { background: '#0a1d3b', ink: '#f091af', dateStyle: 'condensed' },
  'twice-jp': { background: '#f4a8c2', ink: '#243562', dateStyle: 'sans' },
  twicetagram: { background: '#edeff0', ink: '#154f7c', dateStyle: 'script' },
  'merry-happy': { background: '#027953', ink: '#fff8de', dateStyle: 'serif' },
  'what-is-love': { background: '#fbf4f9', ink: '#821645', dateStyle: 'sans' },
  'taste-of-love': { background: '#ffffff', ink: '#173c87', dateStyle: 'serif' },
  'twice-four': { background: '#d1e8ee', ink: '#204853', dateStyle: 'sans' },
  'twice-five': { background: '#ffffff', ink: '#a73b06', dateStyle: 'condensed' },
  'itzy-me': { background: '#0c2a60', ink: '#ffb259', dateStyle: 'script' },
  'seventeen-boys-be': { background: '#f8b8c8', ink: '#703444', dateStyle: 'sans' },
  'seventeen-going-seventeen': { background: '#c8c4a9', ink: '#28241a', dateStyle: 'serif' },
  'seventeen-love-letter': { background: '#f9dae0', ink: '#8a3a57', dateStyle: 'script' },
  'seventeen-an-ode': { background: '#cfcde5', ink: '#272536', dateStyle: 'serif' },
};
