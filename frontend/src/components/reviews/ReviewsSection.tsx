import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { api } from '../../api/client';
import { Star, MessageSquarePlus, Quote, Award, Send, Bot, Clock, Loader2 } from 'lucide-react';
import { ReviewSubmitModal } from '../modals/ReviewSubmitModal';
import { Review } from '../../types';

export const ReviewsSection: React.FC = () => {
  const { reviews, currentStudent, addReviewLocally, showToast, setIsLiveSupportChatOpen } = useApp();
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  // Inline Public Comment Box state
  const [name, setName] = useState('');
  const [studentClass, setStudentClass] = useState('Student / Website Visitor');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mySubmitted, setMySubmitted] = useState<Review[]>([]);

  useEffect(() => {
    if (currentStudent?.name) {
      setName(prev => prev || currentStudent.name);
    }
  }, [currentStudent]);

  // Show approved reviews plus any comment the current visitor just posted in this session
  const approvedReviews = reviews.filter(r => r.status === 'approved');
  const visibleComments = [...mySubmitted, ...approvedReviews.filter(r => !mySubmitted.some(m => m.id === r.id))];

  const handleInlineCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !comment.trim()) {
      showToast('Please enter your name and comment.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        studentName: name.trim(),
        studentClass: studentClass.trim() || 'Website Visitor',
        rating,
        comment: comment.trim()
      };
      const res = await api.reviews.submit(payload);
      const saved: Review = res?.data || {
        id: `rev-${Date.now()}`,
        ...payload,
        status: 'pending',
        date: new Date().toISOString().split('T')[0]
      };
      addReviewLocally(saved);
      setMySubmitted(prev => [saved, ...prev]);
      setComment('');
      showToast('Comment posted! It will appear live for everyone once approved by Admin.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Could not post comment right now. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="reviews-section" className="py-16 sm:py-20 px-3 sm:px-6 lg:px-8 bg-white relative overflow-hidden">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-black uppercase tracking-wider">
              <Award className="w-3.5 h-3.5" />
              <span>Public Comments &amp; Testimonials</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Student &amp; Visitor <span className="text-[#0066FF]">Comments</span>
            </h2>
            <p className="text-xs sm:text-base text-slate-600 font-medium">
              Share your comment, feedback, or experience at L.C.C., or read verified student reviews.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsLiveSupportChatOpen(true)}
              className="px-4 py-3 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <Bot className="w-4 h-4" />
              <span>Ask Query / Smart Bot</span>
            </button>
            <button
              type="button"
              onClick={() => setIsSubmitOpen(true)}
              className="px-4 py-3 rounded-2xl bg-blue-50 hover:bg-blue-100 text-[#0066FF] border border-blue-200 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-xs"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>Write a Review</span>
            </button>
          </div>
        </div>

        {/* Inline Visible Comment Composer */}
        <form
          onSubmit={handleInlineCommentSubmit}
          id="public-comment-form"
          className="bg-[#F8FAFC] border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
              <MessageSquarePlus className="w-4 h-4 text-[#0066FF]" />
              <span>Post a Public Comment</span>
            </h3>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 mr-1">Rating:</span>
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  aria-label={`Rate ${star} stars`}
                  className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      star <= rating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              id="public-comment-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name *"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium"
            />
            <input
              id="public-comment-class"
              type="text"
              value={studentClass}
              onChange={(e) => setStudentClass(e.target.value)}
              placeholder="Class / Batch / Parent (optional)"
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium"
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
            <textarea
              id="public-comment-textarea"
              required
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write your comment about L.C.C. classes, teachers, study vault, or ask feedback..."
              className="flex-1 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#0066FF] font-medium resize-none"
            />
            <button
              type="submit"
              id="btn-post-public-comment"
              disabled={isSubmitting}
              className="px-6 py-3 rounded-xl bg-[#0066FF] hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer shrink-0 transition-all"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              <span>{isSubmitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </form>

        {/* Comments / Reviews Grid */}
        {visibleComments.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleComments.map((rev) => (
              <div
                key={rev.id}
                className="bg-slate-50 border border-slate-200/90 rounded-3xl p-6 flex flex-col justify-between space-y-4 hover:shadow-card-clean transition-all duration-300"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {[...Array(rev.rating || 5)].map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    {rev.status === 'pending' ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
                        <Clock className="w-3 h-3" />
                        <span>Pending Approval</span>
                      </span>
                    ) : (
                      <Quote className="w-6 h-6 text-blue-200/80" />
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-black text-slate-900">{rev.studentName}</h4>
                    <span className="text-[10px] text-[#0066FF] font-bold block">{rev.studentClass}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 font-mono">{rev.date}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 bg-slate-50 rounded-3xl border border-dashed border-slate-200 text-xs sm:text-sm text-slate-500 font-medium">
            Be the first to share a comment using the box above!
          </div>
        )}
      </div>

      <ReviewSubmitModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
      />
    </section>
  );
};
