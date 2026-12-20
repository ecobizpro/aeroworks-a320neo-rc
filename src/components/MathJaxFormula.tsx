import React, { useMemo } from 'react';

interface WindowWithMathJax extends Window {
  MathJax?: {
    tex2svg?: (tex: string, options?: { display?: boolean }) => Element;
  };
}

const ATTR_MAP: Record<string, string> = {
  class: 'className',
  for: 'htmlFor',
  tabindex: 'tabIndex',
  viewbox: 'viewBox',
  preserveaspectratio: 'preserveAspectRatio',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'strokeLinecap',
  'stroke-linejoin': 'strokeLinejoin',
  'stroke-dasharray': 'strokeDasharray',
  'stroke-dashoffset': 'strokeDashoffset',
  'stroke-opacity': 'strokeOpacity',
  'fill-opacity': 'fillOpacity',
  'fill-rule': 'fillRule',
  'clip-rule': 'clipRule',
  'font-family': 'fontFamily',
  'font-size': 'fontSize',
  'font-weight': 'fontWeight',
  'font-style': 'fontStyle',
  'text-anchor': 'textAnchor',
  'dominant-baseline': 'dominantBaseline',
  'xlink:href': 'xlinkHref',
  'xml:space': 'xmlSpace',
};

function parseInlineStyle(styleStr: string): React.CSSProperties {
  const out: Record<string, string> = {};
  for (const decl of styleStr.split(';')) {
    const colon = decl.indexOf(':');
    if (colon <= 0) continue;
    const rawProp = decl.slice(0, colon).trim();
    const rawVal = decl.slice(colon + 1).trim();
    if (!rawProp || !rawVal) continue;
    const camelProp = rawProp.replace(/-([a-z])/g, (_, ch: string) =>
      ch.toUpperCase()
    );
    out[camelProp] = rawVal;
  }
  return out as React.CSSProperties;
}

function domNodeToReact(node: Node, key: string | number): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.nodeValue ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const rawTag = el.tagName.toLowerCase();
  if (rawTag === 'mjx-assistive-mml') {
    return null;
  }
  const tagName = rawTag === 'mjx-container' ? 'span' : rawTag;
  const props: Record<string, unknown> = { key };

  for (const attr of Array.from(el.attributes)) {
    if (attr.name === 'xmlns:xlink' || attr.name === 'jax') continue;
    if (attr.name === 'style') {
      props.style = parseInlineStyle(attr.value);
      continue;
    }
    const mapped = ATTR_MAP[attr.name] ?? attr.name;
    if (mapped === 'tabIndex') {
      const parsed = Number(attr.value);
      props[mapped] = Number.isFinite(parsed) ? parsed : 0;
    } else {
      props[mapped] = attr.value;
    }
  }

  if (rawTag === 'mjx-container') {
    props.className = `${props.className ? `${props.className} ` : ''}inline-flex items-center max-w-full overflow-x-auto align-middle`;
  }

  const children = Array.from(el.childNodes).map((child, idx) =>
    domNodeToReact(child, idx)
  );

  return React.createElement(tagName, props, ...children);
}

interface MathJaxFormulaProps {
  tex: string;
  display?: boolean;
  className?: string;
}

export const MathJaxFormula: React.FC<MathJaxFormulaProps> = ({
  tex,
  display = false,
  className = '',
}) => {
  const rendered = useMemo(() => {
    try {
      const mjx = (window as WindowWithMathJax).MathJax;
      if (!mjx?.tex2svg) {
        return <span className="font-mono-tabular text-xs">{tex}</span>;
      }
      const container = mjx.tex2svg(tex, { display });
      return domNodeToReact(container, 'mjx');
    } catch {
      return <span className="font-mono-tabular text-xs">{tex}</span>;
    }
  }, [tex, display]);

  return (
    <span
      className={`${
        display
          ? 'block w-full overflow-x-auto py-1 text-center'
          : 'inline-block align-middle'
      } ${className}`}
    >
      {rendered}
    </span>
  );
};
