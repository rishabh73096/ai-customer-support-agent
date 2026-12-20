"use client";

function isSafeUrl(url = "") {
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  );
}

function renderInlineMarkdown(text, keyPrefix) {
  const tokens = [];
  const pattern =
    /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/g;

  let lastIndex = 0;
  let match;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      tokens.push(
        <code
          key={key}
          className="rounded bg-[#F3F4F6] px-1.5 py-0.5 font-mono text-[12px] text-[#111827] border border-[#E5E7EB] dark:bg-[#1E293B] dark:text-[#E2E8F0] dark:border-[#334155]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      tokens.push(
        <strong key={key} className="font-semibold text-[#111827] dark:text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      tokens.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        tokens.push(
          <a
            key={key}
            href={linkMatch[2].trim()}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#2563EB] underline underline-offset-2 hover:text-[#1D4ED8]"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        tokens.push(token);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }

  return tokens;
}

function parseBlocks(markdown = "") {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.trimStart().startsWith("```")) {
      const lang = line.trimStart().slice(3).trim();
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", lang, content: codeLines.join("\n") });
      continue;
    }

    // Blank line
    if (!line.trim()) {
      i++;
      continue;
    }

    // Heading (# to ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(line);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        content: headingMatch[2],
      });
      i++;
      continue;
    }

    // Unordered list
    if (/^\s*[-*]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph
    const paraLines = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trimStart().startsWith("```") &&
      !/^#{1,4}\s+/.test(lines[i]) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push({ type: "paragraph", content: paraLines.join("\n") });
  }

  return blocks;
}

export default function MarkdownContent({ content }) {
  const blocks = parseBlocks(content);

  return (
    <div className="space-y-2 text-[13px] leading-relaxed text-[#111827] dark:text-[#E5E7EB] break-words">
      {blocks.map((block, index) => {
        if (block.type === "code") {
          return (
            <div
              key={index}
              className="overflow-hidden rounded-md border border-[#E5E7EB] bg-[#F3F4F6] dark:border-[#1E293B] dark:bg-[#0D1321]"
            >
              {block.lang && (
                <div className="border-b border-[#E5E7EB] bg-[#FAFAFA] px-3 py-1 font-mono text-[11px] text-[#6B7280] dark:border-[#1E293B] dark:bg-[#13192B] dark:text-[#94A3B8]">
                  {block.lang}
                </div>
              )}
              <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-[#111827] dark:text-[#E2E8F0]">
                <code>{block.content}</code>
              </pre>
            </div>
          );
        }

        if (block.type === "heading") {
          const sizeClass =
            block.level === 1
              ? "text-[15px] font-semibold"
              : block.level === 2
                ? "text-sm font-semibold"
                : "text-[13px] font-semibold";
          return (
            <p key={index} className={`${sizeClass} text-[#111827] dark:text-white pt-1`}>
              {renderInlineMarkdown(block.content, `h-${index}`)}
            </p>
          );
        }

        if (block.type === "ul") {
          return (
            <ul key={index} className="list-disc space-y-1 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInlineMarkdown(item, `ul-${index}-${itemIdx}`)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "ol") {
          return (
            <ol key={index} className="list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>
                  {renderInlineMarkdown(item, `ol-${index}-${itemIdx}`)}
                </li>
              ))}
            </ol>
          );
        }

        return (
          <p key={index} className="whitespace-pre-wrap">
            {renderInlineMarkdown(block.content, `p-${index}`)}
          </p>
        );
      })}
    </div>
  );
}
