import RevealOnScroll from "../ui/RevealOnScroll";
import { badges } from "../data/badges";

const BADGES_URL = "https://www.credly.com/users/nadarasa-gajaananth/badges/credly";

export default function Badges() {
  return (
    <section id="badges" className="section">
      <div className="container">
        <RevealOnScroll className="section-header">
          <span className="heading-tag">Credentials</span>
          <h2>Google Cloud badges and skills.</h2>
        </RevealOnScroll>

        <div className="badges-grid">
          {badges.map((badge, index) => (
            <RevealOnScroll key={badge.id} delay={(index % 3) * 70}>
              <a className="badge-card glass-panel" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
                <div className="badge-art">
                  <img src={badge.image} alt="" loading="lazy" />
                </div>
                <div className="badge-copy">
                  <span>{badge.issuer}</span>
                  <h3>{badge.name}</h3>
                </div>
              </a>
            </RevealOnScroll>
          ))}
        </div>

        <RevealOnScroll className="badges-action">
          <a className="primary-button" href={BADGES_URL} target="_blank" rel="noopener noreferrer">
            View all Credly badges
          </a>
        </RevealOnScroll>
      </div>
    </section>
  );
}
