import { Children } from 'react';
import Markdown from 'react-markdown';

const mark = (children) =>
  Children.map(children, (child) =>
    typeof child === 'string'
      ? child.split(/\b(TBD)\b/).map((part, index) =>
          part === 'TBD' ? (
            <span key={index} className="pill bg-yellow-100 text-yellow-800">
              TBD
            </span>
          ) : (
            part
          ),
        )
      : child,
  );

const COMPONENTS = {
  p: ({ children }) => <p>{mark(children)}</p>,
  li: ({ children }) => <li>{mark(children)}</li>,
};

export default function Preview({ content }) {
  return (
    <article className="card flex min-w-0 flex-col overflow-hidden">
      <h2 className="border-hair border-b px-4 py-3 font-sans text-sm">
        Preview
      </h2>
      <div className="markdown px-5.5 py-4.5 wrap-anywhere">
        {content.trim() ? (
          <Markdown components={COMPONENTS} disallowedElements={['img']}>
            {content}
          </Markdown>
        ) : (
          <p className="text-soft">
            Nothing to preview yet. Draft it with Groq, or start typing.
          </p>
        )}
      </div>
    </article>
  );
}
