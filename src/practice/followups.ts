export interface FollowUp {
  q: string;
  a: string;
}

/** The "- Question? Answer." or "- Problem. Answer." lines under **Follow-up questions:** in a note. */
export function followUps(body: string): FollowUp[] {
  const block = body.split('**Follow-up questions:**')[1] ?? '';
  return [...block.matchAll(/^- (.+?[?.]) (.+)$/gm)].map((m) => ({ q: m[1], a: m[2] }));
}
