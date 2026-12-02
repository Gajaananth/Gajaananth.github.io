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
    demo: "https://gvcagro.vercel.app/",
    featured: true,
  },
  {
    id: "tradiq-zium-growthos",
    title: "Tradiq Zium GrowthOS",
    category: "Google Cloud AI Builder Cup 2026 | Retail and Commerce",
    tagline: "A multilingual retail copilot built for the Google Cloud AI Builder Cup 2026 competition.",
    description:
      "Submitted to the Retail and Commerce track under Intelligent Customer and Business Experiences, GrowthOS addresses challenges faced by Sri Lankan small businesses: multilingual customers, seasonal demand, weak local search visibility, and stock that is difficult to move.",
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
    category: "Grade 1 Admissions Tool",
    tagline: "A school finder used by St. Cecilia's Girls' College for Grade 1 admissions.",
    description:
      "The school uses it for Grade 1 admissions. It shows eligible government schools inside a circle centered on the applicant, with radius equal to the straight line distance from their address to St. Cecilia's.",
    problem:
      "Families applying for Grade 1 admission at St. Cecilia's need to review eligible government schools using a consistent distance reference.",
    solution:
      "The applicant's address is the circle's center, and the straight line distance from that address to St. Cecilia's sets its radius. The finder lists eligible government schools inside it.",
    features: [
      "Find government schools in Batticaloa for Grade 1 admissions",
      "Filter by school type and language medium",
      "Show eligible schools within the applicant centered reference circle",
      "Calculate straight line distance from the applicant's address",
      "Include live OpenStreetMap results when available",
      "Download admission reports as PDF or CSV",
    ],
    architecture: [
      "Frontend: React + TypeScript + Vite",
      "School data: maintained source list with geocoded coordinates",
      "Live search: eligible government schools from OpenStreetMap Overpass",
      "Distance: straight line reference circle and optional driving estimates",
      "Reports: downloadable PDF and CSV",
      "Deployment: Vercel",
    ],
    contribution:
      "Built the school data pipeline and Grade 1 admissions search, including verified coordinates, school eligibility filtering, distance results, and admission reports.",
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
    category: "Emergency SOS Prototype",
    tagline: "A prototype exploring ways to relay emergency SOS messages when networks fail.",
    description:
      "An experimental Flutter and Django project exploring local message storage, retrying SOS delivery, and fallback communication paths during network outages. It is a supportive concept, not a replacement for emergency services.",
    problem:
      "When you need help most, your phone might not have reliable internet. A single communication channel isn't enough for emergencies.",
    solution:
      "A mobile and backend prototype that explores layered fallback communication, local message storage, retries, and delivery acknowledgement.",
    features: [
      "Explore ten fallback communication paths",
      "Store SOS messages locally for retrying",
      "Explore delivery through available networks and nearby devices",
      "Acknowledge message delivery",
      "Supportive concept, not a replacement for emergency services",
    ],
    architecture: [
      "Mobile: Flutter",
      "Backend: Django + Python",
      "Communication: layered failsafe design",
      "Database: resilient message storage",
      "Focus: offline first and reliability",
    ],
    contribution:
      "Built the mobile app and backend prototype to explore the fail safe communication model.",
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
    category: "Company Website and 3D Brand Guide",
    tagline: "A company website for TRADIQ ZIUM TECHS featuring its animated ZIUM Alpha guide.",
    description:
      "A multi page website presenting the company's services and solutions, with an animated 3D ZIUM Alpha character that introduces the brand and responds to page interactions.",
    problem:
      "The company needed a digital home for its services and a distinctive way to introduce its brand.",
    solution:
      "A Next.js company site with service and solutions pages, an interactive 3D brand guide, and supporting authentication and contact flows.",
    features: [
      "Present AI, app, UI/UX, ERP, and custom software services",
      "Animated 3D ZIUM Alpha brand guide",
      "About, solutions, and contact pages",
      "Authentication and dashboard routes",
    ],
    architecture: [
      "Frontend: Next.js + React + TypeScript",
      "3D experience: React Three Fiber + Three.js",
      "Backend: Express + Prisma",
      "Database: PostgreSQL",
      "Deployment: Vercel",
    ],
    contribution:
      "Built the company site, its animated 3D brand guide, and supporting authentication and contact flows.",
    technologies: ["Next.js", "React", "Three.js", "Express", "Prisma", "PostgreSQL"],
    status: "Production",
    image: "/assets/projects/TRADIQ_ZIUM_TECH_Website.png",
    github: "https://github.com/Gajaananth/TRADIQ_ZIUM_TECHS",
    demo: "https://tradiqzium.vercel.app/",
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
    image: "/assets/projects/aurelia-coffee-preview.png",
    github: "https://github.com/Gajaananth/aurelia-coffee",
    demo: "https://aurelia-coffee-gajaananth08.web.app/",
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
    image: "/assets/projects/acceseries-preview.png",
    github: "https://github.com/Gajaananth/acceseries",
    demo: "https://acceseries.vercel.app/",
  },
  {
    id: "buyme-supermarket",
    title: "BuyMe Supermarket",
    category: "Multi App Grocery Delivery Prototype",
    tagline: "A multi app grocery delivery prototype for Batticaloa stores, with customer, rider, and admin workflows.",
    description:
      "A frontend prototype combining Flutter customer and rider apps, store tools, a web admin dashboard, and shared local mock data.",
    problem:
      "Local grocery orders involve separate product lists, customer requests and delivery coordination.",
    solution:
      "A multi app prototype that demonstrates customer ordering, store management, and rider workflows using shared local mock data.",
    features: [
      "Store and product browsing",
      "Customer, rider, and admin app workflows",
      "Store management and web dashboard",
      "Shared local mock data for products, inventory, and orders",
    ],
    architecture: [
      "Customer, rider, and admin apps: Flutter",
      "Admin web dashboard: Next.js + TypeScript",
      "Data: shared local mock data and repositories",
      "Deployment: Vercel preview",
    ],
    contribution:
      "Built a connected frontend prototype for customer, store, and delivery workflows.",
    technologies: ["Flutter", "React", "TypeScript", "Grocery"],
    status: "Prototype",
    image: "/assets/projects/buyme-preview.png",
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
    status: "Production",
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
    status: "Production",
    image: "/assets/projects/lanka-mushroom-preview.jpg",
    github: "https://github.com/Gajaananth/lanka_mushroom",
  },
];
