import { useEffect } from 'react';
import { useReveal } from '@/hooks/use-reveal';
import { useCountUp } from '@/hooks/use-count-up';
function Stat({ target, label }: { target: number; label: string }) {
  const { ref, isVisible } = useReveal();
  const { count, start } = useCountUp(target, 2000, false);
  

  
  useEffect(() => {
    if (isVisible) {
      start();
    }
  }, [isVisible, start]);

  return (
    <div ref={ref} className="flex flex-col gap-2">
      <div className="font-display font-bold text-[56px] text-ink leading-none">
        {count}+
      </div>
      <div className="font-sans font-medium text-[14px] text-rani tracking-[2px] uppercase">
        {label}
      </div>
    </div>
  );
}

export function About() {
  const { ref, isVisible } = useReveal();

  return (
    <section id="about" className="bg-ivory py-[120px] px-6 md:px-16 text-ink">
      <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row gap-12 lg:gap-24">
        {/* Left Column */}
        <div className="lg:w-[240px] flex-shrink-0">
          <div className="sticky top-32 font-sans font-semibold text-[12px] tracking-[3px] text-rani uppercase">
            Who We Are
          </div>
        </div>

        {/* Right Column */}
        <div 
          ref={ref}
          className={`flex-1 ${isVisible ? 'reveal-visible' : 'reveal-hidden'}`}
        >
          <h2 className="font-display font-semibold text-[36px] md:text-[44px] leading-tight mb-8">
            From a dance floor in Mumbai to complete A-to-Z events.
          </h2>
          
          <div className="flex flex-col gap-6 font-sans font-normal text-[18px] leading-[1.7] max-w-[800px] mb-16">
            <p>
              Step In Sync began as a choreography and dance venture and has grown into a full event management company handling everything from concept creation to final execution.
            </p>
            <p>
              Every event has a unique story — our team works closely with clients to design personalized experiences that match their vision, style, and budget, acting as a single point of contact instead of ten different vendors.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 border-t border-[rgba(20,6,15,0.1)] pt-12">
            <Stat target={500} label="Events Executed" />
            <Stat target={10} label="Years of Choreography" />
            <Stat target={100} label="Trusted Vendors" />
          </div>
        </div>
      </div>
    </section>
  );
}
