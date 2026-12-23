import { indentWithTab } from '@codemirror/commands';
import { cpp } from '@codemirror/lang-cpp';
import { java } from '@codemirror/lang-java';
import { javascript } from '@codemirror/lang-javascript';
import { Prec } from '@codemirror/state';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import { basicSetup, EditorView } from 'codemirror';
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';

const LANGUAGES = { js: javascript, java, cpp };
export type Language = keyof typeof LANGUAGES;

interface Props {
  /** Fixed for the life of the editor: give it a new `key` to change the language. */
  language: Language;
  value: string;
  onChange: (value: string) => void;
  onRun: () => void;
  ref?: Ref<EditorHandle>;
}

export interface EditorHandle {
  /** Types text at the cursor. */
  insert: (text: string) => void;
}

/** CodeMirror with line numbers and highlighting. Press Escape then Tab to leave it by keyboard. */
export function CodeEditor({ language, value, onChange, onRun, ref }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  // The editor is created once, so it reads the latest callbacks from here.
  const latest = useRef({ onChange, onRun });
  latest.current = { onChange, onRun };

  useEffect(() => {
    const editor = new EditorView({
      parent: host.current!,
      doc: value,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (latest.current.onRun(), true) }])),
        basicSetup,
        keymap.of([indentWithTab]),
        LANGUAGES[language](),
        matchMedia('(prefers-color-scheme: dark)').matches ? oneDark : [],
        EditorView.contentAttributes.of({ 'aria-label': 'Your code' }),
        EditorView.updateListener.of((u) => {
          if (u.docChanged) latest.current.onChange(u.state.doc.toString());
        }),
      ],
    });
    view.current = editor;
    return () => editor.destroy();
  }, []);

  // Outside changes (reset, another problem) replace the text.
  useEffect(() => {
    const editor = view.current;
    if (editor && value !== editor.state.doc.toString()) {
      editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: value } });
    }
  }, [value]);

  useImperativeHandle(ref, () => ({
    insert(text) {
      const editor = view.current;
      if (!editor) return;
      editor.dispatch(editor.state.replaceSelection(text), { scrollIntoView: true });
      editor.focus();
    },
  }));

  return <div className="editor" ref={host} />;
}
