import { useState } from 'react';
import { draftReport, saveReport } from '../api/api.js';
import { useAction } from '../hooks/useAction.js';
import { useName } from '../hooks/useName.js';
import Icon from './Icon.jsx';
import Preview from './Preview.jsx';
import { ErrorBanner } from './StateViews.jsx';

const MAX = 8000;
const REPLACE = 'Replace what you have written with a new draft?';

const FACTS =
  "Groq drafts from recorded facts only. Anything it couldn't know says TBD.";
const LOCKED = 'This incident is open. Resolve it to write the postmortem.';

const useEditor = ({ _id, postmortem }) => {
  const [name] = useName();
  const [saved, setSaved] = useState(postmortem?.content ?? '');
  const [content, setContent] = useState(saved);
  const [generatedAt, setTime] = useState(undefined);
  const drafting = useAction(async () => {
    if (content.trim() && !window.confirm(REPLACE)) return;
    const draft = await draftReport(_id);
    setContent(draft.markdown);
    setTime(draft.generatedAt);
  });
  const saving = useAction(async () => {
    await saveReport(_id, {
      content,
      generatedAt,
      by: name.trim() || undefined,
    });
    setSaved(content);
  });
  return { content, setContent, saved, drafting, saving };
};

function Editor({ content, onChange, isLocked }) {
  return (
    <div className="card flex min-w-0 flex-col overflow-hidden">
      <div className="border-hair flex items-center justify-between border-b px-4 py-3">
        <label htmlFor="markdown" className="font-semibold">
          Markdown
        </label>
        <span className="text-faint text-xs">{`${content.length.toLocaleString('en')} / 8,000`}</span>
      </div>
      <textarea
        id="markdown"
        rows={26}
        readOnly={isLocked}
        maxLength={MAX}
        value={content}
        onChange={(event) => onChange(event.target.value)}
        className="flex-1 resize-y p-4 font-mono text-[0.7812rem] leading-relaxed -outline-offset-2"
      />
    </div>
  );
}

const toLabel = (isDrafting, content) => {
  if (isDrafting) return 'Drafting…';
  return content.trim() ? 'Redraft with Groq' : 'Draft with Groq';
};

function Toolbar({ editor, isOpen, isBusy }) {
  const { content, saved, drafting, saving } = editor;
  const isSaved = content === saved;
  const isEmpty = !content.trim();
  return (
    <div className="bg-panel border-hair flex flex-wrap items-center gap-3 rounded-[0.875rem] border px-4 py-3 text-[0.8125rem]">
      <p className="min-w-0 flex-1 basis-60">{isOpen ? LOCKED : FACTS}</p>
      {!isEmpty && (
        <span role="status" className="text-soft">
          {isSaved ? 'All changes saved' : 'Not saved yet'}
        </span>
      )}
      <button
        type="button"
        disabled={isBusy || isOpen}
        onClick={drafting.run}
        className="btn-small"
      >
        <Icon name="spark" size={14} />
        {toLabel(drafting.busy, content)}
      </button>
      <button
        type="button"
        disabled={isBusy || isOpen || isSaved || isEmpty}
        onClick={saving.run}
        className="btn-dark min-h-9"
      >
        Save postmortem
      </button>
    </div>
  );
}

export default function PostmortemEditor({ incident }) {
  const editor = useEditor(incident);
  const { content, setContent, drafting, saving } = editor;
  const isOpen = incident.status === 'open';
  const isBusy = drafting.busy || saving.busy;
  return (
    <>
      <Toolbar editor={editor} isOpen={isOpen} isBusy={isBusy} />
      <ErrorBanner error={drafting.error ?? saving.error} />
      <div className="pair items-stretch">
        <Editor
          content={content}
          onChange={setContent}
          isLocked={isBusy || isOpen}
        />
        <Preview content={content} />
      </div>
    </>
  );
}
