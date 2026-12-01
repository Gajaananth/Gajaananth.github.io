export interface Project {
  id: string;
  title: string;
  category: string;
  tagline: string;
  description: string;
  problem: string;
  solution: string;
  features: string[];
  architecture: string[];
  contribution: string;
  technologies: string[];
  status: "Production" | "In Development" | "Prototype" | "Experimental";
  image: string;
  github: string;
  demo?: string;
  relatedRepositories?: { label: string; url: string }[];
  imageFit?: "contain";
  featured?: boolean;
}

export const projects: Project[] = [
  {
    id: "gvc-agro",
    title: "GVC Agro",
    category: "Finance Management Platform",
    tagline: "A full stack finance platform for managing loans, savings, customers, and branches.",
    description:
      "Production software for managing customer relationships, loan operations, savings tracking, and operational reporting for finance businesses.",
    problem:
      "Finance businesses waste time on fragmented systems and manual tracking. There's no single place to see customer records, loan schedules, payments, or generate reports.",
    solution:
      "A web application with clear dashboards, customer management, loan and savings workflows, payment tracking, and reports. Built for operators to see what's happening at a glance.",
    features: [
      "Customer, loan, and savings management",
      "Dashboard summaries and transaction visibility",
      "Automated due reminders and late fee logic",
      "Role based access for operational teams",
      "Financial reporting and audit oriented views",
    ],
    architecture: [
      "Frontend: React + Vite + TypeScript",
      "Backend: Node.js + Express + TypeScript",
      "Database: Supabase PostgreSQL",
      "Auth: JWT + role based access control",
      "Deployment: Vercel frontend + Render backend",
    ],
    contribution:
      "I designed and built the frontend, implemented the role based workflows, and connected everything to the backend and reporting systems.",
    technologies: ["React", "TypeScript", "Node.js", "PostgreSQL", "Supabase"],
    status: "Production",
    image: "/assets/gvc-logo.png",
    github: "https://github.com/Gajaananth/GVC_frontend",
    relatedRepositories: [
      { label: "Backend source", url: "https://github.com/Gajaananth/GVC_backend" },
    ],
    demo: "https://gvcgro.vercel.app/",
    featured: true,
  },
  {
    id: "tradiq-zium-growthos",
    title: "Tradiq Zium GrowthOS",
    category: "Google Cloud AI Builder Cup 2026 | Retail and Commerce",
    tagline: "Built for Google's AI Builder Cup to help Sri Lankan retailers reach customers and make smarter stock decisions.",
    description:
      "Created for the Retail and Commerce track, GrowthOS addresses challenges faced by Sri Lankan small businesses: multilingual customers, seasonal demand, weak local search visibility, and stock that is difficult to move.",
    problem:
      "Small retailers often lack the marketing support to reach customers in several languages, appear in local search, and decide what to promote around seasonal demand.",
    solution:
      "GrowthOS turns product margins, stock, sales velocity, and Sri Lankan festivals into clear priorities, then helps merchants create localized campaigns, improve discovery, and plan next steps with Gemini.",
    features: [
      "Prioritize products using margins, stock, sales, and festival dates",
      "Draft campaigns in English, Sinhala, Tamil, Singlish, and Tanglish",
      "Create local search content for Google Search and Maps",
      "Review campaigns before sharing through WhatsApp",
      "Use clear scoring recommendations when Gemini is unavailable",
    ],
    architecture: [
      "Frontend: React + TypeScript + Vite",
      "Backend: Node.js + Express",
      "Database: PostgreSQL",
      "AI: Gemini with validated output and deterministic fallback",
      "Deployment: Firebase Hosting",
      "Competition: Google Cloud AI Builder Cup 2026",
      "Track: Retail and Commerce, Intelligent Customer and Business Experiences",
    ],
    contribution:
      "Built this hackathon submission around product scoring, multilingual campaign creation, local search tools, and a Gemini powered retail strategist.",
    technologies: ["React", "TypeScript", "Node.js", "Gemini", "Firebase"],
    status: "Prototype",
    image: "/assets/projects/growthos-logo.png",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/TZGrowthOs",
    demo: "https://tradiq-zium-growthos.web.app/",
    featured: true,
  },
  {
    id: "school-finder",
    title: "Grade 1 School Finder",
    category: "Education Search Tool",
    tagline: "A school search tool used by St. Cecilia's Girls' College for Grade 1 admissions.",
    description:
      "Developed and deployed for St. Cecilia's Girls' College, this tool helps families compare nearby government schools using mapped locations and distance calculations.",
    problem:
      "Families need a clear way to identify eligible government schools within a defined distance of the reference school.",
    solution:
      "A searchable, map based school list built from maintained records and real geocoding results.",
    features: [
      "Search government school records in Batticaloa",
      "Filter using available school type and Grade 1 metadata",
      "Calculate distance from the reference school",
      "Use live OpenStreetMap results when available",
      "Keep a source list and report unmatched school records",
    ],
    architecture: [
      "Frontend: React + TypeScript + Vite",
      "School data: maintained source list with geocoded coordinates",
      "Live search: OpenStreetMap Overpass API",
      "Deployment: Vercel",
    ],
    contribution:
      "Built the school data pipeline and search experience, including coordinate validation and distance based results.",
    technologies: ["React", "TypeScript", "Vercel", "OpenStreetMap", "Geocoding"],
    status: "Production",
    image: "/assets/projects/school-finder-logo.png",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/Scl_Finder_TZT",
    demo: "https://stcgc.vercel.app/",
    featured: true,
  },
  {
    id: "tzit-education-erp-lms",
    title: "TZIT Education ERP + LMS",
    category: "Education Management Platform",
    tagline: "A unified platform for education administration and online learning.",
    description:
      "A full stack education platform that brings ERP workflows and learning tools together across a React frontend and separate backend.",
    problem:
      "Education teams need one place to manage learner records, teaching workflows, and online course activity.",
    solution:
      "A web application that combines education management pages with course, assessment, and student learning workflows.",
    features: [
      "Student and teacher management",
      "Attendance and course workflows",
      "Online exams, grading, and certificates",
      "Fees, messaging, and reports",
      "Role based application routes",
    ],
    architecture: [
      "Frontend: React + TypeScript + Vite",
      "Backend: separate TypeScript service",
      "Source repositories: frontend and backend linked below",
      "Deployment: Vercel frontend",
    ],
    contribution:
      "Built the education platform as a coordinated frontend and backend project, covering administration and learning workflows.",
    technologies: ["React", "TypeScript", "Node.js", "Education ERP", "LMS"],
    status: "Prototype",
    image: "/assets/projects/tzit-erp-logo.png",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/TZT_Frontend",
    relatedRepositories: [
      { label: "Backend source", url: "https://github.com/Gajaananth/TZT_LMS_backend" },
    ],
    demo: "https://tzt-lms-frontend.vercel.app/",
  },
  {
    id: "selva-nadhanam",
    title: "Selva NaDhanam",
    category: "Mobile + Resilience App",
    tagline: "An emergency communication app built to work when connectivity is unreliable.",
    description:
      "A mobile and backend system for emergency response. Designed to send SOS messages reliably and coordinate rescue response even when internet is spotty.",
    problem:
      "When you need help most, your phone might not have reliable internet. A single communication channel isn't enough for emergencies.",
    solution:
      "A mobile app that combines multiple fallback communication methods. The backend coordinates response and makes sure messages get through no matter what.",
    features: [
      "SOS communication that works offline",
      "Multiple redundant communication paths",
      "Clear emergency response workflows",
      "Message delivery confirmation",
      "Designed for high stress scenarios",
    ],
    architecture: [
      "Mobile: Flutter",
      "Backend: Django + Python",
      "Communication: layered failsafe design",
      "Database: resilient message storage",
      "Focus: offline first and reliability",
    ],
    contribution:
      "I built the mobile app, designed the emergency workflows, and developed the backend to handle redundant communication reliably.",
    technologies: ["Flutter", "Django", "Python", "SOS", "Resilient UX"],
    status: "Prototype",
    image: "/assets/projects/SelvaNaDhanam.jpg",
    github: "https://github.com/Gajaananth/Selva_NaDhanam",
    featured: true,
  },
  {
    id: "karuppu",
    title: "Karuppu",
    category: "AI Application",
    tagline: "An AI powered workspace for managing tasks and automating repetitive work.",
    description:
      "A product that helps you manage work tasks and automate repetitive workflows using AI. Built to reduce manual busywork and keep you focused.",
    problem:
      "Teams spend too much time on repetitive tasks, context switching, and manual coordination. There's no single place to manage tasks with AI assistance.",
    solution:
      "A workspace where you manage tasks, automate workflows with AI, and get support for decisions. The frontend and backend work together to reduce friction.",
    features: [
      "Task and workflow management",
      "AI powered automation for repetitive work",
      "Clear task focused interface",
      "Workflow context and history",
      "Team ready structure",
    ],
    architecture: [
      "Frontend: React + TypeScript",
      "Backend: Node.js and orchestration",
      "AI integration: automation and suggestions",
      "Database: task and workflow storage",
      "Deployment: Vercel ready",
    ],
    contribution:
      "I designed the task and workflow system, built the interface, and implemented the AI automation logic.",
    technologies: ["React", "TypeScript", "AI", "Workflow UI", "Vercel"],
    status: "In Development",
    image: "/assets/karuppu-logo.png",
    github: "https://github.com/Gajaananth/MAbuddyv2",
    demo: "https://m-abuddyv2.vercel.app/",
    featured: true,
  },
  {
    id: "tradiq-zium",
    title: "TRADIQ ZIUM TECHS",
    category: "Fullstack Web Platform",
    tagline: "A web platform for a technology company to present services and brand.",
    description:
      "A full stack website for a tech company. Presents services clearly, tells the story of what they do, and leaves visitors understanding what to work with them on.",
    problem:
      "Tech companies need a web presence that shows what they actually do, not generic marketing speak. Visitors should know what problems you solve.",
    solution:
      "A responsive website with clear service descriptions, project examples, and focused messaging. Built on a solid full stack foundation.",
    features: [
      "Professional service presentation",
      "Clear information architecture",
      "Case studies and project showcase",
      "Responsive on all devices",
      "Fast and reliable performance",
    ],
    architecture: [
      "Frontend: React + Vite",
      "Backend: Full stack service structure",
      "Styling: responsive modern design",
      "Deployment: Vercel",
      "CMS ready for content updates",
    ],
    contribution:
      "I built the frontend, designed the information flow, and set up the full stack deployment.",
    technologies: ["React", "TypeScript", "Vercel", "Fullstack", "UI Design"],
    status: "Production",
    image: "/assets/projects/TRADIQ_ZIUM_TECH_Website.png",
    github: "https://github.com/Gajaananth/TRADIQ_ZIUM_TECHS",
    demo: "https://tradiqzium.vercel.app/",
  },
  {
    id: "zium-companion",
    title: "ZIUM Companion",
    category: "AI Experience",
    tagline: "An AI powered support assistant that helps users understand products.",
    description:
      "A conversational AI assistant for product support. Answers questions, guides users through features, and helps them get value from the product.",
    problem:
      "Support tickets take time. Users get stuck and don't know where to find help. You need a way to answer common questions instantly.",
    solution:
      "A conversational interface powered by AI. Users ask questions in natural language and get helpful guidance immediately.",
    features: [
      "Conversational support interface",
      "AI powered answers",
      "Product feature guidance",
      "Instant help for common questions",
      "Learns from support interactions",
    ],
    architecture: [
      "Frontend: conversational UI",
      "Backend: Python + FastAPI",
      "AI: language model integration",
      "Database: support knowledge store",
      "API driven design",
    ],
    contribution:
      "I designed the conversation flow, built the frontend interface, and integrated the AI backend.",
    technologies: ["Python", "AI", "FastAPI", "Prototype"],
    status: "Experimental",
    image: "/assets/projects/ZIUM_Companion.png",
    github: "https://github.com/Gajaananth/TRADIQ_ZIUM_TECHS",
  },
  {
    id: "aurelia-coffee",
    title: "Aurelia Coffee",
    category: "Interactive Coffee Storefront",
    tagline: "A cinematic 3D storefront that brings coffee origins, products and ordering together.",
    description:
      "An immersive coffee brand experience with custom 3D scenes, origin stories and a curated product collection.",
    problem:
      "Specialty coffee brands need more than a standard product grid to express their craft and the stories behind each origin.",
    solution:
      "A visual storefront that guides visitors from coffee origins and tasting notes to the product collection and order flow.",
    features: [
      "Interactive 3D coffee scenes",
      "Coffee origin details and tasting notes",
      "Curated product collection",
      "Online order flow",
    ],
    architecture: [
      "Frontend: React + Vite",
      "3D scenes: custom Three.js components",
      "Orders: Cloudflare Worker",
      "Hosting: Firebase",
    ],
    contribution:
      "Built the storefront, custom 3D coffee scenes and order handling flow.",
    technologies: ["React", "Three.js", "Firebase", "Cloudflare"],
    status: "In Development",
    image: "/assets/projects/aurelia-coffee.svg",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/aurelia-coffee",
    demo: "https://aurelia-coffee.vercel.app/",
  },
  {
    id: "acceseries",
    title: "Acceseries Retail Operations",
    category: "Retail Operations Platform",
    tagline: "A store operations app for products, stock, sales, customers and instalments.",
    description:
      "A retail operations app backed by Supabase and Cloudflare Workers for managing the daily work of an accessories store.",
    problem:
      "Retail teams need product stock, sales, customer balances and instalment payments to stay in sync.",
    solution:
      "A connected workspace with product and customer records, stock movement, sales, receipts and payment schedules.",
    features: [
      "Product catalog and stock movement",
      "Cash and instalment sales",
      "Payment collection, receipts and invoices",
      "Staff permissions, reports and activity history",
    ],
    architecture: [
      "Frontend: React + Vite + TypeScript",
      "API: Hono on Cloudflare Workers",
      "Data: Supabase Auth and PostgreSQL",
      "Access: Row Level Security",
    ],
    contribution:
      "Built the retail workflows from product and stock management through sales, collections and printed receipts.",
    technologies: ["React", "TypeScript", "Hono", "Cloudflare", "Supabase"],
    status: "In Development",
    image: "/assets/projects/acceseries-logo.svg",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/acceseries",
    demo: "https://acceseries.vercel.app/",
  },
  {
    id: "buyme-supermarket",
    title: "BuyMe Supermarket",
    category: "Grocery Delivery Platform",
    tagline: "A grocery platform for browsing products and ordering from local Batticaloa stores.",
    description:
      "A multi store project connecting customer ordering, rider operations, store tools and shared product data for Batticaloa.",
    problem:
      "Local grocery orders involve separate product lists, customer requests and delivery coordination.",
    solution:
      "A shared platform for shopping across stores, managing products and coordinating customer and rider workflows.",
    features: [
      "Store and product browsing",
      "Customer sign in and order flow",
      "Rider operations and delivery updates",
      "Shared catalog and inventory data",
    ],
    architecture: [
      "Customer and rider apps: Flutter",
      "Store tools: web application",
      "Shared product and order models",
      "Deployment: Vercel storefront",
    ],
    contribution:
      "Built a connected grocery experience for customers, stores and delivery operations.",
    technologies: ["Flutter", "React", "TypeScript", "Grocery"],
    status: "In Development",
    image: "/assets/projects/buyme-card.svg",
    imageFit: "contain",
    github: "https://github.com/Gajaananth/supermarket",
    demo: "https://supermarket-admin-web.vercel.app/",
  },
  {
    id: "cakebloom",
    title: "Cake Bloom",
    category: "Online Cake Store",
    tagline: "A cake storefront for browsing collections and placing celebration orders.",
    description:
      "A full stack cake shop with a React storefront, an Express API and Supabase services for products and orders.",
    problem:
      "Customers need a simple way to explore cake designs and make orders for birthdays, weddings and other events.",
    solution:
      "A polished shop experience with product galleries and ordering tools supported by a separate backend.",
    features: [
      "Cake and celebration collections",
      "Product galleries and custom order details",
      "Cart and checkout flows",
      "Supabase backed product and order data",
    ],
    architecture: [
      "Frontend: React + Vite",
      "Backend: Node.js + Express",
      "Data: Supabase",
      "Deployment: Vercel",
    ],
    contribution:
      "Built the storefront and connected product, cart and order flows to the backend.",
    technologies: ["React", "Node.js", "Express", "Supabase"],
    status: "In Development",
    image: "/assets/projects/cakebloom-hero.jpg",
    github: "https://github.com/Gajaananth/cakebloom",
    demo: "https://cakebloom.vercel.app/",
  },
  {
    id: "lanka-mushroom",
    title: "Lanka Mushroom",
    category: "Food and Agriculture Storefront",
    tagline: "A product site for locally grown mushrooms and mushroom based foods.",
    description:
      "A retail website presenting fresh and dried mushrooms, snacks, sauces and other products from a local mushroom business.",
    problem:
      "Local food producers need a simple way to present their products and help customers place enquiries.",
    solution:
      "A product focused site with clear categories, business information and direct contact options.",
    features: [
      "Fresh and dried mushroom products",
      "Snacks, sauces and seasoning",
      "Business story and product details",
      "Direct enquiry links",
    ],
    architecture: [
      "Frontend: React + Vite",
      "Motion: Framer Motion",
      "Contact: WhatsApp and Facebook",
      "Product imagery and category pages",
    ],
    contribution:
      "Built the product presentation and contact experience for a local mushroom business.",
    technologies: ["React", "JavaScript", "Vite", "Framer Motion"],
    status: "In Development",
    image: "/assets/projects/lanka-mushroom-preview.jpg",
    github: "https://github.com/Gajaananth/lanka_mushroom",
  },
];
