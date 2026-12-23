import { marked } from 'marked';

/** A note as HTML. The answer to its question stays folded, so you can try first. */
export function noteHtml(body: string): string {
  const [text, answer] = body.split(/^\*\*Answer:\*\* /m);
  const html = (md: string) => marked.parse(md, { async: false, breaks: true });
  return answer ? `${html(text)}<details class="answer"><summary>Show answer</summary>${html(answer)}</details>` : html(text);
}
