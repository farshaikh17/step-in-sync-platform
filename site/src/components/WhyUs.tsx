import { useReveal } from '@/hooks/use-reveal';

export function WhyUs() {
  const { ref, isVisible } = useReveal();
  
  const reasons = [
    "Complete A-to-Z Solutions",
    "Personalized Planning",
    "Choreography Expertise",
    "Experienced Team",
    "Strong Vendor Network",
    "Creative Concepts",
    "Budget-Friendly Options",
    "Reliable Execution",
    "Dedicated Support",
    "Seamless Coordination"
  ];

  return (
    <section className="relative bg-ink py-[120px] overflow-hidden">
      {/* Background Marquees */}
      <div className="absolute inset-0 flex flex-col justify-center pointer-events-none opacity-50 z-0">
        <div className="w-full overflow-hidden whitespace-nowrap mb-4">
          <div className="inline-block animate-marquee-left font-display font-bold text-[64px] md:text-[96px] text-[rgba(232,180,74,0.08)] uppercase tracking-wider">
            CELEBRATE · CHOREOGRAPH · CREATE · CELEBRATE · CHOREOGRAPH · CREATE · CELEBRATE · CHOREOGRAPH · CREATE ·
          </div>
        </div>
        <div className="w-full overflow-hidden whitespace-nowrap">
          <div className="inline-block animate-marquee-right font-display font-bold text-[64px] md:text-[96px] text-[rgba(232,180,74,0.08)] uppercase tracking-wider">
            CELEBRATE · CHOREOGRAPH · CREATE · CELEBRATE · CHOREOGRAPH · CREATE · CELEBRATE · CHOREOGRAPH · CREATE ·
          </div>
        </div>
      </div>

      <div ref={ref} className="max-w-[1920px] mx-auto px-6 md:px-16 relative z-10 text-center">
        <h2 className="font-display font-semibold text-[36px] md:text-[44px] text-ivory mb-16">
          Why families and brands choose us
        </h2>

        <div className="flex flex-wrap justify-center gap-4 max-w-[1000px] mx-auto">
          {reasons.map((reason, i) => (
            <div 
              key={i}
              className={`rounded-full border border-[rgba(255,246,234,0.18)] bg-transparent px-[22px] py-[14px] font-sans font-medium text-[15px] text-ivory transition-colors duration-300 hover:bg-gold hover:text-ink hover:border-gold cursor-default ${isVisible ? 'reveal-visible' : 'reveal-hidden'}`}
              style={{ transitionDelay: `${i * 0.05}s` }}
            >
              {reason}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
