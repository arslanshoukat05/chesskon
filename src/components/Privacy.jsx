import React from 'react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SEO from './SEO';

const Privacy = () => {
  return (
    <div className="flex flex-col xl:flex-row" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="Privacy Policy" description="Read the Chesskon privacy policy to understand how data, local storage, and website usage are handled." />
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
                Privacy Policy
              </h1>
              <p style={{ fontSize: 18, lineHeight: '28px', color: 'rgba(255,255,255,0.6)', fontWeight: 500, maxWidth: 600, margin: '0 auto' }}>
                Last Updated: March 2026
              </p>
            </div>

            <div className="flex flex-col gap-12">
              <section className="flex flex-col gap-6 p-8 rounded-2xl bg-[#1b1c1d] border border-white/5">
                <div style={{ fontSize: 16, lineHeight: '28px', color: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p>Welcome to ChessKon (chesskon.com). We built this platform to respect your privacy entirely. Because of how our technology is designed, we collect as little information as possible.</p>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>1. Data We Do Not Collect</h3>
                    <p><strong>No Accounts:</strong> We do not require you to create an account, log in, or provide a password.</p>
                    <p><strong>No Tracking:</strong> We do not use Google Analytics, tracking pixels, or third-party advertising cookies to follow you across the internet.</p>
                    <p><strong>No Databases:</strong> We do not store your game history, analysis results, or opening preparation on our servers.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>2. How Your Data is Processed (Local Processing)</h3>
                    <p>ChessKon operates almost entirely within your web browser. When you analyze a game, the heavy lifting—including the chess engine evaluations—happens directly on your device. This means your private preparation and analysis stay on your machine.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>3. Third-Party Services and APIs</h3>
                    <p>To provide certain features (like fetching your past games or accessing opening explorers), ChessKon's interface makes direct, secure requests from your browser to public APIs provided by third parties.</p>
                    <p><strong>Chess.com & Lichess:</strong> If you use the game import features, your browser will fetch your public game data directly from Chess.com or Lichess.org.</p>
                    <p>We do not intercept, store, or sell this data. Your interactions with these public endpoints are governed by the respective privacy policies of Lichess and Chess.com.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>4. Changes to this Policy</h3>
                    <p>If we ever decide to introduce accounts or server-side saving, we will update this policy and prominently notify users on the site.</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default Privacy;
