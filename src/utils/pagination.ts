import type { DocumentSettings } from '../types';
import { MARGIN_PRESETS, PAGE_DIMENSIONS_MM } from '../types';

const MM_TO_PX = 96 / 25.4;

export interface PageMetrics {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  contentWidthPx: number;
  contentHeightPx: number;
}

export function getPageMetrics(settings: DocumentSettings): PageMetrics {
  const dim = PAGE_DIMENSIONS_MM[settings.pageSize];
  const widthMm = settings.orientation === 'landscape' ? dim.height : dim.width;
  const heightMm = settings.orientation === 'landscape' ? dim.width : dim.height;
  const margin = MARGIN_PRESETS[settings.margins];
  const headerReservePx = settings.showHeader ? 40 : 0;
  const footerReservePx = settings.showFooter || settings.showPageNumbers ? 44 : 0;

  const widthPx = Math.round(widthMm * MM_TO_PX);
  const heightPx = Math.round(heightMm * MM_TO_PX);
  const marginTopPx = Math.round(margin.top * MM_TO_PX);
  const marginRightPx = Math.round(margin.right * MM_TO_PX);
  const marginBottomPx = Math.round(margin.bottom * MM_TO_PX);
  const marginLeftPx = Math.round(margin.left * MM_TO_PX);

  const contentWidthPx = Math.max(180, widthPx - marginLeftPx - marginRightPx);
  const contentHeightPx = Math.max(
    200,
    heightPx - marginTopPx - marginBottomPx - headerReservePx - footerReservePx
  );

  return {
    widthMm,
    heightMm,
    widthPx,
    heightPx,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    contentWidthPx,
    contentHeightPx,
  };
}

/**
 * Splits HTML content into true paginated pages respecting:
 * 1) Explicit manual `.qalam-page-break` dividers
 * 2) Automatic vertical height overflow per A4/Letter sheet
 * Free/floating images anchored via `data-qalam-free="true"` are assigned
 * to the page corresponding to their `top` offset so layering stays intact.
 */
export function paginateHtmlToPages(html: string, settings: DocumentSettings): string[] {
  if (typeof document === 'undefined') {
    return [html || '<p></p>'];
  }

  const metrics = getPageMetrics(settings);
  const splitRegex = /<div[^>]*class="[^"]*qalam-page-break[^"]*"[^>]*>[\s\S]*?<\/div>/gi;
  const manualSections = (html || '<p></p>').split(splitRegex);

  // Off-screen measurement container matching exact sheet typography & inner width
  const probe = document.createElement('div');
  probe.className = 'qalam-doc-body';
  probe.setAttribute('dir', settings.direction);
  probe.style.position = 'fixed';
  probe.style.left = '-9999px';
  probe.style.top = '0';
  probe.style.visibility = 'hidden';
  probe.style.pointerEvents = 'none';
  probe.style.width = `${metrics.contentWidthPx}px`;
  probe.style.fontFamily = settings.defaultFont;
  probe.style.fontSize = `${settings.defaultFontSize}px`;
  probe.style.lineHeight = String(settings.lineSpacing);
  probe.style.setProperty('--qalam-para-after', `${settings.paragraphSpacingAfterPt ?? 8}pt`);
  document.body.appendChild(probe);

  const pages: string[] = [];

  try {
    for (const rawSection of manualSections) {
      const trimmed = rawSection.trim();
      if (!trimmed) {
        pages.push('<p></p>');
        continue;
      }

      const parser = document.createElement('div');
      parser.innerHTML = trimmed;

      const freeItems: { html: string; targetPageOffset: number; localTop: number }[] = [];
      const flowNodes: Node[] = [];

      Array.from(parser.childNodes).forEach((child) => {
        if (
          child.nodeType === Node.ELEMENT_NODE &&
          (child as HTMLElement).tagName === 'IMG' &&
          (child as HTMLElement).getAttribute('data-qalam-free') === 'true'
        ) {
          const img = child as HTMLElement;
          const absTop = parseFloat(img.style.top) || parseFloat(img.getAttribute('data-qalam-y') || '0') || 0;
          const pageOffset = Math.max(0, Math.floor(absTop / metrics.contentHeightPx));
          const localTop = Math.max(0, Math.round(absTop - pageOffset * metrics.contentHeightPx));
          const clone = img.cloneNode(true) as HTMLElement;
          clone.style.top = `${localTop}px`;
          freeItems.push({ html: clone.outerHTML, targetPageOffset: pageOffset, localTop });
        } else {
          flowNodes.push(child);
        }
      });

      const sectionStartPage = pages.length;
      let currentPageNodes: string[] = [];
      probe.innerHTML = '';

      for (const node of flowNodes) {
        const clone = node.cloneNode(true);
        probe.appendChild(clone);

        // If adding this node exceeds page height and current page already has content, push to next page
        if (probe.scrollHeight > metrics.contentHeightPx + 4 && currentPageNodes.length > 0) {
          probe.removeChild(clone);
          pages.push(currentPageNodes.join(''));
          currentPageNodes = [];
          probe.innerHTML = '';
          probe.appendChild(clone);
        }

        if (node.nodeType === Node.ELEMENT_NODE) {
          currentPageNodes.push((node as HTMLElement).outerHTML);
        } else if (node.textContent && node.textContent.trim()) {
          currentPageNodes.push(`<p>${node.textContent}</p>`);
        }
      }

      if (currentPageNodes.length > 0 || pages.length === sectionStartPage) {
        pages.push(currentPageNodes.join('') || '<p></p>');
      }

      // Attach free/floating images back onto their computed page offset
      for (const item of freeItems) {
        const idx = sectionStartPage + item.targetPageOffset;
        while (pages.length <= idx) {
          pages.push('<p></p>');
        }
        pages[idx] = `${pages[idx]}${item.html}`;
      }
    }
  } finally {
    probe.remove();
  }

  return pages.length > 0 ? pages : ['<p></p>'];
}
