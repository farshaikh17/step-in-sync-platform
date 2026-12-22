import { useReveal } from '@/hooks/use-reveal';

export function Process() {
  const { ref, isVisible } = useReveal();

  const steps = [
    {
      num: "01",
      title: "Concept",
      desc: "We listen — understanding your vision, style, and budget to create a tailored blueprint."
    },
    {
      num: "02",
      title: "Plan",
      desc: "We lock in venues, vendors, decor, artists, and detailed run-sheets."
    },
    {
      num: "03",
      title: "Rehearse",
      desc: "Fun, stress-free choreography sessions designed for every age group."
    },
    {
      num: "04",
      title: "Celebrate",
      desc: "We run the show seamlessly so you can actually enjoy your own event."
    }
  ];

  return (
    <section className="bg-ivory py-[120px] px-6 md:px-16 text-ink overflow-hidden">
      <div className="max-w-[1920px] mx-auto text-center mb-20">
        <h2 className="font-display font-semibold text-[36px] md:text-[44px] leading-tight">
          From first call to final bow.
        </h2>
      </div>

      <div ref={ref} className="max-w-[1920px] mx-auto relative">
        {/* Connecting Line */}
        <div 
          className="hidden md:block absolute top-[24px] left-[10%] right-[10%] h-[1px] border-t border-dashed border-rani origin-left transition-transform duration-1200 ease-out"
          style={{ transform: isVisible ? 'scaleX(1)' : 'scaleX(0)' }}
        />

        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 relative z-10">
          {steps.map((step, i) => (
            <div 
              key={i}
              className={`flex flex-col items-center md:items-start text-center md:text-left ${isVisible ? 'reveal-visible' : 'reveal-hidden'}`}
              style={{ transitionDelay: `${i * 0.15}s` }}
            >
              <div className="font-display font-bold text-[32px] text-rani mb-6 bg-ivory md:pr-6">
                {step.num}
              </div>
              <h3 className="font-display font-semibold text-[22px] mb-4">
                {step.title}
              </h3>
              <p className="font-sans font-normal text-[15px] leading-[1.6]">
                {step.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
