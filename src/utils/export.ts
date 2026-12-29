import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { DrawingStroke, UiLanguage, WordDocument } from '../types';
import { DEFAULT_PAGE_BORDER, DEFAULT_WATERMARK } from '../types';
import { getPageMetrics, paginateHtmlToPages } from './pagination';
import { escapeHtml, formatHeaderFooterToken, htmlToPlainText, sanitizeFilename } from './text';
import { pointsToSvgPath } from '../components/DrawingOverlay';

export interface ExportedFileResult {
  blob: Blob;
  filename: string;
  file: File;
}

function triggerDownload(blob: Blob, filename: string): ExportedFileResult {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  const file = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
  return { blob, filename, file };
}

function renderStrokesToSvgMarkup(
  strokes: DrawingStroke[],
  pageIndex: number,
  widthMm: number,
  heightMm: number
): string {
  const pageStrokes = strokes.filter((s) => (s.pageIndex || 0) === pageIndex);
  if (pageStrokes.length === 0) return '';
  const svgW = 1000;
  const svgH = Math.round(svgW * (heightMm / widthMm));
  const paths = pageStrokes
    .map((s) => {
      const d = pointsToSvgPath(s.points, svgW, svgH);
      const blend = s.tool === 'highlighter' ? 'style="mix-blend-mode:multiply;"' : '';
      return `<path d="${d}" fill="none" stroke="${escapeHtml(s.color)}" stroke-width="${s.width}" stroke-opacity="${s.opacity}" stroke-linecap="round" stroke-linejoin="round" ${blend} />`;
    })
    .join('');
  return `<svg viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:22;">${paths}</svg>`;
}

