const isFileProtocol = typeof window !== 'undefined' && window.location.protocol === 'file:';
const isLocalhost = typeof window !== 'undefined' && !isFileProtocol && (
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1' ||
  window.location.hostname === '0.0.0.0' ||
  window.location.port === '5173' ||
  window.location.port === '3000'
);
const API_BASE = import.meta.env.VITE_API_URL || (isFileProtocol ? 'https://lccedu.vercel.app/api' : (isLocalhost ? 'http://127.0.0.1:5000/api' : '/api'));

const getAuthHeader = (): Record<string, string> => {
  const adminToken = localStorage.getItem('lcc_admin_token');
  const studentToken = localStorage.getItem('lcc_auth_token');
  const token = adminToken || studentToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Generic fetcher with JSON handling, 503 cold-start retry, and timeout
async function request<T>(endpoint: string, options: RequestInit = {}, attempt = 0): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const customHeaders = (options.headers as Record<string, string>) || {};
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...getAuthHeader(),
    ...customHeaders
  };

  try {
    const res = await fetch(url, { cache: 'no-store', ...options, headers });
    if (res.status === 503 && attempt < 4) {
      await new Promise(r => setTimeout(r, 600 * (attempt + 1)));
      return request<T>(endpoint, options, attempt + 1);
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const err: any = new Error(`Server connection unavailable (${res.status})`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    if (!res.ok) {
      const err: any = new Error(data.message || `Request failed with status ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  } catch (err: any) {
    // Resilient offline fallback without console spam
    throw err;
  }
}

export const api = {
  // Auth API
  auth: {
    register: (body: { name: string; email: string; phone: string; password: string; targetClass?: string }) =>
      request<{ success: boolean; message: string; token: string; user: any }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    login: (body: { email: string; password: string }) =>
      request<{ success: boolean; message: string; token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    updateProgress: (body: { courseProgress?: Record<string, number>; quizScores?: Record<string, number> }) =>
      request<{ success: boolean; user: any }>('/auth/progress', {
        method: 'PATCH',
        body: JSON.stringify(body)
      }),
    adminLogin: (body: { email: string; password: string }) =>
      request<{ success: boolean; message: string; token: string; admin: any }>('/auth/admin-login', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    forgotPassword: (phone: string) =>
      request<{ success: boolean; message: string; sessionMobile: string; devOtpHint?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ phone })
      }),
    verifyOTP: (mobile: string, otp: string) =>
      request<{ success: boolean; message: string; resetToken: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ mobile, otp })
      }),
    resetPassword: (resetToken: string, newPassword: string) =>
      request<{ success: boolean; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ resetToken, newPassword })
      }),
    getUsers: () => request<{ success: boolean; data: any[] }>('/auth/users'),
    toggleUser: (id: string) => request<{ success: boolean; message: string; user: any }>(`/auth/users/${id}/toggle`, {
      method: 'PATCH'
    }),
    deleteUser: (id: string) => request<{ success: boolean; message: string }>(`/auth/users/${id}`, {
      method: 'DELETE'
    }),
    adminResetPassword: (id: string, tempPassword?: string) =>
      request<{ success: boolean; message: string; tempPassword: string; user?: any }>(`/auth/users/${id}/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ tempPassword })
      }),
    updatePassword: (body: { email: string; currentPassword?: string; newPassword: string }) =>
      request<{ success: boolean; message: string }>('/auth/update-password', {
        method: 'POST',
        body: JSON.stringify(body)
      })
  },

  // Courses API
  courses: {
    get: () => request<{ success: boolean; data: any[] }>('/courses'),
    create: (course: any) => request<{ success: boolean; message: string; data: any }>('/courses', {
      method: 'POST',
      body: JSON.stringify(course)
    }),
    update: (id: string, course: any) => request<{ success: boolean; message: string; data: any }>(`/courses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(course)
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/courses/${id}`, {
      method: 'DELETE'
    })
  },

  // Ads API
  ads: {
    get: (params?: { placement?: string; all?: boolean }) => {
      const query = new URLSearchParams();
      if (params?.placement) query.append('placement', params.placement);
      if (params?.all) query.append('all', 'true');
      return request<{ success: boolean; data: any[] }>(`/ads?${query.toString()}`);
    },
    create: (ad: any) => request<{ success: boolean; message: string; data: any }>('/ads', {
      method: 'POST',
      body: JSON.stringify(ad)
    }),
    update: (id: string, ad: any) => request<{ success: boolean; message: string; data: any }>(`/ads/${id}`, {
      method: 'PUT',
      body: JSON.stringify(ad)
    }),
    toggle: (id: string) => request<{ success: boolean; message: string; data: any }>(`/ads/${id}/toggle`, {
      method: 'PATCH'
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/ads/${id}`, {
      method: 'DELETE'
    }),
    trackClick: (id: string) => request<{ success: boolean }>(`/ads/click/${id}`, {
      method: 'POST'
    })
  },

  // Media (PDFs & Videos)
  media: {
    getPDFs: () => request<{ success: boolean; data: any[] }>('/media/pdfs'),
    createPDF: (pdf: any) => request<{ success: boolean; message: string; data: any }>('/media/pdfs', {
      method: 'POST',
      body: JSON.stringify(pdf)
    }),
    deletePDF: (id: string) => request<{ success: boolean; message: string }>(`/media/pdfs/${id}`, {
      method: 'DELETE'
    }),
    getVideos: (all = false) => request<{ success: boolean; data: any[] }>(`/media/videos${all ? '?all=true' : ''}`),
    createVideo: (video: any) => request<{ success: boolean; message: string; data: any }>('/media/videos', {
      method: 'POST',
      body: JSON.stringify(video)
    }),
    updateVideo: (id: string, video: any) => request<{ success: boolean; message: string; data: any }>(`/media/videos/${id}`, {
      method: 'PUT',
      body: JSON.stringify(video)
    }),
    toggleVideo: (id: string) => request<{ success: boolean; message: string; data: any }>(`/media/videos/${id}/toggle`, {
      method: 'PATCH'
    }),
    deleteVideo: (id: string) => request<{ success: boolean; message: string }>(`/media/videos/${id}`, {
      method: 'DELETE'
    })
  },

  // Notices API
  notices: {
    get: () => request<{ success: boolean; data: any[] }>('/notices'),
    create: (notice: any) => request<{ success: boolean; message: string; data: any }>('/notices', {
      method: 'POST',
      body: JSON.stringify(notice)
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/notices/${id}`, {
      method: 'DELETE'
    })
  },

  // Gallery API
  gallery: {
    get: () => request<{ success: boolean; data: any[] }>('/gallery'),
    create: (item: any) => request<{ success: boolean; message: string; data: any }>('/gallery', {
      method: 'POST',
      body: JSON.stringify(item)
    }),
    update: (id: string, item: any) => request<{ success: boolean; message: string; data: any }>(`/gallery/${id}`, {
      method: 'PUT',
      body: JSON.stringify(item)
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/gallery/${id}`, {
      method: 'DELETE'
    })
  },

  // Instagram API
  instagram: {
    get: () => request<{ success: boolean; data: any[] }>('/instagram'),
    create: (post: any) => request<{ success: boolean; message: string; data: any }>('/instagram', {
      method: 'POST',
      body: JSON.stringify(post)
    }),
    update: (id: string, post: any) => request<{ success: boolean; message: string; data: any }>(`/instagram/${id}`, {
      method: 'PUT',
      body: JSON.stringify(post)
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/instagram/${id}`, {
      method: 'DELETE'
    })
  },

  // Syllabus API
  syllabus: {
    get: () => request<{ success: boolean; data: any[] }>('/syllabus'),
    create: (item: any) => request<{ success: boolean; message: string; data: any }>('/syllabus', {
      method: 'POST',
      body: JSON.stringify(item)
    }),
    update: (id: string, item: any) => request<{ success: boolean; message: string; data: any }>(`/syllabus/${id}`, {
      method: 'PUT',
      body: JSON.stringify(item)
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/syllabus/${id}`, {
      method: 'DELETE'
    })
  },

  // Reviews
  reviews: {
    get: (all = false) => request<{ success: boolean; data: any[] }>(`/reviews${all ? '?all=true' : ''}`),
    submit: (review: { studentName: string; studentClass?: string; rating: number; comment: string }) =>
      request<{ success: boolean; message: string; data: any }>('/reviews', {
        method: 'POST',
        body: JSON.stringify(review)
      }),
    moderate: (id: string, status: 'approved' | 'rejected') =>
      request<{ success: boolean; message: string; data: any }>(`/reviews/${id}/moderate`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/reviews/${id}`, {
      method: 'DELETE'
    })
  },

  // Socials
  socials: {
    get: () => request<{ success: boolean; data: any[] }>('/socials'),
    update: (id: string, body: any) => request<{ success: boolean; message: string; data: any }>(`/socials/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body)
    })
  },

  // Settings
  settings: {
    get: () => request<{ success: boolean; data: any }>('/settings'),
    update: async (body: any) => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await request<{ success: boolean; message: string; data: any }>(`/settings`, {
            method: 'PUT',
            body: JSON.stringify(body)
          });
        } catch (err: any) {
          if (attempt < 2 && (err?.status === 502 || err?.status === 503 || err?.status === 504 || !err?.status)) {
            await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
            continue;
          }
          throw err;
        }
      }
      throw new Error('Failed to update settings');
    }
  },

  // Inquiries
  inquiries: {
    submit: (body: any) => request<{ success: boolean; message: string; data: any }>('/inquiries', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
    get: () => request<{ success: boolean; data: any[] }>('/inquiries'),
    updateStatus: (id: string, status: string) => request<{ success: boolean; message: string; data: any }>(`/inquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),
    delete: (id: string) => request<{ success: boolean; message: string }>(`/inquiries/${id}`, {
      method: 'DELETE'
    })
  },

  // Payments Security Verification
  payments: {
    createOrder: (courseId: string) =>
      request<{
        success: boolean;
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
      }>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ courseId })
      }),
    verifyRazorpay: (body: {
      razorpay_payment_id: string;
      razorpay_order_id?: string;
      razorpay_signature?: string;
      courseId: string;
      amount: number;
      studentName?: string;
      studentEmail?: string;
      studentPhone?: string;
    }) => request<{
      success: boolean;
      message: string;
      transaction: any;
      access: { whatsappUrl: string; playlistUrl: string; secureToken: string };
    }>('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
    submitUTR: (body: {
      courseId: string;
      amount: number;
      utrNumber: string;
      paymentMethod: string;
      studentName?: string;
      studentEmail?: string;
      studentPhone?: string;
    }) => request<{
      success: boolean;
      message: string;
      transaction: any;
    }>('/payments/manual-utr', {
      method: 'POST',
      body: JSON.stringify(body)
    }),
    getTransactions: () => request<{ success: boolean; data: any[] }>('/payments/transactions'),
    approveTransaction: (id: string) =>
      request<{ success: boolean; message: string; transaction: any }>(`/payments/transactions/${id}/approve`, {
        method: 'PATCH'
      }),
    rejectTransaction: (id: string) =>
      request<{ success: boolean; message: string; transaction: any }>(`/payments/transactions/${id}/reject`, {
        method: 'PATCH'
      }),
    deleteTransaction: (id: string) =>
      request<{ success: boolean; message: string }>(`/payments/transactions/${id}`, {
        method: 'DELETE'
      })
  },

  // Staff & Branch Admission Management API
  staff: {
    getAll: () => request<{ success: boolean; data: any[] }>('/staff'),
    create: (body: { name: string; email: string; phone?: string; password: string; branch?: string; designation?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    update: (id: string, body: { name?: string; phone?: string; branch?: string; designation?: string }) =>
      request<{ success: boolean; message: string; data: any }>(`/staff/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body)
      }),
    delete: (id: string) =>
      request<{ success: boolean; message: string }>(`/staff/${id}`, {
        method: 'DELETE'
      }),
    getAttendance: (params?: { date?: string; branch?: string; staffId?: string }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<{ success: boolean; data: any[] }>(`/staff/attendance${q ? `?${q}` : ''}`);
    },
    markAttendance: (body: { staffId: string; staffName?: string; staffEmail?: string; branch?: string; date?: string; status: string; reason?: string; substituteStaffId?: string; substituteStaffName?: string; checkInTime?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff/attendance', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    getLeaves: () => request<{ success: boolean; data: any[] }>('/staff/leaves'),
    createLeave: (body: { staffId: string; staffName?: string; staffEmail?: string; branch?: string; startDate: string; endDate?: string; leaveType?: string; reason: string; substituteStaffId?: string; substituteStaffName?: string; status?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff/leaves', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    reviewLeave: (id: string, body: { status?: string; substituteStaffId?: string; substituteStaffName?: string; adminNote?: string }) =>
      request<{ success: boolean; message: string; data: any }>(`/staff/leaves/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body)
      }),
    deleteLeave: (id: string) =>
      request<{ success: boolean; message: string }>(`/staff/leaves/${id}`, {
        method: 'DELETE'
      }),
    getHolidays: () => request<{ success: boolean; data: any[] }>('/staff/holidays'),
    createHoliday: (body: { date: string; endDate?: string; title: string; type?: string; branch?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff/holidays', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    deleteHoliday: (id: string) =>
      request<{ success: boolean; message: string }>(`/staff/holidays/${id}`, {
        method: 'DELETE'
      }),
    getAdmissions: (params?: { branch?: string; teacherId?: string; type?: string }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<{ success: boolean; data: any[] }>(`/staff/admissions${q ? `?${q}` : ''}`);
    },
    createAdmission: (body: any) =>
      request<{ success: boolean; message: string; data: any }>('/staff/admissions', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    deleteAdmission: (id: string) =>
      request<{ success: boolean; message: string }>(`/staff/admissions/${id}`, {
        method: 'DELETE'
      }),
    getStats: () => request<{ success: boolean; branches: string[]; summary: any; branchStats: any[]; teacherStats: any[]; leaveReasons: any[] }>('/staff/stats'),
    resetPassword: (body: { staffId: string; newPassword: string }) =>
      request<{ success: boolean; message: string }>('/staff/reset-password', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    getTasks: (params?: { teacherId?: string }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<{ success: boolean; data: any[] }>(`/staff/tasks${q ? `?${q}` : ''}`);
    },
    createTask: (body: { title: string; description?: string; assignedToStaffId: string; assignedToStaffName?: string; dueDate?: string; priority?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff/tasks', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    submitTaskReport: (body: { taskId: string; reportNote: string; status?: string }) =>
      request<{ success: boolean; message: string; data: any }>('/staff/tasks/report', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    getStudentAttendance: (params?: { teacherId?: string; date?: string; branch?: string }) => {
      const q = new URLSearchParams(params as any).toString();
      return request<{ success: boolean; data: any[] }>(`/staff/student-attendance${q ? `?${q}` : ''}`);
    },
    markStudentAttendance: (body: { records: Array<{ studentId: string; studentName: string; teacherId: string; branch: string; date?: string; status: string; reason?: string }> }) =>
      request<{ success: boolean; message: string }>('/staff/student-attendance', {
        method: 'POST',
        body: JSON.stringify(body)
      })
  },

  // Teacher Live Stream & Live PDF API
  liveClasses: {
    getAll: (params?: { status?: string; teacherId?: string; includeEnded?: boolean }) => {
      const query = new URLSearchParams();
      if (params?.status) query.append('status', params.status);
      if (params?.teacherId) query.append('teacherId', params.teacherId);
      if (params?.includeEnded === false) query.append('includeEnded', 'false');
      const qs = query.toString();
      return request<{ success: boolean; count: number; data: any[] }>(`/live-classes${qs ? `?${qs}` : ''}`);
    },
    getOne: (id: string, syncOnly = false) =>
      request<{ success: boolean; data: any }>(`/live-classes/${id}${syncOnly ? '?sync=1' : ''}`),
    create: (body: any) =>
      request<{ success: boolean; message: string; data: any }>('/live-classes', {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    update: (id: string, body: any) =>
      request<{ success: boolean; message: string; data: any }>(`/live-classes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body)
      }),
    updatePdfState: (id: string, body: {
      currentPage?: number;
      totalPages?: number;
      annotations?: any[];
      laserPointer?: any;
      allowDownload?: boolean;
      pinnedNote?: string;
      pdfUrl?: string;
      title?: string;
      hasPdf?: boolean;
    }) =>
      request<{ success: boolean; data: any }>(`/live-classes/${id}/pdf-state`, {
        method: 'PATCH',
        body: JSON.stringify(body)
      }),
    sendChat: (id: string, body: { senderName: string; senderRole?: string; text: string }) =>
      request<{ success: boolean; data: any; chatMessages: any[] }>(`/live-classes/${id}/chat`, {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    delete: (id: string) =>
      request<{ success: boolean; message: string }>(`/live-classes/${id}`, {
        method: 'DELETE'
      }),
    postSignal: (id: string, body: { fromPeerId: string; toPeerId: string; type: string; payload?: any }) =>
      request<{ success: boolean; data: any }>(`/live-classes/${id}/signal`, {
        method: 'POST',
        body: JSON.stringify(body)
      }),
    getSignals: (id: string, peerId: string, since = 0) =>
      request<{ success: boolean; data: any[] }>(
        `/live-classes/${id}/signals?peerId=${encodeURIComponent(peerId)}&since=${since}`
      )
  }
};
