import { useCallback, useEffect, useRef, useState } from "react";
import {
  MdArrowBack,
  MdArrowForward,
  MdOpenInNew,
  MdVolumeOff,
  MdVolumeUp,
} from "react-icons/md";
import "./styles/Work.css";

interface VideoProject {
  id: number;
  title: string;
  category: string;
  duration: string;
  format: string;
  resolution: string;
  orientation: "portrait" | "landscape";
  video: string;
  driveId: string;
  description: string;
  tools: string[];
}

const projects: VideoProject[] = [
  {
    id: 1,
    title: "Indian Product Feature",
    category: "Infotainment · Brand Reel",
    duration: "0:58",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/1.mp4",
    driveId: "1vTWxrGLG_eFF1T-JbIGDd38IiaLsk31H",
    description:
      "Crisp outdoor talking-head reel built around clean pacing, kinetic white captions, and a punchy product hook designed to hold viewer attention.",
    tools: ["Premiere Pro", "Kinetic Captions", "Pacing & Cuts"],
  },
  {
    id: 2,
    title: "Raagam × Kripa Feature",
    category: "Event & Brand Highlight",
    duration: "1:15",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/2.mp4",
    driveId: "1VQ7fX1DjtgwVroC7_zUpf7uc7lvSPaa2",
    description:
      "Warm conversational showcase for Raagam and Kripa, blending smooth multi-subject cuts, subtle branding overlays, and emotional music rhythm.",
    tools: ["Premiere Pro", "Color Grading", "Storytelling"],
  },
  {
    id: 3,
    title: "Super Baby — Sci-Fi Explainer",
    category: "Infotainment · Motion Design",
    duration: "1:19",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/4.mp4",
    driveId: "1PjHvABNYYXD446ZVaqRk-Oap-LQdfuXA",
    description:
      "Playful infotainment explainer combining stylized visual composites, speed-line motion graphics, and snappy subtitle timing that brings ideas to life.",
    tools: ["After Effects", "Compositing", "Sound Design"],
  },
  {
    id: 4,
    title: "Fundmaster: First Home Buyer",
    category: "Mortgage Advisor · Story Edit",
    duration: "2:09",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/5.mp4",
    driveId: "1feqQInzjqIuB7UoD8oMt81T4j2ozVtsq",
    description:
      "Whiteboard-led mortgage breakdown turning 5% deposit and loan numbers into a relatable first-home-buyer story with pill captions and brand overlays.",
    tools: ["Premiere Pro", "Animated Captions", "Storytelling"],
  },
  {
    id: 5,
    title: "Fundmaster: Mortgage Explained",
    category: "Mortgage Advisor · Reel",
    duration: "0:57",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/6.mp4",
    driveId: "1ie3gqIlg1SzYz3_M0ZXUpNyz5_LfkuyJ",
    description:
      "Fast-paced under-a-minute real estate & mortgage explainer featuring office walkthrough framing, clean visual props, and retention-focused cuts.",
    tools: ["Premiere Pro", "After Effects", "Pacing & Cuts"],
  },
  {
    id: 6,
    title: "Fundmaster: Skyline Feature",
    category: "Brand Story · 4K Vertical",
    duration: "0:45",
    format: "4K 9:16",
    resolution: "2160×3840",
    orientation: "portrait",
    video: "/videos/7.mp4",
    driveId: "1rOp4Dew3CwyxNzhLRZFDPIOZ_vfP-t_1",
    description:
      "Crisp 4K vertical outdoor showcase shot overlooking the city skyline, graded for rich skies and cut to elevate brand presence and community warmth.",
    tools: ["Premiere Pro", "Color Grading", "4K Workflow"],
  },
  {
    id: 7,
    title: "Long-Term Strategy for 2026",
    category: "Mortgage Advisor · Strategy",
    duration: "1:30",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/8.mp4",
    driveId: "19X3gMtxkIzOlnXb2Q5Xo-p8yeDAwyIP_",
    description:
      "Clear, authority-building talking-head reel with styled blue pill subtitles, tight jump-cut flow, and clean brand framing for financial planning.",
    tools: ["Premiere Pro", "Animated Captions", "Sound Design"],
  },
  {
    id: 8,
    title: "Barfoot & Thompson Spotlight",
    category: "Real Estate · Co-Brand Feature",
    duration: "1:40",
    format: "9:16 Vertical",
    resolution: "1080×1920",
    orientation: "portrait",
    video: "/videos/9.mp4",
    driveId: "1y4hRrVPEoUKvwcSA1b3iuix1WXEmghuO",
    description:
      "Co-branded outdoor real estate feature starring Aman Badesha and Rajat Agarwal with bold lower-third name titles, clean cuts, and polished audio.",
    tools: ["Premiere Pro", "After Effects", "Title Design"],
  },
  {
    id: 9,
    title: "8 Legal Notices — Full Story",
    category: "Long-Form Infotainment",
    duration: "5:31",
    format: "4K Widescreen",
    resolution: "4096×2160",
    orientation: "landscape",
    video: "/videos/3.mp4",
    driveId: "1PMo9_aFijljzpS0CBfUzk1Rwa4v1M_9A",
    description:
      "Full 4K studio-shot narrative featuring animated kinetic typography, bold stat callouts, and tension-building pacing across a 5.5-minute deep dive.",
    tools: ["Premiere Pro", "After Effects", "Motion Graphics"],
  },
];

