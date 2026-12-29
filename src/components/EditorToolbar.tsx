import React, { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Calendar,
  CaseSensitive,
  CheckCircle2,
  ChevronDown,
  CloudDownload,
  Droplets,
  Eraser,
  Frame,
  Highlighter,
  Image as ImageIcon,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Link2,
  List,
  ListOrdered,
  Loader2,
  MessageSquareText,
  Minus,
  MoveVertical,
  PaintBucket,
  Paintbrush,
  PenTool,
  PilcrowLeft,
  PilcrowRight,
  Redo2,
  ScanText,
  Scissors,
  Search,
  Stamp,
  Strikethrough,
  Subscript,
  Superscript,
  Table as TableIcon,
  TextQuote,
  Trash2,
  Underline,
  Undo2,
  Upload,
} from 'lucide-react';
import type { UiStrings } from '../data/i18n';
import type {
  CustomFontRecord,
  DocumentSettings,
  FontOption,
  MarginPreset,
  PageBorderSettings,
  PageBorderStyle,
  PageOrientation,
  PageSize,
  PaperTone,
  ToolbarTab,
  WatermarkSettings,
} from '../types';
import { DEFAULT_PAGE_BORDER, DEFAULT_WATERMARK, FONT_OPTIONS } from '../types';
import { ONLINE_FONT_OPTIONS } from '../utils/onlineFonts';

const TEXT_COLORS = [
  '#0f172a',
  '#334155',
  '#1e40af',
  '#0f766e',
  '#15803d',
  '#b45309',
  '#b91c1c',
  '#7e22ce',
];

const HIGHLIGHT_COLORS = [
  'transparent',
  '#fef08a',
  '#bbf7d0',
  '#bae6fd',
  '#fbcfe8',
  '#fed7aa',
  '#e2e8f0',
];

const SHADING_COLORS = [
  'transparent',
  '#f8fafc',
  '#eff6ff',
  '#f0fdf4',
  '#fefce8',
  '#fef2f2',
  '#f5f3ff',
];

const BORDER_COLORS = ['#0f172a', '#1e3a8a', '#334155', '#0f766e', '#7f1d1d', '#92400e'];

const TASHKEEL_MARKS = [
  { char: '\u064E', label: 'فتحة', sample: 'بَ' },
  { char: '\u064F', label: 'ضمة', sample: 'بُ' },
  { char: '\u0650', label: 'كسرة', sample: 'بِ' },
  { char: '\u0652', label: 'سكون', sample: 'بْ' },
  { char: '\u0651', label: 'شدة', sample: 'بّ' },
  { char: '\u064B', label: 'تنوين فتح', sample: 'بً' },
  { char: '\u064C', label: 'تنوين ضم', sample: 'بٌ' },
  { char: '\u064D', label: 'تنوين كسر', sample: 'بٍ' },
];

const FONT_SIZES = [11, 12, 13, 14, 15, 16, 18, 20, 24, 28, 32, 38, 46];
const ZOOM_LEVELS = [0.65, 0.75, 0.9, 1, 1.15, 1.25];
const SPACING_PT = [0, 4, 6, 8, 12, 18, 24];

interface EditorToolbarProps {
  activeTab: ToolbarTab;
  settings: DocumentSettings;
  activeFont: string;
  activeFontSize: number;
  customFonts: CustomFontRecord[];
  cachedOnlineFonts: string[];
  downloadingFontId: string | null;
  drawingActive: boolean;
  zoom: number;
  strings: UiStrings;
  showFindBar: boolean;
  formatPainterActive: boolean;
  onChangeTab: (tab: ToolbarTab) => void;
  onUpdateSettings: (partial: Partial<DocumentSettings>) => void;
  onChangeZoom: (zoom: number) => void;
  onExecCommand: (command: string, value?: string) => void;
  onSetBlockStyle: (tag: string) => void;
  onSetFontFamily: (fontValue: string) => void;
  onSelectOnlineFont: (font: FontOption) => void;
  onImportFontFile: (file: File) => void;
  onDeleteCustomFont: (id: string) => void;
  onSetFontSizePx: (size: number) => void;
  onSetParagraphDirection: (dir: 'ltr' | 'rtl') => void;
  onToggleFormatPainter: () => void;
  onToggleDrawing: () => void;
  onOpenVault: () => void;
  onOpenOcr: () => void;
  onChangeCase: (mode: 'sentence' | 'lower' | 'upper' | 'title') => void;
  onToggleFirstLineIndent: () => void;
  onSetParagraphSpacing: (beforePt: number, afterPt: number) => void;
  onSetParagraphBorderShading: (border: 'none' | 'all' | 'bottom' | 'topbottom', bg: string) => void;
  onInsertTable: (rows: number, cols: number) => void;
  onInsertImageFile: (file: File) => void;
  onOpenImageUrlDialog: () => void;
  onOpenLinkDialog: () => void;
  onInsertPageBreak: () => void;
  onInsertDivider: () => void;
  onInsertCallout: () => void;
  onInsertDate: () => void;
  onInsertText: (text: string) => void;
  onToggleFindBar: () => void;
  onBeforeToolbarAction: () => void;
}

