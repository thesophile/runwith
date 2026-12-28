import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <div>
      <header className="home-header">
        <h1>Welcome to Runwith</h1>
        <p>Cloud Computing Platform for Advanced Python Libraries</p>
      </header>

      <div className="home-container">
        <h2>About Runwith</h2>
        <p>
          Runwith is a platform designed for running Python libraries in the cloud,
          enabling access to powerful libraries like Manim from anywhere.
        </p>

        <h2>Get Started</h2>
        <p>
          Start using Manim in the cloud today! Visit{' '}
          <Link to="/manim">manim.runwith.cloud</Link>
        </p>

        <h2>Available Libraries</h2>
        <div className="card-grid">
          <Link to="/manim" className="home-card">
            <img src="/img/placeholder.png" alt="Manim" />
            <h3>Manim</h3>
            <p>
              Mathematical animations powered by Python. Render videos directly in the
              cloud.
            </p>
          </Link>
        </div>
      </div>

      <footer className="home-footer">
        <p>&copy; 2026 Runwith. All rights reserved.</p>
      </footer>
    </div>
  );
}
