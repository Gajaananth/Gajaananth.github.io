import { SOCIALS } from "../data/socials";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-socials">
        {SOCIALS.map((s) => (
          <a
            key={s.id}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className="footer-social-link"
            aria-label={s.label}
          >
            <svg className="footer-social-icon" aria-hidden="true">
              <use xlinkHref={`/icons.svg#${s.icon}`} />
            </svg>
          </a>
        ))}
      </div>
      <p>&copy; {new Date().getFullYear()} Gajaananth. Designed for modern digital experiences.</p>
    </footer>
  );
}
