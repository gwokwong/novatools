/**
 * English dictionary — the source of truth for the dictionary shape.
 * zh.ts must satisfy this exact structure (key coverage is type-checked).
 */
export const dictEn = {
  common: {
    home: "Home",
    credit: "credit",
    credits: "credits",
    logIn: "Log in",
    signUp: "Sign up",
    signOut: "Sign out",
    dashboard: "Dashboard",
    buyCredits: "Buy credits",
    pricing: "Pricing",
    privacy: "Privacy",
    terms: "Terms",
    allRights: "All rights reserved.",
    copy: "Copy",
    copied: "Copied",
    download: "Download",
    clear: "Clear",
    per1kWords: "/ 1k words",
    theme: "Theme",
  },
  tools: {
    "remove-bg": {
      nav: "Remove BG",
      name: "Background Remover",
      intro:
        "Upload a photo and get a clean transparent PNG in seconds — perfect for product listings, thumbnails, and design work.",
      cost: "1 credit / image",
      how: [
        "Upload any PNG, JPG or WebP up to 10 MB.",
        "Our AI detects the subject and removes the background, preserving fine edges like hair and fur.",
        "Download the transparent PNG and drop it into your listing, slide, or design.",
      ],
      faqs: [
        {
          q: "What image formats are supported?",
          a: "PNG, JPG and WebP up to 10 MB. The result is always a transparent PNG.",
        },
        {
          q: "How much does it cost?",
          a: "1 credit per image. New accounts get free credits to try it, and failed runs are refunded automatically.",
        },
        {
          q: "Is my photo stored on your servers?",
          a: "Uploaded images and results are stored privately under your account so you can download them again. You can request deletion at any time.",
        },
        {
          q: "Does it work with complex backgrounds?",
          a: "Yes — busy scenes work well. For best results, make sure the subject is clearly visible and in focus.",
        },
      ],
      client: {
        uploadLabel: "Upload a photo",
        uploadHint: "PNG, JPG or WebP — up to 10 MB",
        button: "Remove background (1 credit)",
        running: "Removing background…",
        placeholder: "Your transparent PNG will appear here",
        downloadPng: "Download PNG",
        doneToast: "Done — {cost} credit used, {balance} left",
        mockWarn:
          "Mock mode: set REPLICATE_API_TOKEN for production-quality results.",
      },
    },
    compliance: {
      nav: "Checker",
      name: "Marketplace Image Checker",
      intro:
        "Rejected listings cost sales. Audit your product images against marketplace rules before you upload — then auto-fix background and sizing issues in one click.",
      cost: "1 credit / check, 1 credit / fix",
      how: [
        "Pick your marketplace (Amazon, eBay, Etsy or Shopify).",
        "Upload the product photo you plan to use as the main listing image.",
        "Get a 0-100 compliance score with every rule violation explained in plain English.",
        "Optionally auto-fix: cut out the product, place it on a pure white background at the marketplace's recommended size and fill ratio.",
      ],
      faqs: [
        {
          q: "Which marketplace rules does it check?",
          a: "Main-image requirements for Amazon, eBay, Etsy and Shopify: white background, resolution minimums, fill ratio, watermarks/text, props, and framing.",
        },
        {
          q: "Can it really fix my image automatically?",
          a: "The auto-fix cuts your product out, places it on a pure white background, and resizes it to the marketplace's recommended canvas — the most common cause of rejected listings.",
        },
        {
          q: "Does the audit replace marketplace approval?",
          a: "No. It's a pre-flight check that catches the most common issues. Marketplaces may still apply their own review.",
        },
        {
          q: "How is it billed?",
          a: "1 credit per compliance check and 1 credit per auto-fix. Only pay for what you use.",
        },
      ],
      client: {
        marketplace: "Marketplace",
        uploadLabel: "Upload your product photo",
        uploadHint: "The main listing image, PNG/JPG/WebP",
        check: "Check compliance (1 credit)",
        checking: "Auditing image…",
        score: "Compliance score",
        autoFix:
          "Auto-fix: cut out + white background + {marketplace} sizing (1 credit)",
        fixing: "Fixing image…",
        fixedToast: "Image fixed to marketplace spec (1 credit)",
        downloadFixed: "Download {marketplace}-ready image",
      },
    },
    headshot: {
      nav: "Headshot",
      name: "AI Business Headshot",
      intro:
        "Upload 4-12 selfies and get a pack of 8 studio-quality professional headshots — no photographer, no studio fee.",
      cost: "100 credits / pack of 8",
      how: [
        "Upload 4-12 varied selfies — different angles and backgrounds work best.",
        "We fine-tune an AI model on your face (about 15-20 minutes).",
        "Pick a style: corporate, creative or outdoor.",
        "Receive 8 polished headshots, downloadable as PNGs. If training fails, your credits are refunded automatically.",
      ],
      faqs: [
        {
          q: "What kind of photos should I upload?",
          a: "Clear, well-lit selfies with your face visible from different angles. No sunglasses, no heavy filters, no group photos. 6-10 photos give the best results.",
        },
        {
          q: "How long does it take?",
          a: "Training takes about 15-20 minutes, then each headshot generates in seconds. You can leave the page and come back — your job keeps running.",
        },
        {
          q: "Who owns the generated photos?",
          a: "You do. Use them anywhere: LinkedIn, resumes, company pages, press kits.",
        },
        {
          q: "What if I don't like the results?",
          a: "Results depend heavily on input photo quality. Try again with sharper, well-lit selfies. If a job fails technically, credits are refunded automatically.",
        },
      ],
      client: {
        howTitle: "How it works",
        howBody:
          "Upload 4-12 varied selfies (different angles/backgrounds, no sunglasses). We fine-tune an AI model on your face, then generate 8 professional headshots. Training takes ~15-20 minutes; keep this tab open or come back later.",
        style: "Headshot style",
        styles: {
          corporate: "Corporate (suit, studio)",
          creative: "Creative (casual, color backdrop)",
          outdoor: "Outdoor (golden hour)",
        },
        uploadLabel: "Upload 4-12 selfies",
        uploadHint:
          "Different angles & backgrounds work best. 100 credits per job (8 headshots).",
        button: "Generate headshots (100 credits)",
        starting: "Starting…",
        needMore: "Upload at least 4 photos (ideally 6-10)",
        tooFew: "Only {count} photos selected — at least 4 needed",
        startedTraining:
          "Training started — this usually takes 15-20 minutes. You can leave this page and come back.",
        startedGenerating: "Generating headshots…",
        trainingStatus: "Training your AI model (15-20 min)…",
        generatingStatus: "Generating headshots ({generated}/{total})…",
        jobLabel: "Job id: {jobId}",
        doneToast: "Done! {count} headshots generated.",
        failedToast:
          "Headshot generation failed — credits refunded.",
      },
    },
    detect: {
      nav: "Detector",
      name: "AI Content Detector",
      intro:
        "Get a probability estimate of whether a text was generated by AI, with every sentence color-coded — so you can see exactly where the signals are.",
      cost: "1 credit / 1,000 words",
      how: [
        "Paste the text you want to check (articles, essays, product copy…).",
        "Our model evaluates rhythm uniformity, template phrasing, burstiness and personal voice.",
        "See an overall 0-100 AI-likelihood score plus per-sentence highlighting.",
        "Use the notes to understand the strongest signals before drawing any conclusion.",
      ],
      faqs: [
        {
          q: "How accurate is AI detection?",
          a: "No detector is 100% accurate — this tool provides a probabilistic estimate, not proof. Scores above ~80% with consistent sentence-level signals are strong indicators, but always apply human judgment.",
        },
        {
          q: "What languages does it support?",
          a: "English works best. Other languages are supported with reduced confidence.",
        },
        {
          q: "Can teachers or editors use this to accuse someone?",
          a: "Please don't use any detector as sole evidence. Use it as one signal among many, and always verify with the author.",
        },
        {
          q: "How is it billed?",
          a: "1 credit per 1,000 words, rounded up. Short texts cost 1 credit.",
        },
      ],
      client: {
        placeholder: "Paste the text you want to analyze (up to ~10,000 words)…",
        costLine:
          "{words} words — cost: {cost} credit{plural} (per 1,000 words)",
        analyze: "Analyze",
        aiLikelihood: "% AI-likelihood",
        sentenceLevel: "Sentence-level estimate",
        legendHuman: "human-like",
        legendMixed: "mixed",
        legendAi: "AI-like",
        disclaimer:
          "Detection is a probabilistic estimate, not proof. Never accuse anyone based on a detector score alone.",
        verdictAi: "Likely AI-generated",
        verdictMixed: "Mixed signals",
        verdictHuman: "Likely human-written",
      },
    },
    humanize: {
      nav: "Humanizer",
      name: "AI Humanizer",
      intro:
        "Paste AI-generated text and get it rewritten with natural rhythm, varied sentence length and zero AI-tell phrases — same meaning, human voice.",
      cost: "2 credits / 1,000 words",
      how: [
        "Paste your AI-generated draft (blog post, product copy, email…).",
        "Choose the target tone: neutral, casual, professional or academic.",
        "The humanizer rewrites sentence-by-sentence: mixing short and long sentences, removing stock phrases like 'delve' and 'in today's fast-paced world', and adding natural imperfection.",
        "Review side-by-side, edit if needed, copy or download.",
      ],
      faqs: [
        {
          q: "Will it pass AI detectors?",
          a: "The rewrite removes the patterns detectors key on, so scores usually drop dramatically — but we make no guarantee. Quality human-sounding writing is the goal; use our detector to verify.",
        },
        {
          q: "Does it preserve the meaning exactly?",
          a: "Yes — the instruction is strict meaning preservation. Facts, numbers and claims stay the same; only the phrasing changes.",
        },
        {
          q: "What languages work?",
          a: "The tool keeps the original language of your text and works best in English.",
        },
        {
          q: "How is it billed?",
          a: "2 credits per 1,000 words, rounded up. Failed runs are refunded automatically.",
        },
      ],
      client: {
        tone: "Tone",
        tones: {
          neutral: "Neutral",
          casual: "Casual",
          professional: "Professional",
          academic: "Academic",
        },
        original: "Original (AI-generated) text",
        output: "Humanized output",
        placeholderIn: "Paste AI-generated text here…",
        placeholderOut: "Result appears here — also editable",
        costLine: "{words} words — cost: {cost} credits (2 per 1,000 words)",
        button: "Humanize text",
        running: "Humanizing…",
      },
    },
    copy: {
      nav: "Copywriter",
      name: "Marketing Copy Generator",
      intro:
        "Describe your product once and get five publish-ready variants for every format you need — Instagram captions, TikTok hooks, ad headlines, product descriptions and hashtags.",
      cost: "1 credit / run",
      how: [
        "Enter your product name, a short description and your target audience.",
        "Pick a tone: friendly, premium, playful, bold or minimal.",
        "Select the formats you need — Instagram, TikTok, ads, descriptions, hashtags.",
        "Get 5 distinct, ready-to-publish variants per format. Copy any variant with one click.",
      ],
      faqs: [
        {
          q: "Is the copy ready to publish?",
          a: "Yes — the model is instructed to write final, publish-ready copy with no placeholders. Light edits are always welcome, of course.",
        },
        {
          q: "What does one credit buy?",
          a: "One run = 5 distinct variants for each format you selected (up to all 5 formats). That's up to 25 pieces of copy per credit.",
        },
        {
          q: "Can I use the copy commercially?",
          a: "Yes. Text you generate is yours to use in your marketing, listings and ads.",
        },
        {
          q: "How do I get the best results?",
          a: "Be specific in the product description: what it does, who it's for, price range, and what makes it different. Specificity in, specificity out.",
        },
      ],
      client: {
        productName: "Product name *",
        productNamePh: "e.g. AeroFit Pro smart jump rope",
        audience: "Target audience",
        audiencePh: "e.g. busy professionals who home-workout",
        description: "Product description *",
        descriptionPh:
          "Key features, benefits, price point, what makes it different…",
        tone: "Tone",
        tones: {
          friendly: "Friendly",
          premium: "Premium",
          playful: "Playful",
          bold: "Bold",
          minimal: "Minimal",
        },
        formats: "Formats (pick one or more)",
        platforms: {
          instagram: "Instagram captions",
          tiktok: "TikTok hooks",
          "ad-headlines": "Ad headlines",
          "product-description": "Product descriptions",
          hashtags: "Hashtag sets",
        },
        button: "Generate 5 variants per format (1 credit)",
        running: "Writing copy…",
        fillError:
          "Fill in product name/description and pick at least one format",
        variantsBadge: "{count} variants",
      },
    },
    resume: {
      nav: "Resume",
      name: "Resume & ATS Optimizer",
      intro:
        "Most resumes are filtered out by ATS software before a human sees them. Paste your resume and the job description — get an ATS score, keyword analysis, and an optimized rewrite.",
      cost: "10 credits / run",
      how: [
        "Paste your current resume text and the job description you're targeting.",
        "Get an ATS score and keyword-match score with every issue explained.",
        "See which JD keywords you already match and which you genuinely lack.",
        "Receive a rewritten, ATS-safe resume (markdown) — export as .md or print to PDF. Nothing is fabricated; only honest rephrasing and reordering.",
      ],
      faqs: [
        {
          q: "Does it invent experience to match the job?",
          a: "No. The optimizer rephrases, reorders and highlights skills you already list. Keywords you genuinely lack are flagged separately so you can address them honestly.",
        },
        {
          q: "What makes a resume ATS-safe?",
          a: "Standard section headings, no tables or columns, no headers/footers with critical info, action-verb bullets, and keywords that mirror the job description.",
        },
        {
          q: "How do I export a PDF?",
          a: "Use the 'Print / Save PDF' button — your browser's print dialog lets you save the formatted resume as a PDF.",
        },
        {
          q: "Can I run it multiple times for different jobs?",
          a: "Yes — each run is tailored to one job description. Run it again with a different JD for each application (10 credits per run).",
        },
      ],
      client: {
        targetRole: "Target role (optional)",
        targetRolePh: "e.g. Senior Frontend Engineer",
        resumeLabel: "Your resume (paste text) *",
        resumePh: "Paste your full resume text…",
        jdLabel: "Job description *",
        jdPh: "Paste the job posting you're applying to…",
        costLine: "Cost: 10 credits per run",
        button: "Optimize resume & score ATS (10 credits)",
        running: "Optimizing…",
        pasteBoth: "Paste both your resume and the job description",
        optimizedToast: "Resume optimized — new ATS score: {score}/100",
        atsScore: "ATS score (after optimization)",
        keywordMatch: "Keyword match",
        issuesTitle: "Issues found & fixes",
        missingTitle:
          "Keywords in the JD you can't honestly add (consider addressing in your cover letter):",
        optimizedTitle: "Optimized resume",
        copyMd: "Copy markdown",
        printPdf: "Print / Save PDF",
        changesTitle: "What changed",
        mdCopied: "Markdown copied",
      },
    },
    policy: {
      nav: "Policy",
      name: "Privacy Policy & Terms Generator",
      intro:
        "Launch-day legal pages without the lawyer bill. Answer six questions, get a Privacy Policy and Terms of Service tailored to your business, with GDPR and CCPA sections.",
      cost: "5 credits / both documents",
      how: [
        "Enter your company name, website and contact email.",
        "Choose your business type: website, SaaS, e-commerce, app or blog.",
        "Check what data you collect — analytics, cookies, payments, accounts, marketing.",
        "Pick jurisdictions (GDPR and/or CCPA) and generate both documents. Download as markdown and have counsel review before publishing.",
      ],
      faqs: [
        {
          q: "Are these documents legally binding and complete?",
          a: "They are professional drafts covering the standard sections — a strong starting point, not a substitute for legal advice. Have a lawyer review before publishing, especially for sensitive data.",
        },
        {
          q: "What if I collect special categories of data?",
          a: "For health, biometric, financial or children's data you need tailored legal drafting — this generator is not sufficient on its own.",
        },
        {
          q: "What jurisdictions are covered?",
          a: "GDPR (EU) and CCPA/CPRA (California) sections are generated based on your selection.",
        },
        {
          q: "Do placeholders remain in the text?",
          a: "Unknown details are marked clearly as [PLACEHOLDER] so nothing is silently invented. Fill them in before publishing.",
        },
      ],
      client: {
        company: "Company / site name *",
        companyPh: "Acme Inc.",
        website: "Website",
        websitePh: "https://example.com",
        contactEmail: "Contact email",
        contactEmailPh: "legal@example.com",
        siteType: "Business type",
        siteTypes: {
          website: "Website / landing page",
          saas: "SaaS / web app",
          ecommerce: "E-commerce store",
          "mobile-app": "Mobile app",
          blog: "Blog / content site",
        },
        dataCollect: "Data you collect",
        dataOptions: {
          analytics: "Analytics",
          cookies: "Cookies / tracking",
          payment: "Payments (3rd party)",
          account: "User accounts",
          marketing: "Marketing emails",
        },
        jurisdictions: "Jurisdictions *",
        button: "Generate Privacy Policy + Terms (5 credits)",
        running: "Drafting documents…",
        fillError: "Company name and at least one jurisdiction are required",
        disclaimer:
          "These drafts are a starting point, not legal advice. Have a lawyer review before publishing, especially if you process sensitive data.",
      },
    },
  },
  toolPage: {
    howTitle: "How it works",
    faqTitle: "Frequently asked questions",
  },
  home: {
    badge: "{credits} free credits on signup · no subscription",
    title1: "Every AI tool your business needs,",
    title2: "on one canvas",
    subtitle:
      "Remove backgrounds, audit marketplace images, generate headshots, humanize AI text, write copy, tailor resumes and draft legal pages — powered by simple credits that never expire.",
    ctaPrimary: "Start creating",
    ctaSecondary: "See credit packs",
    pickTitle: "Pick a tool",
    pickSubtitle: "Eight studio-grade AI tools, one credit balance.",
    madeWith: "Made with NovaTools",
    categories: {
      All: "All",
      Images: "Images",
      Writing: "Writing",
      Career: "Career",
      Legal: "Legal",
    },
    steps: [
      {
        title: "Grab free credits",
        text: "Create an account and get {credits} credits — enough to try every tool.",
      },
      {
        title: "Use any tool",
        text: "Each tool shows its credit cost up front. Failed runs are refunded automatically.",
      },
      {
        title: "Top up when you need",
        text: "Credit packs from $5.9, never expire. Checkout by Creem — taxes handled, worldwide.",
      },
    ],
    bottomLine: "Pay-as-you-go. No subscription. Credits never expire.",
    examples: {
      "Studio-clean product cutout": "Studio-clean product cutout",
      "Amazon main image, auto-fixed": "Amazon main image, auto-fixed",
      "LinkedIn headshot from 8 selfies": "LinkedIn headshot from 8 selfies",
      "Essay: 92% → 11% AI-likelihood": "Essay: 92% → 11% AI-likelihood",
      "Robotic blog post → human voice": "Robotic blog post → human voice",
      "5 TikTok hooks in one shot": "5 TikTok hooks in one shot",
      "ATS score 38 → 87 for one JD": "ATS score 38 → 87 for one JD",
      "GDPR privacy policy in 2 minutes": "GDPR privacy policy in 2 minutes",
      "White-background listing set": "White-background listing set",
      "Corporate portrait pack ×8": "Corporate portrait pack ×8",
      "Launch captions for Instagram": "Launch captions for Instagram",
      "Resume rewrite, honest keywords": "Resume rewrite, honest keywords",
      "Marketplace-ready in one click": "Marketplace-ready in one click",
      "SaaS terms with CCPA section": "SaaS terms with CCPA section",
    },
  },
  shell: {
    login: "Log in",
    logout: "Sign out",
    loginSignup: "Log in / Sign up",
    topUp: "{credits} credits — top up",
    creditsSuffix: "credits",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    toggleTheme: "Toggle theme",
    language: "Language",
  },
  seo: {
    homeTitle: "{name} — AI toolbox for sellers, marketers & job seekers",
    homeDescription:
      "Remove image backgrounds, check marketplace compliance, generate AI headshots, humanize AI text, write marketing copy, optimize resumes for ATS, and generate legal policies — all with simple credits.",
    pricingTitle: "Pricing — Pay-as-you-go Credits, No Subscription",
    pricingDescription:
      "Simple credit packs from $5.9. Credits never expire and work across all 8 AI tools: background removal, headshots, humanizer, resume optimizer and more.",
  },
  pricing: {
    badge: "{credits} free credits on signup",
    title: "Pay-as-you-go credits",
    subtitle:
      "No subscription. No monthly bill. Grab a pack when you need it — credits never expire and work on every tool.",
    mostPopular: "Most popular",
    per100: "≈ ${price} per 100 credits",
    buy: "Buy {pack}",
    whatCostsWhat: "What costs what",
    fixNote: " (fix: 1 more)",
    per1k: " / 1k words",
    note: "AI headshot pack: 100 credits for 8 images. Failed tool runs are refunded automatically. Checkout and taxes handled by Creem ({site} never sees your card details).",
    packs: {
      starter: {
        name: "Starter",
        perks: ["100 credits", "Never expires", "All 8 tools"],
      },
      pro: {
        name: "Pro",
        perks: ["400 credits", "Never expires", "Priority queue for headshots"],
      },
      business: {
        name: "Business",
        perks: ["1,500 credits", "Never expires", "Best value per credit"],
      },
    },
  },
  auth: {
    loginTitle: "Welcome back",
    loginSubtitle: "Log in to use your credits",
    email: "Email",
    emailPh: "you@example.com",
    password: "Password",
    passwordPh: "••••••••",
    loginBtn: "Log in",
    noAccount: "No account?",
    signupCta: "Sign up free",
    signupTitle: "Create your account",
    signupSubtitle: "{credits} free credits, no card required",
    passwordLabel: "Password (min 8 characters)",
    signupBtn: "Sign up free",
    hasAccount: "Already have an account?",
    loginCta: "Log in",
    tooShort: "Password must be at least 8 characters",
    createdToast: "Account created — {credits} free credits added!",
  },
  dashboard: {
    title: "Dashboard",
    creditsSuffix: "credits",
    buyCredits: "Buy credits",
    yourUsage: "Your usage",
    runsSuffix: "runs",
    recentActivity: "Recent activity",
    noActivity: "No activity yet — try a tool!",
    balance: "balance",
    jumpBack: "Jump back in",
    reasons: {
      signup_bonus: "Signup bonus",
      purchase: "Credits purchased",
      tool_usage: "Tool usage",
      refund: "Automatic refund",
      revoke: "Revoked (refund)",
    },
    packSuffix: "pack",
    revokedLabel: "Purchase revoked (refunded)",
  },
  billing: {
    title: "Billing",
    subtitle:
      "Credit packs are one-time purchases processed by Creem. Credits never expire.",
    notConfigured:
      "Payments are not configured yet (missing Creem API keys). Set CREEM_API_KEY and product IDs in your environment to enable checkout.",
    creditsAvailable: "credits available",
    buy: "Buy",
    history: "Purchase history",
    noPurchases: "No purchases yet.",
    successTitle: "Payment received",
    paidTitle: "Payment confirmed",
    paidSubtitle: "Thank you! Your credits are being added to your account.",
    justBought: "just bought: {pack} — {credits} credits",
    waiting:
      "If your new credits aren't visible yet, refresh in a few seconds — confirmation arrives via webhook.",
    waitingPoll: "Waiting for payment confirmation… (balance: {balance})",
    added: "{credits} credits added — balance {balance}",
    goDashboard: "Go to dashboard",
    historyCta: "Billing history",
    support: "Questions about a charge? Email us from",
    supportLink: "the support address on our privacy page",
  },
  toasts: {
    notEnoughCredits: "Not enough credits",
    notEnoughCreditsDesc:
      "{message} — top up on the pricing page.",
    buyCreditsAction: "Buy credits",
    pleaseLogIn: "Please log in first",
    authFailed: "Login failed — check your email and password",
    checkoutFailed: "Could not start checkout",
    networkError: "Network error, please retry",
  },
  upload: {
    selectImages: "Please select image files",
    onlyFirst: "Only the first {limit} image(s) were used",
    tooLarge: '"{name}" exceeds {mb} MB',
    filesSelected: "{count} file(s) selected",
  },
  legal: {
    privacyTitle: "Privacy Policy",
    termsTitle: "Terms of Service",
    templateNote:
      "This is a template policy. Replace bracketed placeholders and have counsel review before relying on it. You can generate a policy tailored to your own business with our",
    generatorLink: "Privacy Policy Generator",
    lastUpdated: "Last updated: {date}",
  },
};
