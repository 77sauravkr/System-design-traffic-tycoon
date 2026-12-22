/** The notes in content/ are the syllabus: one `# Section` per file, one `## Topic` each. */
export interface Note {
  track: 'HLD' | 'LLD';
  section: string;
  title: string;
  body: string;
}

const files = import.meta.glob<string>('../../content/*.md', { query: '?raw', import: 'default', eager: true });

export function parseNotes(text: string): Note[] {
  const [head, ...topics] = text.split(/^## /m);
  const [track, section] = head.replace(/^# /, '').trim().split(': ');
  return topics.map((topic) => {
    const end = topic.indexOf('\n');
    return { track: track as Note['track'], section, title: topic.slice(0, end).trim(), body: topic.slice(end + 1).trim() };
  });
}

export const NOTES: Note[] = Object.keys(files)
  .sort()
  .flatMap((path) => parseNotes(files[path]));
