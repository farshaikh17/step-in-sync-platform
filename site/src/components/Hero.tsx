import { useEffect, useRef, useState } from 'react';

const SPOTLIGHT_R = 260;
const BG_IMAGE_1 = 'https://vibe.filesafe.space/1783160084750152740/assets/153c1f63-1cc9-48bb-860c-0cbcffd41b0c.png'; // TODO: replace with Step In Sync's own event photos
const BG_IMAGE_2 = 'https://vibe.filesafe.space/1783160084750152740/assets/d2fd8613-7a0e-4fce-895b-00c69076fcaf.png'; // TODO: replace with Step In Sync's own event photos


function RevealLayer({ image, cursorX, cursorY }: { image: string, cursorX: number, cursorY: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [maskUrl, setMaskUrl] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Create radial gradient
    const gradient = ctx.createRadialGradient(cursorX, cursorY, 0, cursorX, cursorY, SPOTLIGHT_R);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.4, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.6, 'rgba(255,255,255,0.75)');
    gradient.addColorStop(0.75, 'rgba(255,255,255,0.4)');
    gradient.addColorStop(0.88, 'rgba(255,255,255,0.12)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');

    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(cursorX, cursorY, SPOTLIGHT_R, 0, Math.PI * 2);
    ctx.fill();

    setMaskUrl(canvas.toDataURL());
  }, [cursorX, cursorY]);

  return (
    <>
      <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" style={{ display: 'none' }} />
      <div 
        className="absolute inset-0 bg-center bg-cover bg-no-repeat z-30 pointer-events-none"
        style={{ 
          backgroundImage: `url(${image})`,
          maskImage: maskUrl ? `url(${maskUrl})` : 'none',
          WebkitMaskImage: maskUrl ? `url(${maskUrl})` : 'none',
          maskSize: '100% 100%',
          WebkitMaskSize: '100% 100%',
          maskRepeat: 'no-repeat',
          WebkitMaskRepeat: 'no-repeat'
        }}
      />
      <div 
        className="absolute inset-0 z-40 pointer-events-none mix-blend-screen"
        style={{
          background: `radial-gradient(circle 300px at ${cursorX}px ${cursorY}px, rgba(232,180,74,0) 0%, rgba(232,180,74,0) 62%, rgba(232,180,74,0.22) 78%, rgba(224,72,127,0.10) 88%, rgba(0,0,0,0) 100%)`
        }}
      />
    </>
  );
}

export function Hero() {
  const [cursorPos, setCursorPos] = useState({ x: -999, y: -999 });
  const mouse = useRef({ x: -999, y: -999 });
  const smooth = useRef({ x: -999, y: -999 });
  const rafRef = useRef<number>();
  const timeRef = useRef(0);
  const isFinePointer = useRef(true);

  useEffect(() => {
    isFinePointer.current = window.matchMedia('(pointer: fine)').matches;
    
    if (!isFinePointer.current) {
      mouse.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      smooth.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }

    const handleMouseMove = (e: MouseEvent) => {
      if (isFinePointer.current) {
        mouse.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      mouse.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('touchmove', handleTouchMove);

    const loop = () => {
      if (!isFinePointer.current && mouse.current.x === -999) {
        timeRef.current += 0.01;
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        const rx = window.innerWidth * 0.35;
        const ry = window.innerHeight * 0.25;
        mouse.current.x = cx + Math.sin(timeRef.current) * rx;
        mouse.current.y = cy + Math.sin(timeRef.current * 2) * ry;
      }

      if (smooth.current.x === -999) {
        smooth.current.x = mouse.current.x;
        smooth.current.y = mouse.current.y;
      } else {
        smooth.current.x += (mouse.current.x - smooth.current.x) * 0.1;
        smooth.current.y += (mouse.current.y - smooth.current.y) * 0.1;
      }

      setCursorPos({ x: smooth.current.x, y: smooth.current.y });
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <section className="relative w-full overflow-hidden h-screen bg-black tracking-[-0.02em]" style={{ height: '100dvh', fontFamily: "'Inter', sans-serif" }}>
      {/* Base Image */}
      <div 
        className="absolute inset-0 bg-center bg-cover bg-no-repeat z-10 hero-zoom"
        style={{ backgroundImage: `url(${BG_IMAGE_1})`, filter: 'brightness(0.5) saturate(0.6)' }}
      />
      <div className="absolute inset-0 bg-black/45 z-20 pointer-events-none" />

      {/* Reveal Layer */}
      <RevealLayer image={BG_IMAGE_2} cursorX={cursorPos.x} cursorY={cursorPos.y} />

      {/* Heading */}
      <div className="absolute top-[14%] left-0 right-0 flex flex-col items-center text-center px-5 pointer-events-none z-50">
        <h1 className="text-white leading-[0.95]">
          <span className="block font-display italic font-normal text-5xl sm:text-7xl md:text-8xl hero-anim hero-reveal" style={{ letterSpacing: '-0.05em', animationDelay: '0.25s' }}>
            Every <span style={{color: '#E0487F'}}>celebration</span>
          </span>
          <span className="block font-normal text-5xl sm:text-7xl md:text-8xl -mt-1 hero-anim hero-reveal" style={{ letterSpacing: '-0.08em', animationDelay: '0.42s' }}>
            deserves a spotlight.
          </span>
        </h1>
      </div>

      {/* Bottom Left Paragraph */}
      <div className="hidden sm:block absolute bottom-14 left-10 md:left-14 max-w-[260px] z-50 hero-anim hero-fade" style={{ animationDelay: '0.7s' }}>
        <p className="text-sm text-white/80 leading-relaxed">
          From sangeet nights to corporate launches, one Mumbai team handles every detail — concept, choreography, production, and execution — end to end.
        </p>
      </div>

      {/* Bottom Right Block */}
      <div className="absolute bottom-10 sm:bottom-24 left-5 right-5 sm:left-auto sm:right-10 md:right-14 max-w-full sm:max-w-[260px] flex flex-col items-start gap-4 sm:gap-5 z-50 hero-anim hero-fade" style={{ animationDelay: '0.85s' }}>
        <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
          Move your cursor to light up the floor. Then let us do the same for your event — weddings, festivals, and everything in between.
        </p>
        <a href="#contact" className="bg-[#E0487F] hover:bg-[#C93A6E] text-white text-sm font-medium px-7 py-3 rounded-full transition-all hover:scale-[1.03] active:scale-95 hover:shadow-lg hover:shadow-[#E0487F]/30 pointer-events-auto inline-block text-center">
          Start Planning
        </a>
      </div>
    </section>
  );
}
