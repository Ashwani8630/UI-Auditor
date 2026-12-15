import type { AuditIssue } from "@/lib/schema";

const INTERNAL_ATTRS = [
  "data-fix-id",
  "data-fix-ids",
  "data-fix-added",
  "data-fix-kind",
  "data-fix-label",
  "data-before-class",
  "data-before-text",
] as const;

export interface ElementDiffSnippet {
  beforeSnippet: string;
  afterSnippet: string;
}

export interface SelectiveHtmlResult {
  cleanHtml: string;
  previewHtml: string;
  elementDiffs: Record<number, ElementDiffSnippet>;
}

/**
 * Formats minified single-line HTML onto indented lines for readable display and copying.
 */
export function formatHtmlLines(html: string): string {
  const trimmed = html.trim();
  if (!trimmed) return "";
  if (trimmed.includes("\n")) return trimmed;

  const tokens = trimmed.replace(/>\s*</g, ">\n<").split("\n");
  const voidTags = new Set([
    "area",
    "base",
    "br",
    "col",
    "embed",
    "hr",
    "img",
    "input",
    "link",
    "meta",
    "source",
    "track",
    "wbr",
  ]);

  let indent = 0;
  const formatted: string[] = [];

  for (const rawLine of tokens) {
    const line = rawLine.trim();
    if (!line) continue;

    const isClosing = line.startsWith("</");
    if (isClosing) {
      indent = Math.max(0, indent - 1);
    }

    formatted.push(`${"  ".repeat(indent)}${line}`);

    const openMatch = line.match(/^<([a-zA-Z0-9-]+)/);
    const tagName = openMatch ? openMatch[1].toLowerCase() : "";
    const isSelfClosing =
      line.endsWith("/>") ||
      voidTags.has(tagName) ||
      (openMatch !== null && line.includes(`</${tagName}>`));

    if (!isClosing && openMatch && !isSelfClosing) {
      indent += 1;
    }
  }

  return formatted.join("\n");
}

function stripInternalAttributes(root: Element) {
  const all = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const el of all) {
    for (const attr of INTERNAL_ATTRS) {
      el.removeAttribute(attr);
    }
  }
}

function cleanElementOuterHtml(el: Element): string {
  const clone = el.cloneNode(true) as Element;
  stripInternalAttributes(clone);
  return formatHtmlLines(clone.outerHTML);
}

function extractTailwindClassTokens(tailwindFix: string): string[] {
  const classAttrMatches = [
    ...tailwindFix.matchAll(/class(?:Name)?=["']([^"']+)["']/g),
  ];
  const raw =
    classAttrMatches.length > 0
      ? classAttrMatches.map((m) => m[1]).join(" ")
      : tailwindFix;

  return raw
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(
      (t) =>
        t.length > 1 &&
        !t.startsWith("<") &&
        !t.endsWith(">") &&
        !t.includes("=") &&
        /^[a-z0-9:/[\].-]+$/i.test(t),
    );
}

function parseFixIds(el: Element): number[] {
  const single = el.getAttribute("data-fix-id");
  const multi = el.getAttribute("data-fix-ids");
  const combined = [single, multi].filter(Boolean).join(",");
  return combined
    .split(",")
    .map((v) => Number.parseInt(v.trim(), 10))
    .filter((n) => Number.isFinite(n));
}

function appendFixTag(el: Element, idx: number, kind: "fix" | "suggestion") {
  const existing = parseFixIds(el);
  if (!existing.includes(idx)) {
    const next = [...existing, idx];
    if (next.length === 1) {
      el.setAttribute("data-fix-id", String(idx));
    } else {
      el.removeAttribute("data-fix-id");
      el.setAttribute("data-fix-ids", next.join(","));
    }
    el.setAttribute(
      "data-fix-label",
      next.map((n) => `#${n + 1}`).join(" "),
    );
  }
  if (!el.getAttribute("data-fix-kind")) {
    el.setAttribute("data-fix-kind", kind);
  }
}

