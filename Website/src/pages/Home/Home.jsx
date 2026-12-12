import React from 'react';
import SEO from '../../components/common/SEO';
import Hero from '../../components/home/Hero';
import PreRegisterBanner from '../../components/home/PreRegisterBanner';
import MarqueeStrip from '../../components/home/MarqueeStrip';
import CategoryShowcase from '../../components/home/CategoryShowcase';
import FeaturedProducts from '../../components/home/FeaturedProducts';
import BestSellersTrending from '../../components/home/BestSellersTrending';
import BridalFeature from '../../components/home/BridalFeature';
import StorySection from '../../components/home/StorySection';
import WhyChooseUs from '../../components/home/WhyChooseUs';
import {
  PromoBanner,
  SeasonalCollection,
  NewsletterSection,
} from '../../components/home/NewsletterAndPromo';
import TestimonialsSection from '../../components/home/TestimonialsSection';
import InstagramGallery from '../../components/home/InstagramGallery';

export default function Home() {
  return (
    <>
      <SEO
        title="Home"
        description="BRUNEA — a premium BRUNEA ethnic wear boutique offering handwoven Kanjivaram & Banarasi sarees, bridal lehengas, chikankari suits, and hand-set jewellery."
        keywords="BRUNEA boutique, designer sarees, bridal lehenga, kanjivaram silk saree, banarasi saree, chikankari salwar suit, ethnic wear online india"
      />
      <Hero />
      <PreRegisterBanner />
      <MarqueeStrip />
      <CategoryShowcase />
      <FeaturedProducts />
      <BridalFeature />
      <BestSellersTrending />
      <StorySection />
      <PromoBanner />
      <SeasonalCollection />
      <WhyChooseUs />
      <TestimonialsSection />
      <InstagramGallery />
      <NewsletterSection />
    </>
  );
}
