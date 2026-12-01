import { Fragment, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { AppLink } from "@/components/ui/AppLink";

/**
 * Minimal Markdown for assistant answers: paragraphs, headings, bullet and
 * numbered lists (nested), fenced code, tables, inline code, bold, italics,
 * links and bare URLs. Builds React elements only (no HTML injection).
 * Internal links navigate inside the site; external http(s) links open in a
 * new tab; anything else is plain text. Tolerates the half-finished Markdown
 * of a streaming answer (an unclosed code fence runs to the end).
 */
export function Markdown({ text }: { text: string }) {
  return <>{renderBlocks(toBlocks(text.replace(/\r\n?/g, "\n").split("\n")))}</>;
}

type ListItem = { text: string; body: Block[] };
type Block =
  | { kind: "code"; lang: string; code: string }
  | { kind: "heading"; text: string }
  | { kind: "ul" | "ol"; items: ListItem[]; start: number }
  | { kind: "table"; head: string[]; rows: string[][] }
  | { kind: "p"; text: string };

const FENCE = /^\s*(```|~~~)\s*([\w+#.-]*)\s*$/;
const BULLET = /^(\s*)([-*+])\s+(.*)$/;
const ORDERED = /^(\s*)(\d{1,3})[.)]\s+(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;

const indentOf = (line: string) => line.match(/^\s*/)![0].replace(/\t/g, "  ").length;
const isBlank = (line: string) => !line.trim();

function dedent(lines: string[]) {
  const n = Math.min(...lines.filter((l) => !isBlank(l)).map(indentOf));
  return lines.map((l) => l.replace(/\t/g, "  ").slice(Number.isFinite(n) ? n : 0));
}

function splitRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());
}

function toBlocks(lines: string[]): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join("\n") });
    para = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const fence = line.match(FENCE);
    if (fence) {
      flush();
      const code: string[] = [];
      for (i++; i < lines.length && !new RegExp(`^\\s*${fence[1]}\\s*$`).test(lines[i]); i++) code.push(lines[i]);
      blocks.push({ kind: "code", lang: fence[2], code: dedent(code).join("\n").replace(/\s+$/, "") });
      continue;
    }

    const heading = line.match(/^\s{0,3}#{1,6}\s+(.*)$/);
    if (heading) {
      flush();
      blocks.push({ kind: "heading", text: heading[1].replace(/\s*#+\s*$/, "") });
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1]) && lines[i + 1].includes("-")) {
      flush();
      const head = splitRow(line);
      const rows: string[][] = [];
      for (i += 2; i < lines.length && lines[i].includes("|") && !isBlank(lines[i]); i++) rows.push(splitRow(lines[i]));
      i--;
      blocks.push({ kind: "table", head, rows });
      continue;
    }

    const bullet = line.match(BULLET);
    const ordered = line.match(ORDERED);
    if ((bullet || ordered) && !/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      flush();
      const kind = bullet ? "ul" : "ol";
      const base = indentOf(line);
      const first = bullet ? bullet[3] : ordered![3];
      // Lines belonging to this item: indented deeper, lazy continuations, and blank lines inside it.
      const own: string[] = [];
      let text = first;
      let j = i + 1;
      for (; j < lines.length; j++) {
        const l = lines[j];
        if (isBlank(l)) {
          const next = lines.slice(j + 1).find((x) => !isBlank(x));
          if (next !== undefined && indentOf(next) > base) {
            own.push(l);
            continue;
          }
          break;
        }
        if (indentOf(l) > base) {
          own.push(l);
          continue;
        }
        if (!own.length && !BULLET.test(l) && !ORDERED.test(l) && !FENCE.test(l) && !/^\s{0,3}#/.test(l)) {
          text += `\n${l.trim()}`;
          continue;
        }
        break;
      }
      const item: ListItem = { text, body: own.length ? toBlocks(dedent(own)) : [] };
      const last = blocks[blocks.length - 1];
      if (last && last.kind === kind) last.items.push(item);
      else blocks.push({ kind, items: [item], start: ordered ? Number(ordered[2]) : 1 });
      i = j - 1;
      // Blank lines between items of the same list keep the list going.
      while (i + 1 < lines.length && isBlank(lines[i + 1])) {
        const next = lines.slice(i + 1).find((x) => !isBlank(x));
        if (next !== undefined && indentOf(next) === base && (kind === "ul" ? BULLET.test(next) : ORDERED.test(next))) i++;
        else break;
      }
      continue;
    }

    if (isBlank(line) || /^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      flush();
      continue;
    }
    para.push(line.replace(/^\s{0,3}>\s?/, "").trim());
  }
  flush();
  return blocks;
}

function renderBlocks(blocks: Block[]): ReactNode[] {
  return blocks.map((b, i) => {
    switch (b.kind) {
      case "code":
        return <CodeBlock key={i} lang={b.lang} code={b.code} />;
      case "heading":
        return (
          <p key={i} className="font-semibold text-navy">
            {inline(b.text)}
          </p>
        );
      case "ul":
      case "ol": {
        const items = b.items.map((it, j) => (
          <li key={j} className="pl-0.5">
            <span className="whitespace-pre-line">{inline(it.text)}</span>
            {it.body.length ? <div className="mt-1.5 space-y-2">{renderBlocks(it.body)}</div> : null}
          </li>
        ));
        return b.kind === "ul" ? (
          <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-accent">
            {items}
          </ul>
        ) : (
          <ol key={i} start={b.start} className="list-decimal space-y-1.5 pl-5 marker:text-muted">
            {items}
          </ol>
        );
      }
      case "table":
        return (
          <div key={i} className="overflow-x-auto rounded-lg border border-line">
            <table className="w-full border-collapse text-left text-[0.8125rem]">
              <thead className="bg-navy/[0.04]">
                <tr>
                  {b.head.map((h, j) => (
                    <th key={j} className="border-b border-line px-3 py-2 font-semibold whitespace-nowrap">
                      {inline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, j) => (
                  <tr key={j} className="border-b border-line/70 last:border-0">
                    {b.head.map((_, k) => (
                      <td key={k} className="px-3 py-2 align-top">
                        {inline(r[k] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return (
          <p key={i} className="whitespace-pre-line">
            {inline(b.text)}
          </p>
        );
    }
  });
}

const INLINE =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*|__[^_\n]+__)|(\[[^\]\n]+\]\([^)\s]+\))|(https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"])|(\*[^*\s][^*\n]*\*|\b_[^_\s][^_\n]*_\b)/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const token = m[0];
    if (m[1]) {
      out.push(
        <code key={key++} className="rounded bg-navy/[0.06] px-1 py-0.5 font-mono text-[0.85em] [overflow-wrap:anywhere]">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (m[2]) {
      out.push(
        <strong key={key++} className="font-semibold text-navy">
          {inline(token.slice(2, -2))}
        </strong>,
      );
    } else if (m[3]) {
      const label = token.slice(1, token.indexOf("]("));
      const href = token.slice(token.indexOf("](") + 2, -1);
      out.push(<ChatLink key={key++} href={href} label={label} />);
    } else if (m[4]) {
      out.push(<ChatLink key={key++} href={token} label={token} />);
    } else {
      out.push(<em key={key++}>{inline(token.slice(1, -1))}</em>);
    }
    last = idx + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out.map((n, i) => (typeof n === "string" ? <Fragment key={`t${i}`}>{n}</Fragment> : n));
}

const linkClass =
  "font-medium text-accent-ink underline decoration-accent/40 underline-offset-2 hover:decoration-accent";

function ChatLink({ href, label }: { href: string; label: string }) {
  if (/^\/(?!\/)/.test(href)) {
    return (
      <AppLink href={href} className={linkClass}>
        {label}
      </AppLink>
    );
  }
  if (/^https?:\/\//i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
        {label}
      </a>
    );
  }
  return <>{label}</>;
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-lg border border-navy/10 bg-[#0d1d2f]">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[0.6875rem] tracking-wide text-white/55 uppercase">{lang || "code"}</span>
        <CopyButton text={code} tone="dark" />
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 text-[0.8125rem] leading-relaxed text-[#e6edf5]">
        <code className="font-mono">{code}</code>
      </pre>
    </div>
  );
}

export function CopyButton({ text, tone = "light", label = "Copy" }: { text: string; tone?: "light" | "dark"; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={
        tone === "dark"
          ? "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.6875rem] text-white/65 hover:bg-white/10 hover:text-white"
          : "inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs text-muted hover:bg-navy/5 hover:text-navy"
      }
    >
      {copied ? <Check size={13} aria-hidden /> : <Copy size={13} aria-hidden />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}
