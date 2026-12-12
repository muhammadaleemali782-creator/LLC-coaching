import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MapPin, Phone, Mail, Clock, MessageSquare, Send, Sparkles, CheckCircle2, ExternalLink } from 'lucide-react';
import { Youtube, Instagram } from './SocialIcons';
import { getGoogleMapEmbedUrl, getGoogleMapAppUrl } from '../utils/mapUtils';

export const ContactSection: React.FC = () => {
  const { showToast, websiteSettings, submitAdmissionInquiry } = useApp();
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);

  const director = websiteSettings?.directorName || 'Aman Singh Gautam';
  const phone = websiteSettings?.contactPhone || websiteSettings?.phone || '+91 9250703092';
  const email = websiteSettings?.contactEmail || 'admissions@lcc.edu';
  const address = websiteSettings?.contactAddress || 'Palahipatti, Varanasi, Sindhora Road — Near Union Bank';
  const officeHours = websiteSettings?.officeHours || 'Monday to Saturday: 7:00 AM – 7:30 PM\nSunday: 9:00 AM – 1:00 PM (Mock Tests & Doubt Clinics)';
  const mapEmbedUrl = getGoogleMapEmbedUrl(websiteSettings?.googleMapsEmbedUrl, address);
  const mapAppUrl = getGoogleMapAppUrl(websiteSettings?.googleMapsEmbedUrl, address);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone) {
      showToast('Please enter your Name and Mobile Number.', 'warning');
      return;
    }
    try {
      const ok = await submitAdmissionInquiry({
        studentName: form.name,
        parentName: 'Website Contact Form',
        phone: form.phone,
        email: form.email || 'no-email@lcc.edu',
        currentClass: 'General Counseling',
        targetCourse: 'Counseling Callback',
        message: form.message || 'Callback requested via Contact Us form.'
      });
      if (ok) setSent(true);
    } catch {
      showToast('Failed to send inquiry. Please call us directly.', 'error');
    }
  };

  return (
    <section id="contact-section" className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F8FAFC] border-t border-slate-200/80 relative">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-100/80 text-[#0066FF] text-xs font-black uppercase tracking-wider mb-3">
            <Phone className="w-3.5 h-3.5" />
            <span>Campus & Help Desk</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-4">
            Get in Touch with <span className="text-[#0066FF]">{websiteSettings?.shortName || 'L.C.C.'} Mentors</span>
          </h2>
          <p className="text-slate-600 text-sm sm:text-base leading-relaxed font-medium">
            Have questions about course fees, class timings, study material, or computer diplomas? Visit our campus or reach out directly.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left Column: Contact Cards */}
          <div className="lg:col-span-5 space-y-4">
            
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card-clean flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-blue-50 text-[#0066FF] shrink-0">
                <MapPin className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 mb-1">Campus Location</h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  {address}
                </p>
              </div>
            </div>

            <div
              onClick={() => {
                if (typeof document !== 'undefined' && document.body.classList.contains('visual-editor-mode-active')) {
                  return;
                }
                const telHref = `tel:${phone.replace(/[^\d+]/g, '')}`;
                window.location.href = telHref;
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  if (typeof document !== 'undefined' && document.body.classList.contains('visual-editor-mode-active')) {
                    return;
                  }
                  e.preventDefault();
                  window.location.href = `tel:${phone.replace(/[^\d+]/g, '')}`;
                }
              }}
              aria-label={`Call ${phone}`}
              className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card-clean flex items-start gap-4 cursor-pointer hover:border-blue-300 hover:shadow-md transition-all group"
            >
              <div className="p-3 rounded-2xl bg-blue-50 text-[#0066FF] group-hover:bg-[#0066FF] group-hover:text-white transition-colors shrink-0">
                <Phone className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-black text-slate-900 mb-1">Helpline Phone</h4>
                <p className="text-xs text-slate-600 font-medium">
                  {phone}
                </p>
                <span className="text-[11px] text-emerald-600 font-bold block mt-1">
                  Director: {director}
                </span>
                <a
                  id="btn-contact-direct-call"
                  href={`tel:${phone.replace(/[^\d+]/g, '')}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (typeof document !== 'undefined' && document.body.classList.contains('visual-editor-mode-active')) {
                      e.preventDefault();
                    }
                  }}
                  className="inline-flex items-center gap-1 mt-2 text-[11px] font-black text-[#0066FF] hover:underline"
                >
                  Tap to Call
                </a>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-card-clean flex items-start gap-4">
              <div className="p-3 rounded-2xl bg-blue-50 text-[#0066FF] shrink-0">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900 mb-1">Class & Office Hours</h4>
                <p className="text-xs text-slate-600 font-medium leading-relaxed whitespace-pre-line">
                  {officeHours}
                </p>
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-black text-emerald-700 uppercase block">WhatsApp Support</span>
                <span className="text-sm font-black text-slate-900">Instant Chat Available</span>
              </div>
              <a
                href={`https://wa.me/${phone.replace(/[^0-9]/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat Now</span>
              </a>
            </div>

          </div>

          {/* Right Column: Google Maps Embed + Quick Form */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Interactive Google Map Embed */}
            <div className="rounded-3xl overflow-hidden border border-slate-200 shadow-card-clean bg-slate-100 relative group">
              <div className="h-64 sm:h-72">
                <iframe
                  title="LCC Coaching Location"
                  src={mapEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                />
              </div>
              <div className="p-3 bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700 truncate max-w-[70%]">📍 {address}</span>
                <a
                  href={mapAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-black text-[#0066FF] hover:underline"
                >
                  <span>Open in Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Quick Contact Form */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/90 shadow-card-clean">
              <h4 className="text-sm font-black text-slate-900 mb-4">Send a Direct Message</h4>

              {sent ? (
                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-700 text-xs font-bold text-center">
                  Thank you! Your message has been delivered to {director} & counseling team.
                </div>
              ) : (
                <form onSubmit={handleSend} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Your Name *"
                      value={form.name}
                      onChange={e => setForm({ ...form, name: e.target.value })}
                      className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone / WhatsApp Number *"
                      value={form.phone}
                      onChange={e => setForm({ ...form, phone: e.target.value })}
                      className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Your Query or Message..."
                    value={form.message}
                    onChange={e => setForm({ ...form, message: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium resize-none"
                  />
                  <button
                    type="submit"
                    className="px-6 py-3 rounded-full bg-[#0066FF] hover:bg-blue-700 text-white font-black text-xs uppercase tracking-wider shadow-sm transition-all flex items-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Message</span>
                  </button>
                </form>
              )}
            </div>

          </div>

        </div>

      </div>
    </section>
  );
};
