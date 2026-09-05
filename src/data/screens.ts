/**
 * Mock screens, authored as geometry rather than drawn as pictures.
 *
 * The interface vocabulary is the one part of the catalog you cannot honestly
 * test with prose alone: knowing the definition of a popover and recognising
 * one on a screen next to a dropdown are different abilities, and only the
 * second one is any use in a design review. So a screen is a labelling puzzle
 * — here is a plausible product surface, name its parts.
 *
 * Three rules make this work, and each has a test in `screens.test.ts`:
 *
 *  1. **A region's drawn text never contains its own concept's name.** A
 *     dropdown labelled "Daily digest" is a question; one labelled "Dropdown"
 *     is an answer key. This is the same rule `hideTitle` enforces for prose,
 *     applied to pixels.
 *  2. **No concept appears twice on one screen.** Two regions with the same
 *     answer make the puzzle ungradeable, because the learner cannot know
 *     which marker wanted which.
 *  3. **Geometry is data, not SVG.** Regions carry a box and a rendering
 *     style; the renderer draws them from design tokens. That is what keeps
 *     the screens legible in every theme and correct in dark mode, rather than
 *     baking a palette into a drawing.
 *
 * Coordinates are in a fixed 320 x 200 space. Nothing is pixel-perfect and
 * nothing needs to be: the puzzle is about which part is which, not about
 * whether the corner radius is right.
 */

/** How the wireframe renderer draws a box. Styling comes from tokens, not from here. */
export type RegionStyle =
  | 'surface' // a container resting on the page
  | 'float' // a surface lifted above the page: menus, dialogs, tips
  | 'field' // an input or a closed control
  | 'button' // a filled action
  | 'danger' // a filled action that destroys something
  | 'chip' // a small rounded marker
  | 'text' // a line of interface text
  | 'rows' // repeated horizontal lines, for tabular content
  | 'bars'; // grey placeholder blocks, for content that has not arrived

export type ScreenBox = { x: number; y: number; w: number; h: number };

/** A part of the screen the learner has to name. */
export type ScreenRegion = ScreenBox & {
  /** The concept this region is an instance of. Must be a real term id. */
  termId: string;
  style: RegionStyle;
  /**
   * Product words drawn inside the box. Never the concept's own name — see
   * rule 1 above; a test scans every one of these.
   */
  label?: string;
  /** Why this region is that concept. Withheld until the learner commits. */
  note: string;
};

/** Drawn for realism, never labelled. Gives the puzzle somewhere to hide. */
export type ScreenChrome = ScreenBox & { style: RegionStyle; label?: string };

export type MockScreen = {
  id: string;
  title: string;
  /** What this screen is, in product language, so the puzzle has a setting. */
  caption: string;
  chrome: ScreenChrome[];
  regions: ScreenRegion[];
};

export const SCREEN_WIDTH = 320;
export const SCREEN_HEIGHT = 200;

