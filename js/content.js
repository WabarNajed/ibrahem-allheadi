'use strict';
// كل نصوص الموقع هنا. غيّر أي جملة وحدّث الصفحة.
// All the words on the site live here. Change any line and reload.

const CV_REQUEST = {
  ar: {
    subject: 'طلب السيرة الذاتية - إبراهيم اللهيدي',
    body: 'مرحبًا إبراهيم،\nيسعدني الاطلاع على سيرتك الذاتية. أرجو تزويدي بنسخة منها.\nشكرًا لك.',
  },
  en: {
    subject: 'CV Request - Ibrahem Allheadi',
    body: 'Hello Ibrahem,\nI would appreciate a copy of your CV.\nThank you.',
  },
};

const LINKS = {
  email: 'mailto:ibrahem.k.aluhydi@gmail.com',
  linkedin: 'https://www.linkedin.com/in/ibrahem-allheadi-fmva-4504751aa/',
  project: 'https://br-market-intelligence.vercel.app/',
};

// مصادر الصور، من Wikimedia Commons. Where the portraits in faces.js come from:
//   King Salman: Saudi Press Agency, CC BY-SA 4.0, https://cc.spa.gov.sa/ar#27476
//   Prince Mohammed bin Salman: Saudi Press Agency, CC BY-SA 4.0, https://cc.spa.gov.sa/en/news/2265652
//   King Abdullah: StalactiteSA, CC0. The other kings: public domain.

