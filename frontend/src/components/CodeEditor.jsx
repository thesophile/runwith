import { useEffect, useRef } from 'react';
import CodeMirror from 'codemirror';
import 'codemirror/lib/codemirror.css';
import 'codemirror/mode/python/python';
import 'codemirror/theme/monokai.css';
import 'codemirror/theme/eclipse.css';
import 'codemirror/addon/comment/comment';
import 'codemirror/addon/dialog/dialog.css';
import 'codemirror/addon/dialog/dialog';
import 'codemirror/addon/search/searchcursor';
import 'codemirror/addon/search/search';
import 'codemirror/addon/hint/show-hint.css';
import 'codemirror/addon/hint/show-hint';

export default function CodeEditor({
  value,
  onChange,
  theme = 'runwith-dark',
  editorRef,
}) {
  const containerRef = useRef(null);
  const cmRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return;

    const cm = CodeMirror(containerRef.current, {
      value: value || '',
      mode: 'python',
      lineNumbers: true,
      tabSize: 4,
      theme,
      extraKeys: {
        'Ctrl-Space': 'autocomplete',
        'Ctrl-Shift-F': 'replace',
        'Ctrl-/': 'toggleComment',
      },
    });

    cm.on('change', (instance) => {
      onChangeRef.current?.(instance.getValue());
    });

    cmRef.current = cm;
    if (editorRef) {
      editorRef.current = cm;
    }

    return () => {
      if (editorRef) {
        editorRef.current = null;
      }
      cmRef.current = null;
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const cm = cmRef.current;
    if (cm && value !== cm.getValue()) {
      const cursor = cm.getCursor();
      cm.setValue(value || '');
      cm.setCursor(cursor);
    }
  }, [value]);

  useEffect(() => {
    if (cmRef.current) {
      cmRef.current.setOption('theme', theme);
    }
  }, [theme]);

  return <div className="editor-wrapper" ref={containerRef} />;
}