function buildStandaloneDocumentHtml(
  doc: WordDocument,
  forWord = false,
  uiLang: UiLanguage = 'en'
): string {
  const { settings } = doc;
  const dir = settings.direction;
  const lang = dir === 'rtl' ? 'ar' : 'en';
  const metrics = getPageMetrics(settings);
  const border = { ...DEFAULT_PAGE_BORDER, ...(settings.pageBorder || {}) };
  const watermark = { ...DEFAULT_WATERMARK, ...(settings.watermark || {}) };
  const paraAfter = settings.paragraphSpacingAfterPt ?? 8;
  const safeTitle = escapeHtml(doc.title || 'Qalam Document');
  const pages = forWord ? [doc.content] : paginateHtmlToPages(doc.content, settings);
  const strokes = doc.drawings || [];

  const borderCssValue = border.enabled
    ? `${border.widthPt}pt ${border.style} ${border.color}`
    : 'none';

  const wordPageBorderCss =
    forWord && border.enabled
      ? `mso-page-border-top: ${border.widthPt}pt ${border.style} ${border.color};
         mso-page-border-right: ${border.widthPt}pt ${border.style} ${border.color};
         mso-page-border-bottom: ${border.widthPt}pt ${border.style} ${border.color};
         mso-page-border-left: ${border.widthPt}pt ${border.style} ${border.color};
         mso-page-border-offset-from: page;`
      : '';

  const wordNamespaces = forWord
    ? `xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"`
    : '';

  const wordXml = forWord
    ? `<!--[if gte mso 9]><xml>
      <w:WordDocument>
        <w:View>Print</w:View>
        <w:Zoom>100</w:Zoom>
        <w:DoNotOptimizeForBrowser/>
      </w:WordDocument>
    </xml><![endif]-->`
    : '';

  const marginTopMm = Math.round(metrics.marginTopPx / (96 / 25.4));
  const marginRightMm = Math.round(metrics.marginRightPx / (96 / 25.4));
  const marginBottomMm = Math.round(metrics.marginBottomPx / (96 / 25.4));
  const marginLeftMm = Math.round(metrics.marginLeftPx / (96 / 25.4));

  const pagesMarkup = pages
    .map((pageHtml, idx) => {
      const pageNum = idx + 1;
      const totalPages = pages.length;
      const headerTxt = settings.showHeader
        ? escapeHtml(formatHeaderFooterToken(settings.headerText, pageNum, uiLang))
        : '';
      const footerTxt = settings.showFooter
        ? escapeHtml(formatHeaderFooterToken(settings.footerText, pageNum, uiLang))
        : '';

      const borderEl =
        !forWord && border.enabled
          ? `<div style="position:absolute;top:${border.paddingMm}mm;right:${border.paddingMm}mm;bottom:${border.paddingMm}mm;left:${border.paddingMm}mm;border:${borderCssValue};pointer-events:none;z-index:1;"></div>`
          : '';

      const watermarkEl =
        watermark.enabled && watermark.text.trim()
          ? `<div class="watermark" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;pointer-events:none;z-index:0;">
              <span style="color:${escapeHtml(watermark.color)};opacity:${watermark.opacity};font-size:${watermark.fontSizePt}pt;font-weight:700;transform:rotate(${watermark.angle}deg);white-space:nowrap;letter-spacing:0.08em;">${escapeHtml(watermark.text)}</span>
            </div>`
          : '';

      const drawingEl = !forWord
        ? renderStrokesToSvgMarkup(strokes, idx, metrics.widthMm, metrics.heightMm)
        : '';

      const pageNumberMarkup = settings.showPageNumbers
        ? `<span>${uiLang === 'ar' ? 'صفحة' : 'Page'} ${pageNum} / ${totalPages}</span>`
        : '';

      return `<div class="sheet" dir="${dir}">
        ${borderEl}
        ${watermarkEl}
        ${drawingEl}
        <div class="page-inner">
          ${headerTxt ? `<div class="doc-header">${headerTxt}</div>` : ''}
          <div class="doc-body">${pageHtml}</div>
        </div>
        ${
          footerTxt || pageNumberMarkup
            ? `<div class="doc-footer"><span>${footerTxt}</span>${pageNumberMarkup}</div>`
            : ''
        }
      </div>`;
    })
    .join('\n');

  return `<!doctype html>
<html lang="${lang}" dir="${dir}" ${wordNamespaces}>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  ${wordXml}
  <style>
    @page {
      size: ${settings.pageSize} ${settings.orientation};
      margin: ${marginTopMm}mm ${marginRightMm}mm ${marginBottomMm}mm ${marginLeftMm}mm;
      ${wordPageBorderCss}
    }
    body {
      margin: 0;
      padding: ${forWord ? '0' : '24px'};
      background: ${forWord ? '#ffffff' : '#e5e7eb'};
      color: #0f172a;
      font-family: ${settings.defaultFont};
      font-size: ${settings.defaultFontSize}px;
      line-height: ${settings.lineSpacing};
      direction: ${dir};
      ${forWord ? `mso-bidi-reading-order: ${dir === 'rtl' ? 'rtl' : 'ltr'};` : ''}
    }
    .sheet {
      position: relative;
      background: #ffffff;
      box-sizing: border-box;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      ${
        forWord
          ? `width: 100%; ${border.enabled ? `border: ${borderCssValue}; padding: 12pt;` : ''}`
          : `width: ${metrics.widthMm}mm; min-height: ${metrics.heightMm}mm; margin: 0 auto 24px; padding: ${marginTopMm}mm ${marginRightMm}mm ${marginBottomMm}mm ${marginLeftMm}mm; box-shadow: 0 4px 20px rgba(15, 23, 42, 0.1); page-break-after: always; break-after: page; overflow: hidden;`
      }
    }
    .sheet:last-child { page-break-after: auto; break-after: auto; margin-bottom: 0; }
    .page-inner { position: relative; z-index: 2; flex: 1; }
    .doc-header, .doc-footer {
      position: relative;
      z-index: 3;
      font-size: 11px;
      color: #64748b;
    }
    .doc-header { border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 16px; }
    .doc-footer {
      border-top: 1px solid #e2e8f0;
      padding-top: 6px;
      margin-top: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    h1 { font-size: 1.9em; font-weight: 700; margin: 0.6em 0 0.35em; line-height: 1.25; }
    h2 { font-size: 1.4em; font-weight: 600; margin: 0.7em 0 0.3em; line-height: 1.3; }
    h3 { font-size: 1.15em; font-weight: 600; margin: 0.6em 0 0.25em; line-height: 1.35; }
    p { margin: 0 0 ${paraAfter}pt; }
    sup { font-size: 0.72em; vertical-align: super; line-height: 0; }
    sub { font-size: 0.72em; vertical-align: sub; line-height: 0; }
    table { width: 100%; border-collapse: collapse; margin: 0.9em 0; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 10px; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 600; }
    blockquote, .qalam-callout {
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      padding: 10px 14px;
      margin: 0.9em 0;
    }
    img { max-width: 100%; }
    img[data-qalam-free="true"] { position: absolute; margin: 0; z-index: 15; }
    img[data-qalam-layer="behind"] { z-index: 1 !important; }
    img[data-qalam-layer="overlap"] { z-index: 15 !important; }
    img[data-qalam-layer="front"] { z-index: 25 !important; }
    img.qalam-img-bordered { border: 2px solid #334155; padding: 2px; background: #fff; }
    hr { border: none; border-top: 1px solid #cbd5e1; margin: 1.2em 0; }
    .doc-body { position: relative; }
    .doc-body > p, .doc-body > h1, .doc-body > h2, .doc-body > h3, .doc-body > ul, .doc-body > ol, .doc-body > blockquote, .doc-body > table, .doc-body > div:not(.qalam-page-break) {
      position: relative;
      z-index: 2;
    }
    .doc-body::after { content: ''; display: block; clear: both; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { box-shadow: none; margin: 0; }
    }
  </style>
</head>
<body>
  ${pagesMarkup}
</body>
</html>`;
}

