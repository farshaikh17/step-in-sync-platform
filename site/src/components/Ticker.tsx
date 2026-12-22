export function Ticker() {
  const items = [
    "Destination Weddings",
    "Sangeet Nights",
    "Corporate Launches",
    "Navratri & Dandiya",
    "Celebrity Artists",
    "500+ Events",
    "Full Production",
    "Trusted Vendor Network"
  ];

  return (
    <div className="w-full overflow-hidden" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)' }}>
      <div className="flex w-max animate-marquee-left">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex gap-16 px-8">
            {items.map((item, j) => (
              <div key={j} className="flex items-center gap-3">
                <span className="text-gold text-[12px]">✦</span>
                <span className="font-sans font-medium text-[15px] text-ivory-dim whitespace-nowrap">
                  {item}
                </span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
