import { useReveal } from '@/hooks/use-reveal';

export function MissionVision() {
  const { ref, isVisible } = useReveal();

  return (
    <section className="bg-ink pb-[120px] px-6 md:px-16">
      <div 
        ref={ref}
        className={`max-w-[1920px] mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 ${isVisible ? 'reveal-visible' : 'reveal-hidden'}`}
      >
        {/* Mission */}
        <div className="bg-ink-2 rounded-[24px] p-8 md:p-12 border-t-[3px] border-gold">
          <h3 className="font-display font-semibold text-[28px] text-gold mb-6">
            Mission
          </h3>
          <p className="font-sans font-normal text-[17px] leading-[1.7] text-ivory-dim">
            To create unforgettable experiences through creativity, professionalism, and flawless execution — while building lasting relationships with our clients.
          </p>
        </div>

        {/* Vision */}
        <div className="bg-ink-2 rounded-[24px] p-8 md:p-12 border-t-[3px] border-gold">
          <h3 className="font-display font-semibold text-[28px] text-gold mb-6">
            Vision
          </h3>
          <p className="font-sans font-normal text-[17px] leading-[1.7] text-ivory-dim">
            To become one of India&apos;s most trusted and innovative event management companies, known for transforming celebrations into extraordinary experiences.
          </p>
        </div>
      </div>
    </section>
  );
}
