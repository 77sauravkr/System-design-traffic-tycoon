/** Line icons in the style of SF Symbols, drawn here so there is nothing to download. */
const PATHS = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9a1 1 0 0 0 1 1H10v-5h4v5h3.5a1 1 0 0 0 1-1v-9',
  game: 'M7 7h10a5 5 0 0 1 5 5v1a4 4 0 0 1-7 2.6H9A4 4 0 0 1 2 13v-1a5 5 0 0 1 5-5ZM7.5 10v4M5.5 12h4M16 11h.01M18.5 13h.01',
  notes: 'M12 6c-2-1.5-4.5-2-8-2v14c3.500 0 6 .5 8 2 2-1.5 4.500-2 8-2V4c-3.500 0-6 .5-8 2Zm0 0v14',
  lab: 'M9 8 4 12l5 4M15 8l5 4-5 4',
  practice: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9Zm0-4.500h.01',
  plan: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1ZM4 10h16M8 3v4M16 3v4',
  lld: 'M4 4h7v7H4zM13 13h7v7h-7zM11 7.500h5.500V13',
};
export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={PATHS[name]} />
  </svg>
);