function inferFallbackFixTags(root: Element, issues: AuditIssue[]) {
  const candidates = Array.from(root.querySelectorAll("*")).filter(
    (el) =>
      !["SVG", "PATH", "CIRCLE", "RECT", "LINE", "SPAN"].includes(el.tagName) ||
      el.classList.length > 0,
  );

  issues.forEach((issue, idx) => {
    const kind = issue.severity === "Suggestion" ? "suggestion" : "fix";
    const tokens = extractTailwindClassTokens(issue.tailwindFix);
    let tagged = false;

    if (tokens.length > 0) {
      let bestEl: Element | null = null;
      let bestScore = 0;

      for (const el of candidates) {
        let score = 0;
        for (const token of tokens) {
          if (el.classList.contains(token)) score += 1;
        }
        if (score > bestScore) {
          bestScore = score;
          bestEl = el;
        }
      }

      if (bestEl && bestScore > 0) {
        appendFixTag(bestEl, idx, kind);
        tagged = true;
      }
    }

    if (!tagged) {
      const titleLower = `${issue.targetComponent ?? ""} ${issue.title}`.toLowerCase();
      const target = candidates.find((el) => {
        const tag = el.tagName.toLowerCase();
        if (titleLower.includes("header") && tag === "header") return true;
        if (titleLower.includes("heading") && (tag === "h1" || tag === "h2"))
          return true;
        if (titleLower.includes("button") && tag === "button") return true;
        if (
          (titleLower.includes("dropzone") || titleLower.includes("upload")) &&
          el.className.toString().includes("border-dashed")
        ) {
          return true;
        }
        if (
          (titleLower.includes("sample") || titleLower.includes("card")) &&
          (tag === "button" || tag === "article") &&
          el.className.toString().includes("rounded")
        ) {
          return true;
        }
        return false;
      });
      if (target) {
        appendFixTag(target, idx, kind);
      }
    }
  });
}

function revertElementForIds(
  el: Element,
  fixIds: number[],
  allSkipped: boolean,
  issues: AuditIssue[],
) {
  if (allSkipped) {
    const beforeClass = el.getAttribute("data-before-class");
    if (beforeClass !== null) {
      if (beforeClass.trim()) {
        el.setAttribute("class", beforeClass.trim());
      } else {
        el.removeAttribute("class");
      }
    } else {
      for (const id of fixIds) {
        if (issues[id]) {
          for (const token of extractTailwindClassTokens(
            issues[id].tailwindFix,
          )) {
            el.classList.remove(token);
          }
        }
      }
    }
    const beforeText = el.getAttribute("data-before-text");
    if (beforeText !== null) {
      el.textContent = beforeText;
    }
  } else {
    for (const id of fixIds) {
      if (issues[id]) {
        for (const token of extractTailwindClassTokens(
          issues[id].tailwindFix,
        )) {
          el.classList.remove(token);
        }
      }
    }
  }
}

/**
 * Builds clean HTML, preview HTML with interactive markers, and per-issue
 * Before vs After element snippets extracted directly from the DOM.
 */
