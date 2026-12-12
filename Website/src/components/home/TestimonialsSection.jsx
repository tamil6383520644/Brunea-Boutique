import React, { useEffect, useState } from 'react';
import Reveal from '../common/Reveal';
import StarRating from '../common/StarRating';
import SmartImage from '../common/SmartImage';
import useTestimonials from '../../hooks/useTestimonials';

export default function TestimonialsSection() {
  const { testimonials } = useTestimonials(8);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [itemsPerView, setItemsPerView] = useState(4);

  // Responsive items
  useEffect(() => {
    const updateItemsPerView = () => {
      if (window.innerWidth < 576) {
        setItemsPerView(1);
      } else if (window.innerWidth < 992) {
        setItemsPerView(2);
      } else {
        setItemsPerView(4);
      }
    };

    updateItemsPerView();

    window.addEventListener('resize', updateItemsPerView);

    return () => {
      window.removeEventListener('resize', updateItemsPerView);
    };
  }, []);

  // Reset index when screen size changes
  useEffect(() => {
    setCurrentIndex(0);
  }, [itemsPerView]);

  // Maximum slide index
  const maxIndex = Math.max(0, testimonials.length - itemsPerView);

  // Next
  const nextSlide = () => {
    setCurrentIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  // Previous
  const prevSlide = () => {
    setCurrentIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  // Auto slide
  useEffect(() => {
    if (testimonials.length <= itemsPerView) return;

    const interval = setInterval(() => {
      nextSlide();
    }, 5000);

    return () => clearInterval(interval);
  }, [testimonials.length, itemsPerView, maxIndex]);

  // Nothing published
  if (!testimonials.length) return null;

  return (
    <section
      className="section-padding"
      style={{ background: 'var(--bg-surface-alt)' }}
      aria-labelledby="testimonial-heading"
    >
      <div className="container-wide">
        {/* Heading */}
        <Reveal className="text-center mb-5">
          <span className="eyebrow justify-content-center d-flex">Client Love</span>

          <h2 id="testimonial-heading" className="section-title">
            What Our Clients <em>Say</em>
          </h2>

          <div className="divider-accent"></div>
        </Reveal>

        {/* Slider */}
        <div className="testimonial-slider-wrapper">
          {/* Previous */}
          {/* {testimonials.length > itemsPerView && (
            <button
              type="button"
              className="testimonial-arrow testimonial-arrow-left"
              onClick={prevSlide}
              aria-label="Previous testimonial"
            >
              <i className="bi bi-chevron-left"></i>
            </button>
          )} */}

          {/* Viewport */}
          <div className="testimonial-slider">
            <div
              className="testimonial-track"
              style={{
                transform: `translateX(-${currentIndex * (100 / itemsPerView)}%)`,
              }}
            >
              {testimonials.map((t) => {
                const firstLetter = t.name?.charAt(0)?.toUpperCase() || '?';

                return (
                  <div
                    className="testimonial-slide"
                    key={t.id}
                    style={{
                      flex: `0 0 ${100 / itemsPerView}%`,
                    }}
                  >
                    <div className="testimonial-card h-100 text-center">
                      {/* Avatar */}
                      <div className="testimonial-avatar mx-auto mb-3">
                        {t.avatar ? (
                          <SmartImage
                            src={t.avatar}
                            alt={`${t.name}, ${t.role || ''}`}
                            className="testimonial-avatar-img"
                          />
                        ) : (
                          <div className="testimonial-avatar-letter">{firstLetter}</div>
                        )}
                      </div>

                      {/* Rating */}
                      <div className="mb-3">
                        <StarRating rating={t.rating} />
                      </div>

                      {/* Quote */}
                      <div className="testimonial-quote">
                        <span className="quote-icon">“</span>

                        <p>{t.quote}</p>

                        <span className="quote-icon quote-end">”</span>
                      </div>

                      {/* User */}
                      <div className="testimonial-user">
                        <p className="testimonial-name mb-1">{t.name}</p>

                        {t.role && <p className="testimonial-role mb-0">{t.role}</p>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next */}
          {/* {testimonials.length > itemsPerView && (
            <button
              type="button"
              className="testimonial-arrow testimonial-arrow-right"
              onClick={nextSlide}
              aria-label="Next testimonial"
            >
              <i className="bi bi-chevron-right"></i>
            </button>
          )} */}
        </div>

        {/* Dots */}
        {testimonials.length > itemsPerView && (
          <div className="testimonial-dots">
            {Array.from({
              length: maxIndex + 1,
            }).map((_, index) => (
              <button
                key={index}
                type="button"
                className={`testimonial-dot ${currentIndex === index ? 'active' : ''}`}
                onClick={() => setCurrentIndex(index)}
                aria-label={`Go to testimonial ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
