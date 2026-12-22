import { useReveal } from '@/hooks/use-reveal';

const services = [
  {
    title: 'Wedding Events',
    desc: 'Engagement, Mehendi, Haldi, Sangeet, Wedding, Reception, Destination Weddings, Anniversaries.',
    icon: <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
  },
  {
    title: 'Wedding Choreography',
    desc: 'Bride & groom, couple, family & friends performances, theme concepts, full sangeet direction.',
    icon: <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>,
    specialty: true
  },
  {
    title: 'Corporate Events',
    desc: 'Annual days, award nights, product launches, team building, dealer meets, conferences.',
    icon: <path d="M4 19h16v2H4zM20 5H4v12h16V5zM14 9h4v2h-4V9z"/>
  },
  {
    title: 'Social Events',
    desc: 'Birthdays, baby showers, naming ceremonies, housewarmings, retirements, family gatherings.',
    icon: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  },
  {
    title: 'Festival & Cultural',
    desc: 'Navratri, Ganesh festival programs, dandiya nights, society & college festivals.',
    icon: <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
  },
  {
    title: 'Entertainment Management',
    desc: 'Dancers, celebrity artists, singers, live bands, DJs, anchors, specialty performers.',
    icon: <path d="M9 18V5l12-2v13M9 9l12-2M6 15a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm12-2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/>
  },
  {
    title: 'Production & Technical',
    desc: 'Stage design, sound, lighting, LED walls, special effects, trussing, AV, power backup.',
    icon: <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
  },
  {
    title: 'Decor & Venue',
    desc: 'Theme decor, florals, entrance concepts, stage decor, backdrops, seating layouts, styling.',
    icon: <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>
  }
];

export function Services() {
  const { ref, isVisible } = useReveal();

  return (
    <section id="services" className="bg-ink py-[120px] px-6 md:px-16 text-ivory">
      <div className="max-w-[1920px] mx-auto">
        <div className="mb-16">
          <div className="font-sans font-semibold text-[12px] tracking-[3px] text-gold uppercase mb-6">
            What We Do
          </div>
          <h2 className="font-display font-semibold text-[36px] md:text-[44px] leading-tight">
            One team. Every detail.
          </h2>
        </div>

        <div ref={ref} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service, i) => {
            const CardContent = (
              <div className="h-full bg-ink-2 border border-[rgba(232,180,74,0.14)] rounded-[20px] p-8 transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[6px] hover:border-[rgba(224,72,127,0.5)] hover:shadow-[0_24px_48px_rgba(224,72,127,0.12)] group relative overflow-hidden">
                {service.specialty && (
                  <div className="absolute top-4 right-4 bg-rani text-ivory font-sans font-semibold text-[11px] uppercase tracking-wider px-3 py-1 rounded-full">
                    Our Specialty
                  </div>
                )}
                
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="mb-6">
                  {service.icon}
                </svg>
                
                <h3 className="font-display font-semibold text-[22px] mb-4">
                  {service.title}
                </h3>
                
                <p className="font-sans font-normal text-[15px] text-ivory-dim line-clamp-3">
                  {service.desc}
                </p>

                <div className="mt-6 font-sans font-medium text-[14px] text-gold opacity-0 transform translate-x-[-8px] transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
                  Explore →
                </div>
              </div>
            );

            return (
              <div 
                key={i} 
                className={isVisible ? 'reveal-visible' : 'reveal-hidden'}
                style={{ transitionDelay: `${i * 0.08}s` }}
              >
                {service.specialty ? (
                  <div className="card-border-wrap h-full rounded-[20px]">
                    {CardContent}
                  </div>
                ) : (
                  CardContent
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
