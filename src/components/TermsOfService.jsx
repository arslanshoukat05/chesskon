import React from 'react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SEO from './SEO';

const TermsOfService = () => {
  return (
    <div className="flex flex-col xl:flex-row" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="Terms of Service" description="Read the Chesskon terms of service for the rules, responsibilities, and usage terms of the platform." />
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
                Terms of Service
              </h1>
              <p style={{ fontSize: 18, lineHeight: '28px', color: 'rgba(255,255,255,0.6)', fontWeight: 500, maxWidth: 600, margin: '0 auto' }}>
                Last Updated: March 2026
              </p>
            </div>

            <div className="flex flex-col gap-12">
              <section className="flex flex-col gap-6 p-8 rounded-2xl bg-[#1b1c1d] border border-white/5">
                <div style={{ fontSize: 16, lineHeight: '28px', color: 'rgba(255,255,255,0.7)', display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p>By using ChessKon (chesskon.com), you agree to these Terms of Service. If you do not agree, please do not use the platform.</p>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>1. Description of Service</h3>
                    <p>ChessKon is a free, browser-based chess training and analysis platform. We provide access to chess engines, opening courses, and puzzle trainers.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>2. Acceptable Use</h3>
                    <p>ChessKon relies on open-source tools and public APIs to function. By using our site, you agree not to:</p>
                    <ul className="list-disc pl-6 flex flex-col gap-2 mt-2">
                      <li>Use automated scripts, bots, or scrapers to spam the analysis board or rapidly ping the third-party APIs connected to our platform.</li>
                      <li>Attempt to reverse-engineer, decompile, or disrupt the site's architecture.</li>
                      <li>Use the platform for any illegal activities.</li>
                    </ul>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>3. Third-Party API Fair Use</h3>
                    <p>Our platform integrates with public APIs (such as Lichess and Chess.com) to fetch your games and retrieve cloud evaluations. You agree that your use of these features is subject to the fair use policies and Terms of Service of those respective platforms. We reserve the right to throttle or disable features if they cause excessive load on these public resources.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>4. Disclaimer of Warranties</h3>
                    <p>ChessKon is provided on an "AS IS" and "AS AVAILABLE" basis. Because our chess engine runs locally on your device, performance and accuracy may vary based on your hardware capabilities. We do not guarantee uninterrupted uptime, bug-free performance, or that the engine will always find the best move.</p>
                  </div>
                  <div>
                    <h3 style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 8 }}>5. Limitation of Liability</h3>
                    <p>To the maximum extent permitted by law, ChessKon and its creators shall not be liable for any indirect, incidental, special, or consequential damages resulting from the use or inability to use the platform.</p>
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

export default TermsOfService;
