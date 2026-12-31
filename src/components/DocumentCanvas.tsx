import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Check,
  ChevronDown,
  ChevronUp,
  Crop,
  Eraser,
  Highlighter,
  Layers,
  Move,
  PenTool,
  RotateCcw,
  Square,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type {
  DocumentSettings,
  DrawingPoint,
  DrawingStroke,
  DrawingTool,
  ImageLayerMode,
  ThemeMode,
  UiLanguage,
} from '../types';
import { DEFAULT_PAGE_BORDER, DEFAULT_WATERMARK, MARGIN_PRESETS, PAGE_DIMENSIONS_MM } from '../types';
import { getPageMetrics, paginateHtmlToPages } from '../utils/pagination';
import { formatHeaderFooterToken } from '../utils/text';
import { DrawingOverlay } from './DrawingOverlay';

type HandleKey = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

interface CropInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface ImageOverlayRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface ActiveResizeState {
  pointerId: number;
  handle: HandleKey;
  startX: number;
  startY: number;
  startW: number;
  startH: number;
  startLeft: number;
  startTop: number;
  isFree: boolean;
  aspect: number;
  maxSheetW: number;
}

interface ActiveMoveState {
  pointerId: number;
  startX: number;
  startY: number;
  originLeft: number;
  originTop: number;
  imgW: number;
  imgH: number;
  moved: boolean;
  promoted: boolean;
}

interface SnapGuides {
  vertical: number | null; // relative to sheetRef px
  horizontal: number | null; // relative to sheetRef px
}

interface DocumentCanvasProps {
  editorRef: React.RefObject<HTMLDivElement | null>;
  content: string;
  settings: DocumentSettings;
  drawings: DrawingStroke[];
  drawingActive: boolean;
  drawingTool: DrawingTool;
  drawingColor: string;
  drawingSize: number;
  zoom: number;
  isPreview: boolean;
  theme: ThemeMode;
  uiLang: UiLanguage;
  strings: UiStrings;
  activeCell: HTMLTableCellElement | null;
  selectedImage: HTMLImageElement | null;
  formatPainterActive: boolean;
  onInput: (html: string) => void;
  onSelectionCheck: () => void;
  onUpdateSettings: (partial: Partial<DocumentSettings>) => void;
  onTableAction: (action: 'addRow' | 'addCol' | 'delRow' | 'delCol' | 'delTable') => void;
  onImageMutate: (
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
  ) => void;
  onSelectImage: (img: HTMLImageElement | null) => void;
  onSetImageOpacity: (opacity: number) => void;
  onApplyFormatPainter: () => void;
  onContentSync: () => void;
  onAddStroke: (stroke: DrawingStroke) => void;
  onEraseAt: (pageIndex: number, point: DrawingPoint, radiusNorm: number) => void;
  onUndoStroke: () => void;
  onClearDrawings: () => void;
  onSetDrawingTool: (tool: DrawingTool) => void;
  onSetDrawingColor: (color: string) => void;
  onSetDrawingSize: (size: number) => void;
  onCloseDrawing: () => void;
  onPageCountChange?: (count: number) => void;
}

const HANDLES: { key: HandleKey; posStyle: React.CSSProperties; cursor: string }[] = [
  { key: 'nw', posStyle: { top: -9, left: -9 }, cursor: 'nwse-resize' },
  { key: 'n', posStyle: { top: -9, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
  { key: 'ne', posStyle: { top: -9, right: -9 }, cursor: 'nesw-resize' },
  { key: 'e', posStyle: { top: '50%', right: -9, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
  { key: 'se', posStyle: { bottom: -9, right: -9 }, cursor: 'nwse-resize' },
  { key: 's', posStyle: { bottom: -9, left: '50%', transform: 'translateX(-50%)' }, cursor: 'ns-resize' },
  { key: 'sw', posStyle: { bottom: -9, left: -9 }, cursor: 'nesw-resize' },
  { key: 'w', posStyle: { top: '50%', left: -9, transform: 'translateY(-50%)' }, cursor: 'ew-resize' },
];

const SNAP_THRESHOLD = 8;

function parseClipPathInsets(clipPath: string): CropInsets {
  const match = clipPath.match(/inset\(([^)]+)\)/);
  if (!match) return { top: 0, right: 0, bottom: 0, left: 0 };
  const parts = match[1].trim().split(/\s+/).map((p) => parseFloat(p) || 0);
  if (parts.length === 1) return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] };
  if (parts.length === 2) return { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1] };
  if (parts.length === 3) return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[1] };
  return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] };
}

const DRAW_COLORS = ['#0f172a', '#1e40af', '#dc2626', '#15803d', '#b45309', '#7e22ce'];
const HIGHLIGHT_DRAW_COLORS = ['#facc15', '#4ade80', '#38bdf8', '#f472b6', '#fb923c'];

