import { useState, useEffect } from 'react';
import { Menu } from 'lucide-react';

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.9);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Weddings', href: '#services', active: true },
    { name: 'Corporate', href: '#services' },
    { name: 'Choreography', href: '#choreography' },
    { name: 'Services', href: '#services' },
    { name: 'About', href: '#about' },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-[100] flex items-center justify-between p-4 sm:p-5 transition-colors duration-300 ${scrolled ? 'bg-black/70 backdrop-blur-md' : ''}`}>
      {/* Left */}
      <div className="flex items-center gap-2 relative z-[101]">
        <svg width="26" height="26" viewBox="0 0 256 256" fill="#E8B44A">
          <path d="M 256 256 L 128 256 L 0 128 L 128 128 Z M 256 128 L 128 128 L 0 0 L 128 0 Z" />
        </svg>
        <span className="text-white text-2xl font-display italic">Step In <span style={{color:'#E8B44A'}}>Sync</span></span>
      </div>

      {/* Center pill */}
      <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 bg-white/20 backdrop-blur-md border border-white/30 rounded-full px-2 py-2 items-center gap-1 z-[101]">
        {navLinks.map((link) => (
          <a
            key={link.name}
            href={link.href}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${link.active ? 'bg-white text-gray-900' : 'text-white/80 hover:bg-white/20 hover:text-white'}`}
          >
            {link.name}
          </a>
        ))}
      </div>

      {/* Right (desktop) */}
      <a href="#contact" className="hidden md:block bg-white text-gray-900 text-sm font-semibold px-6 py-2.5 rounded-full hover:bg-gray-100 transition-colors z-[101]">
        Plan My Event
      </a>

      {/* Mobile */}
      <button className="md:hidden text-white relative z-[101]" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
        <Menu size={24} />
      </button>

      {/* Mobile Menu Panel */}
      {mobileMenuOpen && (
        <div className="absolute top-full left-0 right-0 bg-black/90 backdrop-blur-md border-t border-white/10 p-4 flex flex-col gap-4 md:hidden z-[100]">
          {navLinks.map((link) => (
            <a
              key={link.name}
              href={link.href}
              className={`text-sm font-medium ${link.active ? 'text-white' : 'text-white/80 hover:text-white'}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              {link.name}
            </a>
          ))}
          <a href="#contact" className="bg-white text-gray-900 text-sm font-semibold px-6 py-2.5 rounded-full text-center mt-2" onClick={() => setMobileMenuOpen(false)}>
            Plan My Event
          </a>
        </div>
      )}
    </nav>
  );
}
