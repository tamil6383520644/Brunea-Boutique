import React, { useState } from 'react';
import { toast } from 'react-toastify';
import SEO from '../../components/common/SEO';
import Reveal from '../../components/common/Reveal';
import SmartImage from '../../components/common/SmartImage';
import { sendContactMessage } from '../../services/api';
import contact from '../../assets/images/contact.jfif';
import { LinkData } from '../../data/siteData';

const EMPTY_FORM = { name: '', email: '', phone: '', subject: '', message: '', website: '' };

export default function Contact() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    try {
      await sendContactMessage({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject.trim(),
        message: form.message.trim(),
        website: form.website,
      });
      toast.success("Your message has been sent! We'll get back to you soon.");
      setForm(EMPTY_FORM);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <SEO
        title="Contact Us"
        description="Get in touch with BRUNEA for support, styling advice, or general inquiries."
        keywords="contact boutique, customer support, BRUNEA inquiries"
      />
      <div className="container section-padding-sm" style={{ paddingTop: '2rem' }}>
        <Reveal className="text-center mb-5">
          <span className="eyebrow">Get In Touch</span>
          <h1 className="section-title">We'd Love to Hear From You</h1>
          <div className="divider-accent"></div>
        </Reveal>

        <div className="row g-4 mb-5">
          {[
            {
              icon: 'bi-geo-alt',
              title: 'Visit Us',
              info: LinkData.address,
            },
            {
              icon: 'bi-envelope',
              title: 'Email Us',
              info: <a href={`mailto:${LinkData.email}`}>{LinkData.email}</a>,
            },
            {
              icon: 'bi-telephone',
              title: 'Call Us',
              info: <a href={`tel:+91${LinkData.contact_num}`}>+91 {LinkData.contact_num}</a>,
            },
          ].map((c, i) => (
            <div className="col-md-4" key={i}>
              <Reveal
                variant="scale"
                className="card-surface card-shadow p-4 text-center h-100 tilt-3d-card"
              >
                <i
                  className={`bi ${c.icon}`}
                  style={{ fontSize: '1.8rem', color: 'var(--gold-deep)' }}
                  aria-hidden="true"
                />

                <h6 className="mt-2 mb-1">{c.title}</h6>

                <p className="small mb-0">{c.info}</p>
              </Reveal>
            </div>
          ))}
        </div>

        <div className="row g-5 align-items-center">
          <div className="col-lg-6">
            <Reveal variant="left">
              <SmartImage
                src={contact}
                alt="Visit the BRUNEA Boutique House in Salem"
                icon="bi-shop"
                className="img-fluid"
                style={{
                  borderRadius: 'var(--radius-md)',
                  width: '100%',
                  height: 460,
                  objectFit: 'cover',
                }}
              />
            </Reveal>
          </div>
          <div className="col-lg-6">
            <Reveal variant="right">
              <form onSubmit={handleSubmit} className="card-surface p-4">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small">Name</label>
                    <input
                      required
                      className="form-control"
                      value={form.name}
                      maxLength={100}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small">Email</label>
                    <input
                      type="email"
                      required
                      className="form-control"
                      value={form.email}
                      maxLength={254}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small">Mobile / WhatsApp</label>
                    <input
                      type="tel"
                      required
                      className="form-control"
                      value={form.phone}
                      maxLength={18}
                      pattern="\+?[0-9 \-]{10,18}"
                      title="Enter a 10-digit mobile number"
                      placeholder="98765 43210"
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small">Subject</label>
                    <input
                      required
                      className="form-control"
                      value={form.subject}
                      maxLength={200}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small">Message</label>
                    <textarea
                      required
                      rows="4"
                      className="form-control"
                      value={form.message}
                      maxLength={5000}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                    ></textarea>
                  </div>
                </div>
                {/* Honeypot: hidden from people, bots fill it in and get silently ignored. */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
                />
                <button type="submit" className="btn-boutique-primary mt-4" disabled={sending}>
                  <span>{sending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            </Reveal>
          </div>
        </div>
      </div>
    </>
  );
}
