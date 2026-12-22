import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Ticker } from "@/components/Ticker";
import { About } from "@/components/About";
import { Services } from "@/components/Services";
import { Choreography } from "@/components/Choreography";
import { Process } from "@/components/Process";
import { WhyUs } from "@/components/WhyUs";
import { MissionVision } from "@/components/MissionVision";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-ink text-ivory selection:bg-rani selection:text-ivory font-sans">
      <Header />
      <main>
        <Hero />
        
        {/* Ticker Strip */}
        <div className="bg-black py-[28px] border-t border-[rgba(232,180,74,0.15)] relative z-10">
          <Ticker />
        </div>
        
        {/* Transition Gradient */}
        <div className="h-[120px] w-full bg-gradient-to-b from-black to-ink" />

        <About />
        <Services />
        <Choreography />
        <Process />
        <WhyUs />
        <MissionVision />
        <CTA />
      </main>
      <Footer />
    </div>
  );
};

export default Index;
