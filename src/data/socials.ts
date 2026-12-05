export interface SocialLink {
  id: string;
  label: string;
  href: string;
  icon: string;
}

export const SOCIALS: SocialLink[] = [
  { id: "github", label: "GitHub", href: "https://github.com/Gajaananth", icon: "github-icon" },
  { id: "linkedin", label: "LinkedIn", href: "https://www.linkedin.com/in/gajaananth/", icon: "linkedin-icon" },
  { id: "instagram", label: "Instagram", href: "https://www.instagram.com/gajaan08/", icon: "instagram-icon" },
  { id: "facebook", label: "Facebook", href: "https://www.facebook.com/gajaan8", icon: "facebook-icon" },
];
