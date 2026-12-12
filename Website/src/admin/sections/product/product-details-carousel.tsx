import { useEffect } from 'react';

import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';

import { Image } from 'src/admin/components/image';
import { Iconify } from 'src/admin/components/iconify';
import { Lightbox, useLightbox } from 'src/admin/components/lightbox';
import {
  Carousel,
  useCarousel,
  CarouselThumb,
  CarouselThumbs,
  CarouselArrowNumberButtons,
} from 'src/admin/components/carousel';

// ----------------------------------------------------------------------
// From the Minimal kit's product-details-carousel; slides carry the view name (Front, Back…).

export type CarouselImage = { src: string; alt?: string };

type Props = {
  images: CarouselImage[];
};

export function ProductDetailsCarousel({ images }: Props) {
  const carousel = useCarousel({ thumbs: { slidesToShow: 'auto' } });

  const slides = images.map((img) => ({ src: img.src, description: img.alt }));

  const lightbox = useLightbox(slides);

  useEffect(() => {
    if (lightbox.open) {
      carousel.mainApi?.scrollTo(lightbox.selected, true);
    }
  }, [carousel.mainApi, lightbox.open, lightbox.selected]);

  if (!slides.length) {
    return (
      <Box
        sx={{
          gap: 1,
          display: 'flex',
          borderRadius: 2,
          aspectRatio: '1 / 1',
          alignItems: 'center',
          flexDirection: 'column',
          justifyContent: 'center',
          color: 'text.disabled',
          bgcolor: 'background.neutral',
        }}
      >
        <Iconify icon="solar:gallery-wide-bold" width={48} />
        <Typography variant="body2">No photos for this color yet</Typography>
      </Box>
    );
  }

  const selectedAlt = images[carousel.dots.selectedIndex]?.alt;

  return (
    <>
      <div>
        <Box sx={{ mb: 2.5, position: 'relative' }}>
          {selectedAlt && (
            <Box
              sx={{
                top: 16,
                left: 16,
                zIndex: 9,
                px: 1.25,
                py: 0.5,
                borderRadius: 1,
                position: 'absolute',
                typography: 'caption',
                fontWeight: 'fontWeightSemiBold',
                color: 'common.white',
                bgcolor: 'rgba(0,0,0,0.48)',
              }}
            >
              {selectedAlt}
            </Box>
          )}

          <CarouselArrowNumberButtons
            {...carousel.arrows}
            options={carousel.options}
            totalSlides={carousel.dots.dotCount}
            selectedIndex={carousel.dots.selectedIndex + 1}
            sx={{ right: 16, bottom: 16, position: 'absolute' }}
          />

          <Carousel carousel={carousel} sx={{ borderRadius: 2 }}>
            {slides.map((slide) => (
              <Image
                key={slide.src}
                alt={slide.description ?? slide.src}
                src={slide.src}
                ratio="1/1"
                onClick={() => lightbox.onOpen(slide.src)}
                sx={{ cursor: 'zoom-in', minWidth: 320 }}
              />
            ))}
          </Carousel>
        </Box>

        <CarouselThumbs
          ref={carousel.thumbs.thumbsRef}
          options={carousel.options?.thumbs}
          slotProps={{ disableMask: true }}
          sx={{ width: 360 }}
        >
          {slides.map((item, index) => (
            <CarouselThumb
              key={item.src}
              index={index}
              src={item.src}
              selected={index === carousel.thumbs.selectedIndex}
              onClick={() => carousel.thumbs.onClickThumb(index)}
            />
          ))}
        </CarouselThumbs>
      </div>

      <Lightbox
        index={lightbox.selected}
        slides={slides}
        open={lightbox.open}
        close={lightbox.onClose}
        onGetCurrentIndex={(index) => lightbox.setSelected(index)}
      />
    </>
  );
}