export const DocumentCanvas: React.FC<DocumentCanvasProps> = ({
  editorRef,
  content,
  settings,
  drawings,
  drawingActive,
  drawingTool,
  drawingColor,
  drawingSize,
  zoom,
  isPreview,
  theme,
  uiLang,
  strings,
  activeCell,
  selectedImage,
  formatPainterActive,
  onInput,
  onSelectionCheck,
  onUpdateSettings,
  onTableAction,
  onImageMutate,
  onSelectImage,
  onSetImageOpacity,
  onApplyFormatPainter,
  onContentSync,
  onAddStroke,
  onEraseAt,
  onUndoStroke,
  onClearDrawings,
  onSetDrawingTool,
  onSetDrawingColor,
  onSetDrawingSize,
  onCloseDrawing,
  onPageCountChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLElement | null>(null);
  const resizeRef = useRef<ActiveResizeState | null>(null);
  const moveRef = useRef<ActiveMoveState | null>(null);

  const [overlayRect, setOverlayRect] = useState<ImageOverlayRect | null>(null);
  const [isManipulating, setIsManipulating] = useState(false);
  const [dragBadge, setDragBadge] = useState<string | null>(null);
  const [snapGuides, setSnapGuides] = useState<SnapGuides>({ vertical: null, horizontal: null });
  const [imgToolbarExpanded, setImgToolbarExpanded] = useState(false);
  const [cropOpen, setCropOpen] = useState(false);
  const [crop, setCrop] = useState<CropInsets>({ top: 0, right: 0, bottom: 0, left: 0 });
  const [isFreeMode, setIsFreeMode] = useState(false);
  const [imgLayer, setImgLayer] = useState<ImageLayerMode>('inline');
  const [imgOpacity, setImgOpacity] = useState<number>(100);
  const [behindImagesCount, setBehindImagesCount] = useState(0);
  const [liveSheetHeight, setLiveSheetHeight] = useState(1122);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobileViewport(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const disableNativeImageDrag = useCallback(() => {
    editorRef.current?.querySelectorAll('img').forEach((img) => {
      img.setAttribute('draggable', 'false');
    });
  }, [editorRef]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || isPreview) return;
    if (el.innerHTML !== content) {
      el.innerHTML = content;
    }
    disableNativeImageDrag();
  }, [content, isPreview, editorRef, disableNativeImageDrag]);

  useEffect(() => {
    const el = editorRef.current;
    if (!el || isPreview) return;
    el.style.fontFamily = settings.defaultFont;
    el.style.fontSize = `${settings.defaultFontSize}px`;
    el.style.lineHeight = String(settings.lineSpacing);
  }, [editorRef, isPreview, settings.defaultFont, settings.defaultFontSize, settings.lineSpacing]);

  const measureSelectedImage = useCallback(() => {
    if (!selectedImage || !sheetRef.current || isPreview || !sheetRef.current.contains(selectedImage)) {
      setOverlayRect(null);
      return;
    }
    const sheetRect = sheetRef.current.getBoundingClientRect();
    const imgRect = selectedImage.getBoundingClientRect();
    const scale = zoom || 1;
    setOverlayRect({
      top: (imgRect.top - sheetRect.top) / scale,
      left: (imgRect.left - sheetRect.left) / scale,
      width: imgRect.width / scale,
      height: imgRect.height / scale,
    });
    setIsFreeMode(selectedImage.getAttribute('data-qalam-free') === 'true');
    const attrLayer = selectedImage.getAttribute('data-qalam-layer') as ImageLayerMode | null;
    setImgLayer(attrLayer || (selectedImage.getAttribute('data-qalam-free') === 'true' ? 'overlap' : 'inline'));
    const rawOp = selectedImage.style.opacity || selectedImage.getAttribute('data-qalam-opacity') || '1';
    setImgOpacity(Math.max(10, Math.min(100, Math.round(parseFloat(rawOp) * 100) || 100)));
  }, [selectedImage, isPreview, zoom]);

  useLayoutEffect(() => {
    measureSelectedImage();
  }, [measureSelectedImage, content, settings]);

  useEffect(() => {
    if (!editorRef.current || isPreview) return;
    const count = editorRef.current.querySelectorAll('img[data-qalam-layer="behind"]').length;
    setBehindImagesCount(count);
  }, [content, selectedImage, isPreview, editorRef]);

  useEffect(() => {
    if (!selectedImage) {
      setCropOpen(false);
      setImgToolbarExpanded(false);
      setOverlayRect(null);
      setIsFreeMode(false);
      setImgLayer('inline');
      setImgOpacity(100);
      return;
    }
    selectedImage.setAttribute('draggable', 'false');
    setCrop(parseClipPathInsets(selectedImage.style.clipPath || ''));
    setIsFreeMode(selectedImage.getAttribute('data-qalam-free') === 'true');
    const attrLayer = selectedImage.getAttribute('data-qalam-layer') as ImageLayerMode | null;
    setImgLayer(attrLayer || (selectedImage.getAttribute('data-qalam-free') === 'true' ? 'overlap' : 'inline'));
    const rawOp = selectedImage.style.opacity || selectedImage.getAttribute('data-qalam-opacity') || '1';
    setImgOpacity(Math.max(10, Math.min(100, Math.round(parseFloat(rawOp) * 100) || 100)));
    window.addEventListener('resize', measureSelectedImage);
    const interval = window.setInterval(measureSelectedImage, 300);
    return () => {
      window.removeEventListener('resize', measureSelectedImage);
      window.clearInterval(interval);
    };
  }, [selectedImage, measureSelectedImage]);

  const lockScroll = () => {
    setIsManipulating(true);
    scrollContainerRef.current?.classList.add('qalam-is-resizing');
  };

  const unlockScroll = () => {
    setIsManipulating(false);
    setDragBadge(null);
    setSnapGuides({ vertical: null, horizontal: null });
    scrollContainerRef.current?.classList.remove('qalam-is-resizing');
  };

  // Promote image into Free / Floating absolute positioning inside .qalam-doc-body
  const promoteToFree = useCallback(
    (img: HTMLImageElement): { left: number; top: number } => {
      const body = editorRef.current;
      if (!body) return { left: 0, top: 0 };
      const bodyRect = body.getBoundingClientRect();
      const imgRect = img.getBoundingClientRect();
      const scale = zoom || 1;

      const curLeft = Math.round((imgRect.left - bodyRect.left) / scale);
      const curTop = Math.round((imgRect.top - bodyRect.top) / scale);
      const curW = Math.round(imgRect.width / scale);

      img.setAttribute('data-qalam-free', 'true');
      img.setAttribute('data-qalam-x', String(curLeft));
      img.setAttribute('data-qalam-y', String(curTop));
      img.style.position = 'absolute';
      img.style.left = `${curLeft}px`;
      img.style.top = `${curTop}px`;
      img.style.width = `${curW}px`;
      img.style.cssFloat = 'none';
      img.style.margin = '0';
      img.style.zIndex = img.getAttribute('data-qalam-layer') === 'behind' ? '1' : img.getAttribute('data-qalam-layer') === 'front' ? '25' : '15';
      if (!img.getAttribute('data-qalam-layer')) {
        img.setAttribute('data-qalam-layer', 'overlap');
      }
      // Ensure it is a direct child of .qalam-doc-body so left/top stay consistent in preview/HTML
      if (img.parentElement && img.parentElement !== body) {
        body.appendChild(img);
      }
      setIsFreeMode(true);
      return { left: curLeft, top: curTop };
    },
    [editorRef, zoom]
  );

  // ---- 1-FINGER FREE DRAG-TO-MOVE ----
  const handleMovePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!selectedImage || !editorRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }

    const bodyRect = editorRef.current.getBoundingClientRect();
    const imgRect = selectedImage.getBoundingClientRect();
    const scale = zoom || 1;
    const alreadyFree = selectedImage.getAttribute('data-qalam-free') === 'true';

    const originLeft = alreadyFree
      ? parseFloat(selectedImage.style.left) || Math.round((imgRect.left - bodyRect.left) / scale)
      : Math.round((imgRect.left - bodyRect.left) / scale);
    const originTop = alreadyFree
      ? parseFloat(selectedImage.style.top) || Math.round((imgRect.top - bodyRect.top) / scale)
      : Math.round((imgRect.top - bodyRect.top) / scale);

    moveRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originLeft,
      originTop,
      imgW: imgRect.width / scale,
      imgH: imgRect.height / scale,
      moved: false,
      promoted: alreadyFree,
    };

    lockScroll();
  };

  const handleMovePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const move = moveRef.current;
    if (!move || e.pointerId !== move.pointerId || !selectedImage || !editorRef.current || !sheetRef.current) {
      return;
    }
    e.preventDefault();
    e.stopPropagation();

    const scale = zoom || 1;
    const dx = (e.clientX - move.startX) / scale;
    const dy = (e.clientY - move.startY) / scale;

    if (!move.moved && Math.hypot(dx, dy) < 4) return;
    move.moved = true;

    if (!move.promoted) {
      const coords = promoteToFree(selectedImage);
      move.originLeft = coords.left;
      move.originTop = coords.top;
      move.promoted = true;
    }

    const body = editorRef.current;
    const bodyW = body.clientWidth;
    const bodyH = Math.max(body.clientHeight, 650);
    const sheetRect = sheetRef.current.getBoundingClientRect();
    const bodyRect = body.getBoundingClientRect();
    const bodyOffsetLeft = (bodyRect.left - sheetRect.left) / scale;
    const bodyOffsetTop = (bodyRect.top - sheetRect.top) / scale;

    let nextLeft = move.originLeft + dx;
    let nextTop = move.originTop + dy;

    // Clamp softly within the page area (allowing margins overlap slightly just like Word)
    const minLeft = -bodyOffsetLeft + 4;
    const maxLeft = bodyW - move.imgW + (sheetRect.width / scale - bodyOffsetLeft - bodyW) - 4;
    const minTop = -bodyOffsetTop + 4;
    const maxTop = bodyH - 24;

    nextLeft = Math.max(minLeft, Math.min(maxLeft, nextLeft));
    nextTop = Math.max(minTop, Math.min(maxTop, nextTop));

    // Snap guides near center & left/right/top margins
    let snapV: number | null = null;
    let snapH: number | null = null;
    const centerImgX = nextLeft + move.imgW / 2;
    const centerBodyX = bodyW / 2;
    const centerImgY = nextTop + move.imgH / 2;
    const centerBodyY = bodyH / 2;

    if (Math.abs(centerImgX - centerBodyX) <= SNAP_THRESHOLD) {
      nextLeft = centerBodyX - move.imgW / 2;
      snapV = bodyOffsetLeft + centerBodyX;
    } else if (Math.abs(nextLeft) <= SNAP_THRESHOLD) {
      nextLeft = 0;
      snapV = bodyOffsetLeft;
    } else if (Math.abs(nextLeft + move.imgW - bodyW) <= SNAP_THRESHOLD) {
      nextLeft = bodyW - move.imgW;
      snapV = bodyOffsetLeft + bodyW;
    }

    if (Math.abs(nextTop) <= SNAP_THRESHOLD) {
      nextTop = 0;
      snapH = bodyOffsetTop;
    } else if (Math.abs(centerImgY - centerBodyY) <= SNAP_THRESHOLD) {
      nextTop = centerBodyY - move.imgH / 2;
      snapH = bodyOffsetTop + centerBodyY;
    }

    const rLeft = Math.round(nextLeft);
    const rTop = Math.round(nextTop);

    selectedImage.style.left = `${rLeft}px`;
    selectedImage.style.top = `${rTop}px`;
    selectedImage.setAttribute('data-qalam-x', String(rLeft));
    selectedImage.setAttribute('data-qalam-y', String(rTop));

    setSnapGuides({ vertical: snapV, horizontal: snapH });
    setDragBadge(`X: ${rLeft} · Y: ${rTop}`);
    measureSelectedImage();
  };

  const handleMovePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const move = moveRef.current;
    if (!move || e.pointerId !== move.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }

    const didMove = move.moved;
    moveRef.current = null;
    unlockScroll();

    if (didMove) {
      measureSelectedImage();
      onContentSync();
    }
  };

  // ---- 8-HANDLE DIRECT RESIZE ----
  const handleResizePointerDown = (handle: HandleKey, e: React.PointerEvent<HTMLDivElement>) => {
    if (!selectedImage || !sheetRef.current) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }

    const scale = zoom || 1;
    const rect = selectedImage.getBoundingClientRect();
    const startW = Math.max(24, rect.width / scale);
    const startH = Math.max(24, rect.height / scale);
    const sheetInnerW = Math.max(120, sheetRef.current.clientWidth - 16);
    const isFree = selectedImage.getAttribute('data-qalam-free') === 'true';

    resizeRef.current = {
      pointerId: e.pointerId,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      startW,
      startH,
      startLeft: parseFloat(selectedImage.style.left) || 0,
      startTop: parseFloat(selectedImage.style.top) || 0,
      isFree,
      aspect: startW / Math.max(1, startH),
      maxSheetW: sheetInnerW,
    };

    setDragBadge(`${Math.round(startW)} × ${Math.round(startH)} px`);
    lockScroll();
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = resizeRef.current;
    if (!drag || e.pointerId !== drag.pointerId || !selectedImage) return;
    e.preventDefault();
    e.stopPropagation();

    const scale = zoom || 1;
    const dx = (e.clientX - drag.startX) / scale;
    const dy = (e.clientY - drag.startY) / scale;
    const { handle, startW, startH, startLeft, startTop, isFree, aspect, maxSheetW } = drag;
    const isCorner = handle.length === 2;

    let nextW = startW;
    let nextH = startH;

    if (handle.includes('e')) nextW = startW + dx;
    if (handle.includes('w')) nextW = startW - dx;
    if (handle.includes('s')) nextH = startH + dy;
    if (handle.includes('n')) nextH = startH - dy;

    nextW = Math.max(36, Math.min(maxSheetW, nextW));
    nextH = Math.max(28, nextH);

    if (isCorner) {
      if (Math.abs(dx) >= Math.abs(dy)) {
        nextH = nextW / aspect;
      } else {
        nextW = nextH * aspect;
        if (nextW > maxSheetW) {
          nextW = maxSheetW;
          nextH = nextW / aspect;
        }
      }
      selectedImage.style.width = `${Math.round(nextW)}px`;
      selectedImage.style.height = 'auto';
      selectedImage.style.objectFit = '';
    } else if (handle === 'e' || handle === 'w') {
      selectedImage.style.width = `${Math.round(nextW)}px`;
      selectedImage.style.height = `${Math.round(startH)}px`;
      selectedImage.style.objectFit = 'fill';
    } else {
      selectedImage.style.width = `${Math.round(startW)}px`;
      selectedImage.style.height = `${Math.round(nextH)}px`;
      selectedImage.style.objectFit = 'fill';
    }

    // Anchor opposite edge when resizing a free/floating image from top/left handles
    if (isFree) {
      if (handle.includes('w')) {
        const shiftedLeft = Math.round(startLeft + (startW - nextW));
        selectedImage.style.left = `${shiftedLeft}px`;
        selectedImage.setAttribute('data-qalam-x', String(shiftedLeft));
      }
      if (handle.includes('n')) {
        const shiftedTop = Math.round(startTop + (startH - nextH));
        selectedImage.style.top = `${shiftedTop}px`;
        selectedImage.setAttribute('data-qalam-y', String(shiftedTop));
      }
    }

    selectedImage.style.maxWidth = '100%';
    setDragBadge(`${Math.round(nextW)} × ${Math.round(nextH)} px`);
    measureSelectedImage();
  };

  const handleResizePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = resizeRef.current;
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }

    resizeRef.current = null;
    unlockScroll();
    measureSelectedImage();
    onContentSync();
  };

  // Crop helpers
  const updateCropValue = (side: keyof CropInsets, value: number) => {
    const next = { ...crop, [side]: value };
    setCrop(next);
    if (selectedImage) {
      if (next.top === 0 && next.right === 0 && next.bottom === 0 && next.left === 0) {
        selectedImage.style.clipPath = '';
      } else {
        selectedImage.style.clipPath = `inset(${next.top}% ${next.right}% ${next.bottom}% ${next.left}%)`;
      }
      onContentSync();
    }
  };

  const applyCropPermanently = () => {
    if (!selectedImage) return;
    const { top, right, bottom, left } = crop;
    if (top === 0 && right === 0 && bottom === 0 && left === 0) {
      setCropOpen(false);
      return;
    }

    const src = selectedImage.src || '';
    if (!src.startsWith('data:')) {
      selectedImage.style.clipPath = `inset(${top}% ${right}% ${bottom}% ${left}%)`;
      setCropOpen(false);
      onContentSync();
      return;
    }

    const img = new Image();
    img.onload = () => {
      const sx = Math.round((img.naturalWidth * left) / 100);
      const sy = Math.round((img.naturalHeight * top) / 100);
      const sw = Math.max(10, Math.round((img.naturalWidth * (100 - left - right)) / 100));
      const sh = Math.max(10, Math.round((img.naturalHeight * (100 - top - bottom)) / 100));
      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        selectedImage.src = canvas.toDataURL('image/png');
        selectedImage.style.clipPath = '';
        selectedImage.style.height = 'auto';
        selectedImage.style.objectFit = '';
        setCrop({ top: 0, right: 0, bottom: 0, left: 0 });
        setCropOpen(false);
        setTimeout(() => {
          measureSelectedImage();
          onContentSync();
        }, 60);
      }
    };
    img.src = src;
  };

  const resetCrop = () => {
    setCrop({ top: 0, right: 0, bottom: 0, left: 0 });
    if (selectedImage) {
      selectedImage.style.clipPath = '';
      onContentSync();
    }
  };

  const dim = PAGE_DIMENSIONS_MM[settings.pageSize];
  const widthMm = settings.orientation === 'landscape' ? dim.height : dim.width;
  const heightMm = settings.orientation === 'landscape' ? dim.width : dim.height;
  const aspectRatio = heightMm / widthMm;
  const metrics = useMemo(() => getPageMetrics(settings), [settings]);
  const margins = MARGIN_PRESETS[settings.margins];
  const pageBorder = { ...DEFAULT_PAGE_BORDER, ...(settings.pageBorder || {}) };
  const watermark = { ...DEFAULT_WATERMARK, ...(settings.watermark || {}) };

  const isDarkPaper = !isPreview && settings.paperTone === 'auto' && theme === 'dark';
  const paperBgClass = isDarkPaper
    ? 'qalam-paper-dark bg-[#161b22] text-slate-100 border-slate-800'
    : settings.paperTone === 'ivory' && !isPreview
      ? 'bg-[#fcfaf2] text-slate-900 border-amber-200/70'
      : 'bg-white text-slate-900 border-slate-200';

  const previewPages = useMemo(() => {
    const pages = paginateHtmlToPages(content, settings);
    return pages;
  }, [content, settings]);

  useEffect(() => {
    onPageCountChange?.(previewPages.length);
  }, [previewPages.length, onPageCountChange]);

  useEffect(() => {
    if (isPreview || !sheetRef.current) return;
    const obs = new ResizeObserver(() => {
      if (sheetRef.current) {
        setLiveSheetHeight(sheetRef.current.scrollHeight);
      }
    });
    obs.observe(sheetRef.current);
    return () => obs.disconnect();
  }, [isPreview]);

  const autoBreakPositions = useMemo(() => {
    if (isPreview) return [];
    const positions: number[] = [];
    const step = metrics.heightPx;
    let y = step;
    while (y < liveSheetHeight - 60) {
      positions.push(y);
      y += step;
    }
    return positions;
  }, [isPreview, metrics.heightPx, liveSheetHeight]);

  const useFluidMobileSheet = !isPreview && isMobileViewport && zoom === 1;

  const sheetStyle: React.CSSProperties = {
    width: useFluidMobileSheet ? '100%' : `${widthMm}mm`,
    maxWidth: useFluidMobileSheet ? `${widthMm}mm` : undefined,
    minHeight: useFluidMobileSheet ? '75vh' : `${heightMm}mm`,
    paddingTop: useFluidMobileSheet ? `${Math.min(18, margins.top)}mm` : `${margins.top}mm`,
    paddingRight: useFluidMobileSheet ? '16px' : `${margins.right}mm`,
    paddingBottom: useFluidMobileSheet ? `${Math.min(18, margins.bottom)}mm` : `${margins.bottom}mm`,
    paddingLeft: useFluidMobileSheet ? '16px' : `${margins.left}mm`,
    fontFamily: settings.defaultFont,
    fontSize: `${settings.defaultFontSize}px`,
    lineHeight: settings.lineSpacing,
    ['--qalam-para-after' as string]: `${settings.paragraphSpacingAfterPt ?? 8}pt`,
  };

  const renderPageBorder = () => {
    if (!pageBorder.enabled) return null;
    const pad = useFluidMobileSheet ? Math.min(6, pageBorder.paddingMm) : pageBorder.paddingMm;
    return (
      <div
        aria-hidden="true"
        className="qalam-page-border-frame"
        style={{
          top: `${pad}mm`,
          right: `${pad}mm`,
          bottom: `${pad}mm`,
          left: `${pad}mm`,
          border: `${pageBorder.widthPt}pt ${pageBorder.style} ${pageBorder.color}`,
        }}
      />
    );
  };

  const renderWatermark = () => {
    if (!watermark.enabled || !watermark.text.trim()) return null;
    return (
      <div aria-hidden="true" className="qalam-watermark-layer">
        <span
          style={{
            color: watermark.color,
            opacity: watermark.opacity,
            fontSize: `${watermark.fontSizePt}pt`,
            fontWeight: 700,
            transform: `rotate(${watermark.angle}deg)`,
            whiteSpace: 'nowrap',
            letterSpacing: '0.08em',
          }}
        >
          {watermark.text}
        </span>
      </div>
    );
  };

  const handleLockScroll = (locked: boolean) => {
    if (locked) lockScroll();
    else unlockScroll();
  };

  const showTableBar = !isPreview && !drawingActive && activeCell && !selectedImage;
  const showImageBar = !isPreview && !drawingActive && selectedImage;
  const paletteColors = drawingTool === 'highlighter' ? HIGHLIGHT_DRAW_COLORS : DRAW_COLORS;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {/* Docked Freehand Drawing Brush Toolbar */}
      {!isPreview && drawingActive && (
        <div className="no-print z-30 shrink-0 border-b border-blue-200 bg-blue-50/90 px-2.5 py-1.5 shadow-xs dark:border-blue-900/60 dark:bg-[#161b22]">
          <div className="thin-scroll flex items-center gap-2 overflow-x-auto">
            <div className="flex shrink-0 items-center rounded-md bg-white p-0.5 shadow-2xs dark:bg-[#0d1117]">
              <button
                type="button"
                onClick={() => onSetDrawingTool('pen')}
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold ${
                  drawingTool === 'pen' ? 'bg-[#1e40af] text-white' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <PenTool className="h-3 w-3" />
                <span>{strings.drawPen}</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('highlighter')}
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold ${
                  drawingTool === 'highlighter' ? 'bg-[#1e40af] text-white' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <Highlighter className="h-3 w-3" />
                <span>{strings.drawHighlighter}</span>
              </button>
              <button
                type="button"
                onClick={() => onSetDrawingTool('eraser')}
                className={`inline-flex h-7 items-center gap-1 rounded px-2 text-[11px] font-semibold ${
                  drawingTool === 'eraser' ? 'bg-[#1e40af] text-white' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <Eraser className="h-3 w-3" />
                <span>{strings.drawEraser}</span>
              </button>
            </div>

            {drawingTool !== 'eraser' && (
              <div className="flex shrink-0 items-center gap-1">
                {paletteColors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onSetDrawingColor(hex)}
                    className={`h-6 w-6 rounded-full border ${
                      drawingColor.toLowerCase() === hex.toLowerCase()
                        ? 'ring-2 ring-[#1e40af] ring-offset-1'
                        : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                  />
                ))}
              </div>
            )}

            <label className="flex shrink-0 items-center gap-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-300">
              <span>{strings.drawThickness}</span>
              <input
                type="range"
                min={2}
                max={20}
                value={drawingSize}
                onChange={(e) => onSetDrawingSize(Number(e.target.value))}
                className="h-1.5 w-20 accent-[#1e40af]"
              />
              <span className="w-5 tabular-nums">{drawingSize}</span>
            </label>

            <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-300 dark:bg-slate-700" />

            <button
              type="button"
              onClick={onUndoStroke}
              disabled={drawings.length === 0}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
            >
              <Undo2 className="h-3 w-3" />
              <span>{strings.drawUndo}</span>
            </button>
            <button
              type="button"
              onClick={onClearDrawings}
              disabled={drawings.length === 0}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-red-200 bg-white px-2 text-[11px] font-medium text-red-600 hover:bg-red-50 disabled:opacity-40 dark:border-red-900/60 dark:bg-[#0d1117] dark:text-red-400"
            >
              <Trash2 className="h-3 w-3" />
              <span>{strings.drawClear}</span>
            </button>
            <button
              type="button"
              onClick={onCloseDrawing}
              className="ms-auto inline-flex h-7 shrink-0 items-center gap-1 rounded-md bg-[#1e40af] px-3 text-[11px] font-semibold text-white hover:bg-blue-800"
            >
              <Check className="h-3 w-3" />
              <span>{strings.drawDone}</span>
            </button>
          </div>
        </div>
      )}

      {/* Docked Image Toolbar (outside canvas, never blocks move/resize gestures) */}
      {showImageBar && (
        <div className="no-print z-30 shrink-0 border-b border-slate-200 bg-white px-2 py-1.5 shadow-xs dark:border-slate-800 dark:bg-[#161b22]">
          <div className="flex items-center justify-between gap-2">
            <div className="thin-scroll flex items-center gap-1 overflow-x-auto">
              {/* Layering controls: Inline / Behind Text / Overlap / In Front */}
              <div className="flex shrink-0 items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
                {(
                  [
                    { id: 'inline', action: 'layerInline', label: strings.imgLayerInline },
                    { id: 'behind', action: 'layerBehind', label: strings.imgLayerBehind },
                    { id: 'overlap', action: 'layerOverlap', label: strings.imgLayerOverlap },
                    { id: 'front', action: 'layerFront', label: strings.imgLayerFront },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (l.id !== 'inline' && selectedImage && !isFreeMode) {
                        promoteToFree(selectedImage);
                      }
                      onImageMutate(l.action);
                      setImgLayer(l.id);
                    }}
                    className={`rounded px-2 py-1 text-[10px] font-semibold whitespace-nowrap transition-colors sm:text-[11px] ${
                      imgLayer === l.id
                        ? 'bg-[#1e40af] text-white'
                        : 'text-slate-700 hover:bg-slate-200/70 dark:text-slate-300'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>

              <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

              {/* Opacity slider (10%-100%) */}
              <label className="flex shrink-0 items-center gap-1.5 rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
                <span className="whitespace-nowrap">{strings.imgOpacity}</span>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={imgOpacity}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setImgOpacity(val);
                    onSetImageOpacity(val / 100);
                  }}
                  className="h-1.5 w-16 accent-[#1e40af] sm:w-20"
                />
                <span className="w-8 text-end tabular-nums">{imgOpacity}%</span>
              </label>

              <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  if (selectedImage) {
                    if (isFreeMode) {
                      onImageMutate('wrapInline');
                    } else {
                      promoteToFree(selectedImage);
                      measureSelectedImage();
                      onContentSync();
                    }
                  }
                }}
                className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-semibold transition-colors ${
                  isFreeMode
                    ? 'bg-blue-100 text-[#1e40af] dark:bg-blue-900/50 dark:text-blue-300'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200'
                }`}
                title={strings.imgMoveHint}
              >
                <Move className="h-3 w-3" />
                <span className="hidden sm:inline">{strings.imgWrapFree}</span>
              </button>

              <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('alignRight')} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" title={strings.alignRight}>
                <AlignRight className="h-3.5 w-3.5" />
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('alignCenter')} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" title={strings.alignCenter}>
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('alignLeft')} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" title={strings.alignLeft}>
                <AlignLeft className="h-3.5 w-3.5" />
              </button>

              <span className="mx-0.5 h-4 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('toggleBorder')} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">
                <Square className="h-3 w-3" />
                <span className="hidden sm:inline">{strings.imgBorder}</span>
              </button>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const next = !cropOpen;
                  setCropOpen(next);
                  if (next) setImgToolbarExpanded(true);
                }}
                className={`inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium ${
                  cropOpen
                    ? 'bg-blue-100 text-[#1e40af] dark:bg-blue-900/50 dark:text-blue-300'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Crop className="h-3 w-3" />
                <span className="hidden sm:inline">{strings.imgCrop}</span>
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('resetSize')} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700" title={strings.imgResetSize}>
                <RotateCcw className="h-3 w-3" />
              </button>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('remove')} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40" title={strings.imgRemove}>
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setImgToolbarExpanded((v) => !v)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700"
              aria-label="Toggle wrap options"
            >
              {imgToolbarExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          </div>

          {imgToolbarExpanded && (
            <div className="mt-1.5 space-y-2 border-t border-slate-100 pt-1.5 dark:border-slate-700">
              <div className="flex flex-wrap items-center gap-1">
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('wrapInline')} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200">
                  {strings.imgWrapInline}
                </button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('wrapBlock')} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200">
                  {strings.imgWrapBlock}
                </button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('wrapFloatRight')} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200">
                  {strings.imgWrapFloatRight}
                </button>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onImageMutate('wrapFloatLeft')} className="rounded border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200">
                  {strings.imgWrapFloatLeft}
                </button>
              </div>

              {cropOpen && (
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] sm:grid-cols-4">
                  {(['top', 'right', 'bottom', 'left'] as (keyof CropInsets)[]).map((side) => (
                    <label key={side} className="flex flex-col gap-0.5 text-slate-600 dark:text-slate-300">
                      <span className="flex justify-between capitalize tabular-nums">
                        <span>{side}</span>
                        <span>{crop[side]}%</span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={45}
                        value={crop[side]}
                        onChange={(e) => updateCropValue(side, Number(e.target.value))}
                        className="h-1.5 accent-[#1e40af]"
                      />
                    </label>
                  ))}
                  <div className="col-span-2 flex items-center justify-end gap-2 pt-1 sm:col-span-4">
                    <button type="button" onClick={resetCrop} className="rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:text-slate-300">
                      {strings.imgResetCrop}
                    </button>
                    <button type="button" onClick={() => setCropOpen(false)} className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-slate-600 hover:bg-slate-100 dark:text-slate-300">
                      <X className="h-3 w-3" />
                      <span>{strings.cancel}</span>
                    </button>
                    <button type="button" onClick={applyCropPermanently} className="inline-flex items-center gap-1 rounded bg-[#1e40af] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-800">
                      <Check className="h-3 w-3" />
                      <span>{strings.imgApplyCrop}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Docked Table Toolbar */}
      {showTableBar && (
        <div className="no-print z-30 shrink-0 border-b border-slate-200 bg-white px-2.5 py-1.5 dark:border-slate-800 dark:bg-[#161b22]">
          <div className="flex flex-wrap items-center gap-1">
            <span className="me-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {strings.insertTable}
            </span>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onTableAction('addRow')} className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">
              {strings.tableAddRow}
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onTableAction('addCol')} className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">
              {strings.tableAddCol}
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onTableAction('delRow')} className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">
              {strings.tableDelRow}
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onTableAction('delCol')} className="rounded px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700">
              {strings.tableDelCol}
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onTableAction('delTable')} className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40">
              <Trash2 className="h-3 w-3" />
              <span>{strings.tableDel}</span>
            </button>
          </div>
        </div>
      )}

      {formatPainterActive && !isPreview && (
        <div className="no-print shrink-0 bg-[#1e40af] px-3 py-1 text-center text-xs font-medium text-white">
          {strings.formatPainterActive}
        </div>
      )}

      {/* Scrollable Document Area */}
      <div
        ref={scrollContainerRef}
        className={`print-container thin-scroll relative flex-1 overflow-auto px-2 py-4 sm:px-6 sm:py-7 ${
          isManipulating ? 'qalam-is-resizing' : ''
        }`}
      >
        <div
          className="mx-auto flex flex-col items-center gap-8"
          style={{
            transform: zoom !== 1 ? `scale(${zoom})` : undefined,
            transformOrigin: 'top center',
            marginBottom: zoom > 1 ? `${(zoom - 1) * 100}%` : undefined,
          }}
        >
          {isPreview ? (
            previewPages.map((pageHtml, idx) => {
              const pageNum = idx + 1;
              const totalPages = previewPages.length;
              return (
                <section
                  key={pageNum}
                  dir={settings.direction}
                  style={{
                    width: `${widthMm}mm`,
                    minHeight: `${heightMm}mm`,
                    paddingTop: `${margins.top}mm`,
                    paddingRight: `${margins.right}mm`,
                    paddingBottom: `${margins.bottom}mm`,
                    paddingLeft: `${margins.left}mm`,
                    fontFamily: settings.defaultFont,
                    fontSize: `${settings.defaultFontSize}px`,
                    lineHeight: settings.lineSpacing,
                    ['--qalam-para-after' as string]: `${settings.paragraphSpacingAfterPt ?? 8}pt`,
                  }}
                  className="print-sheet relative flex flex-col justify-between overflow-hidden rounded-sm border border-slate-200 bg-white text-slate-900 shadow-lg"
                >
                  {pageBorder.enabled && (
                    <div
                      aria-hidden="true"
                      className="qalam-page-border-frame"
                      style={{
                        top: `${pageBorder.paddingMm}mm`,
                        right: `${pageBorder.paddingMm}mm`,
                        bottom: `${pageBorder.paddingMm}mm`,
                        left: `${pageBorder.paddingMm}mm`,
                        border: `${pageBorder.widthPt}pt ${pageBorder.style} ${pageBorder.color}`,
                      }}
                    />
                  )}
                  {renderWatermark()}
                  <DrawingOverlay
                    strokes={drawings}
                    pageIndex={idx}
                    aspectRatio={aspectRatio}
                    interactive={false}
                    tool={drawingTool}
                    color={drawingColor}
                    size={drawingSize}
                    onAddStroke={onAddStroke}
                    onEraseAt={onEraseAt}
                  />
                  <div className="relative z-10">
                    {settings.showHeader && (
                      <div className="mb-5 border-b border-slate-200 pb-2 text-[11px] text-slate-500">
                        {formatHeaderFooterToken(settings.headerText, pageNum, uiLang) || '\u00a0'}
                      </div>
                    )}
                    <div
                      className="qalam-doc-body"
                      style={{
                        fontFamily: settings.defaultFont,
                        fontSize: `${settings.defaultFontSize}px`,
                      }}
                      dangerouslySetInnerHTML={{ __html: pageHtml || '<p></p>' }}
                    />
                  </div>
                  {(settings.showFooter || settings.showPageNumbers) && (
                    <div className="relative z-10 mt-8 flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] tabular-nums text-slate-500">
                      <span>
                        {settings.showFooter
                          ? formatHeaderFooterToken(settings.footerText, pageNum, uiLang)
                          : ''}
                      </span>
                      {settings.showPageNumbers && (
                        <span>
                          {strings.page} {pageNum} / {totalPages}
                        </span>
                      )}
                    </div>
                  )}
                </section>
              );
            })
          ) : (
            <section
              ref={sheetRef}
              dir={settings.direction}
              style={sheetStyle}
              className={`print-sheet relative flex flex-col justify-between rounded-sm border shadow-md transition-colors ${paperBgClass}`}
            >
              {renderPageBorder()}
              {renderWatermark()}

              {/* Quick selector pill when document has Behind-Text images */}
              {behindImagesCount > 0 && !selectedImage && !drawingActive && (
                <button
                  type="button"
                  onClick={() => {
                    const img = editorRef.current?.querySelector(
                      'img[data-qalam-layer="behind"]'
                    ) as HTMLImageElement | null;
                    if (img) onSelectImage(img);
                  }}
                  className="no-print absolute end-3 top-2.5 z-30 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white/95 px-2 py-1 text-[10px] font-semibold text-slate-700 shadow-xs hover:border-[#1e40af] hover:text-[#1e40af] dark:border-slate-700 dark:bg-[#1c2128]/95 dark:text-slate-200"
                >
                  <Layers className="h-3 w-3" />
                  <span>
                    {strings.imgSelectBehind} ({behindImagesCount})
                  </span>
                </button>
              )}

              {/* Automatic visual page boundary markers in live editor */}
              {autoBreakPositions.map((posY, i) => (
                <div
                  key={posY}
                  aria-hidden="true"
                  className="no-print qalam-auto-page-marker"
                  style={{ top: `${posY}px` }}
                >
                  <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-blue-50 px-2 py-0.5 text-[10px] font-medium tabular-nums text-[#1e40af] shadow-2xs dark:bg-blue-950 dark:text-blue-300">
                    {strings.pageBreakAuto} · {strings.page} {i + 2}
                  </span>
                </div>
              ))}

              {/* Freehand drawing SVG layer (interactive when Draw mode is ON) */}
              <DrawingOverlay
                strokes={drawings}
                pageIndex={0}
                aspectRatio={aspectRatio}
                interactive={drawingActive}
                tool={drawingTool}
                color={drawingColor}
                size={drawingSize}
                onAddStroke={onAddStroke}
                onEraseAt={onEraseAt}
                onLockScroll={handleLockScroll}
              />

              {/* Snap Guides shown while dragging image freely */}
              {snapGuides.vertical !== null && (
                <div
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute inset-y-0 z-30 w-px bg-[#1e40af]/75"
                  style={{ left: `${snapGuides.vertical}px` }}
                />
              )}
              {snapGuides.horizontal !== null && (
                <div
                  aria-hidden="true"
                  className="no-print pointer-events-none absolute inset-x-0 z-30 h-px bg-[#1e40af]/75"
                  style={{ top: `${snapGuides.horizontal}px` }}
                />
              )}

              {/* Combined 1-finger move body + 8-handle direct touch resize overlay */}
              {overlayRect && selectedImage && (
                <div
                  className="no-print qalam-resize-overlay"
                  style={{
                    top: `${overlayRect.top}px`,
                    left: `${overlayRect.left}px`,
                    width: `${overlayRect.width}px`,
                    height: `${overlayRect.height}px`,
                  }}
                >
                  {/* Drag inside the frame to freely move anywhere on the page */}
                  <div
                    role="button"
                    aria-label={strings.imgMoveHint}
                    onPointerDown={handleMovePointerDown}
                    onPointerMove={handleMovePointerMove}
                    onPointerUp={handleMovePointerEnd}
                    onPointerCancel={handleMovePointerEnd}
                    onTouchStart={(e) => e.stopPropagation()}
                    onMouseDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                    className="qalam-drag-move-body"
                  />

                  {/* 8 interactive corner/side resize handles (z-index above drag body) */}
                  {HANDLES.map((h) => (
                    <div
                      key={h.key}
                      role="slider"
                      aria-label={`Resize ${h.key}`}
                      onPointerDown={(e) => handleResizePointerDown(h.key, e)}
                      onPointerMove={handleResizePointerMove}
                      onPointerUp={handleResizePointerEnd}
                      onPointerCancel={handleResizePointerEnd}
                      onTouchStart={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      style={{ ...h.posStyle, cursor: h.cursor }}
                      className="qalam-resize-handle"
                    />
                  ))}

                  {dragBadge && (
                    <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-slate-900 px-2 py-0.5 text-[10px] font-medium tabular-nums text-white shadow-sm">
                      {dragBadge}
                    </div>
                  )}
                </div>
              )}

              <div className="relative z-10 flex-1">
                {settings.showHeader && (
                  <div className="mb-4 border-b border-dashed border-slate-300/80 pb-1.5 dark:border-slate-700">
                    <input
                      type="text"
                      value={settings.headerText}
                      onChange={(e) => onUpdateSettings({ headerText: e.target.value })}
                      placeholder={strings.headerPlaceholder}
                      className="w-full bg-transparent text-[11px] text-slate-500 outline-none placeholder:text-slate-400 dark:text-slate-400"
                    />
                  </div>
                )}

                <div
                  ref={editorRef}
                  contentEditable
                  suppressContentEditableWarning
                  data-placeholder={strings.editorPlaceholder}
                  dir={settings.direction}
                  style={{
                    fontFamily: settings.defaultFont,
                    fontSize: `${settings.defaultFontSize}px`,
                    lineHeight: settings.lineSpacing,
                  }}
                  onCompositionStart={() => {
                    composingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    composingRef.current = false;
                    disableNativeImageDrag();
                    onInput((e.currentTarget as HTMLDivElement).innerHTML);
                  }}
                  onInput={(e) => {
                    if (!composingRef.current && !(e.nativeEvent as any).isComposing) {
                      disableNativeImageDrag();
                      onInput((e.currentTarget as HTMLDivElement).innerHTML);
                    }
                  }}
                  onKeyUp={onSelectionCheck}
                  onMouseUp={() => {
                    if (formatPainterActive) {
                      onApplyFormatPainter();
                    } else {
                      onSelectionCheck();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab' && activeCell) {
                      e.preventDefault();
                      const row = activeCell.parentElement as HTMLTableRowElement | null;
                      const table = row?.closest('table');
                      if (table) {
                        const cells = Array.from(table.querySelectorAll('th, td')) as HTMLTableCellElement[];
                        const idx = cells.indexOf(activeCell);
                        const nextIdx = e.shiftKey ? idx - 1 : idx + 1;
                        if (nextIdx >= 0 && nextIdx < cells.length) {
                          const range = document.createRange();
                          range.selectNodeContents(cells[nextIdx]);
                          range.collapse(false);
                          const sel = window.getSelection();
                          sel?.removeAllRanges();
                          sel?.addRange(range);
                          onSelectionCheck();
                        }
                      }
                    }
                  }}
                  className="qalam-doc-body min-h-[180mm]"
                />
              </div>

              {(settings.showFooter || settings.showPageNumbers) && (
                <div className="relative z-10 mt-8 flex items-center justify-between gap-4 border-t border-dashed border-slate-300/80 pt-2 dark:border-slate-700">
                  {settings.showFooter ? (
                    <input
                      type="text"
                      value={settings.footerText}
                      onChange={(e) => onUpdateSettings({ footerText: e.target.value })}
                      placeholder={strings.footerPlaceholder}
                      className="flex-1 bg-transparent text-[11px] text-slate-500 outline-none placeholder:text-slate-400 dark:text-slate-400"
                    />
                  ) : (
                    <span />
                  )}
                  {settings.showPageNumbers && (
                    <span className="shrink-0 text-[11px] tabular-nums text-slate-400">
                      {strings.page} 1
                    </span>
                  )}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