const CONTENT = {
  ar: {
    dir: 'rtl',
    title: 'إبراهيم اللهيدي',
    name: 'إبراهيم اللهيدي',
    hint: 'اسحب للأسفل',
    // جملة واحدة: الأولى مع الخريطة، والثانية مع معالم الرياض
    land: ['من السعودية،', 'وتحديدًا من قلب\nعاصمتها الرياض.'],
    legacy: ['وطنٌ تُبنى أمجاده على إرثٍ عظيم،', 'ويمضي بطموحٍ لا يعرف المستحيل.'],
    kings: [
      { face: 'abdulaziz', name: 'الملك عبدالعزيز', sub: '1932 – 1953' },
      { face: 'saud', name: 'الملك سعود', sub: '1953 – 1964' },
      { face: 'faisal', name: 'الملك فيصل', sub: '1964 – 1975' },
      { face: 'khalid', name: 'الملك خالد', sub: '1975 – 1982' },
      { face: 'fahd', name: 'الملك فهد', sub: '1982 – 2005' },
      { face: 'abdullah', name: 'الملك عبدالله', sub: '2005 – 2015' },
      { face: 'salman', name: 'الملك سلمان', sub: 'خادم الحرمين الشريفين' },
      { face: 'mbs', name: 'الأمير محمد بن سلمان', sub: 'ولي العهد،\nرئيس مجلس الوزراء' },
    ],
    flow: ['كل ريال له وجهة', 'وأنا أرسم له الطريق'],
    // big: what the lines engrave, say: the caption under it
    numbers: [
      { big: '6+', say: 'سنوات في المالية' },
      { big: '20+', say: 'مشروعًا أدرتها' },
      { big: '90+', say: 'مليون ريال دخل استثماري' },
      { big: '500+', say: 'مليون ريال تمويل أدرته' },
      { big: 'مليار', say: 'ريال وأكثر، حجم المحافظ التي أدرتها' },
    ],
    study: {
      a: 'درست الاقتصاد', b: 'وعلوم الحاسب', end: 'فصارا خطًا واحدًا',
    },
    career: [
      { year: '2018', title: 'متدرب', at: 'King Faisal Air Force', did: 'البداية: أساس في أنظمة Oracle لتخطيط الموارد، داخل مؤسسة عسكرية منضبطة' },
      { year: '2020', title: 'مدير حسابات', at: 'Marat AL Murjan Trading', did: 'مسؤولية الدورة المحاسبية كاملة، من القيد إلى القوائم المالية والالتزام الضريبي' },
      { year: '2022', title: 'محاسب أول', at: 'HWADI Co.\u200e', did: 'قيادة فريق المحاسبة والإقفال الشهري، وبناء ضوابط للعهد والأصول الثابتة' },
      { year: '2023', title: 'أخصائي خزينة أول', at: 'HWADI Co.\u200e', did: 'من تسجيل الأرقام إلى توجيهها: تمويل المشاريع، وهيكلة الديون، ورأس المال العامل' },
      { year: '2024', title: 'رئيس قسم الخزينة', at: 'شركة تصنيع مواد التعبئة والتغليف', did: 'قيادة الخزينة وعلاقاتها البنكية: تمويل يعزّز السيولة، وبرامج حكومية، وضوابط رقابية، وأتمتة بالذكاء الاصطناعي' },
      { year: '2026', title: 'مدير الخزينة والاستثمار', at: 'نجم لخدمات التأمين', did: 'الخزينة والاستثمار، وإدارة رأس المال والسيولة\nالاستراتيجيات المالية، والحوكمة وإدارة المخاطر\nالتحول الرقمي، وتحليلات تدعم قرارات الإدارة التنفيذية' },
    ],
    careerEnd: 'من متدرب إلى مدير\nعلى خط واحد',
    // المشهد التقني على مرحلتين: الشغف، ثم الأدوات التي تنفّذه
    ideas: { title: 'شغفي الذكاء الاصطناعي والابتكار', say: 'أطوّر حلولًا رقمية تدعم القرار، وأدرّب زملائي على أدوات الذكاء الاصطناعي' },
    fields: ['الذكاء\nالاصطناعي', 'الابتكار', 'الأتمتة', 'تحليل\nالبيانات', 'الحلول\nالرقمية'],
    auto: { title: 'والروتين أتركه للأتمتة', say: 'إجراءات مالية في مسار رقمي واحد، موثّق وقابل للتدقيق' },
    tools: ['SAP', 'SharePoint', 'Power\nAutomate', 'Teams', 'Lists'],
    charts: {
      title: 'والأرقام أحوّلها إلى قرار', say: 'تحليل بيانات وتوقعات نقدية وسيناريوهات، في لوحات تخدم الإدارة التنفيذية',
      names: ['السيولة', 'المدفوعات', 'التحصيل', 'الذمم المدينة', 'الاستثمارات', 'نقاط البيع'],
    },
    project: {
      tag: 'من أعمالي الرقمية', title: 'مركز ذكاء السوق', say: 'أخبار السوق والإفصاحات والمؤشرات في صفحة واحدة',
      sources: ['هيئة السوق المالية', 'البنك المركزي السعودي', 'هيئة التأمين', 'الاقتصادية', 'الشرق الأوسط', 'عرب نيوز'],
    },
    seals: {
      title: 'وما زلت أتعلم',
      items: [
        ['FMVA', 'CFI'], ['IFP', 'الأكاديمية المالية'], ['CTP', 'Finance Coach'],
        ['القيادة\nالتنفيذية', 'NYU Abu Dhabi'], ['نموذج العمل\nوالاستراتيجية', 'SIDF & KAUST'],
        ['الضريبة والمراجعة\nودراسة الجدوى', 'SOCPA'], ['مؤشرات\nالأداء', 'TVTC'],
      ],
    },
    end: { title: 'وبقية القصة\nفي السيرة' },
    ui: {
      download: 'اطلب السيرة الذاتية', meta: 'أرسل طلبًا عبر البريد الإلكتروني',
      email: 'البريد', linkedin: 'لينكدإن', project: 'افتح المشروع',
      other: 'English', skip: 'السيرة', soundOn: 'شغّل الصوت', soundOff: 'أوقف الصوت',
    },
  },

  en: {
    dir: 'ltr',
    title: 'Ibrahem Allheadi',
    name: 'Ibrahem Allheadi',
    hint: 'Scroll down',
    land: ['From Saudi Arabia,', 'from the very heart\nof its capital, Riyadh.'],
    legacy: ['A nation whose glories rise on a great legacy,', 'with an ambition that knows no impossible.'],
    kings: [
      { face: 'abdulaziz', name: 'King Abdulaziz', sub: '1932 – 1953' },
      { face: 'saud', name: 'King Saud', sub: '1953 – 1964' },
      { face: 'faisal', name: 'King Faisal', sub: '1964 – 1975' },
      { face: 'khalid', name: 'King Khalid', sub: '1975 – 1982' },
      { face: 'fahd', name: 'King Fahd', sub: '1982 – 2005' },
      { face: 'abdullah', name: 'King Abdullah', sub: '2005 – 2015' },
      { face: 'salman', name: 'King Salman', sub: 'Custodian of the\nTwo Holy Mosques' },
      { face: 'mbs', name: 'Mohammed bin Salman', sub: 'Crown Prince\nand Prime Minister' },
    ],
    flow: ['Every riyal has a destination', 'I draw the way there'],
    numbers: [
      { big: '6+', say: 'years in finance' },
      { big: '20+', say: 'projects managed' },
      { big: '90M+', say: 'riyals of investment income' },
      { big: '500M+', say: 'riyals of financing managed' },
      { big: '1B+', say: 'riyals, the portfolios I have managed' },
    ],
    study: {
      a: 'I studied economics', b: 'and computer science', end: 'They became one line',
    },
    career: [
      { year: '2018', title: 'Trainee', at: 'King Faisal Air Force', did: 'The start: a grounding in Oracle ERP, inside a disciplined military institution' },
      { year: '2020', title: 'Accounts Manager', at: 'Marat AL Murjan Trading', did: 'Owned the full accounting cycle, from first entry to financial statements and VAT compliance' },
      { year: '2022', title: 'Senior Accountant', at: 'HWADI Co.', did: 'Led the accounting team and the monthly close, and built controls over petty cash and fixed assets' },
      { year: '2023', title: 'Senior Treasury Specialist', at: 'HWADI Co.', did: 'From recording the numbers to steering them: project financing, debt structure and working capital' },
      { year: '2024', title: 'Treasury Head Section', at: 'Filing & Packing Materials Manufacturing Co.', did: 'Led treasury and banking relationships: flexible financing, government programs, internal controls and AI-driven automation' },
      { year: '2026', title: 'Treasury & Investment Manager', at: 'Najm Insurance Services', did: 'Treasury and investment, capital and liquidity\nFinancial strategy, governance and risk\nDigital transformation and executive decision analytics' },
    ],
    careerEnd: 'From trainee to manager\non one line',
    ideas: { title: 'Driven by AI and innovation', say: 'I build digital solutions that support decisions, and train colleagues to use AI tools' },
    fields: ['Artificial\nintelligence', 'Innovation', 'Automation', 'Data\nanalytics', 'Digital\nsolutions'],
    auto: { title: 'Routine work runs itself', say: 'Finance workflows on one digital path, documented and auditable' },
    tools: ['SAP', 'SharePoint', 'Power\nAutomate', 'Teams', 'Lists'],
    charts: {
      title: 'Numbers become decisions', say: 'Data analysis, cash forecasts and scenarios that serve executive leadership',
      names: ['Liquidity', 'Payments', 'Collections', 'Receivables', 'Investments', 'Point of sale'],
    },
    project: {
      tag: 'My digital work', title: 'Market Intelligence Center', say: 'Market news, disclosures and indices on one page',
      sources: ['Capital Market Authority', 'Saudi Central Bank', 'Insurance Authority', 'Al Eqtisadiah', 'Asharq Al-Awsat', 'Arab News'],
    },
    seals: {
      title: 'And still learning',
      items: [
        ['FMVA', 'CFI'], ['IFP', 'Financial Academy'], ['CTP', 'Finance Coach'],
        ['Executive\nLeadership', 'NYU Abu Dhabi'], ['Business Model\n& Strategy', 'SIDF & KAUST'],
        ['VAT, Audit,\nFeasibility', 'SOCPA'], ['KPIs', 'TVTC'],
      ],
    },
    end: { title: 'The rest is\nin the résumé' },
    ui: {
      download: 'Request my CV', meta: 'Send a request by email',
      email: 'Email', linkedin: 'LinkedIn', project: 'Open the project',
      other: 'العربية', skip: 'Résumé', soundOn: 'Turn sound on', soundOff: 'Turn sound off',
    },
  },
};
