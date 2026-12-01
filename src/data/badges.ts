export interface Badge {
  id: string;
  name: string;
  issuer: string;
  image: string;
}

export const badges: Badge[] = [
  {
    id: "cloud-vision",
    name: "Analyze Images with the Cloud Vision API",
    issuer: "Google Cloud",
    image: "/assets/badges/cloud-vision.png",
  },
  {
    id: "iam-roles",
    name: "Configure Service Accounts and IAM Roles for Google Cloud",
    issuer: "Google Cloud",
    image: "/assets/badges/iam-roles.png",
  },
  {
    id: "speech-language",
    name: "Implement Speech and Language Solutions with Pre trained APIs",
    issuer: "Google Cloud",
    image: "/assets/badges/speech-language.png",
  },
  {
    id: "cloud-compute",
    name: "The Basics of Google Cloud Compute",
    issuer: "Google Cloud",
    image: "/assets/badges/cloud-compute.png",
  },
  {
    id: "document-ai",
    name: "Automate Data Capture at Scale with Document AI",
    issuer: "Google Cloud",
    image: "/assets/badges/document-ai.png",
  },
  {
    id: "ai-studio",
    name: "Develop AI Powered Prototypes in Google AI Studio",
    issuer: "Google Cloud",
    image: "/assets/badges/ai-studio.png",
  },
  {
    id: "appsheet",
    name: "App Building with AppSheet",
    issuer: "Google Cloud",
    image: "/assets/badges/appsheet.png",
  },
  {
    id: "bigquery",
    name: "Derive Insights from BigQuery Data",
    issuer: "Google Cloud",
    image: "/assets/badges/bigquery.png",
  },
  {
    id: "apps-script-appsheet",
    name: "Develop with Apps Script and AppSheet",
    issuer: "Google Cloud",
    image: "/assets/badges/apps-script-appsheet.png",
  },
];
