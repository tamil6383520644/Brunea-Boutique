import React from 'react';

const DEFAULT_ITEMS = [
  'Handwoven Kanjivarams',
  'Bridal Couture Collection',
  'Handcrafted Chikankari',
  'Exquisite Zardozi & Kundan',
  'Custom Blouse Stitching',
  'Pan-India Delivery',
];

export default function MarqueeStrip({ items = DEFAULT_ITEMS }) {
  const doubled = [...items, ...items];
  return (
    <div className="marquee-strip" aria-hidden="true">
      <div className="marquee-track">
        {doubled.map((item, idx) => (
          <span key={idx}>{item}</span>
        ))}
      </div>
    </div>
  );
}