type OpenPopover =
  | null
  | 'fontPicker'
  | 'textColor'
  | 'highlight'
  | 'case'
  | 'paraSpacing'
  | 'paraBorders'
  | 'table'
  | 'image'
  | 'tashkeel'
  | 'pageBorders'
  | 'watermark';

export const EditorToolbar: React.FC<EditorToolbarProps> = ({
  activeTab,
  settings,
  activeFont,
  activeFontSize,
  customFonts,
  cachedOnlineFonts,
  downloadingFontId,
  drawingActive,
  zoom,
  strings,
  showFindBar,
  formatPainterActive,
  onChangeTab,
  onUpdateSettings,
  onChangeZoom,
  onExecCommand,
  onSetBlockStyle,
  onSetFontFamily,
  onSelectOnlineFont,
  onImportFontFile,
  onDeleteCustomFont,
  onSetFontSizePx,
  onSetParagraphDirection,
  onToggleFormatPainter,
  onToggleDrawing,
  onOpenVault,
  onOpenOcr,
  onChangeCase,
  onToggleFirstLineIndent,
  onSetParagraphSpacing,
  onSetParagraphBorderShading,
  onInsertTable,
  onInsertImageFile,
  onOpenImageUrlDialog,
  onOpenLinkDialog,
  onInsertPageBreak,
  onInsertDivider,
  onInsertCallout,
  onInsertDate,
  onInsertText,
  onToggleFindBar,
  onBeforeToolbarAction,
}) => {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number }>({ r: 3, c: 3 });
  const [spaceBefore, setSpaceBefore] = useState<number>(0);
  const [spaceAfter, setSpaceAfter] = useState<number>(settings.paragraphSpacingAfterPt ?? 8);
  const [paraBorderMode, setParaBorderMode] = useState<'none' | 'all' | 'bottom' | 'topbottom'>('all');
  const [paraShade, setParaShade] = useState<string>('#f8fafc');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fontFileInputRef = useRef<HTMLInputElement>(null);

  const normalizedActive = activeFont.toLowerCase().replace(/['"]/g, '');
  const allFontOptions = [...FONT_OPTIONS, ...ONLINE_FONT_OPTIONS];
  const activeFontLabel =
    customFonts.find((c) => c.value === activeFont || normalizedActive.includes(c.family.toLowerCase()))?.label ||
    allFontOptions.find((f) => f.value === activeFont)?.label ||
    allFontOptions.find((f) => {
      const primary = f.value.split(',')[0].replace(/['"]/g, '').trim().toLowerCase();
      return primary.length > 0 && normalizedActive.startsWith(primary);
    })?.label ||
    allFontOptions.find((f) => {
      const cleanLabel = f.label.replace(/\s*\(.*\)/, '').trim().toLowerCase();
      return cleanLabel.length > 0 && normalizedActive.includes(cleanLabel);
    })?.label ||
    'Noto Sans Arabic';

  const pageBorder: PageBorderSettings = {
    ...DEFAULT_PAGE_BORDER,
    ...(settings.pageBorder || {}),
  };

  const watermark: WatermarkSettings = {
    ...DEFAULT_WATERMARK,
    ...(settings.watermark || {}),
  };

  const updateBorder = (patch: Partial<PageBorderSettings>) => {
    onUpdateSettings({ pageBorder: { ...pageBorder, ...patch } });
  };

  const updateWatermark = (patch: Partial<WatermarkSettings>) => {
    onUpdateSettings({ watermark: { ...watermark, ...patch } });
  };

  const togglePopover = (key: OpenPopover) => {
    setOpenPopover((prev) => (prev === key ? null : key));
  };

  const iconBtnClass =
    'flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-md text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100';
  const labeledBtnClass =
    'inline-flex h-7 sm:h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 text-[11px] sm:text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100';
  const dividerClass = 'mx-0.5 h-4 sm:h-5 w-px shrink-0 bg-slate-200 dark:bg-slate-700';

  return (
    <div
      className="no-print relative border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-[#13171f]"
      onMouseDown={(e) => {
        const target = e.target as HTMLElement;
        if (target.closest('button, select')) onBeforeToolbarAction();
      }}
    >
      {/* Compact Tab Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-2.5 sm:px-4 dark:border-slate-800/80">
        <div className="flex items-center gap-0.5">
          {(
            [
              { id: 'home', label: strings.tabHome },
              { id: 'insert', label: strings.tabInsert },
              { id: 'layout', label: strings.tabLayout },
            ] as { id: ToolbarTab; label: string }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setOpenPopover(null);
                  onChangeTab(tab.id);
                }}
                className={`relative whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'text-[#1e40af] dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-[#1e40af] dark:bg-blue-400" />
                )}
              </button>
            );
          })}
        </div>

        {/* Always-accessible doc direction toggle */}
        <div className="flex items-center gap-1 py-1">
          <span className="hidden text-[11px] text-slate-500 sm:inline dark:text-slate-400">
            {strings.docDir}:
          </span>
          <div className="flex items-center rounded-md bg-slate-100 p-0.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => onUpdateSettings({ direction: 'ltr' })}
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors sm:px-2 sm:text-[11px] ${
                settings.direction === 'ltr'
                  ? 'bg-white text-[#1e40af] shadow-2xs dark:bg-[#161b22] dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              LTR
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ direction: 'rtl' })}
              className={`rounded px-1.5 py-0.5 text-[10px] font-semibold transition-colors sm:px-2 sm:text-[11px] ${
                settings.direction === 'rtl'
                  ? 'bg-white text-[#1e40af] shadow-2xs dark:bg-[#161b22] dark:text-blue-400'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              RTL
            </button>
          </div>
        </div>
      </div>

      {/* Compact Horizontal Ribbon Row */}
      <div className="thin-scroll flex items-center gap-0.5 overflow-x-auto px-2 py-1 sm:gap-1 sm:px-4">
        {activeTab === 'home' && (
          <>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('undo')} className={iconBtnClass} title="Undo">
              <Undo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('redo')} className={iconBtnClass} title="Redo">
              <Redo2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onToggleFormatPainter}
              className={`${iconBtnClass} ${
                formatPainterActive ? 'bg-blue-100 text-[#1e40af] dark:bg-blue-900/50 dark:text-blue-300' : ''
              }`}
              title={strings.formatPainter}
            >
              <Paintbrush className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className={dividerClass} />

            {/* Style */}
            <select
              onChange={(e) => {
                onSetBlockStyle(e.target.value);
                e.target.value = 'p';
              }}
              defaultValue="p"
              aria-label={strings.paragraphStyle}
              className="h-7 shrink-0 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-700 outline-none focus:border-[#1e40af] sm:h-8 sm:px-2 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
            >
              <option value="p">{strings.normalText}</option>
              <option value="h1">{strings.heading1}</option>
              <option value="h2">{strings.heading2}</option>
              <option value="h3">{strings.heading3}</option>
              <option value="blockquote">{strings.quote}</option>
            </select>

            {/* Expanded Word + Offline Arabic Font Picker Trigger */}
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => togglePopover('fontPicker')}
              style={{ fontFamily: activeFont }}
              className="inline-flex h-7 max-w-[148px] shrink-0 items-center justify-between gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 outline-none hover:border-[#1e40af] sm:h-8 sm:max-w-[190px] sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              aria-label={strings.font}
              title={activeFontLabel}
            >
              <span className="truncate">{activeFontLabel}</span>
              <ChevronDown className="h-3 w-3 shrink-0 text-slate-400" />
            </button>
            <input
              ref={fontFileInputRef}
              type="file"
              accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff2"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportFontFile(file);
                  e.target.value = '';
                }
              }}
            />

            {/* Size */}
            <select
              value={FONT_SIZES.includes(activeFontSize) ? activeFontSize : settings.defaultFontSize}
              onChange={(e) => onSetFontSizePx(Number(e.target.value))}
              aria-label={strings.size}
              className="h-7 shrink-0 rounded-md border border-slate-200 bg-white px-1 text-[11px] font-medium tabular-nums text-slate-700 outline-none focus:border-[#1e40af] sm:h-8 sm:px-1.5 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
            >
              {FONT_SIZES.map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>

            <span className={dividerClass} />

            {/* Character formatting */}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('bold')} className={iconBtnClass} title={strings.bold}>
              <Bold className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('italic')} className={iconBtnClass} title={strings.italic}>
              <Italic className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('underline')} className={iconBtnClass} title={strings.underline}>
              <Underline className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('strikeThrough')} className={iconBtnClass} title={strings.strike}>
              <Strikethrough className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('superscript')} className={iconBtnClass} title={strings.superscript}>
              <Superscript className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('subscript')} className={iconBtnClass} title={strings.subscript}>
              <Subscript className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('case')} className={iconBtnClass} title={strings.changeCase}>
              <CaseSensitive className="h-4 w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('textColor')} className={iconBtnClass} title={strings.textColor}>
              <span className="flex flex-col items-center leading-none">
                <span className="text-[11px] font-bold">A</span>
                <span className="mt-0.5 h-0.5 w-3 rounded-full bg-[#1e40af] dark:bg-blue-400" />
              </span>
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('highlight')} className={iconBtnClass} title={strings.highlight}>
              <Highlighter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className={dividerClass} />

            {/* Alignment */}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('justifyLeft')} className={iconBtnClass} title={strings.alignLeft}>
              <AlignLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('justifyCenter')} className={iconBtnClass} title={strings.alignCenter}>
              <AlignCenter className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('justifyRight')} className={iconBtnClass} title={strings.alignRight}>
              <AlignRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('justifyFull')} className={iconBtnClass} title={strings.alignJustify}>
              <AlignJustify className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className={dividerClass} />

            {/* Lists, Indent, First-line indent, Spacing, Borders & Shading */}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('insertUnorderedList')} className={iconBtnClass} title={strings.bullets}>
              <List className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('insertOrderedList')} className={iconBtnClass} title={strings.numbered}>
              <ListOrdered className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('outdent')} className={iconBtnClass} title={strings.outdent}>
              <IndentDecrease className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('indent')} className={iconBtnClass} title={strings.indent}>
              <IndentIncrease className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={onToggleFirstLineIndent} className={iconBtnClass} title={strings.firstLineIndent}>
              <TextQuote className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('paraSpacing')} className={iconBtnClass} title={strings.paraSpacing}>
              <MoveVertical className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('paraBorders')} className={iconBtnClass} title={strings.paraBordersShading}>
              <PaintBucket className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className={dividerClass} />

            {/* Paragraph Direction */}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onSetParagraphDirection('ltr')} className={iconBtnClass} title={`${strings.paraDir}: LTR`}>
              <PilcrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onSetParagraphDirection('rtl')} className={iconBtnClass} title={`${strings.paraDir}: RTL`}>
              <PilcrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <span className={dividerClass} />

            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onExecCommand('removeFormat')} className={iconBtnClass} title={strings.clearFmt}>
              <Eraser className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleFindBar}
              className={`${labeledBtnClass} ${
                showFindBar ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/60 dark:text-blue-400' : ''
              }`}
              title={strings.findReplace}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{strings.findReplace}</span>
            </button>
          </>
        )}

        {activeTab === 'insert' && (
          <>
            <button type="button" onClick={() => togglePopover('table')} className={labeledBtnClass}>
              <TableIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertTable}</span>
            </button>

            <button type="button" onClick={() => togglePopover('image')} className={labeledBtnClass}>
              <ImageIcon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertImage}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onInsertImageFile(file);
                  e.target.value = '';
                }
              }}
            />

            <button type="button" onClick={onOpenLinkDialog} className={labeledBtnClass}>
              <Link2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertLink}</span>
            </button>

            <span className={dividerClass} />

            <button
              type="button"
              onClick={onToggleDrawing}
              className={`${labeledBtnClass} ${
                drawingActive ? 'bg-blue-100 text-[#1e40af] dark:bg-blue-900/50 dark:text-blue-300' : ''
              }`}
            >
              <PenTool className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.drawTool}</span>
            </button>
            <button type="button" onClick={onOpenVault} className={labeledBtnClass}>
              <Stamp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.vaultTitle}</span>
            </button>
            <button type="button" onClick={onOpenOcr} className={labeledBtnClass}>
              <ScanText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.ocrTitle}</span>
            </button>

            <span className={dividerClass} />

            <button type="button" onClick={onInsertPageBreak} className={labeledBtnClass}>
              <Scissors className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertPageBreak}</span>
            </button>
            <button type="button" onClick={onInsertDivider} className={labeledBtnClass}>
              <Minus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertDivider}</span>
            </button>
            <button type="button" onClick={onInsertCallout} className={labeledBtnClass}>
              <MessageSquareText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertCallout}</span>
            </button>
            <button type="button" onClick={onInsertDate} className={labeledBtnClass}>
              <Calendar className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.insertDate}</span>
            </button>

            <span className={dividerClass} />

            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => togglePopover('tashkeel')} className={labeledBtnClass}>
              <span className="text-sm font-semibold">تَ</span>
              <span>{strings.tashkeel}</span>
            </button>
          </>
        )}

        {activeTab === 'layout' && (
          <>
            <button
              type="button"
              onClick={() => togglePopover('pageBorders')}
              className={`${labeledBtnClass} ${
                pageBorder.enabled || openPopover === 'pageBorders'
                  ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/60 dark:text-blue-400'
                  : ''
              }`}
            >
              <Frame className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.pageBorders}</span>
            </button>

            <button
              type="button"
              onClick={() => togglePopover('watermark')}
              className={`${labeledBtnClass} ${
                watermark.enabled || openPopover === 'watermark'
                  ? 'bg-blue-50 text-[#1e40af] dark:bg-blue-950/60 dark:text-blue-400'
                  : ''
              }`}
            >
              <Droplets className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{strings.watermark}</span>
            </button>

            <span className={dividerClass} />

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.pageSize}</span>
              <select
                value={settings.pageSize}
                onChange={(e) => onUpdateSettings({ pageSize: e.target.value as PageSize })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.orientation}</span>
              <select
                value={settings.orientation}
                onChange={(e) => onUpdateSettings({ orientation: e.target.value as PageOrientation })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                <option value="portrait">{strings.portrait}</option>
                <option value="landscape">{strings.landscape}</option>
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.margins}</span>
              <select
                value={settings.margins}
                onChange={(e) => onUpdateSettings({ margins: e.target.value as MarginPreset })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                <option value="normal">{strings.marginNormal}</option>
                <option value="narrow">{strings.marginNarrow}</option>
                <option value="wide">{strings.marginWide}</option>
                <option value="academic">{strings.marginAcademic}</option>
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.lineSpacing}</span>
              <select
                value={settings.lineSpacing}
                onChange={(e) => onUpdateSettings({ lineSpacing: Number(e.target.value) })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium tabular-nums text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                <option value={1}>1.0</option>
                <option value={1.15}>1.15</option>
                <option value={1.5}>1.5</option>
                <option value={2}>2.0</option>
                <option value={2.5}>2.5</option>
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.spaceAfter}</span>
              <select
                value={settings.paragraphSpacingAfterPt ?? 8}
                onChange={(e) => onUpdateSettings({ paragraphSpacingAfterPt: Number(e.target.value) })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium tabular-nums text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {SPACING_PT.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}pt
                  </option>
                ))}
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.paperTone}</span>
              <select
                value={settings.paperTone}
                onChange={(e) => onUpdateSettings({ paperTone: e.target.value as PaperTone })}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                <option value="white">{strings.paperWhite}</option>
                <option value="ivory">{strings.paperIvory}</option>
                <option value="auto">{strings.paperAuto}</option>
              </select>
            </label>

            <label className="flex shrink-0 items-center gap-1 text-[11px] text-slate-600 sm:text-xs dark:text-slate-400">
              <span>{strings.zoom}</span>
              <select
                value={zoom}
                onChange={(e) => onChangeZoom(Number(e.target.value))}
                className="h-7 rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-medium tabular-nums text-slate-800 outline-none sm:h-8 sm:text-xs dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              >
                {ZOOM_LEVELS.map((z) => (
                  <option key={z} value={z}>
                    {Math.round(z * 100)}%
                  </option>
                ))}
              </select>
            </label>

            <span className={dividerClass} />

            <label className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-medium text-slate-700 sm:text-xs dark:text-slate-300">
              <input
                type="checkbox"
                checked={settings.showHeader}
                onChange={(e) => onUpdateSettings({ showHeader: e.target.checked })}
                className="h-3.5 w-3.5 rounded accent-[#1e40af]"
              />
              <span>{strings.showHeader}</span>
            </label>
            <label className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-medium text-slate-700 sm:text-xs dark:text-slate-300">
              <input
                type="checkbox"
                checked={settings.showFooter}
                onChange={(e) => onUpdateSettings({ showFooter: e.target.checked })}
                className="h-3.5 w-3.5 rounded accent-[#1e40af]"
              />
              <span>{strings.showFooter}</span>
            </label>
            <label className="flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap text-[11px] font-medium text-slate-700 sm:text-xs dark:text-slate-300">
              <input
                type="checkbox"
                checked={settings.showPageNumbers}
                onChange={(e) => onUpdateSettings({ showPageNumbers: e.target.checked })}
                className="h-3.5 w-3.5 rounded accent-[#1e40af]"
              />
              <span>{strings.pageNumbers}</span>
            </label>
          </>
        )}
      </div>

      {/* Anchored Popover Panel (rendered outside overflow-x-auto so nothing clips on mobile!) */}
      {openPopover && (
        <div
          className="fixed inset-x-3 top-[118px] z-50 mx-auto max-w-sm rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:start-4 sm:top-full sm:mt-1 sm:w-80 dark:border-slate-700 dark:bg-[#1c2128]"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {openPopover === 'fontPicker' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {strings.font}
                </span>
                <button
                  type="button"
                  onClick={() => fontFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-md bg-[#1e40af] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  <Upload className="h-3 w-3" />
                  <span>{strings.importFont}</span>
                </button>
              </div>

              <div className="thin-scroll max-h-72 space-y-3 overflow-y-auto pe-1">
                {customFonts.length > 0 && (
                  <div>
                    <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      {strings.customFontsHeading}
                    </div>
                    <div className="space-y-0.5">
                      {customFonts.map((cf) => {
                        const selected = activeFont === cf.value || activeFont.includes(cf.family);
                        return (
                          <div key={cf.id} className="flex items-center gap-1">
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                onSetFontFamily(cf.value);
                                setOpenPopover(null);
                              }}
                              style={{ fontFamily: cf.value }}
                              className={`flex-1 truncate rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${
                                selected
                                  ? 'bg-blue-50 font-semibold text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                                  : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              {cf.label}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteCustomFont(cf.id)}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                              title={strings.removeFont}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <div className="mb-1 text-[10px] font-semibold text-slate-400">
                    {strings.arabicFontsHeading}
                  </div>
                  <div className="space-y-0.5">
                    {FONT_OPTIONS.filter((f) => f.group === 'arabic').map((f) => {
                      const selected = activeFont === f.value;
                      return (
                        <button
                          key={f.label}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onSetFontFamily(f.value);
                            setOpenPopover(null);
                          }}
                          style={{ fontFamily: f.value }}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${
                            selected
                              ? 'bg-blue-50 font-semibold text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                              : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="truncate">{f.label}</span>
                          <span className="shrink-0 text-sm text-slate-500 dark:text-slate-400">
                            أبجد
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-[10px] font-semibold text-slate-400">
                    {strings.officeFontsHeading}
                  </div>
                  <div className="space-y-0.5">
                    {FONT_OPTIONS.filter((f) => f.group === 'office').map((f) => {
                      const selected = activeFont === f.value;
                      return (
                        <button
                          key={f.label}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onSetFontFamily(f.value);
                            setOpenPopover(null);
                          }}
                          style={{ fontFamily: f.value }}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${
                            selected
                              ? 'bg-blue-50 font-semibold text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                              : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="truncate">{f.label}</span>
                          <span className="shrink-0 text-[11px] text-slate-400">Aa</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Online / Downloadable Arabic Fonts */}
                <div>
                  <div className="mb-1 text-[10px] font-semibold text-slate-400">
                    {strings.onlineArFontsHeading}
                  </div>
                  <div className="space-y-0.5">
                    {ONLINE_FONT_OPTIONS.filter((f) => f.group === 'online_ar').map((f) => {
                      const isCached = f.googleFamily ? cachedOnlineFonts.includes(f.googleFamily) : false;
                      const isDownloading = Boolean(f.googleFamily && downloadingFontId === f.googleFamily);
                      const selected = activeFont === f.value;
                      return (
                        <button
                          key={f.label}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onSelectOnlineFont(f);
                            if (isCached) setOpenPopover(null);
                          }}
                          style={{ fontFamily: isCached ? f.value : undefined }}
                          title={isCached ? strings.fontOfflineReady : strings.fontDownloadHint}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${
                            selected
                              ? 'bg-blue-50 font-semibold text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                              : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="truncate">{f.label}</span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {isDownloading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1e40af]" />
                            ) : isCached ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <CloudDownload className="h-3.5 w-3.5 text-blue-500" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Online / Downloadable English Fonts */}
                <div>
                  <div className="mb-1 text-[10px] font-semibold text-slate-400">
                    {strings.onlineEnFontsHeading}
                  </div>
                  <div className="space-y-0.5">
                    {ONLINE_FONT_OPTIONS.filter((f) => f.group === 'online_en').map((f) => {
                      const isCached = f.googleFamily ? cachedOnlineFonts.includes(f.googleFamily) : false;
                      const isDownloading = Boolean(f.googleFamily && downloadingFontId === f.googleFamily);
                      const selected = activeFont === f.value;
                      return (
                        <button
                          key={f.label}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => {
                            onSelectOnlineFont(f);
                            if (isCached) setOpenPopover(null);
                          }}
                          style={{ fontFamily: isCached ? f.value : undefined }}
                          title={isCached ? strings.fontOfflineReady : strings.fontDownloadHint}
                          className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-start text-xs transition-colors ${
                            selected
                              ? 'bg-blue-50 font-semibold text-[#1e40af] dark:bg-blue-950/50 dark:text-blue-300'
                              : 'text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700'
                          }`}
                        >
                          <span className="truncate">{f.label}</span>
                          <span className="flex shrink-0 items-center gap-1.5">
                            {isDownloading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1e40af]" />
                            ) : isCached ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <CloudDownload className="h-3.5 w-3.5 text-blue-500" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <p className="border-t border-slate-100 pt-2 text-[10px] leading-snug text-slate-500 dark:border-slate-700 dark:text-slate-400">
                {strings.fontEquivNote}
              </p>
            </div>
          )}

          {openPopover === 'textColor' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{strings.textColor}</div>
              <div className="flex flex-wrap gap-2">
                {TEXT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onExecCommand('foreColor', hex);
                      setOpenPopover(null);
                    }}
                    className="h-7 w-7 rounded-md border border-slate-200 transition-transform hover:scale-110 dark:border-slate-600"
                    style={{ backgroundColor: hex }}
                    aria-label={hex}
                  />
                ))}
              </div>
            </div>
          )}

          {openPopover === 'highlight' && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">{strings.highlight}</div>
              <div className="flex flex-wrap gap-2">
                {HIGHLIGHT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      onExecCommand('hiliteColor', hex);
                      setOpenPopover(null);
                    }}
                    className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-300 transition-transform hover:scale-110 dark:border-slate-600"
                    style={{ backgroundColor: hex === 'transparent' ? '#fff' : hex }}
                    aria-label={hex}
                  >
                    {hex === 'transparent' && <span className="text-xs text-slate-400">×</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {openPopover === 'case' && (
            <div className="flex flex-col gap-1">
              {(
                [
                  { id: 'sentence', label: strings.caseSentence },
                  { id: 'lower', label: strings.caseLower },
                  { id: 'upper', label: strings.caseUpper },
                  { id: 'title', label: strings.caseTitle },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChangeCase(item.id);
                    setOpenPopover(null);
                  }}
                  className="rounded-lg px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}

          {openPopover === 'paraSpacing' && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{strings.paraSpacing}</div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-slate-600 dark:text-slate-300">
                  {strings.spaceBefore}
                  <select
                    value={spaceBefore}
                    onChange={(e) => setSpaceBefore(Number(e.target.value))}
                    className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums dark:border-slate-700 dark:bg-[#0d1117]"
                  >
                    {SPACING_PT.map((pt) => (
                      <option key={pt} value={pt}>{pt} pt</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs text-slate-600 dark:text-slate-300">
                  {strings.spaceAfter}
                  <select
                    value={spaceAfter}
                    onChange={(e) => setSpaceAfter(Number(e.target.value))}
                    className="mt-1 h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-xs tabular-nums dark:border-slate-700 dark:bg-[#0d1117]"
                  >
                    {SPACING_PT.map((pt) => (
                      <option key={pt} value={pt}>{pt} pt</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpenPopover(null)} className="rounded-md px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300">
                  {strings.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetParagraphSpacing(spaceBefore, spaceAfter);
                    onUpdateSettings({ paragraphSpacingAfterPt: spaceAfter });
                    setOpenPopover(null);
                  }}
                  className="rounded-md bg-[#1e40af] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  {strings.confirm}
                </button>
              </div>
            </div>
          )}

          {openPopover === 'paraBorders' && (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{strings.paraBordersShading}</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'none', label: strings.paraBorderNone },
                    { id: 'all', label: strings.paraBorderAll },
                    { id: 'bottom', label: strings.paraBorderBottom },
                    { id: 'topbottom', label: strings.paraBorderTopBottom },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setParaBorderMode(m.id)}
                    className={`rounded-md border px-2 py-1.5 text-xs font-medium ${
                      paraBorderMode === m.id
                        ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div>
                <div className="mb-1.5 text-xs text-slate-600 dark:text-slate-300">{strings.paraShading}</div>
                <div className="flex flex-wrap gap-1.5">
                  {SHADING_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setParaShade(hex)}
                      className={`h-6 w-6 rounded-md border ${
                        paraShade === hex ? 'ring-2 ring-[#1e40af] ring-offset-1' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex === 'transparent' ? '#fff' : hex }}
                      aria-label={hex}
                    >
                      {hex === 'transparent' && <span className="text-[10px] text-slate-400">×</span>}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setOpenPopover(null)} className="rounded-md px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 dark:text-slate-300">
                  {strings.cancel}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSetParagraphBorderShading(paraBorderMode, paraShade);
                    setOpenPopover(null);
                  }}
                  className="rounded-md bg-[#1e40af] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800"
                >
                  {strings.confirm}
                </button>
              </div>
            </div>
          )}

          {openPopover === 'table' && (
            <div>
              <div className="mb-2 text-xs font-medium tabular-nums text-slate-600 dark:text-slate-300">
                {strings.insertTable}: {hoverCell.r} × {hoverCell.c}
              </div>
              <div className="grid grid-cols-6 gap-1">
                {Array.from({ length: 6 }).map((_, rIdx) =>
                  Array.from({ length: 6 }).map((_, cIdx) => {
                    const r = rIdx + 1;
                    const c = cIdx + 1;
                    const active = r <= hoverCell.r && c <= hoverCell.c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onMouseEnter={() => setHoverCell({ r, c })}
                        onClick={() => {
                          onInsertTable(r, c);
                          setOpenPopover(null);
                        }}
                        className={`h-7 w-full rounded-xs border transition-colors ${
                          active
                            ? 'border-[#1e40af] bg-blue-100 dark:border-blue-400 dark:bg-blue-900/50'
                            : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800'
                        }`}
                        aria-label={`${r} by ${c} table`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          )}

          {openPopover === 'image' && (
            <div className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => {
                  setOpenPopover(null);
                  fileInputRef.current?.click();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-4 w-4" />
                <span>{strings.uploadImage}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenPopover(null);
                  onOpenImageUrlDialog();
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-xs font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Link2 className="h-4 w-4" />
                <span>{strings.imageUrl}</span>
              </button>
            </div>
          )}

          {openPopover === 'tashkeel' && (
            <div className="grid grid-cols-4 gap-1.5">
              {TASHKEEL_MARKS.map((mark) => (
                <button
                  key={mark.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onInsertText(mark.char);
                    setOpenPopover(null);
                  }}
                  className="flex flex-col items-center rounded-md border border-slate-200 px-2 py-1.5 text-slate-900 hover:border-[#1e40af] hover:bg-blue-50 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-blue-950/40"
                >
                  <span className="text-lg font-semibold leading-none">{mark.sample}</span>
                  <span className="mt-1 whitespace-nowrap text-[10px] text-slate-500 dark:text-slate-400">
                    {mark.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          {openPopover === 'pageBorders' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {strings.pageBorders}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPopover(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  ×
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={pageBorder.enabled}
                  onChange={(e) => updateBorder({ enabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#1e40af]"
                />
                <span>{strings.enablePageBorder}</span>
              </label>

              <div className={pageBorder.enabled ? 'space-y-3' : 'pointer-events-none space-y-3 opacity-50'}>
                {/* Style */}
                <div>
                  <div className="mb-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {strings.borderStyle}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'solid', label: strings.borderSolid },
                        { id: 'dashed', label: strings.borderDashed },
                        { id: 'dotted', label: strings.borderDotted },
                        { id: 'double', label: strings.borderDouble },
                      ] as { id: PageBorderStyle; label: string }[]
                    ).map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => updateBorder({ style: st.id })}
                        className={`flex flex-col items-center gap-1 rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                          pageBorder.style === st.id
                            ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-300'
                            : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className="block w-full"
                          style={{ borderTop: `3px ${st.id} currentColor` }}
                        />
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Thickness (1pt to 6pt) */}
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="flex justify-between tabular-nums">
                    <span>{strings.borderWidth}</span>
                    <span>{pageBorder.widthPt} pt</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={6}
                    step={0.5}
                    value={pageBorder.widthPt}
                    onChange={(e) => updateBorder({ widthPt: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full accent-[#1e40af]"
                  />
                </label>

                {/* Edge distance (mm) */}
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="flex justify-between tabular-nums">
                    <span>{strings.borderDistance}</span>
                    <span>{pageBorder.paddingMm} mm</span>
                  </span>
                  <input
                    type="range"
                    min={4}
                    max={20}
                    step={1}
                    value={pageBorder.paddingMm}
                    onChange={(e) => updateBorder({ paddingMm: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full accent-[#1e40af]"
                  />
                </label>

                {/* Color */}
                <div>
                  <div className="mb-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {strings.borderColor}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {BORDER_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateBorder({ color: hex })}
                        className={`h-6 w-6 rounded-md border ${
                          pageBorder.color.toLowerCase() === hex
                            ? 'ring-2 ring-[#1e40af] ring-offset-1'
                            : 'border-slate-300'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={hex}
                      />
                    ))}
                    <input
                      type="color"
                      value={pageBorder.color}
                      onChange={(e) => updateBorder({ color: e.target.value })}
                      className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-transparent p-0"
                      aria-label={strings.borderColor}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {openPopover === 'watermark' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {strings.watermark}
                </span>
                <button
                  type="button"
                  onClick={() => setOpenPopover(null)}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  ×
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={watermark.enabled}
                  onChange={(e) => updateWatermark({ enabled: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#1e40af]"
                />
                <span>{strings.enableWatermark}</span>
              </label>

              <div className={watermark.enabled ? 'space-y-3' : 'pointer-events-none space-y-3 opacity-50'}>
                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span>{strings.watermarkText}</span>
                  <input
                    type="text"
                    value={watermark.text}
                    onChange={(e) => updateWatermark({ text: e.target.value })}
                    dir="auto"
                    className="mt-1 h-8 w-full rounded-md border border-slate-300 bg-white px-2.5 text-xs text-slate-900 outline-none focus:border-[#1e40af] dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-100"
                  />
                </label>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateWatermark({ angle: -40 })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                      watermark.angle !== 0
                        ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {strings.watermarkDiagonal}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateWatermark({ angle: 0 })}
                    className={`rounded-md border px-2 py-1.5 text-[11px] font-medium ${
                      watermark.angle === 0
                        ? 'border-[#1e40af] bg-blue-50 text-[#1e40af] dark:border-blue-400 dark:bg-blue-950/50 dark:text-blue-300'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {strings.watermarkHorizontal}
                  </button>
                </div>

                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="flex justify-between tabular-nums">
                    <span>{strings.watermarkOpacity}</span>
                    <span>{Math.round(watermark.opacity * 100)}%</span>
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={45}
                    step={1}
                    value={Math.round(watermark.opacity * 100)}
                    onChange={(e) => updateWatermark({ opacity: Number(e.target.value) / 100 })}
                    className="mt-1 h-1.5 w-full accent-[#1e40af]"
                  />
                </label>

                <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  <span className="flex justify-between tabular-nums">
                    <span>{strings.watermarkSize}</span>
                    <span>{watermark.fontSizePt} pt</span>
                  </span>
                  <input
                    type="range"
                    min={28}
                    max={96}
                    step={2}
                    value={watermark.fontSizePt}
                    onChange={(e) => updateWatermark({ fontSizePt: Number(e.target.value) })}
                    className="mt-1 h-1.5 w-full accent-[#1e40af]"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-1.5">
                  {['#64748b', '#1e3a8a', '#b91c1c', '#0f766e', '#92400e'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateWatermark({ color: hex })}
                      className={`h-6 w-6 rounded-md border ${
                        watermark.color.toLowerCase() === hex ? 'ring-2 ring-[#1e40af] ring-offset-1' : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={hex}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
