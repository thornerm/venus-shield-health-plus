import ReactMarkdown from 'react-markdown';
import ToolCallDisplay from '@/components/agents/ToolCallDisplay';

const markdownComponents = {
  p: (props) => <p className="mb-2 last:mb-0 leading-relaxed" {...props} />,
  ul: (props) => <ul className="mb-2 list-disc space-y-1 pl-4" {...props} />,
  ol: (props) => <ol className="mb-2 list-decimal space-y-1 pl-4" {...props} />,
  li: (props) => <li className="leading-relaxed" {...props} />,
  strong: (props) => <strong className="font-semibold text-foreground" {...props} />,
  h3: (props) => <h3 className="mb-1 mt-3 text-[12.5px] font-semibold text-foreground" {...props} />,
  code: (props) => <code className="rounded-[2px] bg-muted px-1 py-0.5 font-mono text-[11px]" {...props} />,
  a: (props) => <a className="text-primary underline" target="_blank" rel="noreferrer" {...props} />,
};

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const content = message.content || '';

  return (
    <div className={isUser ? 'flex justify-end' : 'flex justify-start'}>
      <div className={isUser ? 'max-w-[85%]' : 'w-full max-w-[92%]'}>
        <div
          className={
            isUser
              ? 'rounded-lg bg-primary px-3.5 py-2.5 text-[12.5px] leading-relaxed text-primary-foreground'
              : 'rounded-lg border border-border bg-card px-3.5 py-2.5 text-[12.5px] text-foreground'
          }
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            content && (
              <div className="text-[12.5px]">
                <ReactMarkdown components={markdownComponents}>{content}</ReactMarkdown>
              </div>
            )
          )}
        </div>
        {message.tool_calls?.map((toolCall, i) => <ToolCallDisplay key={i} toolCall={toolCall} />)}
      </div>
    </div>
  );
}