export function buildSelectiveHtmlResult(
  baseImprovedHtml: string,
  issues: AuditIssue[],
  selectedIndices: Set<number>,
): SelectiveHtmlResult {
  const safeBase = baseImprovedHtml.replace(
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    "",
  );

  if (typeof DOMParser === "undefined") {
    const formatted = formatHtmlLines(safeBase);
    return { cleanHtml: formatted, previewHtml: safeBase, elementDiffs: {} };
  }

  const doc = new DOMParser().parseFromString(
    `<div id="__audit_root__">${safeBase}</div>`,
    "text/html",
  );
  const root = doc.getElementById("__audit_root__");
  if (!root) {
    const formatted = formatHtmlLines(safeBase);
    return { cleanHtml: formatted, previewHtml: safeBase, elementDiffs: {} };
  }

  const hasExplicitTags =
    root.querySelector("[data-fix-id], [data-fix-ids], [data-fix-added]") !==
    null;

  if (!hasExplicitTags) {
    inferFallbackFixTags(root, issues);
  } else {
    for (const el of Array.from(
      root.querySelectorAll("[data-fix-id], [data-fix-ids], [data-fix-added]"),
    )) {
      const ids = parseFixIds(el);
      const added = el.getAttribute("data-fix-added");
      if (added) {
        const n = Number.parseInt(added, 10);
        if (Number.isFinite(n) && !ids.includes(n)) ids.push(n);
      }
      const hasFix = ids.some((id) => issues[id]?.severity !== "Suggestion");
      el.setAttribute("data-fix-kind", hasFix ? "fix" : "suggestion");
      if (ids.length > 0) {
        el.setAttribute(
          "data-fix-label",
          ids.map((n) => `#${n + 1}`).join(" "),
        );
      }
    }
  }

  // Extract per-issue Before vs After component snippets directly from the DOM
  const elementDiffs: Record<number, ElementDiffSnippet> = {};
  for (const el of Array.from(root.querySelectorAll("[data-fix-added]"))) {
    const addedId = Number.parseInt(
      el.getAttribute("data-fix-added") ?? "",
      10,
    );
    if (Number.isFinite(addedId) && !elementDiffs[addedId]) {
      elementDiffs[addedId] = {
        beforeSnippet: "/* Not present in original UI */",
        afterSnippet: cleanElementOuterHtml(el),
      };
    }
  }

  for (const el of Array.from(
    root.querySelectorAll("[data-fix-id], [data-fix-ids]"),
  )) {
    const ids = parseFixIds(el);
    for (const id of ids) {
      if (elementDiffs[id]) continue;
      const afterSnippet = cleanElementOuterHtml(el);
      const beforeClone = el.cloneNode(true) as Element;
      revertElementForIds(beforeClone, [id], true, issues);
      const beforeSnippet = cleanElementOuterHtml(beforeClone);
      elementDiffs[id] = { beforeSnippet, afterSnippet };
    }
  }

  // Now apply the user's current selection to produce live previewHtml and cleanHtml
  for (const el of Array.from(root.querySelectorAll("[data-fix-added]"))) {
    const addedId = Number.parseInt(
      el.getAttribute("data-fix-added") ?? "",
      10,
    );
    if (Number.isFinite(addedId) && !selectedIndices.has(addedId)) {
      el.remove();
    }
  }

  const taggedElements = Array.from(
    root.querySelectorAll("[data-fix-id], [data-fix-ids]"),
  );
  for (const el of taggedElements) {
    const fixIds = parseFixIds(el);
    if (fixIds.length === 0) continue;

    const allSkipped = fixIds.every((id) => !selectedIndices.has(id));
    const someSkipped = fixIds.some((id) => !selectedIndices.has(id));

    if (allSkipped || someSkipped) {
      const skippedOnly = fixIds.filter((id) => !selectedIndices.has(id));
      revertElementForIds(el, skippedOnly, allSkipped, issues);
    }
  }

  if (!hasExplicitTags) {
    issues.forEach((issue, idx) => {
      if (selectedIndices.has(idx)) return;
      const tokens = extractTailwindClassTokens(issue.tailwindFix);
      if (tokens.length === 0) return;

      for (const el of Array.from(root.querySelectorAll("[class]"))) {
        for (const token of tokens) {
          if (el.classList.contains(token)) {
            el.classList.remove(token);
          }
        }
      }
    });
  }

  const previewHtml = root.innerHTML.trim();
  stripInternalAttributes(root);
  const cleanHtml = formatHtmlLines(root.innerHTML.trim());

  return { cleanHtml, previewHtml, elementDiffs };
}
