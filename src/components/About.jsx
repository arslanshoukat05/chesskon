import React from 'react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SEO from './SEO';

const About = () => {
  return (
    <div className="flex flex-col lg:flex-row" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="About Us" description="Learn why we built Chesskon, a free, interactive alternative for learning chess openings, tactics, and analysis." />
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto styled-scroll">
        <div className="flex-1" style={{ padding: '48px 24px' }}>
          <div style={{ maxWidth: 768, margin: '0 auto', fontFamily: 'var(--font-body)' }}>

            {/* Header */}
            <div style={{ marginBottom: 48 }}>
              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 42,
                  fontWeight: 700,
                  color: '#dab9ff',
                  marginBottom: 16,
                  lineHeight: 1.2,
                }}
              >
                About Chesskon: The Ultimate Free Chess Opening Trainer
              </h1>
              <p style={{ fontSize: 18, lineHeight: '28px', color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>
                Welcome to Chesskon.com! your ad-free, account-free toolkit for mastering the game of chess. We believe that building a bulletproof repertoire and analyzing your games shouldn't require a monthly subscription.
              </p>
            </div>

            {/* Content Sections */}
            <div className="flex flex-col" style={{ gap: 40 }}>

              {/* Why We Built Chesskon */}
              <section>
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
                  Why We Built Chesskon (The "Free Chessreps" Alternative)
                </h2>
                <div style={{ fontSize: 16, lineHeight: '26px', color: 'rgba(255,255,255,0.6)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p>
                    If you are serious about chess, you know that drilling openings line-by-line is the most effective way to gain an early advantage. Premium tools like Chessreps revolutionized this space by offering deep, interactive repertoire training. We loved the concept, but we hated the paywall.
                  </p>
                  <p>
                    We realized that players everywhere needed access to this kind of powerful, spaced-repetition training without having to pull out a credit card. So, we built our own version from the ground up and made it 100% free for the public.
                  </p>
                  <p style={{ fontWeight: 600, color: '#dab9ff' }}>
                    Chesskon gives you the exact same style of premium, interactive opening memorization, but without the premium price tag.
                  </p>
                </div>
              </section>

              {/* Master Chess Openings */}
              <section>
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
                  Master Chess Openings with All Variations
                </h2>
                <div style={{ fontSize: 16, lineHeight: '26px', color: 'rgba(255,255,255,0.6)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p>
                    Whether you are aiming to break out of the 400 ELO range or aggressively pushing past 1500, the opening phase dictates the flow of your game. Our platform is heavily optimized to help you learn chess openings and all their variations through active, hands-on practice.
                  </p>
                  <p>
                    Instead of just reading theory, you play the moves on the board. When your opponent deviates, you learn the exact punishment. From trapping opponents in the Scotch Gambit and Fried Liver Attack, to establishing rock-solid positions with the London System, the Alapin Sicilian, or the Bishop's Opening, our trainer ensures you never forget your lines.
                  </p>

                  <ul style={{ listStyleType: 'disc', paddingLeft: 24, marginTop: 8, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <li>
                      <strong style={{ color: '#fff' }}>Interactive Repertoire Builder:</strong> Drill your favorite openings move-by-move until they become pure muscle memory.
                    </li>
                    <li>
                      <strong style={{ color: '#fff' }}>Deep Variation Trees:</strong> Don't just learn the main lines. Explore sidelines, traps, and complex variations so you are never caught off guard.
                    </li>
                    <li>
                      <strong style={{ color: '#fff' }}>Zero Data Tracking:</strong> Your opening progress is saved locally directly in your browser. We don't track your data or require a login.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Beyond the Openings */}
              <section>
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#ffffff', marginBottom: 16 }}>
                  Beyond the Openings
                </h2>
                <div style={{ fontSize: 16, lineHeight: '26px', color: 'rgba(255,255,255,0.6)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p>
                    While our opening trainer is the core of Chesskon, we built a complete ecosystem to help you level up every aspect of your game:
                  </p>
                  <ul style={{ listStyleType: 'disc', paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <li>
                      <strong style={{ color: '#fff' }}>World-Class Game Analysis:</strong> Drop in your PGNs and analyze your games using the immense calculating power of Stockfish 18. Find your blunders, discover missed brilliancies, and understand the engine's top evaluations.
                    </li>
                    <li>
                      <strong style={{ color: '#fff' }}>Tactics & Puzzles:</strong> Sharpen your board vision and calculation skills on our dedicated puzzle page, designed to train your tactical eye for those critical middle-game moments.
                    </li>
                  </ul>
                </div>
              </section>

              {/* Our Mission */}
              <section
                style={{
                  padding: 32,
                  borderRadius: 16,
                  backgroundColor: 'rgba(218,185,255,0.05)',
                  border: '1px solid rgba(218,185,255,0.1)',
                  marginTop: 16,
                }}
              >
                <h2 style={{ fontSize: 24, fontWeight: 700, color: '#dab9ff', marginBottom: 16 }}>
                  Our Mission
                </h2>
                <p style={{ fontSize: 16, lineHeight: '26px', color: 'rgba(255,255,255,0.8)', marginBottom: 16 }}>
                  Chesskon.com was built by chess enthusiasts, for chess enthusiasts. Our mission is simple: provide the absolute best, fastest, and most accessible chess training tools on the web, completely free of charge.
                </p>
                <p style={{ fontSize: 18, fontWeight: 700, color: '#ffffff', textAlign: 'center', marginTop: 24 }}>
                  No sign-ups. No subscriptions. Just pure chess.
                </p>
              </section>

            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default About;
