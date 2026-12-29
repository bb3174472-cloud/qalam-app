import type { UiLanguage } from '../types';

export function htmlToPlainText(html: string): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  // Convert page breaks and block tags nicely
  doc.querySelectorAll('.qalam-page-break').forEach((el) => {
    el.replaceWith('\n\n--- PAGE BREAK ---\n\n');
  });
  doc.querySelectorAll('br').forEach((el) => {
    el.replaceWith('\n');
  });
  doc.querySelectorAll('tr').forEach((row) => {
    const cells = Array.from(row.querySelectorAll('th, td')).map((c) => c.textContent?.trim() || '');
    row.replaceWith(`${cells.join('\t')}\n`);
  });
  doc.querySelectorAll('li').forEach((li) => {
    li.prepend('• ');
    li.append('\n');
  });
  doc.querySelectorAll('p, h1, h2, h3, h4, blockquote, div').forEach((el) => {
    el.append('\n');
  });
  const text = doc.body.textContent || '';
  return text.replace(/\n{3,}/g, '\n\n').trim();
}

export function getDocumentStats(html: string): {
  words: number;
  chars: number;
  readingMinutes: number;
  pages: number;
} {
  const plain = htmlToPlainText(html).replace(/--- PAGE BREAK ---/g, ' ');
  const trimmed = plain.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const chars = trimmed.length;
  const readingMinutes = Math.max(1, Math.ceil(words / 200));
  const explicitBreaks = (html.match(/qalam-page-break/g) || []).length;
  const estimatedPages = Math.max(1, Math.ceil(words / 360));
  const pages = Math.max(explicitBreaks + 1, estimatedPages);
  return { words, chars, readingMinutes, pages };
}

export function extractSnippet(html: string, maxLen = 140): string {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc.querySelectorAll('.qalam-page-break').forEach((el) => el.remove());
  const text = (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return '';
  return text.length > maxLen ? `${text.slice(0, maxLen).trim()}…` : text;
}

export function formatRelativeTime(timestamp: number, lang: UiLanguage): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (lang === 'ar') {
    if (diffSec < 60) return 'الآن';
    const min = Math.floor(diffSec / 60);
    if (min < 60) return `منذ ${min} د`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `منذ ${hr} س`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `منذ ${day} ي`;
    return new Date(timestamp).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' });
  }
  if (diffSec < 60) return 'Just now';
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day}d ago`;
  return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatClockTime(timestamp: number, lang: UiLanguage): string {
  return new Date(timestamp).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sanitizeFilename(name: string): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
    .replace(/\s+/g, '_')
    .trim();
  return cleaned || 'qalam_document';
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `doc-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function formatHeaderFooterToken(text: string, pageNumber: number, lang: UiLanguage): string {
  const dateStr = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  return text.replace(/\{page\}/g, String(pageNumber)).replace(/\{date\}/g, dateStr);
}