export const mockScreens: MockScreen[] = [
  {
    id: 'notification-settings',
    title: 'A settings page',
    caption: 'Somebody is changing how often they hear from the product.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 18, style: 'text', label: 'Fleet' },
      { x: 24, y: 44, w: 90, h: 8, style: 'text', label: 'Email address' },
      { x: 24, y: 96, w: 90, h: 8, style: 'text', label: 'How often' },
      { x: 104, y: 160, w: 54, h: 18, style: 'field', label: 'Cancel' },
    ],
    regions: [
      {
        termId: 'breadcrumb', x: 12, y: 22, w: 150, h: 10, style: 'text', label: 'Settings › Notifications',
        note: 'Every ancestor is a link, and it says where this page sits rather than how you got here.',
      },
      {
        termId: 'panel', x: 12, y: 36, w: 200, h: 152, style: 'surface',
        note: 'A bounded region grouping everything about one subject, with its own edge and heading.',
      },
      {
        termId: 'form-field', x: 24, y: 56, w: 176, h: 26, style: 'field', label: 'sam@example.com',
        note: 'The whole unit: the label above, the control, and the space where its message will go.',
      },
      {
        termId: 'dropdown', x: 24, y: 108, w: 112, h: 20, style: 'field', label: 'Once a day  ▾',
        note: 'Closed until asked, then a short list of values. The chevron is the only sign it holds more.',
      },
      {
        termId: 'primary-action', x: 24, y: 160, w: 70, h: 18, style: 'button', label: 'Save',
        note: 'One filled control among outlined ones: the thing you are most expected to do here.',
      },
      {
        termId: 'toast', x: 222, y: 24, w: 86, h: 26, style: 'float', label: 'Changes saved',
        note: 'Brief, self-dismissing, at the edge — confirmation that does not interrupt anything.',
      },
    ],
  },

  {
    id: 'floating-surfaces',
    title: 'Four things that float',
    caption: 'The screen every design review argues about. All four hover above the page and none of them are the same thing.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Schedule' },
      { x: 20, y: 30, w: 60, h: 8, style: 'text', label: 'Start date' },
      { x: 150, y: 30, w: 40, h: 8, style: 'text', label: 'Status' },
      { x: 286, y: 24, w: 22, h: 18, style: 'field', label: '⋯' },
      { x: 20, y: 140, w: 288, h: 56, style: 'rows' },
    ],
    regions: [
      {
        termId: 'form-field', x: 20, y: 42, w: 110, h: 20, style: 'field', label: '12 March 2026',
        note: 'A labelled input holding a value the learner typed or picked. It is not floating at all.',
      },
      {
        termId: 'popover', x: 20, y: 66, w: 110, h: 66, style: 'float', label: 'M T W T F S S',
        note: 'Anchored to the control that opened it, and holding content rather than a list of choices.',
      },
      {
        termId: 'dropdown', x: 150, y: 42, w: 92, h: 20, style: 'field', label: 'Scheduled  ▾',
        note: 'Still closed. It is a control offering a short list of values, not a surface.',
      },
      {
        termId: 'tooltip', x: 250, y: 4, w: 58, h: 16, style: 'float', label: 'More actions',
        note: 'A label on hover, naming a control that has no words of its own. It holds nothing clickable.',
      },
      {
        termId: 'menu', x: 244, y: 46, w: 66, h: 52, style: 'float', label: 'Rename\nDuplicate\nDelete',
        note: 'Things that happen when clicked, not values to store. That is what separates it from the control on the left.',
      },
    ],
  },

  {
    id: 'job-queue',
    title: 'A queue somebody works all day',
    caption: 'The dispatch screen an operator lives in from seven until four.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Dispatch' },
      { x: 12, y: 62, w: 296, h: 1, style: 'text' },
      { x: 20, y: 50, w: 60, h: 8, style: 'text', label: 'Job' },
      { x: 130, y: 50, w: 50, h: 8, style: 'text', label: 'Driver' },
      { x: 210, y: 50, w: 50, h: 8, style: 'text', label: 'Due' },
    ],
    regions: [
      {
        termId: 'breadcrumb', x: 12, y: 18, w: 110, h: 10, style: 'text', label: 'Fleet › Today',
        note: 'Two levels up, both clickable. On a screen this deep it is the only way back.',
      },
      {
        termId: 'tabs', x: 12, y: 32, w: 150, h: 14, style: 'text', label: 'All    Mine    Unassigned',
        note: 'Three peer views of the same region, one shown at a time. None of them depends on another.',
      },
      {
        termId: 'primary-action', x: 250, y: 30, w: 58, h: 18, style: 'button', label: 'New job',
        note: 'The single filled control on the screen. Everything else here is a row or a filter.',
      },
      {
        termId: 'data-table', x: 12, y: 46, w: 296, h: 142, style: 'rows',
        note: 'Rows, columns, selection and sorting. Every pixel of padding here costs the operator a scroll.',
      },
      {
        termId: 'badge', x: 258, y: 70, w: 44, h: 12, style: 'chip', label: 'Overdue',
        note: 'Status carried on the row itself, so nobody has to open a record to see it.',
      },
    ],
  },

  {
    id: 'delete-organisation',
    title: 'The last thing before something irreversible',
    caption: 'An administrator is about to remove an organisation and everything in it.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 200, style: 'text' },
      { x: 84, y: 62, w: 150, h: 8, style: 'text', label: 'This cannot be undone.' },
      { x: 84, y: 76, w: 130, h: 8, style: 'text', label: 'Type the name to continue:' },
      { x: 84, y: 130, w: 54, h: 18, style: 'field', label: 'Cancel' },
    ],
    regions: [
      {
        termId: 'confirmation-dialog', x: 70, y: 40, w: 180, h: 120, style: 'float', label: 'Remove Northwind Haulage?',
        note: 'It blocks everything behind it and asks for the intent a second time. The friction is the feature.',
      },
      {
        termId: 'form-field', x: 84, y: 92, w: 152, h: 22, style: 'field', label: 'Northwind Haul…',
        note: 'Typing the name is what turns a reflex click into a deliberate act.',
      },
      {
        termId: 'destructive-action', x: 156, y: 130, w: 80, h: 18, style: 'danger', label: 'Remove',
        note: 'A different colour from every other control, because it is the only one nobody can take back.',
      },
      {
        termId: 'tooltip', x: 144, y: 108, w: 92, h: 16, style: 'float', label: 'Name must match',
        note: 'It explains why the control below is unavailable — information the control itself has no room for.',
      },
    ],
  },

  {
    id: 'first-login',
    title: 'The very first screen',
    caption: 'A customer has just been given a login and there is nothing in their account yet.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Fleet' },
      { x: 96, y: 84, w: 128, h: 8, style: 'text', label: 'Nothing here yet' },
      { x: 84, y: 98, w: 152, h: 8, style: 'text', label: 'Vehicles you import will appear here.' },
    ],
    regions: [
      {
        termId: 'breadcrumb', x: 12, y: 20, w: 100, h: 10, style: 'text', label: 'Fleet › Vehicles',
        note: 'Still worth drawing when the page is bare: it says where the visitor has arrived.',
      },
      {
        termId: 'tabs', x: 12, y: 34, w: 130, h: 14, style: 'text', label: 'Active    Retired',
        note: 'Peer views, both of which happen to be bare on a brand new account.',
      },
      {
        termId: 'empty-state', x: 60, y: 56, w: 200, h: 100, style: 'surface',
        note: 'What the screen shows when there is nothing to show, and what it asks the visitor to do about it.',
      },
      {
        termId: 'primary-action', x: 118, y: 122, w: 84, h: 20, style: 'button', label: 'Import vehicles',
        note: 'The one route out of a bare screen. Without it this is just a blank rectangle.',
      },
    ],
  },

  {
    id: 'still-loading',
    title: 'A screen that has not arrived yet',
    caption: 'The records are on their way and the page has to say something in the meantime.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Fleet' },
      { x: 12, y: 62, w: 296, h: 1, style: 'text' },
    ],
    regions: [
      {
        termId: 'tabs', x: 12, y: 32, w: 150, h: 14, style: 'text', label: 'All    Mine    Unassigned',
        note: 'Drawn immediately, because the shape of the page is known before its contents are.',
      },
      {
        termId: 'primary-action', x: 250, y: 30, w: 58, h: 18, style: 'button', label: 'New job',
        note: 'Also available immediately: it does not depend on anything still in flight.',
      },
      {
        termId: 'skeleton-screen', x: 12, y: 70, w: 296, h: 116, style: 'bars',
        note: 'Grey shapes in the layout the content will occupy, so nothing moves when it lands.',
      },
      {
        termId: 'badge', x: 258, y: 20, w: 44, h: 12, style: 'chip', label: '3 new',
        note: 'A count attached to something else, arriving before the list it counts.',
      },
    ],
  },

  {
    id: 'rejected-form',
    title: 'A form that has said no',
    caption: 'Somebody has typed an address the product will not accept.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Add a driver' },
      { x: 30, y: 46, w: 60, h: 8, style: 'text', label: 'Full name' },
      { x: 30, y: 96, w: 60, h: 8, style: 'text', label: 'Email' },
      { x: 30, y: 148, w: 150, h: 8, style: 'text', label: 'They will be sent an invitation.' },
    ],
    regions: [
      {
        termId: 'panel', x: 16, y: 26, w: 288, h: 160, style: 'surface',
        note: 'One bounded region holding everything about a single subject.',
      },
      {
        termId: 'form-field', x: 30, y: 58, w: 180, h: 22, style: 'field', label: 'Sam Okonjo',
        note: 'Label, control and message space travelling together as one unit.',
      },
      {
        termId: 'inline-validation', x: 30, y: 130, w: 180, h: 12, style: 'text', label: 'That address is missing an @',
        note: 'Beside the input that caused it, at a moment when it is still easy to fix.',
      },
      {
        termId: 'primary-action', x: 230, y: 160, w: 60, h: 18, style: 'button', label: 'Invite',
        note: 'The filled control the whole page exists to lead somebody to.',
      },
    ],
  },

  {
    id: 'filters-on-a-narrow-screen',
    title: 'Filters on a phone',
    caption: 'There is no room for a sidebar, so the filters have to arrive from somewhere.',
    chrome: [
      { x: 0, y: 0, w: 320, h: 16, style: 'text', label: 'Vehicles' },
      { x: 200, y: 60, w: 90, h: 8, style: 'text', label: 'Depot' },
      { x: 200, y: 96, w: 90, h: 8, style: 'text', label: 'Status' },
    ],
    regions: [
      {
        termId: 'drawer', x: 190, y: 16, w: 130, h: 184, style: 'float',
        note: 'It slid in from an edge over the page, and can be pushed straight back off it.',
      },
      {
        termId: 'data-table', x: 0, y: 30, w: 182, h: 160, style: 'rows',
        note: 'Still there behind the sliding surface, which is the entire reason for sliding rather than navigating.',
      },
      {
        termId: 'dropdown', x: 200, y: 72, w: 100, h: 18, style: 'field', label: 'Manchester  ▾',
        note: 'A short list of values, closed until asked. Both filters here are one.',
      },
      {
        termId: 'primary-action', x: 200, y: 168, w: 100, h: 20, style: 'button', label: 'Show 41 results',
        note: 'The single filled control, and it tells you what will happen before you press it.',
      },
      {
        termId: 'badge', x: 148, y: 20, w: 30, h: 12, style: 'chip', label: '2',
        note: 'A count of active filters, attached to the control that opened this surface.',
      },
    ],
  },
];

export const screenById = new Map(mockScreens.map((screen) => [screen.id, screen]));

const screensByTerm = (() => {
  const index = new Map<string, MockScreen[]>();
  for (const screen of mockScreens) {
    for (const region of screen.regions) {
      const list = index.get(region.termId) ?? [];
      if (!list.includes(screen)) list.push(screen);
      index.set(region.termId, list);
    }
  }
  return index;
})();

/** Screens containing this concept, the only source for a labelling drill. */
export function screensFor(termId: string): MockScreen[] {
  return screensByTerm.get(termId) ?? [];
}

/** Every concept any screen can test. */
export const screenTermIds = new Set(screensByTerm.keys());
