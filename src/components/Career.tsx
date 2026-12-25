import "./styles/Career.css";

const Career = () => {
  return (
    <div className="career-section section-container">
      <div className="career-container">
        <h2>
          My career <span>&</span>
          <br /> experience
        </h2>
        <div className="career-info">
          <div className="career-timeline">
            <div className="career-dot"></div>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Video Editor</h4>
                <h5>Yash Tribe</h5>
              </div>
              <h3>2022</h3>
            </div>
            <p>
              Edited engaging video content with a focus on strong pacing, clean
              cuts, music sync, and audience retention across multiple formats.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Video Editor</h4>
                <h5>Hidden Gem Production</h5>
              </div>
              <h3>2023</h3>
            </div>
            <p>
              Crafted narrative-driven edits and event highlights, combining
              sound design, motion graphics, and storytelling to bring projects
              to life.
            </p>
          </div>
          <div className="career-info-box">
            <div className="career-info-in">
              <div className="career-role">
                <h4>Freelance Video Editor &amp; Motion Designer</h4>
                <h5>Independent</h5>
              </div>
              <h3>NOW</h3>
            </div>
            <p>
              Partnering directly with infotainment creators, mortgage advisors,
              and event brands to deliver high-impact edits and custom motion
              design.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Career;
