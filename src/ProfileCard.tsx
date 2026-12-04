import { useEffect, useState } from "react";
import "./ProfileCard.css";

const EMAIL = "santi.pan@gmail.com";
const CV_URL = `${process.env.PUBLIC_URL}/cv/Santiago-Pan-Carneiro-CV.pdf`;
const LINKEDIN_URL = "https://www.linkedin.com/in/santiagopancarneiro";
const GITHUB_URL = "https://github.com/santiago-pan";
const SOURCE_URL = "https://github.com/santiago-pan/galaxy-canvas";

const FLIGHT_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "KeyW",
  "KeyS",
  "KeyA",
  "KeyD",
]);

const SKILLS = [
  "Engineering leadership",
  "Solution architecture",
  "AWS & cloud",
  "AI / LLM platforms",
  "TypeScript · React · Node.js",
  "Computer vision",
];

// The landing card for visitors (mostly recruiters). It starts open and
// folds down to the essentials once someone starts flying, so it doesn't
// cover the view; "More" opens it again.
export default function ProfileCard() {
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (FLIGHT_KEYS.has(e.code)) {
        setCompact(true);
        window.removeEventListener("keydown", onKeyDown);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section
      className={`profile${compact ? " profile--compact" : ""}`}
      aria-label="About Santiago Pan Carneiro"
    >
      <h1>Santiago Pan Carneiro</h1>
      <p className="profile-role">
        Technology Leader · Engineering, Architecture &amp; AI
      </p>
      <p className="profile-meta">
        Technical Lead at Foundever · Alkmaar, Netherlands
      </p>

      {!compact && (
        <>
          <p className="profile-pitch">
            20+ years turning R&amp;D into products and building the teams
            behind them, from computer vision for driver-assistance systems
            and portable medical devices to enterprise customer-experience
            platforms. Today I lead a 14-engineer organisation at Foundever,
            setting architecture and technology direction, modernising
            platforms and driving AI adoption.
          </p>

          <ul className="profile-skills" aria-label="Skills">
            {SKILLS.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>

          <p className="profile-history">
            <span>Previously</span> Sykes Digital Services · CTO at Trabajo
            Próximo · Technical Research Director at IMAXDI · ADAS computer
            vision at CTAG
          </p>
          <p className="profile-history">
            <span>Worked in</span> Spain, Taiwan and the Netherlands ·
            English &amp; Spanish
          </p>
        </>
      )}

      <div className="profile-actions">
        <a className="profile-button profile-button--primary" href={`mailto:${EMAIL}`}>
          Email me
        </a>
        <a className="profile-button" href={CV_URL} target="_blank" rel="noreferrer">
          Download CV
        </a>
        <a className="profile-button" href={LINKEDIN_URL} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a className="profile-button" href={GITHUB_URL} target="_blank" rel="noreferrer">
          GitHub
        </a>
      </div>

      {!compact && (
        <p className="profile-credit">
          The background is a 3D starfield I built from scratch on canvas
          <span className="profile-credit-keys">, so try the arrow keys</span>.{" "}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer">
            Source
          </a>
        </p>
      )}

      <button
        type="button"
        className="profile-toggle"
        onClick={() => setCompact((c) => !c)}
        aria-expanded={!compact}
      >
        {compact ? "More about me" : "Hide"}
      </button>
    </section>
  );
}
