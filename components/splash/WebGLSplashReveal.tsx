'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import Image from 'next/image';
import * as THREE from 'three';
import styles from './WebGLSplashReveal.module.css';

interface WebGLSplashRevealProps {
  onRevealComplete?: () => void;
}

/**
 * Sequential Step Flow:
 * 0: Normal Three.js Spiral Galaxy background with Logo2 top badge & "Scroll to Begin".
 * 1: After first scroll, centered Video Frame appears playing Drone Show video (drone_show_special.mp4).
 *    When the video ends, Logo1 appears for 3.5 seconds before cycling back while on Step 1.
 * 2: Video frame dissolves out and "VAIBHAV" appears in crisp silver & white typography.
 * 3: "SHAW" appears (VAIBHAV SHAW).
 * 4: "WELCOME" appears.
 * 5: "TO" appears.
 * 6: "MY" appears.
 * 7: "PORTFOLIO" appears (WELCOME TO MY PORTFOLIO).
 * 8: All words dock harmoniously together at the bottom with role badge.
 * 9: Final scroll renders directly to the main landing page!
 */
const TOTAL_STEPS = 9;
const LOGO1_DISPLAY_MS = 3500; // 3.5 seconds (between 3 and 4 seconds)

export default function WebGLSplashReveal({ onRevealComplete }: WebGLSplashRevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const droneVideoRef = useRef<HTMLVideoElement | null>(null);

  const [currentStep, setCurrentStep] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [mediaPhase, setMediaPhase] = useState<'video' | 'logo1'>('video');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Three.js References (Galaxy preserved unchanged)
  const galaxyPointsRef = useRef<THREE.Points | null>(null);
  const dissolveRef = useRef<{ factor: number }>({ factor: 0 });
  const isContractingRef = useRef(false);
  const contractionProgressRef = useRef(0);

  // Input Debounce Control
  const lastAdvanceTimeRef = useRef(0);
  const stepRef = useRef(0);
  stepRef.current = currentStep;

  // Function to ensure audio is playing immediately upon any user click or scroll
  const ensureAudioPlaying = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().catch(() => {});
    }
  }, []);

  // Initialize and play flute-song.mp3 with universal mobile and desktop unlocking
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = 0.85;

    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        const unlockGesture = () => {
          if (audioRef.current && audioRef.current.paused) {
            audioRef.current.play().catch(() => {});
          }
          window.removeEventListener('click', unlockGesture);
          window.removeEventListener('touchstart', unlockGesture);
          window.removeEventListener('pointerdown', unlockGesture);
          window.removeEventListener('keydown', unlockGesture);
        };

        window.addEventListener('click', unlockGesture, { once: true });
        window.addEventListener('touchstart', unlockGesture, { once: true });
        window.addEventListener('pointerdown', unlockGesture, { once: true });
        window.addEventListener('keydown', unlockGesture, { once: true });
      });
    }

    return () => {};
  }, []);

  // Reset mediaPhase when entering Step 1, play drone video inside frame, pause outside Step 1
  useEffect(() => {
    const video = droneVideoRef.current;
    if (!video) return;

    if (currentStep === 1 && mediaPhase === 'video') {
      video.muted = true;
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          const resumeVideo = () => {
            if (droneVideoRef.current && stepRef.current === 1) {
              droneVideoRef.current.play().catch(() => {});
            }
          };
          window.addEventListener('pointerdown', resumeVideo, { once: true });
          window.addEventListener('touchstart', resumeVideo, { once: true });
        });
      }
    } else {
      video.pause();
      if (currentStep === 0) {
        video.currentTime = 0;
      }
    }
  }, [currentStep, mediaPhase]);

  // When drone video ends during Step 1, show Logo1 for 3.5 seconds, then cycle back to drone video
  useEffect(() => {
    if (currentStep !== 1 || mediaPhase !== 'logo1') return;

    const timer = setTimeout(() => {
      if (stepRef.current === 1) {
        if (droneVideoRef.current) {
          droneVideoRef.current.currentTime = 0;
        }
        setMediaPhase('video');
      }
    }, LOGO1_DISPLAY_MS);

    return () => clearTimeout(timer);
  }, [currentStep, mediaPhase]);

  const handleDroneVideoEnded = useCallback(() => {
    if (stepRef.current === 1) {
      setMediaPhase('logo1');
    }
  }, []);

  // Complete Reveal Transition into Landing Page
  const completeReveal = useCallback(() => {
    setIsRevealed(true);
    document.body.style.overflow = '';
    if (onRevealComplete) onRevealComplete();

    if (droneVideoRef.current) {
      droneVideoRef.current.pause();
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [onRevealComplete]);

  // Listener for instant audio stop
  useEffect(() => {
    const handleStop = () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
    };
    window.addEventListener('stopFluteAudio', handleStop);
    return () => window.removeEventListener('stopFluteAudio', handleStop);
  }, []);

  // Advance Step: Step 0 (Galaxy) -> Step 1 (Video Frame) -> Steps 2..8 (Text Reveal) -> Step 9 (Intro)
  const advanceStep = useCallback(() => {
    const now = performance.now();
    if (now - lastAdvanceTimeRef.current < 420) return;
    lastAdvanceTimeRef.current = now;

    ensureAudioPlaying();

    setCurrentStep((prev) => {
      const next = prev + 1;
      if (next === 1) {
        if (droneVideoRef.current) {
          droneVideoRef.current.currentTime = 0;
        }
        setMediaPhase('video');
      }
      if (next >= TOTAL_STEPS) {
        if (!isContractingRef.current) {
          isContractingRef.current = true;
          setTimeout(() => {
            completeReveal();
          }, 350);
        }
        return TOTAL_STEPS;
      }
      return next;
    });
  }, [completeReveal, ensureAudioPlaying]);

  // Overlay click handler: starts audio and advances step
  const handleOverlayClick = useCallback(() => {
    ensureAudioPlaying();
    advanceStep();
  }, [ensureAudioPlaying, advanceStep]);

  // Lock document scroll while splash overlay is active
  useEffect(() => {
    if (!isRevealed) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isRevealed]);

  // Scroll / Wheel / Touch / Keyboard Listener
  useEffect(() => {
    if (isRevealed) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 10 || Math.abs(e.deltaX) > 14) {
        advanceStep();
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY;
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play().catch(() => {});
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touchY = e.touches[0].clientY;
      if (Math.abs(touchStartY - touchY) > 22) {
        touchStartY = touchY;
        advanceStep();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowRight', 'Space', 'Enter', 'PageDown'].includes(e.code)) {
        e.preventDefault();
        advanceStep();
      }
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isRevealed, advanceStep]);

  // ── Three.js Spiral Galaxy Background (Preserved Unchanged, Flute Removed) ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let width = window.innerWidth;
    let height = window.innerHeight;

    // 1. Scene, Camera, High-Precision WebGL Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030508'); // Deep cosmic black

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 1000);
    camera.position.set(0, 0, 6.4);

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
      renderer.setClearColor(0x030508, 1);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(width, height);
    } catch (err) {
      console.warn('WebGL not available in this browser environment, proceeding to content', err);
      completeReveal();
      return;
    }

    // 2. ── Spiral Galaxy Three.js System (Stellar White, Cyan, Silver, Indigo) ──
    const galaxyParams = {
      count: 12000,
      size: 0.065,
      radius: 9.6,
      branches: 4,
      spin: 1.28,
      randomness: 0.42,
      power: 3.2,
      coreColor: new THREE.Color('#ffffff'), // Pure brilliant stellar white
      innerColor: new THREE.Color('#93c5fd'), // Soft luminous celestial blue
      midColor: new THREE.Color('#e2e8f0'), // Sterling silver stardust
      outerColor: new THREE.Color('#818cf8'), // Cosmic indigo stardust
      rimColor: new THREE.Color('#475569'), // Slate cosmic dust
    };

    const galaxyGeometry = new THREE.BufferGeometry();
    const positions = new Float32Array(galaxyParams.count * 3);
    const colors = new Float32Array(galaxyParams.count * 3);

    for (let i = 0; i < galaxyParams.count; i++) {
      const i3 = i * 3;
      const r = Math.random() * galaxyParams.radius;
      const spinAngle = r * galaxyParams.spin;
      const branchAngle = ((i % galaxyParams.branches) * (Math.PI * 2)) / galaxyParams.branches;

      const randomX = Math.pow(Math.random(), galaxyParams.power) * (Math.random() < 0.5 ? 1 : -1) * galaxyParams.randomness * r;
      const randomY = Math.pow(Math.random(), galaxyParams.power) * (Math.random() < 0.5 ? 1 : -1) * galaxyParams.randomness * r * 0.45;
      const randomZ = Math.pow(Math.random(), galaxyParams.power) * (Math.random() < 0.5 ? 1 : -1) * galaxyParams.randomness * r;

      positions[i3] = Math.cos(branchAngle + spinAngle) * r + randomX;
      positions[i3 + 1] = randomY;
      positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * r + randomZ;

      const mixedColor = galaxyParams.coreColor.clone();
      const normRadius = r / galaxyParams.radius;

      if (normRadius < 0.2) {
        mixedColor.lerp(galaxyParams.innerColor, normRadius * 5);
      } else if (normRadius < 0.5) {
        mixedColor.lerp(galaxyParams.midColor, (normRadius - 0.2) * 3.33);
      } else if (normRadius < 0.8) {
        mixedColor.lerp(galaxyParams.outerColor, (normRadius - 0.5) * 3.33);
      } else {
        mixedColor.lerp(galaxyParams.rimColor, (normRadius - 0.8) * 5);
      }

      colors[i3] = mixedColor.r;
      colors[i3 + 1] = mixedColor.g;
      colors[i3 + 2] = mixedColor.b;
    }

    galaxyGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    galaxyGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const galaxyMaterial = new THREE.PointsMaterial({
      size: galaxyParams.size,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const galaxyPoints = new THREE.Points(galaxyGeometry, galaxyMaterial);
    galaxyPointsRef.current = galaxyPoints;

    // Tilt the spiral galaxy in 3D perspective
    galaxyPoints.rotation.x = Math.PI / 3.4;
    galaxyPoints.rotation.z = Math.PI / 8;
    scene.add(galaxyPoints);

    // 3. Harmonic Silver Stardust Aura
    const stardustCount = 380;
    const stardustGeo = new THREE.BufferGeometry();
    const stardustPos = new Float32Array(stardustCount * 3);
    const stardustVel = new Float32Array(stardustCount * 3);

    for (let i = 0; i < stardustCount; i++) {
      stardustPos[i * 3] = (Math.random() - 0.5) * 2.8;
      stardustPos[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
      stardustPos[i * 3 + 2] = (Math.random() - 0.5) * 1.8;

      stardustVel[i * 3] = (Math.random() - 0.5) * 0.007;
      stardustVel[i * 3 + 1] = Math.random() * 0.009 + 0.003;
      stardustVel[i * 3 + 2] = (Math.random() - 0.5) * 0.007;
    }

    stardustGeo.setAttribute('position', new THREE.BufferAttribute(stardustPos, 3));
    const stardustMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.042,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const stardustSystem = new THREE.Points(stardustGeo, stardustMat);
    scene.add(stardustSystem);

    // 4. Interactive Cursor Parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      targetMouseX = (e.clientX / width - 0.5) * 0.45;
      targetMouseY = (e.clientY / height - 0.5) * 0.45;
    };

    const handleResize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer?.setSize(width, height);
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', handleResize);

    // 5. Animation Loop: Majestic Spiral Galaxy Spin & Stardust
    let animationId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      animationId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      mouseX += (targetMouseX - mouseX) * 0.05;
      mouseY += (targetMouseY - mouseY) * 0.05;

      // ── Spiral Galaxy Orbit & Transition Contraction ──
      if (galaxyPoints) {
        if (isContractingRef.current) {
          contractionProgressRef.current += (1.0 - contractionProgressRef.current) * 0.085;
          const cFactor = Math.max(0.005, 1.0 - contractionProgressRef.current);
          galaxyPoints.scale.set(cFactor, cFactor, cFactor);
          galaxyPoints.rotation.y = elapsedTime * 0.12 + mouseX * 0.5;
        } else {
          galaxyPoints.rotation.y = elapsedTime * 0.04 + mouseX * 0.5;
          galaxyPoints.rotation.x = Math.PI / 3.4 + mouseY * 0.35;
        }
      }

      // ── Stardust Dissolution Response on First Scroll ──
      const currentStepVal = stepRef.current;
      const targetDissolve = currentStepVal >= 1 ? 1 : 0;
      dissolveRef.current.factor += (targetDissolve - dissolveRef.current.factor) * 0.09;
      const dissolve = dissolveRef.current.factor;

      if (stardustSystem) {
        const posAttr = stardustGeo.attributes.position as THREE.BufferAttribute;
        const posArr = posAttr.array as Float32Array;

        for (let i = 0; i < stardustCount; i++) {
          posArr[i * 3 + 1] += stardustVel[i * 3 + 1];
          posArr[i * 3] += stardustVel[i * 3];

          if (posArr[i * 3 + 1] > 3.5 || posArr[i * 3 + 1] < -3.5) {
            posArr[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
            posArr[i * 3] = (Math.random() - 0.5) * 2.5;
          }
        }
        posAttr.needsUpdate = true;

        if (dissolve > 0.05 && dissolve < 0.95) {
          stardustMat.size = 0.068;
          stardustMat.opacity = 0.95;
        } else if (currentStepVal >= 1) {
          stardustMat.size = 0.035;
          stardustMat.opacity = 0.3;
        } else {
          stardustMat.size = 0.042;
          stardustMat.opacity = 0.85;
        }
      }

      renderer?.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer?.dispose();
      galaxyGeometry.dispose();
      galaxyMaterial.dispose();
      stardustGeo.dispose();
      stardustMat.dispose();
    };
  }, [completeReveal]);

  if (isRevealed) {
    return null;
  }

  // Word Visibility based on scroll steps
  const isVaibhavVisible = currentStep >= 2;
  const isShawVisible = currentStep >= 3;
  const isWelcomeVisible = currentStep >= 4;
  const isToVisible = currentStep >= 5;
  const isMyVisible = currentStep >= 6;
  const isPortfolioVisible = currentStep >= 7;
  const isUnifiedBottom = currentStep >= 8;

  const showVideoFrame = currentStep === 1;
  const showDroneVideo = currentStep === 1 && mediaPhase === 'video';
  const showLogo1 = currentStep === 1 && mediaPhase === 'logo1';

  return (
    <aside
      ref={containerRef}
      className={styles.splashOverlay}
      style={{
        opacity: currentStep === TOTAL_STEPS ? 0 : 1,
        transform: currentStep === TOTAL_STEPS ? 'translateY(-100%)' : 'translateY(0)',
      }}
      aria-label="Interactive Drone Show Welcome Experience"
      onClick={handleOverlayClick}
    >
      {/* ── High-Performance Audio Element with playsInline for iOS/Safari ── */}
      <audio
        ref={audioRef}
        src="/audio/flute-song.mp3"
        loop
        preload="auto"
        playsInline
        style={{ display: 'none' }}
      />

      {/* ── Three.js Spiral Galaxy WebGL Canvas (Black, Silver, White) ── */}
      <canvas ref={canvasRef} className={styles.webglCanvas} />

      {/* Cosmic Vignette */}
      <div className={styles.ambientGlow} />

      {/* ── Centered Video Frame (Appears after 1st Scroll on Step 1) ── */}
      <div
        className={`${styles.videoFrameStage} ${
          showVideoFrame ? styles.videoFrameVisible : styles.videoFrameHidden
        }`}
        aria-hidden={!showVideoFrame}
      >
        <div className={styles.videoFrameCard}>
          <div className={styles.videoFrameGlare} />

          <video
            ref={droneVideoRef}
            src="/video/drone_show_special.mp4"
            className={`${styles.droneVideo} ${
              showDroneVideo ? styles.droneVideoActive : styles.droneVideoInactive
            }`}
            playsInline
            muted
            preload="auto"
            onEnded={handleDroneVideoEnded}
          />

          {/* ── Post-Video Logo1 Reveal (Appears for 3.5s when Drone Video Ends) ── */}
          <div
            className={`${styles.logo1Stage} ${
              showLogo1 ? styles.logo1Visible : styles.logo1Hidden
            }`}
            aria-hidden={!showLogo1}
          >
            <div className={styles.logo1GlowFrame}>
              <Image
                src="/images/logo1.png"
                alt="VS Monogram"
                width={340}
                height={396}
                className={styles.logo1Img}
                priority
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Top Center Monogram Logo (Logo2 from PixelAnime — Wide Breadth) ── */}
      <div
        className={styles.topBadge}
        onClick={(e) => e.stopPropagation()}
      >
        <Image
          src="/images/logo2.png"
          alt="Vaibhav Shaw — Visionary Code Studio"
          width={1000}
          height={372}
          className={styles.topBadgeLogo2}
          priority
        />
      </div>

      {/* ── Center Stage: Sequential Typographic Revelation ── */}
      <div className={styles.centerStage}>
        {currentStep >= 2 && (
          <div className={`${styles.storyboardArea} ${isUnifiedBottom ? styles.dockedBottom : ''}`}>
            {/* Primary Name Line: VAIBHAV SHAW */}
            <div className={styles.wordLinePrimary}>
              <span
                className={`${styles.wordToken} ${styles.tokenStroke} ${
                  isVaibhavVisible ? styles.visible : ''
                }`}
              >
                VAIBHAV
              </span>
              <span
                className={`${styles.wordToken} ${styles.tokenSolid} ${
                  isShawVisible ? styles.visible : ''
                }`}
              >
                SHAW
              </span>
            </div>

            {/* Secondary Greeting Line: WELCOME TO MY PORTFOLIO */}
            <div className={styles.wordLineSecondary}>
              <span
                className={`${styles.wordToken} ${styles.tokenSolid} ${
                  isWelcomeVisible ? styles.visible : ''
                }`}
              >
                WELCOME
              </span>
              <span
                className={`${styles.wordToken} ${styles.tokenAccent} ${
                  isToVisible ? styles.visible : ''
                }`}
              >
                TO
              </span>
              <span
                className={`${styles.wordToken} ${styles.tokenAccent} ${
                  isMyVisible ? styles.visible : ''
                }`}
              >
                MY
              </span>
              <span
                className={`${styles.wordToken} ${styles.tokenSolid} ${
                  isPortfolioVisible ? styles.visible : ''
                }`}
              >
                PORTFOLIO
              </span>
            </div>

            {/* Step 8: Unified Role Pill in Silver & White */}
            <div className={`${styles.roleBlock} ${isUnifiedBottom ? styles.visible : ''}`}>
              <span className={styles.tagPill}>
                <span className={styles.silverDot} />
                AIML ENGINEER &amp; FULL STACK DEVELOPER
              </span>
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Action & Progress Navigation (Silver & White Cosmic Glass) ── */}
      <div className={styles.bottomNavRow}>
        <button
          type="button"
          className={`${styles.scrollActionBtn} ${isUnifiedBottom ? styles.finalAction : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            handleOverlayClick();
          }}
          aria-label="Next Step"
        >
          {currentStep === 0 && (
            <>
              <span>Scroll to Begin ↓</span>
              <span className={styles.arrowIcon}>↓</span>
            </>
          )}
          {currentStep >= 1 && currentStep < 8 && (
            <>
              <span>Scroll ({currentStep}/8)</span>
              <span className={styles.arrowIcon}>↓</span>
            </>
          )}
          {currentStep === 8 && (
            <>
              <span>Enter Portfolio</span>
              <span className={styles.arrowIcon}>➔</span>
            </>
          )}
        </button>

        {/* Step Dots Tracker */}
        <div className={styles.stepDotsTrack}>
          {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
            <span
              key={idx}
              className={`${styles.stepDot} ${
                idx === currentStep
                  ? styles.activeDot
                  : idx < currentStep
                  ? styles.passedDot
                  : ''
              }`}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
