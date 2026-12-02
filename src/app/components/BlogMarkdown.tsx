import Markdown from "react-markdown";

export default function BlogMarkdown({ body }: { body: string }) {
  return <div className="blog-markdown"><Markdown skipHtml>{body}</Markdown></div>;
}