export function exportDocumentAsHtml(doc: WordDocument, uiLang: UiLanguage = 'en'): ExportedFileResult {
  const html = buildStandaloneDocumentHtml(doc, false, uiLang);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  return triggerDownload(blob, `${sanitizeFilename(doc.title)}.html`);
}

export function exportDocumentAsDoc(doc: WordDocument, uiLang: UiLanguage = 'en'): ExportedFileResult {
  const html = buildStandaloneDocumentHtml(doc, true, uiLang);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  return triggerDownload(blob, `${sanitizeFilename(doc.title)}.doc`);
}

export function exportDocumentAsTxt(doc: WordDocument): ExportedFileResult {
  const header = doc.settings.showHeader && doc.settings.headerText ? `${doc.settings.headerText}\n\n` : '';
  const footer = doc.settings.showFooter && doc.settings.footerText ? `\n\n${doc.settings.footerText}` : '';
  const body = htmlToPlainText(doc.content);
  const content = `${header}${body}${footer}\n`;
  const blob = new Blob(['\ufeff', content], { type: 'text/plain;charset=utf-8' });
  return triggerDownload(blob, `${sanitizeFilename(doc.title)}.txt`);
}

/**
 * Generates a real multi-page PDF preserving Arabic RTL shaping, bundled/cached fonts,
 * 4-side page borders, watermarks, headers/footers, page numbers, image layering,
 * opacity, and SVG freehand drawings using html-to-image + jsPDF.
 */
