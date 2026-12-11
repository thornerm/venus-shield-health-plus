import LandingHeader from '@/components/landing/LandingHeader';
import LandingHero from '@/components/landing/LandingHero';
import LandingBody from '@/components/landing/LandingBody';
import LandingFooter from '@/components/landing/LandingFooter';

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <div className="bg-sidebar">
        <LandingHeader />
        <LandingHero />
      </div>
      <LandingBody />
      <LandingFooter />
    </div>
  );
}