const Work = () => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [direction, setDirection] = useState<"next" | "prev">("next");

  const activeProject = projects[activeIndex];
  const driveViewUrl = `https://drive.google.com/file/d/${activeProject.driveId}/view?usp=sharing`;

  const goTo = useCallback(
    (nextIdx: number) => {
      const wrapped = (nextIdx + projects.length) % projects.length;
      if (wrapped === activeIndex) return;
      setDirection(nextIdx > activeIndex ? "next" : "prev");
      setActiveIndex(wrapped);
    },
    [activeIndex]
  );

  // Track whether #work is visible so autoplay pauses offscreen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.2 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  // Auto-play active video while #work is in view; pause offscreen
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    if (isInView) {
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          if (!video.muted) {
            video.muted = true;
            setIsMuted(true);
            video.play().catch(() => {});
          }
        });
      }
    } else {
      video.pause();
    }
  }, [activeIndex, isInView, isMuted]);

  // Allow Left/Right arrow keys when #work is in view
  useEffect(() => {
    if (!isInView) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") goTo(activeIndex + 1);
      else if (e.key === "ArrowLeft") goTo(activeIndex - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isInView, activeIndex, goTo]);

  return (
    <section
      className={`work-section${isInView ? " work-in-view" : ""}`}
      id="work"
      ref={sectionRef}
    >
      <div className="work-container section-container">
        <div className="work-header">
          <h2>
            My <span>Work</span>
          </h2>
          <div className="work-header-right">
            <span className="work-counter">
              <strong>{String(activeIndex + 1).padStart(2, "0")}</strong> /{" "}
              {String(projects.length).padStart(2, "0")}
            </span>
            <div className="work-nav">
              <button
                type="button"
                className="work-nav-btn"
                onClick={() => goTo(activeIndex - 1)}
                aria-label="Previous project"
                data-cursor="disable"
              >
                <MdArrowBack />
              </button>
              <button
                type="button"
                className="work-nav-btn"
                onClick={() => goTo(activeIndex + 1)}
                aria-label="Next project"
                data-cursor="disable"
              >
                <MdArrowForward />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="work-stage-wrap">
        <div className="work-container section-container">
          <article
            key={activeProject.id}
            className={`work-single work-single-${activeProject.orientation} work-dir-${direction}${
              isInView ? " is-active" : ""
            }`}
          >
            <div className="work-info">
              <div className="work-line-mask">
                <div className="work-meta-top work-hero-rise work-delay-1">
                  <span className="work-index">
                    {String(activeProject.id).padStart(2, "0")}
                  </span>
                  <span className="work-badge">
                    {activeProject.format} · {activeProject.duration}
                  </span>
                </div>
              </div>

              <div className="work-line-mask">
                <p className="work-category work-hero-rise work-delay-2">
                  {activeProject.category}
                </p>
              </div>

              <div className="work-line-mask">
                <h3 className="work-title-text work-hero-rise work-delay-3">
                  {activeProject.title}
                </h3>
              </div>

              <div className="work-line-mask">
                <p className="work-desc work-hero-rise work-delay-4">
                  {activeProject.description}
                </p>
              </div>

              <div className="work-line-mask">
                <div className="work-tools-block work-hero-rise work-delay-5">
                  <h4>Tools &amp; Focus</h4>
                  <div className="work-tags">
                    {activeProject.tools.map((tool) => (
                      <span className="work-tag" key={tool}>
                        {tool}
                      </span>
                    ))}
                  </div>
                  <a
                    href={driveViewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="work-drive-link"
                    data-cursor="disable"
                  >
                    Full quality on Google Drive <MdOpenInNew />
                  </a>
                </div>
              </div>
            </div>

            <div className={`work-media work-media-${activeProject.orientation}`}>
              <video
                ref={videoRef}
                key={activeProject.video}
                src={activeProject.video}
                autoPlay={isInView}
                muted={isMuted}
                loop
                playsInline
                controls
                preload={isInView ? "auto" : "metadata"}
                data-cursor="disable"
              />
              <button
                type="button"
                className="work-mute-btn"
                onClick={() => setIsMuted((prev) => !prev)}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                data-cursor="disable"
              >
                {isMuted ? <MdVolumeOff /> : <MdVolumeUp />}
              </button>
            </div>
          </article>
        </div>
      </div>

      <div className="work-container section-container">
        <div className="work-footer-controls">
          <button
            type="button"
            className="work-nav-btn work-footer-nav-btn"
            onClick={() => goTo(activeIndex - 1)}
            aria-label="Previous project"
            data-cursor="disable"
          >
            <MdArrowBack />
          </button>

          <div className="work-dots" role="tablist" aria-label="Projects">
            {projects.map((project, idx) => (
              <button
                key={project.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Project ${project.id}: ${project.title}`}
                className={`work-dot${idx === activeIndex ? " is-current" : ""}`}
                onClick={() => goTo(idx)}
                data-cursor="disable"
              />
            ))}
          </div>

          <button
            type="button"
            className="work-nav-btn work-footer-nav-btn"
            onClick={() => goTo(activeIndex + 1)}
            aria-label="Next project"
            data-cursor="disable"
          >
            <MdArrowForward />
          </button>
        </div>
      </div>
    </section>
  );
};

export default Work;
