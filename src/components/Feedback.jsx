import React, { useState } from 'react';
import { Send, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import Sidebar from './Sidebar';
import Footer from './Footer';
import SEO from './SEO';

// Get your free access key at https://web3forms.com (enter support@chesskon.com)
const WEB3FORMS_KEY = '7b3cde24-737b-435e-8f9c-da70e71e3ac2';

const CATEGORIES = [
  { id: 'bug', label: 'Bug Report', emoji: '🐛' },
  { id: 'feature', label: 'Feature Request', emoji: '💡' },
  { id: 'other', label: 'Other', emoji: '💬' },
];

const Feedback = () => {
  const [category, setCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | success | error

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');

    const categoryLabel = CATEGORIES.find((c) => c.id === category)?.label || 'General';

    const formData = new FormData();
    formData.append("access_key", WEB3FORMS_KEY);
    formData.append("subject", `[ChessKon ${categoryLabel}] ${subject}`);
    formData.append("from_name", "ChessKon Feedback Form");
    formData.append("category", categoryLabel);
    formData.append("message", message);

    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (data.success) {
        setStatus('success');
        setCategory('');
        setSubject('');
        setMessage('');
      } else {
        setStatus('error');
      }
    } catch {
      setStatus('error');
    }
  };

  const isValid = category && subject.trim() && message.trim() && status !== 'sending';

  return (
    <div className="flex flex-col xl:flex-row select-none" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="Contact ChessKon" description="Contact the ChessKon team to share bug reports, feature requests, feedback, or general questions about the platform." />
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto styled-scroll">
        <div className="flex-1" style={{ padding: '48px 24px' }}>
          <div style={{ maxWidth: 640, margin: '0 auto' }}>
            {/* Header */}
            <div style={{ marginBottom: 36 }}>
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
                Feedback
              </h1>
              <p style={{ fontSize: 15, lineHeight: '24px', color: 'rgba(255,255,255,0.5)' }}>
                Help us improve ChessKon. Report a bug, request a feature, or share your thoughts.
              </p>
            </div>

            {/* Success message */}
            {status === 'success' && (
              <div
                className="flex items-center"
                style={{
                  gap: 12,
                  padding: '16px 20px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(34,197,94,0.1)',
                  border: '1px solid rgba(34,197,94,0.3)',
                  marginBottom: 24,
                }}
              >
                <CheckCircle style={{ width: 20, height: 20, color: '#22c55e', flexShrink: 0 }} />
                <span style={{ fontSize: 14, color: '#22c55e', fontWeight: 500 }}>
                  Thank you! Your feedback has been sent successfully.
                </span>
              </div>
            )}

            {/* Error message */}
            {status === 'error' && (
              <div
                className="flex items-center"
                style={{
                  gap: 12,
                  padding: '16px 20px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(239,68,68,0.1)',
                  border: '1px solid rgba(239,68,68,0.3)',
                  marginBottom: 24,
                }}
              >
                <AlertCircle style={{ width: 20, height: 20, color: '#ef4444', flexShrink: 0 }} />
                <span style={{ fontSize: 14, color: '#ef4444', fontWeight: 500 }}>
                  Something went wrong. Please try again later.
                </span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="flex flex-col" style={{ gap: 24 }}>
              {/* Category */}
              <div className="flex flex-col" style={{ gap: 8 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>
                  Category
                </label>
                <div className="flex flex-wrap" style={{ gap: 10 }}>
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => { setCategory(cat.id); setStatus('idle'); }}
                      className="transition-all duration-150"
                      style={{
                        padding: '10px 20px',
                        borderRadius: 12,
                        border: category === cat.id
                          ? '1.5px solid #dab9ff'
                          : '1.5px solid rgba(255,255,255,0.1)',
                        backgroundColor: category === cat.id
                          ? 'rgba(218,185,255,0.1)'
                          : 'var(--bg-panel)',
                        color: category === cat.id ? '#dab9ff' : 'rgba(255,255,255,0.6)',
                        fontFamily: 'var(--font-body)',
                        fontSize: 14,
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {cat.emoji} {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Subject */}
              <div className="flex flex-col" style={{ gap: 8 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>
                  Subject
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => { setSubject(e.target.value); setStatus('idle'); }}
                  placeholder="Brief summary of your feedback"
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(255,255,255,0.1)',
                    backgroundColor: 'var(--bg-panel)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 15,
                    outline: 'none',
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'rgba(218,185,255,0.4)')}
                  onBlur={(e) => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
                />
              </div>

              {/* Message */}
              <div className="flex flex-col" style={{ gap: 8 }}>
                <label style={{ fontSize: 14, fontWeight: 600, color: 'rgba(255,255,255,0.7)' }}>
                  Message
                </label>
                <textarea
                  value={message}
                  onChange={(e) => { setMessage(e.target.value); setStatus('idle'); }}
                  placeholder="Describe the bug, feature, or your thoughts in detail..."
                  rows={6}
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    border: '1.5px solid rgba(255,255,255,0.1)',
                    backgroundColor: 'var(--bg-panel)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-body)',
                    fontSize: 15,
                    outline: 'none',
                    resize: 'vertical',
                    minHeight: 140,
                    transition: 'border-color 0.15s',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'rgba(218,185,255,0.4)')}
                  onBlur={(e) => (e.target.style.borderColor = 'rgba(255,255,255,0.1)')}
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={!isValid}
                className="flex items-center justify-center transition-all duration-150"
                style={{
                  gap: 10,
                  padding: '14px 24px',
                  borderRadius: 14,
                  border: 'none',
                  backgroundImage: isValid
                    ? 'linear-gradient(138deg, #dab9ff 0%, #bb86fc 100%)'
                    : 'none',
                  backgroundColor: isValid ? undefined : 'rgba(255,255,255,0.08)',
                  color: isValid ? '#2a0053' : 'rgba(255,255,255,0.3)',
                  fontFamily: 'var(--font-body)',
                  fontSize: 15,
                  fontWeight: 600,
                  cursor: isValid ? 'pointer' : 'not-allowed',
                  alignSelf: 'flex-start',
                }}
              >
                {status === 'sending' ? (
                  <Loader2 style={{ width: 18, height: 18, animation: 'spin 1s linear infinite' }} />
                ) : (
                  <Send style={{ width: 18, height: 18 }} />
                )}
                {status === 'sending' ? 'Sending...' : 'Send Feedback'}
              </button>
            </form>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
};

export default Feedback;
