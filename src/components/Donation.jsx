import React, { useState, useEffect, useRef } from 'react';
import SEO from './SEO';
import Sidebar from './Sidebar';
import Footer from './Footer';
import { BarChart3, BookOpen, ShieldCheck, Swords, Medal, UserPlus, Volume2, VolumeX } from 'lucide-react';
import backgroundAudio from '../assets/Audio.mp3';

const FEATURES = [
  {
    icon: BarChart3,
    title: 'UNLIMITED Game Analysis',
    desc: 'The giants charge you for the truth. We give it to you for free. Stockfish 18+ runs on our hardware, not yours, providing world-class depth without limits.',
    iconBg: 'rgba(218,185,255,0.1)',
    iconColor: '#dab9ff',
  },
  {
    icon: BookOpen,
    title: '29 Masterful Opening Courses',
    desc: 'Every single variation is entirely unlocked. From the depths of the Sicilian Najdorf to the complexities of the Ruy Lopez, study like a GM without a paywall.',
    iconBg: 'rgba(70,245,224,0.1)',
    iconColor: '#46f5e0',
  },
  {
    icon: ShieldCheck,
    title: 'Zero Data Harvesting',
    desc: 'No logins. No signups. No tracking. We believe your games belong to you. We store no cookies and sell no profiles. Your focus stays on the 64 squares.',
    iconBg: 'rgba(218,185,255,0.1)',
    iconColor: '#dab9ff',
  },
  {
    icon: Swords,
    title: 'Daily Puzzles & Practice',
    desc: 'Sharpen your tactical sword every day, completely free. Thousands of hand-curated puzzles designed to improve your pattern recognition instantly.',
    iconBg: 'rgba(70,245,224,0.1)',
    iconColor: '#46f5e0',
  },
];

