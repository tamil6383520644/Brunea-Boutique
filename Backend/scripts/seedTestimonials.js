// Adds the website's original testimonials to the database, so the site isn't empty
// before staff add their own in the admin panel. Does nothing if any testimonial exists.
// Usage: npm run seed:testimonials
require('dotenv').config();
const mongoose = require('mongoose');
const Testimonial = require('../src/models/Testimonial');

const avatar = (id) => `https://images.unsplash.com/${id}?w=150&h=150&fit=crop&q=80`;

const TESTIMONIALS = [
  {
    customer_name: 'Isabella Fernandes',
    designation: 'Bridal Trousseau Client',
    image: avatar('photo-1494790108377-be9c29b29330'),
    message:
      'My entire wedding trousseau came from FASHION — the Banarasi bridal saree alone drew gasps at my reception. Every thread felt considered.',
  },
  {
    customer_name: 'Kavya Menon',
    designation: 'Editorial Stylist',
    image: avatar('photo-1517841905240-472988babdf9'),
    message:
      'I source pieces for shoots from FASHION because the zari work and finishing hold up to a macro lens. Nothing about it reads mass-produced.',
  },
  {
    customer_name: 'Riya Kapoor',
    designation: 'Verified Buyer',
    image: avatar('photo-1524504388940-b1c1722653e1'),
    message:
      "The mirror-work lehenga I ordered for my sister's sangeet fit like it was tailored for me. The mirror placement alone must have taken days.",
  },
  {
    customer_name: 'Sneha Iyer',
    designation: 'Verified Buyer',
    image: avatar('photo-1531123897727-8f129e1688ce'),
    message:
      "Ordered a chikankari suit for a friend's mehndi — the hand embroidery is genuinely museum-quality. Worth every rupee.",
  },
];

(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const count = await Testimonial.countDocuments();
  if (count) {
    console.log(`${count} testimonial(s) already exist; nothing added.`);
  } else {
    await Testimonial.insertMany(TESTIMONIALS.map((t, i) => ({ ...t, rating: 5, sort_order: i + 1 })));
    console.log(`Added ${TESTIMONIALS.length} testimonials.`);
  }

  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
