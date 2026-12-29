import type { DocumentTemplate, WordDocument } from '../types';
import { DEFAULT_SETTINGS } from '../types';

export const DOCUMENT_TEMPLATES: DocumentTemplate[] = [
  {
    id: 'blank-en',
    nameEn: 'Blank Document',
    nameAr: 'مستند فارغ (إنجليزي)',
    descEn: 'Clean A4 page, left-to-right',
    descAr: 'صفحة A4 فارغة من اليسار لليمين',
    category: 'blank',
    direction: 'ltr',
    defaultFont: "'Noto Sans Arabic', Calibri, Arial, 'Segoe UI', sans-serif",
    titleEn: 'Untitled Document',
    titleAr: 'مستند بدون عنوان',
    content: '<p></p>',
  },
  {
    id: 'blank-ar',
    nameEn: 'Blank Arabic (RTL)',
    nameAr: 'مستند عربي فارغ',
    descEn: 'Clean A4 page, right-to-left',
    descAr: 'صفحة A4 فارغة من اليمين لليسار',
    category: 'blank',
    direction: 'rtl',
    defaultFont: "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif",
    titleEn: 'New Arabic Document',
    titleAr: 'مستند عربي جديد',
    content: '<p dir="rtl"></p>',
  },
  {
    id: 'proposal-ar',
    nameEn: 'Arabic Proposal',
    nameAr: 'مقترح مشروع',
    descEn: 'Formal Arabic report with schedule table',
    descAr: 'تقرير رسمي يتضمن جدول مراحل وتوقيع',
    category: 'business',
    direction: 'rtl',
    defaultFont: "'Noto Sans Arabic', Arial, 'Segoe UI', sans-serif",
    titleEn: 'Project Proposal',
    titleAr: 'مقترح مشروع تطوير التطبيق',
    headerText: 'وثيقة عمل داخلية · مقترح مشروع',
    footerText: 'أُعدّ باستخدام قلم',
    content: `<h1>مقترح مشروع تطوير منصة التعليم الرقمي</h1>
<p><strong>تاريخ الإعداد:</strong> ديسمبر ٢٠٢٦ &nbsp;|&nbsp; <strong>الإدارة:</strong> قسم التخطيط والتطوير</p>
<h2>أولاً: ملخص المشروع</h2>
<p>يهدف هذا المشروع إلى إطلاق منصة تعليمية مرنة تعمل بكفاءة على الهواتف الذكية والأجهزة اللوحية، وتدعم العمل دون اتصال بالإنترنت لتسهيل وصول المحتوى إلى جميع المستفيدين في مختلف البيئات.</p>
<h2>ثانياً: الأهداف الرئيسية</h2>
<ul>
  <li>تحسين سرعة الوصول إلى الدروس والمستندات بنسبة تتجاوز 40%.</li>
  <li>توفير واجهة عربية أصيلة من اليمين إلى اليسار مع دعم كامل للغة الإنجليزية.</li>
  <li>ضمان حفظ المسودات والملفات محلياً مع خيارات تصدير متعددة.</li>
</ul>
<h2>ثالثاً: الجدول الزمني للتنفيذ</h2>
<table>
  <thead>
    <tr><th>المرحلة</th><th>المخرجات الأساسية</th><th>المدة المقدرة</th></tr>
  </thead>
  <tbody>
    <tr><td>التصميم والتخطيط</td><td>اعتماد النماذج الأولية وهيكلة البيانات</td><td>أسبوعان</td></tr>
    <tr><td>التطوير والاختبار</td><td>بناء المحرر واختبار التوافق على أندرويد</td><td>أربعة أسابيع</td></tr>
    <tr><td>الإطلاق والمتابعة</td><td>نشر حزمة APK وتدريب المستخدمين</td><td>أسبوع واحد</td></tr>
  </tbody>
</table>
<div class="qalam-callout"><strong>ملاحظة:</strong> يمكن تعديل هذا القالب أو إضافة صور وتوقيعات قبل تصديره بصيغة PDF أو DOC.</div>`,
  },
  {
    id: 'academic-ar',
    nameEn: 'Arabic Research',
    nameAr: 'ورقة بحثية',
    descEn: 'Classical Amiri serif layout for papers',
    descAr: 'تنسيق أكاديمي بخط أميري مع هوامش علمية',
    category: 'academic',
    direction: 'rtl',
    defaultFont: "'Amiri', Georgia, serif",
    titleEn: 'Research Paper',
    titleAr: 'بحث أكاديمي',
    headerText: 'ورقة بحثية محكّمة',
    footerText: 'المصادر والمراجع',
    content: `<h1 style="text-align: center;">أثر الأدوات الرقمية المحلية في إنتاجية الكتّاب والباحثين</h1>
<p style="text-align: center;"><em>إعداد الباحث: د. كريم المنصور · كلية الآداب والعلوم الإنسانية</em></p>
<hr />
<h2>الملخص</h2>
<p>تتناول هذه الورقة دور تطبيقات تحرير النصوص العاملة دون اتصال بالإنترنت في دعم الباحثين والصحفيين والطلاب عند الكتابة باللغتين العربية والإنجليزية، مع التركيز على سلامة التنسيق ثنائي الاتجاه.</p>
<h2>1. المقدمة</h2>
<p>شهدت بيئات الكتابة الحديثة تحولاً ملحوظاً نحو الأجهزة المحمولة، مما فرض حاجةً ملحة إلى محررات نصوص خفيفة تحافظ على جماليات الطباعة العربية وتتيح تصدير الوثائق بمعايير قياسية مثل A4.</p>
<blockquote>«الكتابة الدقيقة تبدأ من مساحة عمل هادئة تحترم اللغة وتترك للكاتب حرية التركيز في المعنى.»</blockquote>
<h2>2. المنهجية والنتائج</h2>
<ol>
  <li>مراجعة معايير دعم النصوص العربية (RTL) داخل متصفحات الأجهزة المحمولة.</li>
  <li>تقييم تجربة الحفظ التلقائي المحلي مقارنة بالأنظمة المعتمدة على السحابة.</li>
</ol>`,
  },
  {
    id: 'meeting-en',
    nameEn: 'Meeting Minutes',
    nameAr: 'محضر اجتماع',
    descEn: 'Agenda, decisions, and action items table',
    descAr: 'جدول أعمال وقرارات ومهام المتابعة',
    category: 'business',
    direction: 'ltr',
    defaultFont: "'Noto Sans Arabic', Calibri, Arial, 'Segoe UI', sans-serif",
    titleEn: 'Meeting Minutes',
    titleAr: 'محضر اجتماع',
    headerText: 'Meeting Minutes · Internal Record',
    footerText: 'Qalam Workspace',
    content: `<h1>Quarterly Product Sync — Meeting Minutes</h1>
<p><strong>Date:</strong> December 29, 2026 &nbsp;|&nbsp; <strong>Location:</strong> Room 4B / Remote</p>
<h2>Attendees</h2>
<p>Nadia Haddad, Omar Farooq, Elena Morales, David Chen</p>
<h2>Key Decisions</h2>
<ul>
  <li>Standardize all mobile exports on A4 Portrait with 24mm margins.</li>
  <li>Keep offline local storage as the primary source of truth for Android builds.</li>
  <li>Ship Arabic RTL and English LTR font presets inside the core toolbar.</li>
</ul>
<h2>Action Items</h2>
<table>
  <thead>
    <tr><th>Owner</th><th>Task</th><th>Due Date</th><th>Status</th></tr>
  </thead>
  <tbody>
    <tr><td>Nadia</td><td>Finalize bilingual template copy</td><td>Jan 5</td><td>In progress</td></tr>
    <tr><td>Omar</td><td>Verify Android APK artifact workflow</td><td>Jan 8</td><td>Open</td></tr>
    <tr><td>Elena</td><td>Test print pagination on mobile PDF</td><td>Jan 10</td><td>Open</td></tr>
  </tbody>
</table>`,
  },
  {
    id: 'letter-en',
    nameEn: 'Formal Letter',
    nameAr: 'خطاب رسمي',
    descEn: 'Editorial serif letterhead format',
    descAr: 'قالب رسالة رسمية بخط كلاسيكي',
    category: 'personal',
    direction: 'ltr',
    defaultFont: "'Source Serif 4', 'Amiri', Georgia, serif",
    titleEn: 'Formal Letter',
    titleAr: 'خطاب رسمي',
    headerText: '',
    footerText: '',
    content: `<p><strong>December 29, 2026</strong></p>
<p>Director of Operations<br />Crescent Publishing House<br />Amman, Jordan</p>
<p>Dear Ms. Al-Khatib,</p>
<p>Thank you for sharing the editorial guidelines for the upcoming bilingual monograph series. I am pleased to confirm that our draft manuscript has been prepared in both English and Arabic, formatted for A4 print review.</p>
<p>Please let us know if you require any adjustments to margins, headings, or reference formatting ahead of the production meeting next week.</p>
<p>Sincerely,<br /><strong>Tariq Mansour</strong><br />Managing Editor</p>`,
  },
];

