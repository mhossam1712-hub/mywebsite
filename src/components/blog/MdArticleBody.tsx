import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

type MdArticleBodyProps = {
  body: string;
  isArabic: boolean;
};

export function MdArticleBody({ body, isArabic }: MdArticleBodyProps) {
  return (
    <div
      className={`journal-prose mt-10 max-w-3xl ${isArabic ? 'ms-auto text-right' : ''}`}
      dir={isArabic ? 'rtl' : 'ltr'}
      lang={isArabic ? 'ar' : 'en'}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
    </div>
  );
}
