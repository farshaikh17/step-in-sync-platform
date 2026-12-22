export function Footer() {
  return (
    <footer id="contact" className="bg-[#0D040A] text-ivory pt-[64px] px-6 md:px-16 pb-[32px]">
      <div className="max-w-[1920px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          {/* Col 1 */}
          <div className="flex flex-col gap-6">
            <a href="#" className="font-display font-bold text-[22px] tracking-wide">
              Step In <span className="text-gold">Sync</span>
            </a>
            <p className="font-sans font-normal text-[15px] text-ivory-dim leading-[1.6]">
              Experience creators — turning ideas into celebrations, celebrations into memories.
            </p>
          </div>

          {/* Col 2 */}
          <div className="flex flex-col gap-4">
            <h4 className="font-sans font-semibold text-[13px] text-gold uppercase tracking-[2px] mb-2">
              Services
            </h4>
            <a href="#" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Wedding Events</a>
            <a href="#" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Wedding Choreography</a>
            <a href="#" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Corporate Events</a>
            <a href="#" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Entertainment</a>
          </div>

          {/* Col 3 */}
          <div className="flex flex-col gap-4">
            <h4 className="font-sans font-semibold text-[13px] text-gold uppercase tracking-[2px] mb-2">
              Company
            </h4>
            <a href="#about" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">About Us</a>
            <a href="#" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Blog</a>
            <a href="#contact" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">Contact</a>
          </div>

          {/* Col 4 */}
          <div className="flex flex-col gap-4">
            <h4 className="font-sans font-semibold text-[13px] text-gold uppercase tracking-[2px] mb-2">
              Contact
            </h4>
            <p className="font-sans text-[15px] text-ivory-dim">
              Mumbai, India
            </p>
            <a href="tel:+919876543210" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">
              +91 98765 43210
            </a>
            <a href="mailto:hello@stepinsync.in" className="font-sans text-[15px] text-ivory-dim hover:text-gold transition-colors">
              hello@stepinsync.in
            </a>
            
            <div className="flex gap-4 mt-2">
              <a href="#" className="text-ivory-dim hover:text-gold transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              <a href="#" className="text-ivory-dim hover:text-gold transition-colors">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33 2.78 2.78 0 0 0 1.94 2c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z"></path>
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
                </svg>
              </a>
            </div>
          </div>
        </div>

        <div className="border-t border-[rgba(255,246,234,0.1)] pt-8 text-center md:text-left">
          <p className="font-sans text-[13px] text-ivory-dim">
            © 2026 Step In Sync Events · Mumbai
          </p>
        </div>
      </div>
    </footer>
  );
}
