import { useReveal } from '@/hooks/use-reveal';

export function CTA() {
  const { ref, isVisible } = useReveal();

  return (
    <section className="relative bg-rani py-[100px] px-6 md:px-16 overflow-hidden text-center">
      {/* Background Glow */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[radial-gradient(circle_at_top_right,rgba(232,180,74,0.4),transparent_70%)] pointer-events-none transform translate-x-1/4 -translate-y-1/4" />
      
      <div 
        ref={ref}
        className={`max-w-[1920px] mx-auto relative z-10 flex flex-col items-center ${isVisible ? 'reveal-visible' : 'reveal-hidden'}`}
      >
        <h2 className="font-display font-bold text-[36px] md:text-[52px] text-ivory mb-4 max-w-[800px]">
          Let&apos;s make your next event unforgettable.
        </h2>
        
        <p className="font-sans font-normal text-[18px] md:text-[20px] text-ivory/90 mb-10">
          One call. One team. Every detail handled.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="btn-border-wrap rounded-full">
            <a
              href="#contact"
              className="relative flex items-center justify-center rounded-full bg-ink text-ivory px-[32px] py-[16px] text-[16px] font-semibold overflow-hidden group min-w-[200px]"
            >
              <span className="relative z-10 transition-colors duration-400 group-hover:text-ink">
                Plan My Event
              </span>
              <div className="absolute inset-0 bg-gold transform translate-x-full group-hover:translate-x-0 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]" />
            </a>
          </div>

          <a 
            href="https://wa.me/919876543210" 
            target="_blank" 
            rel="noreferrer"
            className="font-sans font-medium text-[16px] text-ivory hover:underline underline-offset-4 decoration-[rgba(255,246,234,0.5)] transition-all"
          >
            or WhatsApp us →
          </a>
        </div>
      </div>
    </section>
  );
}
