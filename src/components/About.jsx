import React from 'react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SEO from './SEO';

const PolicySection = ({ title, date, children }) => (
  <section className="flex flex-col gap-6 p-8 rounded-2xl bg-[#1b1c1d] border border-white/5">
    <div>
      <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: 32, fontWeight: 700, color: '#dab9ff', marginBottom: date ? 8 : 0 }}>
        {title}
      </h2>
      {date && <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>Last Updated: {date}</p>}
    </div>
    <div style={{ fontSize: 16, lineHeight: '28px', color: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: 16 }}>
      {children}
    </div>
  </section>
);

const About = () => {
  return (
    <div className="flex flex-col xl:flex-row" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="About ChessKon" description="Learn about ChessKon, our mission to keep chess training free, and the open-source projects that power the platform." />
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto styled-scroll">
        <div className="flex-1" style={{ padding: '48px 24px' }}>
          <div style={{ maxWidth: 860, margin: '0 auto', fontFamily: 'var(--font-body)' }}>

            {/* Header */}
            <div style={{ marginBottom: 48, textAlign: 'center' }}>
              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 48,
                  fontWeight: 800,
                  color: '#ffffff',
                  marginBottom: 16,
                  lineHeight: 1.2,
                }}
              >
                About Us
              </h1>
              <p style={{ fontSize: 18, lineHeight: '28px', color: 'rgba(255,255,255,0.6)', fontWeight: 500, maxWidth: 600, margin: '0 auto' }}>
                Everything you need to know about ChessKon, who we are.
              </p>
            </div>

            <div className="flex flex-col gap-12">

              {/* About Us */}
              <PolicySection title="Our Story">
                <p>At ChessKon, we believe that grandmaster-level chess preparation shouldn't be locked behind a paywall.</p>
                <p>Chess has experienced a massive global boom, but the tools required to truly improve—deep engine analysis, comprehensive opening trees, and tactical evaluations—are often heavily restricted or prohibitively expensive. We set out to change that.</p>
                <p>ChessKon is built on a simple philosophy: high-level chess analysis should be free, fast, and accessible to everyone.</p>
                <p>We built this platform from the ground up using modern web technologies to bring desktop-class engine power directly into your browser. There are no logins, no paywalls, and no intrusive trackers. Whether you are reviewing a recent tournament game, studying complex opening lines, or sharpening your tactics, ChessKon provides an unrestricted environment to elevate your game.</p>
                <p style={{ fontWeight: 600, color: '#dab9ff' }}>Focus on your moves. We'll handle the rest.</p>
              </PolicySection>

              {/* Credits & Acknowledgements */}
              <PolicySection title="Credits & Acknowledgements">
                <p>ChessKon stands on the shoulders of giants. Our platform is made possible by the incredible work of the open-source community and the broader chess world. We are deeply grateful to the following projects and organizations:</p>
                <div className="flex flex-col gap-4 mt-2">
                  <p><strong>Stockfish:</strong> The heart of our local analysis. Stockfish is the world’s strongest open-source chess engine, allowing us to bring top-tier evaluation directly to your browser.</p>
                  <p><strong>Lichess.org:</strong> An incredible champion of open-source chess. We utilize their public APIs for cloud evaluations, opening explorer data, and endgame tablebases.</p>
                  <p><strong>Chess.com:</strong> For providing public API access that allows our users to seamlessly import and review their recently played games.</p>
                  <p><strong>React & The Frontend Ecosystem:</strong> ChessKon's interface is built with modern tools including React, Vite, and Tailwind CSS, allowing for a smooth, responsive, and beautiful user experience.</p>
                  <p><strong>Chess Libraries:</strong> We utilize open-source libraries like chess.js for game logic and react-chessboard for our board rendering.</p>
                  <p><strong>Icons & Visuals:</strong> Interface iconography is provided by the excellent open-source Solar-Icons.</p>
                </div>
                <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                  <p style={{ fontStyle: 'italic', color: 'rgba(255,255,255,0.5)', fontSize: 14 }}>ChessKon is an independent project and is not officially affiliated with Lichess, Chess.com, or the Stockfish development team.</p>
                </div>
              </PolicySection>

            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default About;