const Donation = () => {
  const [isPlaying, setIsPlaying] = useState(true);
  const audioRef = useRef(null);

  useEffect(() => {
    // Initialize audio
    const audio = new Audio(backgroundAudio);
    audio.volume = 0.3;
    audio.loop = true;
    audioRef.current = audio;

    // Try to autoplay
    const playAudio = async () => {
      try {
        await audio.play();
        setIsPlaying(true);
      } catch (err) {
        setIsPlaying(false);
        // Autoplay blocked by browser. Start on first interaction.
        const enableAudio = async () => {
          try {
            await audio.play();
            setIsPlaying(true);
          } catch (e) { }
          document.removeEventListener('click', enableAudio);
          document.removeEventListener('keydown', enableAudio);
          document.removeEventListener('scroll', enableAudio);
        };

        document.addEventListener('click', enableAudio);
        document.addEventListener('keydown', enableAudio);
        document.addEventListener('scroll', enableAudio, { passive: true });
      }
    };

    playAudio();

    // Cleanup on unmount
    return () => {
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  const toggleSound = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(err => console.error("Playback failed:", err));
      }
      setIsPlaying(!isPlaying);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row select-none" style={{ minHeight: '100vh', backgroundColor: 'var(--bg-root)', color: '#fff' }}>
      <SEO title="Support Us" description="Support Chesskon's mission to keep powerful chess opening training and Stockfish analysis 100% free forever." />
      <Sidebar />
      <main
        className="flex-1 overflow-y-auto styled-scroll"
        style={{ maxHeight: '100vh', minWidth: 0, position: 'relative' }}
      >
        {/* Sound Toggle Button */}
        <button
          onClick={toggleSound}
          style={{
            position: 'absolute',
            top: 24,
            right: 24,
            zIndex: 100,
            width: 48,
            height: 48,
            borderRadius: '50%',
            background: 'rgba(218,185,255,0.1)',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(218,185,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            color: isPlaying ? '#dab9ff' : '#cdc3d4',
          }}
          title={isPlaying ? "Mute Background Music" : "Unmute Background Music"}
        >
          {isPlaying ? <Volume2 size={24} /> : <VolumeX size={24} />}
        </button>

        {/* ═══ Hero Section ═══ */}
        <section
          style={{
            position: 'relative',
            width: '100%',
            height: 'clamp(500px, 60vw, 870px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {/* Background layers */}
          <div style={{ position: 'absolute', inset: 0 }}>
            {/* Ambient glow */}
            <div
              style={{
                position: 'absolute',
                top: '25%',
                left: '50%',
                transform: 'translateX(-50%)',
                width: 600,
                height: 600,
                background: 'rgba(218,185,255,0.2)',
                borderRadius: 9999,
                filter: 'blur(60px)',
              }}
            />
            {/* Chess image */}
            <img
              alt=""
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuCFLtgUGWt5ETq-5gRVqoLNdrPovrVixpHZiDc_XOuw9JcdYip8b0WjVfqlY-jZYI8_lVEMuzckJLjMFk_FGBkX8tMmY1McbMDZcKfhafplAhpvWsWYrhwBHiGOeI5xiilad76UBJMb43-kCt9sG_wVu_JwhqCAqabfegX-Q-BI8z0f5HPGa6fNbOdJaPbNVjeowQFo26YbNtArXaCkjQ1docaWn0o0tSJ2RLgV01QKcntoNzCGFwep18LbnZFY4672UKTgjTEJzGkP"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                opacity: 0.4,
                mixBlendMode: 'luminosity',
              }}
            />
            {/* Gradient overlays */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to top, #121314, rgba(18,19,20,0.8) 50%, rgba(18,19,20,0))',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(to right, #121314, rgba(18,19,20,0) 50%, #121314)',
              }}
            />
          </div>

          {/* Hero content */}
          <div
            style={{
              position: 'relative',
              zIndex: 1,
              maxWidth: 1024,
              width: '100%',
              padding: '0 24px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            {/* Badge */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '7px 17px',
                borderRadius: 9999,
                border: '1px solid rgba(218,185,255,0.3)',
                background: 'rgba(218,185,255,0.12)',
                backdropFilter: 'blur(10px)',
                marginBottom: 24,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 11,
                  color: '#dab9ff',
                  textTransform: 'uppercase',
                  letterSpacing: '2.2px',
                }}
              >
                The Digital Sanctuary
              </span>
            </div>

            {/* Title */}
            <h1
              style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: 800,
                fontSize: 'clamp(36px, 7vw, 96px)',
                lineHeight: 1,
                letterSpacing: '-0.05em',
                color: '#e3e2e3',
                margin: '0 0 24px',
              }}
            >
              Liberate the{' '}
              <span style={{ color: '#dab9ff', fontStyle: 'italic' }}>Board!</span>
            </h1>

            {/* Subtitle */}
            <p
              style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: 300,
                fontSize: 'clamp(16px, 2.2vw, 30px)',
                lineHeight: 1.2,
                color: '#cdc3d4',
                maxWidth: 768,
                margin: '0 0 40px',
              }}
            >
              The Chesskon Crusade Needs YOU to fight corporate paywalls and keep grandmaster tools free for everyone.
            </p>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', justifyContent: 'center' }}>
              <a
                href="#founding-champion"
                className="hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(218,185,255,0.6)] transition-all duration-300"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '12px 28px',
                  borderRadius: 9999,
                  backgroundImage: 'linear-gradient(135deg, #dab9ff 0%, #bb86fc 100%)',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: 15,
                  color: '#2a0053',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                Join the Crusade
              </a>
              <a
                href="#why-we-are-free"
                className="hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(218,185,255,0.3)] transition-all duration-300"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '12px 28px',
                  borderRadius: 9999,
                  border: '1px solid rgba(218,185,255,0.4)',
                  background: 'rgba(218,185,255,0.05)',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: 15,
                  color: '#dab9ff',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                View our Arsenal
              </a>
            </div>
          </div>
        </section>

        {/* ═══ The Message Section ═══ */}
        <section
          style={{
            background: '#121314',
            padding: 'clamp(48px, 7vw, 96px) clamp(24px, 9vw, 128px)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 32, maxWidth: 1024, margin: '0 auto' }}>
            <p
              style={{
                fontFamily: 'var(--font-heading)',
                fontWeight: 600,
                fontSize: 'clamp(20px, 1.8vw, 24px)',
                lineHeight: '39px',
                color: '#dab9ff',
                margin: 0,
              }}
            >
              Brothers and Sisters of the Board,
            </p>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'clamp(15px, 1.4vw, 18px)',
                lineHeight: '29px',
                color: '#cdc3d4',
                margin: 0,
              }}
            >
              For too long, the ancient secrets of chess have been locked behind subscription models and data-harvesting machines. The &ldquo;titans&rdquo; of our industry treat your improvement as a commodity, charging you for the very analysis that should be your birthright.
            </p>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'clamp(15px, 1.4vw, 18px)',
                lineHeight: '29px',
                color: '#cdc3d4',
                margin: 0,
              }}
            >
              Chesskon was built as a sanctuary&mdash;a place where the engine is always running, the courses are always open, and your privacy is never for sale. We don&rsquo;t want your data. We want your brilliance.
            </p>
            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: 'clamp(15px, 1.4vw, 18px)',
                lineHeight: '29px',
                color: '#cdc3d4',
                margin: 0,
                fontStyle: 'italic',
              }}
            >
              But a sanctuary requires a foundation. To keep these gates open to the world without ever charging a cent for a single feature, we rely on the strength of our community. This is not just a platform; it is a movement to democratize mastery.
            </p>
          </div>
        </section>

        {/* ═══ Arsenal Section ═══ */}
        <section
          id="why-we-are-free"
          style={{
            background: '#0d0e0f',
            padding: 'clamp(48px, 7vw, 96px) clamp(24px, 4vw, 56px)',
          }}
        >
          <div style={{ maxWidth: 1152, margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 64 }}>
            {/* Section heading */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', textAlign: 'center', width: '100%' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 800,
                  fontSize: 'clamp(28px, 2.8vw, 36px)',
                  lineHeight: '40px',
                  letterSpacing: '-0.9px',
                  color: '#e3e2e3',
                  margin: 0,
                }}
              >
                Our Liberated Arsenal
              </h2>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 16,
                  lineHeight: '24px',
                  color: '#cdc3d4',
                  margin: 0,
                }}
              >
                Features other platforms charge for. We give them freely.
              </p>
            </div>

            {/* Feature cards grid */}
            <div
              className="donation-grid"
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 24,
                width: '100%',
              }}
            >
              {FEATURES.map((feat) => (
                <div
                  key={feat.title}
                  style={{
                    background: '#1f2021',
                    borderRadius: 12,
                    padding: 40,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 24,
                  }}
                >
                  {/* Icon */}
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: 8,
                      background: feat.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <feat.icon style={{ width: 24, height: 24, color: feat.iconColor }} />
                  </div>

                  {/* Title */}
                  <h3
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 700,
                      fontSize: 20,
                      lineHeight: '28px',
                      color: '#e3e2e3',
                      margin: 0,
                    }}
                  >
                    {feat.title}
                  </h3>

                  {/* Description */}
                  <p
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 16,
                      lineHeight: '26px',
                      color: '#cdc3d4',
                      margin: 0,
                    }}
                  >
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ CTA / Founding Champion Section ═══ */}
        <section
          id="founding-champion"
          style={{
            background: '#121314',
            padding: 'clamp(48px, 7vw, 96px) 24px',
          }}
        >
          <div
            style={{
              position: 'relative',
              overflow: 'hidden',
              background: 'rgb(120 0 255 / 6%)',
              backdropFilter: 'blur(10px)',
              border: '1px solid rgba(218,185,255,0.2)',
              borderRadius: 24,
              padding: 'clamp(40px, 6vw, 81px)',
              maxWidth: 1232,
              margin: '0 auto',
            }}
          >
            {/* Glow effects */}
            <div
              style={{
                position: 'absolute',
                top: -96,
                right: -96,
                width: 384,
                height: 384,
                background: 'rgba(166, 132, 255, 0.5)',
                borderRadius: 9999,
                filter: 'blur(200px)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: -96,
                left: -96,
                width: 384,
                height: 384,
                background: 'rgba(173, 70, 255, 0.5)',
                borderRadius: 9999,
                filter: 'blur(200px)',
              }}
            />

            {/* Content */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              {/* Medal icon */}
              <div style={{ marginBottom: 24 }}>
                <Medal style={{ width: 50, height: 50, color: '#dab9ff' }} />
              </div>

              {/* Heading */}
              <h2
                style={{
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 800,
                  fontSize: 'clamp(28px, 3.8vw, 48px)',
                  lineHeight: 1,
                  color: '#e3e2e3',
                  margin: '0 auto 24px',
                  maxWidth: 768,
                }}
              >
                Will you be the founding champion that keeps the gates of Chesskon open to the world?
              </h2>

              {/* Subtitle */}
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 'clamp(15px, 1.4vw, 18px)',
                  lineHeight: '28px',
                  color: '#cdc3d4',
                  margin: '0 auto 48px',
                  maxWidth: 672,
                }}
              >
                Your contribution covers server costs, high-performance engine maintenance, and development of new courses for the entire global community.
              </p>

              {/* Support button */}
              <a
                href="mailto:support@chesskon.com"
                className="hover:-translate-y-1 hover:shadow-[0_8px_20px_-6px_rgba(218,185,255,0.6)] transition-all duration-300"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  padding: '14px 32px',
                  borderRadius: 9999,
                  backgroundImage: 'linear-gradient(135deg, #dab9ff 0%, #bb86fc 100%)',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-heading)',
                  fontWeight: 700,
                  fontSize: 16,
                  color: '#2a0053',
                  marginBottom: 16,
                  textDecoration: 'none',
                }}
              >
                <span><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" color="#ffffff" fill="none" viewBox="0 0 24 24"><path d="M2 12C2 8.22876 2 6.34315 3.17157 5.17157C4.34315 4 6.22876 4 10 4H14C17.7712 4 19.6569 4 20.8284 5.17157C22 6.34315 22 8.22876 22 12C22 15.7712 22 17.6569 20.8284 18.8284C19.6569 20 17.7712 20 14 20H10C6.22876 20 4.34315 20 3.17157 18.8284C2 17.6569 2 15.7712 2 12Z" stroke="#2a0053" stroke-width="2"></path><path d="M6 8L8.1589 9.79908C9.99553 11.3296 10.9139 12.0949 12 12.0949C13.0861 12.0949 14.0045 11.3296 15.8411 9.79908L18 8" stroke="#2a0053" stroke-width="1.5" stroke-linecap="round"></path></svg></span>
                Email us to Donate
              </a>

              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: 14,
                  lineHeight: '20px',
                  color: 'rgba(255, 255, 255, 0.6)',
                  margin: '0 0 48px',
                }}
              >
                As an open platform, we process all generous donations manually. Please reach out to <a href="mailto:support@chesskon.com" style={{ color: '#dab9ff', textDecoration: 'none', fontWeight: 'bold' }}>support@chesskon.com</a> to arrange your contribution.
              </p>

              {/* Divider + Top Donors */}
              <div
                style={{
                  width: '100%',
                  borderTop: '1px solid rgba(75,68,82,0.2)',
                  paddingTop: 48,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 32,
                }}
              >
                {/* Label */}
                <span
                  style={{
                    fontFamily: 'var(--font-heading)',
                    fontSize: 11,
                    letterSpacing: '3.3px',
                    textTransform: 'uppercase',
                    color: '#cdc3d4',
                  }}
                >
                  Top Donors
                </span>

                {/* Donors info */}
                <div
                  className="hover:scale-[1.02] transition-transform duration-300"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 12,
                    background: 'radial-gradient(120% 120% at 50% 0%, rgba(218,185,255,0.15) 0%, rgba(18,19,20,0.4) 100%)',
                    border: '1px dashed rgba(218,185,255,0.3)',
                    borderRadius: 20,
                    padding: '32px 48px',
                    boxShadow: '0 0 30px rgba(218,185,255,0.1)',
                  }}
                >
                  <div style={{ paddingBottom: 4 }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: 9999,
                        background: 'linear-gradient(135deg, rgba(218,185,255,0.2) 0%, rgba(18,19,20,0) 100%)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1px solid rgba(218,185,255,0.1)',
                      }}
                    >
                      <UserPlus style={{ width: 24, height: 24, color: '#dab9ff' }} />
                    </div>
                  </div>
                  <span
                    style={{
                      fontFamily: 'var(--font-heading)',
                      fontWeight: 700,
                      fontSize: 24,
                      color: '#e3e2e3',
                    }}
                  >
                    Be our First Donor
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-body)',
                      fontSize: 15,
                      color: '#cdc3d4',
                      textAlign: 'center'
                    }}
                  >
                    Start the support wall and help us.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <Footer />
      </main>
    </div>
  );
};

export default Donation;
