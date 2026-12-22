import { useReveal } from '@/hooks/use-reveal';

export function Choreography() {
  const { ref: leftRef, isVisible: leftVisible } = useReveal();
  const { ref: rightRef, isVisible: rightVisible } = useReveal();

  const checklist = [
    "Bride & Groom Duets",
    "Couple Performances",
    "Family Choreography",
    "Group Performances",
    "Friends' Acts",
    "Theme Concepts",
    "Sangeet Direction",
    "Full Dance Coordination"
  ];

  return (
    <section id="choreography" className="py-[120px] px-6 md:px-16 text-ivory bg-[linear-gradient(180deg,#14060F_0%,#24081A_100%)] overflow-hidden">
      <div className="max-w-[1920px] mx-auto flex flex-col lg:flex-row items-center gap-16 lg:gap-24">
        
        {/* Left Column */}
        <div 
          ref={leftRef}
          className={`flex-1 ${leftVisible ? 'reveal-visible' : 'reveal-hidden'}`}
        >
          <div className="font-sans font-semibold text-[12px] tracking-[3px] text-gold uppercase mb-6">
            Our Roots
          </div>
          
          <h2 className="font-display font-semibold text-[36px] md:text-[44px] leading-tight mb-8">
            Every family member, confident on stage.
          </h2>
          
          <p className="font-sans font-normal text-[18px] leading-[1.7] text-ivory-dim mb-12 max-w-[600px]">
            Choreographies designed for all age groups — bride & groom duets, family group acts, friends&apos; performances, theme-based concepts, and full sangeet direction. We ensure everyone enjoys the process and shines on the big day.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {checklist.map((item, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-gold">✓</span>
                <span className="font-sans font-medium text-[15px]">{item}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div 
          ref={rightRef}
          className={`lg:w-[540px] w-full relative transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            rightVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
        >
          <div className="card-border-wrap rounded-[28px] aspect-[4/5] w-full">
            <div className="w-full h-full rounded-[28px] overflow-hidden bg-ink-2 relative">
              <img 
                src="https://vibe.filesafe.space/1783160084750152740/assets/a1e4ce13-1b9e-473d-8051-b9df62aea9b4.png" 
                alt="Sangeet Choreography" 
                className="w-full h-full object-cover"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[rgba(20,6,15,0.8)] to-transparent" />
            </div>
          </div>

          <div className="absolute -bottom-6 -left-6 md:-left-12 bg-ivory text-ink rounded-[16px] p-4 md:p-5 shadow-2xl animate-float z-10 w-[240px]">
            <div className="flex items-center gap-1 text-gold mb-2">
              ★ 4.9
            </div>
            <p className="font-display font-semibold text-[16px] italic">
              "They made my parents dance!"
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