export function createSeedDocuments(): WordDocument[] {
  const now = Date.now();
  const proposal = DOCUMENT_TEMPLATES.find((t) => t.id === 'proposal-ar')!;
  const minutes = DOCUMENT_TEMPLATES.find((t) => t.id === 'meeting-en')!;

  return [
    {
      id: 'seed-arabic-proposal',
      title: proposal.titleAr,
      content: proposal.content,
      settings: {
        ...DEFAULT_SETTINGS,
        direction: 'rtl',
        defaultFont: proposal.defaultFont,
        showHeader: true,
        headerText: proposal.headerText || '',
        showFooter: true,
        footerText: proposal.footerText || '',
        showPageNumbers: true,
      },
      createdAt: now - 1000 * 60 * 60 * 26,
      updatedAt: now - 1000 * 60 * 42,
    },
    {
      id: 'seed-english-minutes',
      title: 'Q4 Product Review & Android Release Brief',
      content: `<h1>Q4 Product Review & Android Release Brief</h1>
<p><strong>Prepared by:</strong> Product Engineering &nbsp;|&nbsp; <strong>Edition:</strong> Print Draft</p>
<p>This document summarizes our offline-first mobile architecture for writing, formatting, and exporting bilingual reports directly on Android devices—without relying on a desktop workstation.</p>
<h2>Core Milestones</h2>
<table>
  <thead>
    <tr><th>Area</th><th>Scope</th><th>Verification</th></tr>
  </thead>
  <tbody>
    <tr><td>Bilingual Editor</td><td>Arabic RTL & English LTR paragraph direction, fonts, diacritics</td><td>Verified on A4 preview</td></tr>
    <tr><td>Offline Storage</td><td>Instant debounced local persistence with JSON backup</td><td>Zero network required</td></tr>
    <tr><td>Android Packaging</td><td>Capacitor project & GitHub Actions APK workflow</td><td>Uploads app-debug.apk</td></tr>
  </tbody>
</table>
<h2>Next Steps</h2>
<ol>
  <li>Push the repository to GitHub to trigger the automated APK workflow.</li>
  <li>Download the compiled artifact and verify touch toolbar ergonomics on phone and tablet screens.</li>
</ol>
<div class="qalam-page-break" contenteditable="false" data-label="Page break"></div>
<h2>Appendix: Print & Typography Notes</h2>
<p>All documents export cleanly to standalone HTML, Microsoft Word-compatible <strong>.doc</strong> files, UTF-8 text (with BOM for Arabic compatibility), and native A4 PDF output via print preview.</p>`,
      settings: {
        ...DEFAULT_SETTINGS,
        direction: 'ltr',
        defaultFont: minutes.defaultFont,
        showHeader: true,
        headerText: 'Qalam · Executive Brief',
        showFooter: true,
        footerText: 'Offline Edition',
        showPageNumbers: true,
      },
      createdAt: now - 1000 * 60 * 60 * 50,
      updatedAt: now - 1000 * 60 * 60 * 3,
    },
  ];
}