export async function exportDocumentAsPdf(
  doc: WordDocument,
  uiLang: UiLanguage = 'en'
): Promise<ExportedFileResult> {
  const { settings } = doc;
  const metrics = getPageMetrics(settings);
  const border = { ...DEFAULT_PAGE_BORDER, ...(settings.pageBorder || {}) };
  const watermark = { ...DEFAULT_WATERMARK, ...(settings.watermark || {}) };
  const pages = paginateHtmlToPages(doc.content, settings);
  const strokes = doc.drawings || [];

  // Wait for webfonts to be completely ready
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue gracefully
    }
  }

  // Off-screen render stage (kept in DOM with exact pixel dimensions)
  const stage = document.createElement('div');
  stage.style.position = 'fixed';
  stage.style.left = '-10000px';
  stage.style.top = '0';
  stage.style.pointerEvents = 'none';
  stage.style.zIndex = '-1';
  stage.style.background = '#ffffff';
  document.body.appendChild(stage);

  const pdf = new jsPDF({
    orientation: settings.orientation,
    unit: 'mm',
    format: settings.pageSize.toLowerCase() as 'a4' | 'letter',
    compress: true,
  });

  try {
    for (let i = 0; i < pages.length; i += 1) {
      const pageNum = i + 1;
      const totalPages = pages.length;

      const sheet = document.createElement('div');
      sheet.dir = settings.direction;
      sheet.style.position = 'relative';
      sheet.style.boxSizing = 'border-box';
      sheet.style.width = `${metrics.widthPx}px`;
      sheet.style.height = `${metrics.heightPx}px`;
      sheet.style.paddingTop = `${metrics.marginTopPx}px`;
      sheet.style.paddingRight = `${metrics.marginRightPx}px`;
      sheet.style.paddingBottom = `${metrics.marginBottomPx}px`;
      sheet.style.paddingLeft = `${metrics.marginLeftPx}px`;
      sheet.style.background = '#ffffff';
      sheet.style.color = '#0f172a';
      sheet.style.fontFamily = settings.defaultFont;
      sheet.style.fontSize = `${settings.defaultFontSize}px`;
      sheet.style.lineHeight = String(settings.lineSpacing);
      sheet.style.display = 'flex';
      sheet.style.flexDirection = 'column';
      sheet.style.justifyContent = 'space-between';
      sheet.style.overflow = 'hidden';
      sheet.style.setProperty('--qalam-para-after', `${settings.paragraphSpacingAfterPt ?? 8}pt`);

      // Border
      if (border.enabled) {
        const borderDiv = document.createElement('div');
        borderDiv.style.position = 'absolute';
        borderDiv.style.top = `${border.paddingMm}mm`;
        borderDiv.style.right = `${border.paddingMm}mm`;
        borderDiv.style.bottom = `${border.paddingMm}mm`;
        borderDiv.style.left = `${border.paddingMm}mm`;
        borderDiv.style.border = `${border.widthPt}pt ${border.style} ${border.color}`;
        borderDiv.style.pointerEvents = 'none';
        borderDiv.style.zIndex = '1';
        sheet.appendChild(borderDiv);
      }

      // Watermark
      if (watermark.enabled && watermark.text.trim()) {
        const wm = document.createElement('div');
        wm.style.position = 'absolute';
        wm.style.inset = '0';
        wm.style.display = 'flex';
        wm.style.alignItems = 'center';
        wm.style.justifyContent = 'center';
        wm.style.pointerEvents = 'none';
        wm.style.zIndex = '0';
        wm.innerHTML = `<span style="color:${escapeHtml(watermark.color)};opacity:${watermark.opacity};font-size:${watermark.fontSizePt}pt;font-weight:700;transform:rotate(${watermark.angle}deg);white-space:nowrap;letter-spacing:0.08em;">${escapeHtml(watermark.text)}</span>`;
        sheet.appendChild(wm);
      }

      // Content container
      const inner = document.createElement('div');
      inner.style.position = 'relative';
      inner.style.zIndex = '2';
      inner.style.flex = '1';

      if (settings.showHeader) {
        const hdr = document.createElement('div');
        hdr.style.marginBottom = '16px';
        hdr.style.paddingBottom = '6px';
        hdr.style.borderBottom = '1px solid #cbd5e1';
        hdr.style.fontSize = '11px';
        hdr.style.color = '#64748b';
        hdr.textContent = formatHeaderFooterToken(settings.headerText, pageNum, uiLang) || '\u00a0';
        inner.appendChild(hdr);
      }

      const bodyDiv = document.createElement('div');
      bodyDiv.className = 'qalam-doc-body';
      bodyDiv.style.fontFamily = settings.defaultFont;
      bodyDiv.style.fontSize = `${settings.defaultFontSize}px`;
      bodyDiv.style.lineHeight = String(settings.lineSpacing);
      bodyDiv.innerHTML = pages[i] || '<p></p>';
      inner.appendChild(bodyDiv);
      sheet.appendChild(inner);

      // Footer / Page number
      if (settings.showFooter || settings.showPageNumbers) {
        const ftr = document.createElement('div');
        ftr.style.position = 'relative';
        ftr.style.zIndex = '3';
        ftr.style.marginTop = '16px';
        ftr.style.paddingTop = '6px';
        ftr.style.borderTop = '1px solid #cbd5e1';
        ftr.style.display = 'flex';
        ftr.style.justifyContent = 'space-between';
        ftr.style.alignItems = 'center';
        ftr.style.fontSize = '11px';
        ftr.style.color = '#64748b';

        const leftSpan = document.createElement('span');
        leftSpan.textContent = settings.showFooter
          ? formatHeaderFooterToken(settings.footerText, pageNum, uiLang)
          : '';
        ftr.appendChild(leftSpan);

        if (settings.showPageNumbers) {
          const rightSpan = document.createElement('span');
          rightSpan.textContent = `${uiLang === 'ar' ? 'صفحة' : 'Page'} ${pageNum} / ${totalPages}`;
          ftr.appendChild(rightSpan);
        }
        sheet.appendChild(ftr);
      }

      // Freehand drawings SVG layer
      const svgMarkup = renderStrokesToSvgMarkup(strokes, i, metrics.widthMm, metrics.heightMm);
      if (svgMarkup) {
        const svgWrap = document.createElement('div');
        svgWrap.innerHTML = svgMarkup;
        if (svgWrap.firstChild) {
          sheet.appendChild(svgWrap.firstChild);
        }
      }

      stage.innerHTML = '';
      stage.appendChild(sheet);

      // Allow embedded images a tick to decode
      const imgs = Array.from(sheet.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((res) => {
                img.onload = () => res();
                img.onerror = () => res();
              })
        )
      );

      const dataUrl = await toPng(sheet, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: false,
      });

      if (i > 0) {
        pdf.addPage(settings.pageSize.toLowerCase() as 'a4' | 'letter', settings.orientation);
      }
      pdf.addImage(dataUrl, 'PNG', 0, 0, metrics.widthMm, metrics.heightMm, undefined, 'FAST');
    }

    const pdfBlob = pdf.output('blob');
    const filename = `${sanitizeFilename(doc.title)}.pdf`;
    return triggerDownload(pdfBlob, filename);
  } finally {
    stage.remove();
  }
}
