import React from 'react';
import SEO from './SEO';
import Sidebar from './Sidebar';
import Footer from './Footer';

const sections = [
  {
    title: '1. Introduction',
    content: 'Welcome to chesskon.com ("we", "our", "us", or the "Service"). These Terms of Service ("Terms") constitute a legally binding agreement between you and Chesskon regarding your use of our website. By accessing or using the Service, you confirm that you have read, understood, and agree to be bound by these Terms. If you do not agree, please refrain from using our platform.',
  },
  {
    title: '2. Description of Service',
    content: 'Chesskon provides accessible chess tools, including game analysis powered by Stockfish 18, an interactive opening trainer, and a puzzle page. The Service is completely free to use and requires no account creation, login, or registration. We reserve the right to modify, update, or discontinue any part of the Service at any time without prior notice.',
  },
  {
    title: '3. Privacy and Local Data Storage',
    content: 'We are committed to a strict zero-data-collection policy regarding your personal information:',
    bullets: [
      { bold: 'No Server Storage:', text: ' We do not collect, track, or store any personal data, accounts, or emails on our servers.' },
      { bold: 'Local Progress Saving:', text: ' Any progress you make (such as in the opening trainer) is saved exclusively locally within your own web browser\'s storage.' },
      { bold: 'Data Loss:', text: ' Because your data is stored solely on your device, clearing your browser history, cache, or local storage will permanently delete your progress. We have no way to restore or recover this data for you.' },
    ],
  },
  {
    title: '4. User Content and Game Analysis',
    bullets: [
      { text: 'When you upload chess games or PGN files to utilize our analysis tools, the data is processed temporarily to provide the requested analysis.' },
      { text: 'We do not save, record, or store your uploaded games or PGNs on our servers.' },
      { text: 'You confirm that any files you upload do not infringe on any third-party rights, and you retain full ownership of any data you input into the Service.' },
    ],
  },
  {
    title: '5. Acceptable Use',
    content: 'To ensure a fast and reliable environment for all users, you agree not to:',
    bullets: [
      { text: 'Interfere with, disrupt, or place an unreasonable burden on our servers or infrastructure.' },
      { text: 'Use automated scripts, scrapers, or bots to mass-analyze games in a way that impacts our platform\'s performance.' },
      { text: 'Upload malicious software or assist others in illegal activities.' },
      { text: 'Attempt to access underlying systems or infrastructure that you are not authorized to view.' },
    ],
  },
  {
    title: '6. Third-Party Services',
    content: 'We may utilize third-party providers strictly for basic web hosting and infrastructure. Additionally, our platform may contain links to third-party websites. We are not responsible for the availability, accuracy, or privacy practices of these external services.',
  },
  {
    title: '7. Disclaimers and Limitation of Liability',
    bullets: [
      { bold: '"As Is" Basis:', text: ' Our services and analysis tools are provided "as is" and "as available" without any warranties, express or implied. We do not guarantee uninterrupted access, error-free operation, or that using the platform will guarantee improvements to your chess rating.' },
      { bold: 'Liability Cap:', text: ' To the fullest extent permitted by law, Chesskon and its affiliates shall not be liable for any indirect, incidental, special, consequential, or punitive damages, or any loss of progress, data, or profits arising from your use of or inability to use the Service.' },
    ],
  },
  {
    title: '8. Modifications to Terms',
    content: 'We reserve the right to update or modify these Terms at any time. Material changes will be indicated by updating the "Effective Date" at the top of this document. Your continued use of the Service after any updates constitutes your acceptance of the revised Terms.',
  },
  {
    title: '9. Governing Law',
    content: 'These Terms shall be governed by and construed in accordance with the laws of Nigeria. Any disputes arising from these Terms will be resolved exclusively in the competent courts of Nigeria.',
  },
  {
    title: '10. Contact Us',
    content: (
      <>
        If you have any questions or concerns regarding these Terms, please contact us at:{' '}
        <a
          href="mailto:contact@chesskon.com"
          style={{ color: '#dab9ff', textDecoration: 'none' }}
          className="hover:underline"
        >
          contact@chesskon.com
        </a>
      </>
    ),
  },
];

const TermsOfService = () => {
  return (
    <div className="flex flex-col lg:flex-row select-none" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="Terms of Service" description="Read the Terms of Service for using Chesskon.com, our ad-free, data-respecting chess trainer platform." />
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto styled-scroll">
        {/* Content */}
        <div className="flex-1" style={{ padding: '48px 24px' }}>
          <div style={{ maxWidth: 780, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ marginBottom: 40 }}>
              <h1
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontSize: 36,
                  fontWeight: 700,
                  color: '#dab9ff',
                  marginBottom: 8,
                  lineHeight: 1.2,
                }}
              >
                Terms of Service
              </h1>
              <p style={{ fontSize: 14, color: 'rgba(255,255,255,0.45)' }}>
                Effective Date: March 25, 2026
              </p>
            </div>

            {/* Sections */}
            <div className="flex flex-col" style={{ gap: 32 }}>
              {sections.map((section, i) => (
                <div key={i}>
                  <h2
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontSize: 20,
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                      marginBottom: 12,
                    }}
                  >
                    {section.title}
                  </h2>

                  {section.content && (
                    <p style={{ fontSize: 15, lineHeight: '26px', color: 'rgba(255,255,255,0.65)' }}>
                      {section.content}
                    </p>
                  )}

                  {section.bullets && (
                    <ul style={{ margin: section.content ? '12px 0 0' : 0, paddingLeft: 20, listStyleType: 'disc' }}>
                      {section.bullets.map((bullet, j) => (
                        <li
                          key={j}
                          style={{
                            fontSize: 15,
                            lineHeight: '26px',
                            color: 'rgba(255,255,255,0.65)',
                            marginBottom: 8,
                          }}
                        >
                          {bullet.bold && (
                            <span style={{ fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>
                              {bullet.bold}
                            </span>
                          )}
                          {bullet.text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <Footer />
      </main>
    </div>
  );
};

export default TermsOfService;
