// Aurralis Montessori Brand Palette — derived from the official logo
// Teal (#4BBFBF) · Navy (#1E3770) · Purple (#7B5BA4) · Magenta (#C8399A)
export const Colors = {
  // Brand palette
  cream:    '#F0F9F9',   // soft teal-tinted surface (replaces warm cream)
  sage:     '#4BBFBF',   // Aurralis teal — primary accent & active states
  charcoal: '#1E3770',   // Aurralis deep navy — text & dark UI
  blue:     '#7B5BA4',   // Aurralis purple — secondary accent
  pink:     '#C8399A',   // Aurralis magenta — highlights & CTAs
  white:    '#FFFFFF',

  // Semantic (unchanged — these are functional, not brand)
  success:      '#10B981',
  warning:      '#F59E0B',
  error:        '#EF4444',
  errorLight:   '#FEF2F2',
  errorBorder:  '#FECACA',

  // Pre-built transparency helpers (append to Colors.X for inline styles)
  sageLight:     '#4BBFBF20',  // teal 12 % — card tints
  charcoalLight: '#1E377010',  // navy 6  % — subtle borders
  charcoalMid:   '#1E377040',  // navy 25 % — placeholder text
  pinkLight:     '#C8399A20',  // magenta 12 % — soft highlight fills
  pinkBorder:    '#C8399A30',  // magenta 19 % — highlight borders
} as const;

export type ColorKey = keyof typeof Colors;
