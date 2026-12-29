import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Eye,
  History,
  Languages,
  Moon,
  PenLine,
  Printer,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type {
  CustomFontRecord,
  DocumentSettings,
  DocumentVersion,
  DrawingPoint,
  DrawingStroke,
  DrawingTool,
  FontOption,
  ThemeMode,
  ToolbarTab,
  UiLanguage,
  VaultItem,
  WordDocument,
} from '../types';
import {
  deleteCustomFont,
  importCustomFontFile,
  loadAndRegisterCustomFonts,
} from '../utils/customFonts';
import {
  downloadAndCacheOnlineFont,
  loadCachedOnlineFonts,
} from '../utils/onlineFonts';
import {
  getDocumentVersions,
  loadZoom,
  saveDocumentSnapshot,
  saveZoom,
} from '../utils/storage';
import {
  escapeHtml,
  formatClockTime,
  getDocumentStats,
  htmlToPlainText,
} from '../utils/text';
import { AiAssistantPanel } from './AiAssistantPanel';
import { TextInputDialog } from './ConfirmDialog';
import { DocumentCanvas } from './DocumentCanvas';
import { EditorToolbar } from './EditorToolbar';
import { OcrDialog } from './OcrDialog';
import { VaultDialog } from './VaultDialog';
import { VersionHistoryDialog } from './VersionHistoryDialog';

interface CopiedFormat {
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  fontStyle: string;
  textDecoration: string;
  color: string;
  backgroundColor: string;
  textAlign: string;
  border: string;
  padding: string;
}

interface EditorScreenProps {
  doc: WordDocument;
  uiLang: UiLanguage;
  theme: ThemeMode;
  strings: UiStrings;
  saveState: 'saved' | 'saving' | 'error';
  lastSavedAt: number;
  initialPreview?: boolean;
  onBack: () => void;
  onUpdateDocument: (
    id: string,
    patch: Partial<Pick<WordDocument, 'title' | 'content' | 'drawings'>> & {
      settings?: Partial<DocumentSettings>;
    }
  ) => void;
  onOpenExport: () => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
}

function compressImageToDataUrl(file: File, maxDim = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function transformCase(text: string, mode: 'sentence' | 'lower' | 'upper' | 'title'): string {
  if (mode === 'lower') return text.toLowerCase();
  if (mode === 'upper') return text.toUpperCase();
  if (mode === 'title') {
    return text.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase());
  }
  return text
    .toLowerCase()
    .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (c) => c.toUpperCase());
}

export const EditorScreen: React.FC<EditorScreenProps> = ({
  doc,
  uiLang,
  theme,
  strings,
  saveState,
  lastSavedAt,
  initialPreview = false,
  onBack,
  onUpdateDocument,
  onOpenExport,
  onToggleLanguage,
  onToggleTheme,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [activeTab, setActiveTab] = useState<ToolbarTab>('home');
  const [isPreview, setIsPreview] = useState(initialPreview);
  const [showAssistant, setShowAssistant] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [findMatchCase, setFindMatchCase] = useState(false);
  const [findMessage, setFindMessage] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [activeCell, setActiveCell] = useState<HTMLTableCellElement | null>(null);
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [imageUrlDialogOpen, setImageUrlDialogOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [ocrOpen, setOcrOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [versions, setVersions] = useState<DocumentVersion[]>(() => getDocumentVersions(doc.id));
  const [copiedFormat, setCopiedFormat] = useState<CopiedFormat | null>(null);

  // Freehand drawing brush state
  const [drawingActive, setDrawingActive] = useState(false);
  const [drawingTool, setDrawingTool] = useState<DrawingTool>('pen');
  const [drawingColor, setDrawingColor] = useState('#0f172a');
  const [drawingSize, setDrawingSize] = useState(4);
  const [livePageCount, setLivePageCount] = useState(1);

  // Persist user's chosen zoom level (defaults to 100% fit-to-width on mobile & desktop)
  const [zoom, setZoom] = useState<number>(() => loadZoom());
  const [activeFont, setActiveFont] = useState<string>(doc.settings.defaultFont);
  const [activeFontSize, setActiveFontSize] = useState<number>(doc.settings.defaultFontSize);
  const [customFonts, setCustomFonts] = useState<CustomFontRecord[]>([]);
  const [cachedOnlineFonts, setCachedOnlineFonts] = useState<string[]>([]);
  const [downloadingFontId, setDownloadingFontId] = useState<string | null>(null);
  const [fontNotice, setFontNotice] = useState<string | null>(null);

  const lastSnapshotTimeRef = useRef<number>(Date.now());
  const lastSnapshotContentRef = useRef<string>(doc.content);

  const handleChangeZoom = useCallback((nextZoom: number) => {
    const clamped = Math.max(0.5, Math.min(1.5, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    saveZoom(clamped);
  }, []);

  useEffect(() => {
    loadAndRegisterCustomFonts().then(setCustomFonts);
    loadCachedOnlineFonts().then(setCachedOnlineFonts);
  }, []);

  useEffect(() => {
    setVersions(getDocumentVersions(doc.id));
    lastSnapshotContentRef.current = doc.content;
    lastSnapshotTimeRef.current = Date.now();
  }, [doc.id]);

  // Auto-snapshot meaningful changes every ~90 seconds
  useEffect(() => {
    if (doc.content === lastSnapshotContentRef.current) return;
    if (Date.now() - lastSnapshotTimeRef.current < 90000) return;
    const updated = saveDocumentSnapshot(doc);
    setVersions(updated);
    lastSnapshotContentRef.current = doc.content;
    lastSnapshotTimeRef.current = Date.now();
  }, [doc]);

  const showFontNotice = useCallback((msg: string) => {
    setFontNotice(msg);
    window.setTimeout(() => setFontNotice(null), 2800);
  }, []);

  const handleImportFontFile = useCallback(
    async (file: File) => {
      try {
        const record = await importCustomFontFile(file);
        setCustomFonts((prev) => [record, ...prev]);
        showFontNotice(`${strings.fontImported}: ${record.label}`);
      } catch {
        showFontNotice(strings.fontImportError);
      }
    },
    [showFontNotice, strings.fontImported, strings.fontImportError]
  );

  const handleDeleteCustomFont = useCallback(async (id: string) => {
    try {
      await deleteCustomFont(id);
      setCustomFonts((prev) => prev.filter((f) => f.id !== id));
    } catch {
      // Ignored cleanly
    }
  }, []);

  useEffect(() => {
    setActiveFont(doc.settings.defaultFont);
    setActiveFontSize(doc.settings.defaultFontSize);
  }, [doc.id, doc.settings.defaultFont, doc.settings.defaultFontSize]);

  useEffect(() => {
    if (initialPreview) setIsPreview(true);
  }, [initialPreview]);

  const stats = useMemo(() => getDocumentStats(doc.content), [doc.content]);
  const plainText = useMemo(() => htmlToPlainText(doc.content), [doc.content]);

  const saveSelection = useCallback(() => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current && editorRef.current.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }, []);

  const restoreSelection = useCallback(() => {
    const sel = window.getSelection();
    const el = editorRef.current;
    if (!sel || !el) return;
    el.focus();
    if (savedRangeRef.current && el.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
    }
  }, []);

  const syncHtml = useCallback(() => {
    if (!editorRef.current) return;
    onUpdateDocument(doc.id, { content: editorRef.current.innerHTML });
  }, [doc.id, onUpdateDocument]);

  const getActiveBlock = useCallback((): HTMLElement | null => {
    const sel = window.getSelection();
    const node = sel?.anchorNode;
    const el = node
      ? node.nodeType === Node.ELEMENT_NODE
        ? (node as HTMLElement)
        : node.parentElement
      : null;
    const block = el?.closest('p, h1, h2, h3, h4, li, blockquote, div') as HTMLElement | null;
    if (block && block !== editorRef.current && editorRef.current?.contains(block)) {
      return block;
    }
    return null;
  }, []);

  const handleSelectionCheck = useCallback(() => {
    const sel = window.getSelection();
    setSelectedText(sel ? sel.toString() : '');
    saveSelection();

    const anchor = sel?.anchorNode;
    const el = anchor
      ? anchor.nodeType === Node.ELEMENT_NODE
        ? (anchor as HTMLElement)
        : anchor.parentElement
      : null;
    const cell = el?.closest('td, th') as HTMLTableCellElement | null;
    setActiveCell(cell && editorRef.current?.contains(cell) ? cell : null);

    // Sync toolbar font/size readout with actual caret element
    if (el && editorRef.current?.contains(el)) {
      const cs = window.getComputedStyle(el);
      const px = Math.round(parseFloat(cs.fontSize));
      if (px >= 10 && px <= 72) setActiveFontSize(px);
      if (el.style.fontFamily) setActiveFont(el.style.fontFamily);
    }
  }, [saveSelection]);

  // Image click selection inside editor
  useEffect(() => {
    const el = editorRef.current;
    if (!el || isPreview) return;
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'IMG') {
        target.setAttribute('draggable', 'false');
        setSelectedImage(target as HTMLImageElement);
      } else {
        setSelectedImage(null);
      }
      handleSelectionCheck();
    };
    el.addEventListener('click', handleClick);
    return () => el.removeEventListener('click', handleClick);
  }, [isPreview, handleSelectionCheck]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowFindBar(true);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setSelectedImage(null);
        setIsPreview(true);
        setTimeout(() => window.print(), 180);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        syncHtml();
      } else if (e.key === 'Escape') {
        setSelectedImage(null);
        setCopiedFormat(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [syncHtml]);

  const handleExecCommand = useCallback(
    (command: string, value?: string) => {
      if (isPreview) return;
      restoreSelection();
      document.execCommand('styleWithCSS', false, 'true');
      document.execCommand(command, false, value);
      syncHtml();
      saveSelection();
    },
    [isPreview, restoreSelection, saveSelection, syncHtml]
  );

  const handleSetBlockStyle = useCallback(
    (tag: string) => {
      if (isPreview) return;
      restoreSelection();
      document.execCommand('formatBlock', false, `<${tag}>`);
      syncHtml();
    },
    [isPreview, restoreSelection, syncHtml]
  );

  // Cleanly apply font-family directly to selected span(s) OR editor & document default
  const handleSetFontFamily = useCallback(
    (fontVal: string) => {
      setActiveFont(fontVal);
      onUpdateDocument(doc.id, { settings: { defaultFont: fontVal } });

      if (editorRef.current) {
        editorRef.current.style.fontFamily = fontVal;
      }
      if (isPreview) return;

      restoreSelection();
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && editorRef.current?.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const frag = range.extractContents();
        // Strip conflicting nested font-family declarations and legacy <font> faces
        frag.querySelectorAll('[style*="font-family"]').forEach((node) => {
          (node as HTMLElement).style.fontFamily = '';
        });
        frag.querySelectorAll('font[face]').forEach((node) => {
          node.removeAttribute('face');
        });
        const span = document.createElement('span');
        span.style.fontFamily = fontVal;
        span.appendChild(frag);
        range.insertNode(span);
        sel.removeAllRanges();
        const newRange = document.createRange();
        newRange.selectNodeContents(span);
        sel.addRange(newRange);
        savedRangeRef.current = newRange.cloneRange();
        syncHtml();
      } else {
        const block = getActiveBlock();
        if (block) {
          block.style.fontFamily = fontVal;
          syncHtml();
        }
      }
    },
    [doc.id, getActiveBlock, isPreview, onUpdateDocument, restoreSelection, syncHtml]
  );

  const handleSelectOnlineFont = useCallback(
    async (fontOption: FontOption) => {
      if (!fontOption.googleFamily) {
        handleSetFontFamily(fontOption.value);
        return;
      }
      if (cachedOnlineFonts.includes(fontOption.googleFamily)) {
        handleSetFontFamily(fontOption.value);
        return;
      }
      setDownloadingFontId(fontOption.googleFamily);
      showFontNotice(`${strings.fontDownloading} (${fontOption.label})`);
      try {
        const cachedId = await downloadAndCacheOnlineFont(fontOption);
        setCachedOnlineFonts((prev) => (prev.includes(cachedId) ? prev : [...prev, cachedId]));
        handleSetFontFamily(fontOption.value);
        showFontNotice(`${strings.fontDownloaded}: ${fontOption.label}`);
      } catch {
        showFontNotice(strings.fontDownloadError);
      } finally {
        setDownloadingFontId(null);
      }
    },
    [
      cachedOnlineFonts,
      handleSetFontFamily,
      showFontNotice,
      strings.fontDownloadError,
      strings.fontDownloaded,
      strings.fontDownloading,
    ]
  );

  const handleSetFontSizePx = useCallback(
    (sizePx: number) => {
      setActiveFontSize(sizePx);
      onUpdateDocument(doc.id, { settings: { defaultFontSize: sizePx } });
      if (editorRef.current) {
        editorRef.current.style.fontSize = `${sizePx}px`;
      }
      if (isPreview) return;

      restoreSelection();
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && editorRef.current?.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const frag = range.extractContents();
        frag.querySelectorAll('[style*="font-size"]').forEach((node) => {
          (node as HTMLElement).style.fontSize = '';
        });
        const span = document.createElement('span');
        span.style.fontSize = `${sizePx}px`;
        span.appendChild(frag);
        range.insertNode(span);
        sel.removeAllRanges();
        const newRange = document.createRange();
        newRange.selectNodeContents(span);
        sel.addRange(newRange);
        savedRangeRef.current = newRange.cloneRange();
        syncHtml();
      }
    },
    [doc.id, isPreview, onUpdateDocument, restoreSelection, syncHtml]
  );

  const handleSetParagraphDirection = useCallback(
    (dir: 'ltr' | 'rtl') => {
      if (isPreview) return;
      restoreSelection();
      const block = getActiveBlock();
      if (block) {
        block.setAttribute('dir', dir);
        block.style.textAlign = dir === 'rtl' ? 'right' : 'left';
        syncHtml();
      } else {
        onUpdateDocument(doc.id, { settings: { direction: dir } });
      }
    },
    [doc.id, getActiveBlock, isPreview, onUpdateDocument, restoreSelection, syncHtml]
  );

  const handleToggleFormatPainter = () => {
    if (copiedFormat) {
      setCopiedFormat(null);
      return;
    }
    restoreSelection();
    const sel = window.getSelection();
    const node = sel?.anchorNode;
    const el = node
      ? node.nodeType === Node.ELEMENT_NODE
        ? (node as HTMLElement)
        : node.parentElement
      : null;
    if (!el || !editorRef.current?.contains(el)) return;
    const cs = window.getComputedStyle(el);
    const block = getActiveBlock();
    const bcs = block ? window.getComputedStyle(block) : null;
    setCopiedFormat({
      fontFamily: cs.fontFamily,
      fontSize: cs.fontSize,
      fontWeight: cs.fontWeight,
      fontStyle: cs.fontStyle,
      textDecoration: cs.textDecorationLine,
      color: cs.color,
      backgroundColor: cs.backgroundColor,
      textAlign: bcs?.textAlign || '',
      border: bcs?.border || '',
      padding: bcs?.padding || '',
    });
  };

  const handleApplyFormatPainter = () => {
    if (!copiedFormat) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && editorRef.current?.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      const span = document.createElement('span');
      span.style.fontFamily = copiedFormat.fontFamily;
      span.style.fontSize = copiedFormat.fontSize;
      span.style.fontWeight = copiedFormat.fontWeight;
      span.style.fontStyle = copiedFormat.fontStyle;
      span.style.textDecoration = copiedFormat.textDecoration;
      span.style.color = copiedFormat.color;
      if (copiedFormat.backgroundColor && copiedFormat.backgroundColor !== 'rgba(0, 0, 0, 0)') {
        span.style.backgroundColor = copiedFormat.backgroundColor;
      }
      try {
        span.appendChild(range.extractContents());
        range.insertNode(span);
      } catch {
        // Ignore non-contiguous range
      }
    } else {
      const block = getActiveBlock();
      if (block) {
        block.style.fontFamily = copiedFormat.fontFamily;
        block.style.fontSize = copiedFormat.fontSize;
        block.style.fontWeight = copiedFormat.fontWeight;
        block.style.fontStyle = copiedFormat.fontStyle;
        block.style.color = copiedFormat.color;
        if (copiedFormat.textAlign) block.style.textAlign = copiedFormat.textAlign;
        if (copiedFormat.border && !copiedFormat.border.startsWith('0px')) {
          block.style.border = copiedFormat.border;
          block.style.padding = copiedFormat.padding;
        }
      }
    }
    setCopiedFormat(null);
    syncHtml();
  };

  const handleChangeCase = (mode: 'sentence' | 'lower' | 'upper' | 'title') => {
    if (isPreview) return;
    restoreSelection();
    const sel = window.getSelection();
    const text = sel?.toString() || '';
    if (!text) return;
    document.execCommand('insertText', false, transformCase(text, mode));
    syncHtml();
  };

  const handleToggleFirstLineIndent = () => {
    if (isPreview) return;
    restoreSelection();
    const block = getActiveBlock();
    if (!block) return;
    const current = block.style.textIndent;
    block.style.textIndent = current && current !== '0px' ? '0px' : '1.25cm';
    syncHtml();
  };

  const handleSetParagraphSpacing = (beforePt: number, afterPt: number) => {
    if (isPreview) return;
    restoreSelection();
    const block = getActiveBlock();
    if (block) {
      block.style.marginTop = `${beforePt}pt`;
      block.style.marginBottom = `${afterPt}pt`;
      syncHtml();
    }
  };

  const handleSetParagraphBorderShading = (
    borderMode: 'none' | 'all' | 'bottom' | 'topbottom',
    bg: string
  ) => {
    if (isPreview) return;
    restoreSelection();
    const block = getActiveBlock();
    if (!block) return;

    block.style.border = 'none';
    block.style.borderTop = '';
    block.style.borderBottom = '';
    block.style.padding = '';
    block.style.borderRadius = '';

    if (borderMode === 'all') {
      block.style.border = '1px solid #94a3b8';
      block.style.padding = '8px 12px';
      block.style.borderRadius = '4px';
    } else if (borderMode === 'bottom') {
      block.style.borderBottom = '1.5px solid #334155';
      block.style.paddingBottom = '4px';
    } else if (borderMode === 'topbottom') {
      block.style.borderTop = '1px solid #94a3b8';
      block.style.borderBottom = '1px solid #94a3b8';
      block.style.padding = '6px 0';
    }

    if (bg && bg !== 'transparent') {
      block.style.backgroundColor = bg;
      if (!block.style.padding) block.style.padding = '8px 12px';
    } else {
      block.style.backgroundColor = '';
    }
    syncHtml();
  };

  const insertHtmlAtCursor = useCallback(
    (html: string) => {
      if (isPreview) return;
      restoreSelection();
      document.execCommand('insertHTML', false, html);
      syncHtml();
    },
    [isPreview, restoreSelection, syncHtml]
  );

  const handleInsertTable = (rows: number, cols: number) => {
    const headerCells = Array.from({ length: cols })
      .map((_, i) => `<th>${doc.settings.direction === 'rtl' ? `عمود ${i + 1}` : `Column ${i + 1}`}</th>`)
      .join('');
    const bodyRows = Array.from({ length: Math.max(1, rows - 1) })
      .map(
        () =>
          `<tr>${Array.from({ length: cols })
            .map(() => '<td>&nbsp;</td>')
            .join('')}</tr>`
      )
      .join('');
    const html = `<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table><p><br></p>`;
    insertHtmlAtCursor(html);
  };

  const handleInsertImageFile = async (file: File) => {
    try {
      const dataUrl = await compressImageToDataUrl(file);
      insertHtmlAtCursor(`<img src="${dataUrl}" alt="${escapeHtml(file.name)}" style="width: 75%; height: auto;" />`);
    } catch {
      // Ignored cleanly
    }
  };

  const handleTableAction = (action: 'addRow' | 'addCol' | 'delRow' | 'delCol' | 'delTable') => {
    if (!activeCell) return;
    const row = activeCell.parentElement as HTMLTableRowElement | null;
    const table = activeCell.closest('table');
    if (!row || !table) return;

    const colIdx = activeCell.cellIndex;
    if (action === 'addRow') {
      const section = row.parentElement;
      const newRow = document.createElement('tr');
      for (let i = 0; i < row.cells.length; i += 1) {
        const td = document.createElement('td');
        td.innerHTML = '&nbsp;';
        newRow.appendChild(td);
      }
      if (section?.tagName === 'THEAD') {
        const tbody = table.querySelector('tbody') || table;
        tbody.insertBefore(newRow, tbody.firstChild);
      } else {
        row.after(newRow);
      }
    } else if (action === 'addCol') {
      Array.from(table.rows).forEach((tr) => {
        const isHeader = tr.parentElement?.tagName === 'THEAD';
        const cell = document.createElement(isHeader ? 'th' : 'td');
        cell.innerHTML = isHeader ? 'Header' : '&nbsp;';
        const refCell = tr.cells[colIdx + 1] || null;
        tr.insertBefore(cell, refCell);
      });
    } else if (action === 'delRow') {
      if (table.rows.length <= 1) table.remove();
      else row.remove();
      setActiveCell(null);
    } else if (action === 'delCol') {
      if (row.cells.length <= 1) table.remove();
      else Array.from(table.rows).forEach((tr) => tr.cells[colIdx] && tr.deleteCell(colIdx));
      setActiveCell(null);
    } else if (action === 'delTable') {
      table.remove();
      setActiveCell(null);
    }
    syncHtml();
  };

  const handleImageMutate = (
    action:
      | 'alignLeft'
      | 'alignCenter'
      | 'alignRight'
      | 'wrapInline'
      | 'wrapBlock'
      | 'wrapFloatLeft'
      | 'wrapFloatRight'
      | 'wrapFree'
      | 'layerInline'
      | 'layerBehind'
      | 'layerOverlap'
      | 'layerFront'
      | 'toggleBorder'
      | 'resetSize'
      | 'remove'
  ) => {
    if (!selectedImage) return;
    const clearFreeMode = () => {
      selectedImage.removeAttribute('data-qalam-free');
      selectedImage.removeAttribute('data-qalam-x');
      selectedImage.removeAttribute('data-qalam-y');
      selectedImage.setAttribute('data-qalam-layer', 'inline');
      selectedImage.style.position = '';
      selectedImage.style.left = '';
      selectedImage.style.top = '';
      selectedImage.style.zIndex = '';
    };

    if (action === 'remove') {
      selectedImage.remove();
      setSelectedImage(null);
    } else if (action === 'toggleBorder') {
      selectedImage.classList.toggle('qalam-img-bordered');
    } else if (action === 'resetSize') {
      selectedImage.style.width = '75%';
      selectedImage.style.height = 'auto';
      selectedImage.style.objectFit = '';
      selectedImage.style.clipPath = '';
      selectedImage.style.opacity = '1';
      selectedImage.setAttribute('data-qalam-opacity', '1');
    } else if (action === 'layerInline') {
      clearFreeMode();
      selectedImage.style.display = 'inline-block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0.35em 4px';
    } else if (action === 'layerBehind') {
      selectedImage.setAttribute('data-qalam-free', 'true');
      selectedImage.setAttribute('data-qalam-layer', 'behind');
      selectedImage.style.position = 'absolute';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0';
      selectedImage.style.zIndex = '1';
    } else if (action === 'layerOverlap' || action === 'wrapFree') {
      selectedImage.setAttribute('data-qalam-free', 'true');
      selectedImage.setAttribute('data-qalam-layer', 'overlap');
      selectedImage.style.position = 'absolute';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0';
      selectedImage.style.zIndex = '15';
    } else if (action === 'layerFront') {
      selectedImage.setAttribute('data-qalam-free', 'true');
      selectedImage.setAttribute('data-qalam-layer', 'front');
      selectedImage.style.position = 'absolute';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0';
      selectedImage.style.zIndex = '25';
    } else if (action === 'wrapInline') {
      clearFreeMode();
      selectedImage.style.display = 'inline-block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0.35em 4px';
    } else if (action === 'wrapBlock') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.margin = '0.6em auto';
    } else if (action === 'wrapFloatLeft') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'left';
      selectedImage.style.margin = '0.3em 14px 0.5em 0';
    } else if (action === 'wrapFloatRight') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'right';
      selectedImage.style.margin = '0.3em 0 0.5em 14px';
    } else if (action === 'alignLeft') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.marginLeft = '0';
      selectedImage.style.marginRight = 'auto';
    } else if (action === 'alignCenter') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.marginLeft = 'auto';
      selectedImage.style.marginRight = 'auto';
    } else if (action === 'alignRight') {
      clearFreeMode();
      selectedImage.style.display = 'block';
      selectedImage.style.cssFloat = 'none';
      selectedImage.style.marginLeft = 'auto';
      selectedImage.style.marginRight = '0';
    }
    syncHtml();
  };

  const handleSetImageOpacity = (opacity: number) => {
    if (!selectedImage) return;
    const clamped = Math.max(0.1, Math.min(1, Number(opacity.toFixed(2))));
    selectedImage.style.opacity = String(clamped);
    selectedImage.setAttribute('data-qalam-opacity', String(clamped));
    syncHtml();
  };

  // Freehand drawing handlers
  const drawings = doc.drawings || [];
  const handleAddStroke = useCallback(
    (stroke: DrawingStroke) => {
      onUpdateDocument(doc.id, { drawings: [...(doc.drawings || []), stroke] });
    },
    [doc.id, doc.drawings, onUpdateDocument]
  );

  const handleEraseAt = useCallback(
    (pageIndex: number, pt: DrawingPoint, radiusNorm: number) => {
      const current = doc.drawings || [];
      const filtered = current.filter((s) => {
        if ((s.pageIndex || 0) !== pageIndex) return true;
        return !s.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) <= radiusNorm);
      });
      if (filtered.length !== current.length) {
        onUpdateDocument(doc.id, { drawings: filtered });
      }
    },
    [doc.id, doc.drawings, onUpdateDocument]
  );

  const handleUndoStroke = () => {
    const current = doc.drawings || [];
    if (current.length === 0) return;
    onUpdateDocument(doc.id, { drawings: current.slice(0, -1) });
  };

  const handleClearDrawings = () => {
    onUpdateDocument(doc.id, { drawings: [] });
  };

  const handleInsertVaultItem = (item: VaultItem) => {
    const body = editorRef.current;
    if (!body) return;
    const img = document.createElement('img');
    img.src = item.dataUrl;
    img.alt = item.name;
    img.setAttribute('draggable', 'false');
    img.setAttribute('data-qalam-free', 'true');
    img.setAttribute('data-qalam-layer', 'overlap');
    img.setAttribute('data-qalam-x', '60');
    img.setAttribute('data-qalam-y', '120');
    img.style.position = 'absolute';
    img.style.left = '60px';
    img.style.top = '120px';
    img.style.width = item.kind === 'stamp' ? '150px' : '180px';
    img.style.height = 'auto';
    img.style.opacity = item.kind === 'stamp' ? '0.9' : '1';
    img.style.zIndex = '15';
    body.appendChild(img);
    setSelectedImage(img);
    syncHtml();
  };

  const handleSaveSnapshot = () => {
    const next = saveDocumentSnapshot(doc);
    setVersions(next);
    lastSnapshotContentRef.current = doc.content;
    lastSnapshotTimeRef.current = Date.now();
    showFontNotice(strings.versionsSaved);
  };

  const handleRestoreVersion = (version: DocumentVersion) => {
    // Save current state before restoring so user never loses recent work
    saveDocumentSnapshot(doc, `${strings.versionsTitle} (auto-backup)`);
    onUpdateDocument(doc.id, {
      title: version.title,
      content: version.content,
      settings: version.settings,
      drawings: version.drawings || [],
    });
    if (editorRef.current) {
      editorRef.current.innerHTML = version.content;
    }
    setVersions(getDocumentVersions(doc.id));
    showFontNotice(strings.versionsRestored);
  };

  // Upgraded Find & Replace with live count, case sensitivity, and Prev/Next navigation
  const findMatchCount = useMemo(() => {
    if (!findText) return 0;
    const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, findMatchCase ? 'g' : 'gi');
    const matches = plainText.match(regex);
    return matches ? matches.length : 0;
  }, [findText, findMatchCase, plainText]);

  const handleFindStep = (backwards = false) => {
    if (!findText) return;
    setFindMessage('');
    const win = window as Window & {
      find?: (q: string, cs?: boolean, back?: boolean, wrap?: boolean) => boolean;
    };
    const found = win.find?.(findText, findMatchCase, backwards, true);
    if (!found) setFindMessage(strings.noMatches);
  };

  const handleReplaceCurrent = () => {
    if (!findText) return;
    const sel = window.getSelection();
    const selText = sel?.toString() || '';
    const matches = findMatchCase
      ? selText === findText
      : selText.toLowerCase() === findText.toLowerCase();
    if (matches) {
      document.execCommand('insertText', false, replaceText);
      syncHtml();
    }
    handleFindStep(false);
  };

  const handleReplaceAll = () => {
    if (!findText || !editorRef.current) return;
    const walker = document.createTreeWalker(editorRef.current, NodeFilter.SHOW_TEXT);
    const regex = new RegExp(
      findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      findMatchCase ? 'g' : 'gi'
    );
    let count = 0;
    let node: Node | null = walker.nextNode();
    while (node) {
      const val = node.nodeValue || '';
      const matches = val.match(regex);
      if (matches) {
        count += matches.length;
        node.nodeValue = val.replace(regex, replaceText);
      }
      node = walker.nextNode();
    }
    syncHtml();
    setFindMessage(count > 0 ? `${strings.replacedCount}: ${count}` : strings.noMatches);
  };

  const handlePrint = () => {
    setSelectedImage(null);
    if (!isPreview) {
      setIsPreview(true);
      setTimeout(() => window.print(), 200);
    } else {
      window.print();
    }
  };

  const BackIcon = uiLang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#eceef2] text-slate-900 dark:bg-[#090c10] dark:text-slate-100">
      {/* Compact Editor Header */}
      <header className="no-print flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2 sm:h-14 sm:px-4 dark:border-slate-800 dark:bg-[#13171f] pt-safe">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 sm:h-9 sm:px-2 dark:text-slate-300 dark:hover:bg-slate-800"
            title={strings.backHome}
          >
            <BackIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{strings.backHome}</span>
          </button>

          <input
            type="text"
            value={doc.title}
            dir={doc.settings.direction}
            onChange={(e) => onUpdateDocument(doc.id, { title: e.target.value })}
            aria-label={strings.documentTitleLabel}
            className="min-w-0 max-w-xs flex-1 truncate rounded-md border border-transparent bg-transparent px-1.5 py-1 text-xs font-semibold text-slate-900 outline-none transition-colors hover:border-slate-200 focus:border-[#1e40af] focus:bg-slate-50 sm:max-w-md sm:px-2 sm:text-sm dark:text-slate-100 dark:hover:border-slate-700 dark:focus:bg-[#0d1117]"
          />

          <span className="hidden whitespace-nowrap text-xs tabular-nums text-slate-400 lg:inline">
            {saveState === 'saving'
              ? strings.saving
              : saveState === 'error'
                ? strings.unsaved
                : `${strings.savedAt} ${formatClockTime(lastSavedAt, uiLang)}`}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setSelectedImage(null);
              setIsPreview((p) => !p);
            }}
            className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border px-2 text-xs font-medium transition-colors sm:h-9 sm:px-2.5 ${
              isPreview
                ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-400'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
            title={isPreview ? strings.editMode : strings.previewA4}
          >
            {isPreview ? <PenLine className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">
              {isPreview ? strings.editMode : strings.previewA4}
            </span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
            title={strings.printPdf}
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{strings.printPdf}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setVersions(getDocumentVersions(doc.id));
              setVersionsOpen(true);
            }}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 sm:h-9 sm:w-9 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800"
            title={strings.versionsTitle}
          >
            <History className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setShowAssistant((s) => !s)}
            className={`inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg border px-2 text-xs font-medium transition-colors sm:h-9 sm:px-2.5 ${
              showAssistant
                ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-500 dark:bg-blue-950/40 dark:text-blue-400'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#161b22] dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
            title={strings.assistant}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{strings.assistant}</span>
          </button>

          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg bg-[#1e40af] px-2.5 text-xs font-medium text-white transition-colors hover:bg-blue-800 sm:h-9 sm:px-3 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{strings.export}</span>
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 sm:h-9 sm:w-9 dark:text-slate-300 dark:hover:bg-slate-800"
            title={uiLang === 'en' ? 'Arabic UI' : 'English UI'}
          >
            <Languages className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 sm:h-9 sm:w-9 dark:text-slate-300 dark:hover:bg-slate-800"
            title={theme === 'dark' ? strings.lightMode : strings.darkMode}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Compact Word-like Ribbon Toolbar */}
      {!isPreview && (
        <EditorToolbar
          activeTab={activeTab}
          settings={doc.settings}
          activeFont={activeFont}
          activeFontSize={activeFontSize}
          customFonts={customFonts}
          cachedOnlineFonts={cachedOnlineFonts}
          downloadingFontId={downloadingFontId}
          drawingActive={drawingActive}
          zoom={zoom}
          strings={strings}
          showFindBar={showFindBar}
          formatPainterActive={Boolean(copiedFormat)}
          onChangeTab={setActiveTab}
          onUpdateSettings={(partial) => onUpdateDocument(doc.id, { settings: partial })}
          onChangeZoom={handleChangeZoom}
          onExecCommand={handleExecCommand}
          onSetBlockStyle={handleSetBlockStyle}
          onSetFontFamily={handleSetFontFamily}
          onSelectOnlineFont={handleSelectOnlineFont}
          onImportFontFile={handleImportFontFile}
          onDeleteCustomFont={handleDeleteCustomFont}
          onSetFontSizePx={handleSetFontSizePx}
          onSetParagraphDirection={handleSetParagraphDirection}
          onToggleFormatPainter={handleToggleFormatPainter}
          onToggleDrawing={() => {
            setSelectedImage(null);
            setDrawingActive((a) => !a);
          }}
          onOpenVault={() => setVaultOpen(true)}
          onOpenOcr={() => setOcrOpen(true)}
          onChangeCase={handleChangeCase}
          onToggleFirstLineIndent={handleToggleFirstLineIndent}
          onSetParagraphSpacing={handleSetParagraphSpacing}
          onSetParagraphBorderShading={handleSetParagraphBorderShading}
          onInsertTable={handleInsertTable}
          onInsertImageFile={handleInsertImageFile}
          onOpenImageUrlDialog={() => setImageUrlDialogOpen(true)}
          onOpenLinkDialog={() => setLinkDialogOpen(true)}
          onInsertPageBreak={() =>
            insertHtmlAtCursor(
              `<div class="qalam-page-break" contenteditable="false" data-label="${escapeHtml(
                strings.pageBreakLabel
              )}"></div><p><br></p>`
            )
          }
          onInsertDivider={() => insertHtmlAtCursor('<hr /><p><br></p>')}
          onInsertCallout={() =>
            insertHtmlAtCursor(
              `<div class="qalam-callout"><p>${
                doc.settings.direction === 'rtl' ? 'ملاحظة مهمة…' : 'Important note…'
              }</p></div><p><br></p>`
            )
          }
          onInsertDate={() =>
            insertHtmlAtCursor(
              new Date().toLocaleDateString(doc.settings.direction === 'rtl' ? 'ar-EG' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })
            )
          }
          onInsertText={(text) => insertHtmlAtCursor(escapeHtml(text))}
          onToggleFindBar={() => setShowFindBar((s) => !s)}
          onBeforeToolbarAction={saveSelection}
        />
      )}

      {/* Find & Replace Bar */}
      {showFindBar && !isPreview && (
        <div className="no-print flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 sm:px-5 dark:border-slate-800 dark:bg-[#161b22]">
          <input
            type="text"
            value={findText}
            onChange={(e) => {
              setFindText(e.target.value);
              setFindMessage('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleFindStep(e.shiftKey);
            }}
            placeholder={strings.findPlaceholder}
            dir="auto"
            className="h-8 w-36 rounded-md border border-slate-300 bg-white px-2.5 text-xs outline-none focus:border-[#1e40af] sm:w-44 dark:border-slate-700 dark:bg-[#0d1117]"
          />
          <input
            type="text"
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder={strings.replacePlaceholder}
            dir="auto"
            className="h-8 w-36 rounded-md border border-slate-300 bg-white px-2.5 text-xs outline-none focus:border-[#1e40af] sm:w-44 dark:border-slate-700 dark:bg-[#0d1117]"
          />
          <button
            type="button"
            onClick={() => setFindMatchCase((c) => !c)}
            className={`h-8 rounded-md border px-2 text-xs font-semibold ${
              findMatchCase
                ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-slate-300 bg-white text-slate-600 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-300'
            }`}
            title={strings.findMatchCase}
          >
            Aa
          </button>
          <button type="button" onClick={() => handleFindStep(true)} className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200">
            {strings.findPrev}
          </button>
          <button type="button" onClick={() => handleFindStep(false)} className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200">
            {strings.findNext}
          </button>
          <button type="button" onClick={handleReplaceCurrent} className="h-8 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200">
            {strings.replace}
          </button>
          <button type="button" onClick={handleReplaceAll} className="h-8 rounded-md bg-[#1e40af] px-2.5 text-xs font-medium text-white hover:bg-blue-800 dark:bg-blue-600">
            {strings.replaceAll}
          </button>
          {(findMessage || findText) && (
            <span className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {findMessage || (findMatchCount > 0 ? `${findMatchCount}` : strings.noMatches)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowFindBar(false)}
            className="ms-auto flex h-7 w-7 items-center justify-center rounded text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"
            aria-label={strings.cancel}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <DocumentCanvas
          editorRef={editorRef}
          content={doc.content}
          settings={doc.settings}
          drawings={drawings}
          drawingActive={drawingActive}
          drawingTool={drawingTool}
          drawingColor={drawingColor}
          drawingSize={drawingSize}
          zoom={zoom}
          isPreview={isPreview}
          theme={theme}
          uiLang={uiLang}
          strings={strings}
          activeCell={activeCell}
          selectedImage={selectedImage}
          formatPainterActive={Boolean(copiedFormat)}
          onInput={(html) => onUpdateDocument(doc.id, { content: html })}
          onSelectionCheck={handleSelectionCheck}
          onUpdateSettings={(partial) => onUpdateDocument(doc.id, { settings: partial })}
          onTableAction={handleTableAction}
          onImageMutate={handleImageMutate}
          onSelectImage={setSelectedImage}
          onSetImageOpacity={handleSetImageOpacity}
          onApplyFormatPainter={handleApplyFormatPainter}
          onContentSync={syncHtml}
          onAddStroke={handleAddStroke}
          onEraseAt={handleEraseAt}
          onUndoStroke={handleUndoStroke}
          onClearDrawings={handleClearDrawings}
          onSetDrawingTool={(tool) => {
            setDrawingTool(tool);
            if (tool === 'highlighter' && drawingColor === '#0f172a') {
              setDrawingColor('#facc15');
            } else if (tool === 'pen' && drawingColor === '#facc15') {
              setDrawingColor('#0f172a');
            }
          }}
          onSetDrawingColor={setDrawingColor}
          onSetDrawingSize={setDrawingSize}
          onCloseDrawing={() => setDrawingActive(false)}
          onPageCountChange={setLivePageCount}
        />

        <AiAssistantPanel
          open={showAssistant}
          uiLang={uiLang}
          strings={strings}
          selectedText={selectedText}
          documentPlainText={plainText}
          onReplaceSelection={(text) => {
            restoreSelection();
            document.execCommand('insertText', false, text);
            syncHtml();
          }}
          onInsertBelow={(text) => {
            const safe = escapeHtml(text).replace(/\n/g, '<br />');
            insertHtmlAtCursor(`<p>${safe}</p>`);
          }}
          onClose={() => setShowAssistant(false)}
        />
      </div>

      {/* Bottom Status Bar */}
      <footer className="no-print flex h-7 shrink-0 items-center justify-between gap-4 border-t border-slate-200 bg-white px-3 text-[11px] tabular-nums text-slate-500 sm:h-8 sm:px-5 pb-safe dark:border-slate-800 dark:bg-[#13171f] dark:text-slate-400">
        <div className="flex items-center gap-2 overflow-hidden whitespace-nowrap">
          <span>
            {stats.words} {stats.words === 1 ? strings.word : strings.words}
          </span>
          <span aria-hidden="true">·</span>
          <span className="hidden sm:inline">
            {stats.chars} {strings.chars}
          </span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span>
            {Math.max(stats.pages, livePageCount)} {strings.pages}
          </span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="hidden md:inline">
            {stats.readingMinutes} {strings.minRead}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span>{doc.settings.pageSize}</span>
          <span aria-hidden="true">·</span>
          <span>{doc.settings.direction.toUpperCase()}</span>
          <span aria-hidden="true">·</span>
          <button type="button" onClick={() => handleChangeZoom(zoom - 0.1)} className="px-1 font-semibold hover:text-slate-900 dark:hover:text-slate-100" aria-label="Zoom out">
            −
          </button>
          <span className="w-9 text-center">{Math.round(zoom * 100)}%</span>
          <button type="button" onClick={() => handleChangeZoom(zoom + 0.1)} className="px-1 font-semibold hover:text-slate-900 dark:hover:text-slate-100" aria-label="Zoom in">
            +
          </button>
        </div>
      </footer>

      {fontNotice && (
        <div
          role="status"
          className="no-print fixed inset-x-0 bottom-10 z-50 mx-auto w-fit rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          {fontNotice}
        </div>
      )}

      <TextInputDialog
        open={linkDialogOpen}
        title={strings.insertLink}
        label="URL"
        initialValue="https://"
        placeholder="https://example.com"
        confirmLabel={strings.insertLink}
        cancelLabel={strings.cancel}
        inputType="url"
        onSubmit={(url) => {
          restoreSelection();
          if (window.getSelection()?.toString()) {
            document.execCommand('createLink', false, url);
            syncHtml();
          } else {
            insertHtmlAtCursor(
              `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
                url
              )}</a>`
            );
          }
        }}
        onClose={() => setLinkDialogOpen(false)}
      />

      <TextInputDialog
        open={imageUrlDialogOpen}
        title={strings.imageUrl}
        label="URL"
        initialValue="https://"
        placeholder="https://example.com/image.jpg"
        confirmLabel={strings.insertImage}
        cancelLabel={strings.cancel}
        inputType="url"
        onSubmit={(url) => {
          insertHtmlAtCursor(
            `<img src="${escapeHtml(url)}" alt="Inserted image" style="width: 75%; height: auto;" />`
          );
        }}
        onClose={() => setImageUrlDialogOpen(false)}
      />

      <VaultDialog
        open={vaultOpen}
        strings={strings}
        onInsertItem={handleInsertVaultItem}
        onClose={() => setVaultOpen(false)}
      />

      <OcrDialog
        open={ocrOpen}
        uiLang={uiLang}
        strings={strings}
        onInsertText={(text) => {
          const safe = escapeHtml(text).replace(/\n/g, '<br />');
          insertHtmlAtCursor(`<p>${safe}</p>`);
        }}
        onInsertImageDataUrl={(dataUrl, alt) => {
          insertHtmlAtCursor(`<img src="${dataUrl}" alt="${escapeHtml(alt)}" style="width: 75%; height: auto;" />`);
        }}
        onClose={() => setOcrOpen(false)}
      />

      <VersionHistoryDialog
        open={versionsOpen}
        versions={versions}
        uiLang={uiLang}
        strings={strings}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreVersion={handleRestoreVersion}
        onClose={() => setVersionsOpen(false)}
      />
    </div>
  );
};
