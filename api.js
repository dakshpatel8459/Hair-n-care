import {
  analysisStore,
  chatStore,
  fileToCompressedDataUrl,
  hashPassword,
  newId,
  ratingStore,
  serializeUser,
  sessionStore,
  userStore,
  verifyPassword,
} from './localStore';
import { analyzeHairImage, generateChatReply } from './aiService';
import { generateAnalysisPdfBlob } from './pdfService';

function requireCurrentUser() {
  const userId = sessionStore.getUserId();
  if (!userId) {
    throw new Error('Authentication required. Please sign in.');
  }
  const user = userStore.findById(userId);
  if (!user) {
    sessionStore.clear();
    throw new Error('Session expired. Please sign in again.');
  }
  return user;
}

function assertOwnershipOrAdmin(analysis, currentUser) {
  if (!analysis) {
    throw new Error('Analysis report not found.');
  }
  const isOwner = String(analysis.userId) === String(currentUser._id);
  const isAdmin = currentUser.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new Error('Access denied for this report.');
  }
}

function buildLiveMetrics() {
  const analyses = analysisStore.all();
  const ratings = ratingStore.all();
  const users = userStore.listAll();

  const userMap = new Map(users.map((u) => [String(u._id), u]));
  const analysisMap = new Map(analyses.map((a) => [String(a._id), a]));

  const scored = analyses.filter((a) => typeof a.hairHealthScore === 'number');
  const averageVisualScore = scored.length
    ? Math.round(scored.reduce((sum, a) => sum + a.hairHealthScore, 0) / scored.length)
    : null;

  const confidenceCounts = { High: 0, Medium: 0, Low: 0 };
  analyses.forEach((a) => {
    if (a.confidence in confidenceCounts) {
      confidenceCounts[a.confidence] += 1;
    }
  });

  const averageRating = ratings.length
    ? Number(
        (ratings.reduce((sum, r) => sum + Number(r.rating || 0), 0) / ratings.length).toFixed(1)
      )
    : null;

  return {
    connected: true,
    storage: 'local-browser',
    updatedAt: new Date().toISOString(),
    reports: {
      totalAnalyses: analyses.length,
      scoredAnalyses: scored.length,
      averageVisualScore,
      confidenceCounts,
    },
    ratings: {
      totalRatings: ratings.length,
      averageRating,
      recentReviews: ratings.slice(0, 6).map((item) => {
        const owner = userMap.get(String(item.userId));
        const report = analysisMap.get(String(item.analysisId));
        return {
          id: item._id,
          rating: item.rating,
          comment: item.comment,
          author: owner?.name?.split(' ')[0] || 'Verified User',
          hairTexture: report?.hairTexture || '',
          visualScore: report?.hairHealthScore ?? null,
          createdAt: item.updatedAt || item.createdAt,
        };
      }),
    },
  };
}

export const authApi = {
  async register({ name, email, password }) {
    const cleanName = String(name || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (cleanName.length < 2) {
      throw new Error('Name must be at least 2 characters.');
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (!password || String(password).length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const existing = userStore.findByEmail(normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const user = userStore.create({
      name: cleanName,
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    sessionStore.setUserId(user._id);
    return {
      message: 'Account created successfully.',
      user: serializeUser(user),
    };
  },

  async login({ email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = userStore.findByEmail(normalizedEmail, { includePasswordHash: true });
    if (!user) {
      if (userStore.count() === 0) {
        throw new Error(
          'No local account exists in this browser yet. Please create an account or use Continue as Guest.'
        );
      }
      throw new Error(
        'No local account found for this email in your browser. Create an account or check your email.'
      );
    }

    const matches = await verifyPassword(password || '', user.passwordHash);
    if (!matches) {
      throw new Error('Incorrect password for this local account.');
    }

    sessionStore.setUserId(user._id);
    return {
      message: 'Logged in successfully.',
      user: serializeUser(user),
    };
  },

  async guestLogin() {
    const guestEmail = 'guest@hairvision.local';
    let guest = userStore.findByEmail(guestEmail);
    if (!guest) {
      const passwordHash = await hashPassword('guest-local-session');
      guest = userStore.create({
        name: 'Guest User',
        email: guestEmail,
        passwordHash,
        role: 'user',
      });
    }
    sessionStore.setUserId(guest._id);
    return {
      message: 'Signed in with a local Guest workspace.',
      user: serializeUser(guest),
    };
  },

  async logout() {
    sessionStore.clear();
    return { message: 'Logged out successfully.' };
  },

  async getSession() {
    const userId = sessionStore.getUserId();
    if (!userId) {
      return { authenticated: false, user: null };
    }
    const user = userStore.findById(userId);
    if (!user) {
      sessionStore.clear();
      return { authenticated: false, user: null };
    }
    return { authenticated: true, user: serializeUser(user) };
  },

  async getProfile() {
    const user = requireCurrentUser();
    return { user: serializeUser(user) };
  },

  async updateProfile(payload) {
    const user = requireCurrentUser();
    const updates = {};
    if (typeof payload?.name === 'string' && payload.name.trim()) {
      updates.name = payload.name.trim();
    }
    if (typeof payload?.profileImage === 'string') {
      updates.profileImage = payload.profileImage.trim();
    }
    const updated = userStore.updateById(user._id, updates);
    return {
      message: 'Profile updated successfully.',
      user: serializeUser(updated),
    };
  },

  async deleteAccount() {
    const user = requireCurrentUser();
    analysisStore.deleteByUser(user._id);
    chatStore.deleteByUser(user._id);
    ratingStore.deleteByUser(user._id);
    userStore.deleteById(user._id);
    sessionStore.clear();
    return { message: 'Your account and all associated data have been permanently deleted.' };
  },
};

export const analysisApi = {
  async upload(formData) {
    requireCurrentUser();
    const file = formData.get('image');
    const consent = formData.get('consent');

    if (!(file instanceof File)) {
      throw new Error('Please attach a JPG, PNG, or WEBP photograph.');
    }
    if (consent !== 'true' && consent !== true) {
      throw new Error('Explicit user consent is required before uploading a photograph.');
    }

    const { dataUrl } = await fileToCompressedDataUrl(file);
    return {
      message: 'Photograph prepared locally in your browser.',
      imageUrl: dataUrl,
      imagePublicId: `local-${newId()}`,
    };
  },

  async analyze(payload) {
    const user = requireCurrentUser();
    const isFormData = payload instanceof FormData;
    const consentRaw = isFormData ? payload.get('consent') : payload?.consent;
    const consent = consentRaw === 'true' || consentRaw === true;

    if (!consent) {
      throw new Error('Consent is required before running AI hair and scalp analysis.');
    }

    let imageUrl = '';
    let imagePublicId = '';
    const focusArea = isFormData
      ? String(payload.get('focusArea') || 'overall')
      : String(payload?.focusArea || 'overall');

    if (isFormData) {
      const file = payload.get('image');
      if (!(file instanceof File)) {
        throw new Error('Please provide an image file.');
      }
      const converted = await fileToCompressedDataUrl(file);
      imageUrl = converted.dataUrl;
      imagePublicId = `local-${newId()}`;
    } else if (payload?.imageUrl) {
      imageUrl = String(payload.imageUrl).trim();
      imagePublicId = String(payload.imagePublicId || `local-${newId()}`).trim();
    } else {
      throw new Error('Please provide an image file or a previously prepared photograph.');
    }

    const aiResult = await analyzeHairImage({ dataUrl: imageUrl, focusArea });
    const analysis = analysisStore.create({
      userId: user._id,
      imageUrl,
      imagePublicId,
      analysisDate: new Date().toISOString(),
      ...aiResult,
    });

    return {
      message: aiResult.unclearImage
        ? 'Analysis completed, but a clearer photograph is recommended.'
        : 'Hair and scalp visual analysis completed.',
      analysis,
    };
  },

  async getHistory() {
    const user = requireCurrentUser();
    const analyses = analysisStore.findByUser(user._id);
    const scored = analyses.filter((item) => typeof item.hairHealthScore === 'number');
    const averageScore = scored.length
      ? Math.round(scored.reduce((acc, item) => acc + item.hairHealthScore, 0) / scored.length)
      : null;

    return {
      count: analyses.length,
      averageScore,
      latestScore: scored[0]?.hairHealthScore ?? null,
      analyses,
    };
  },

  async getById(id) {
    const user = requireCurrentUser();
    const analysis = analysisStore.findById(id);
    assertOwnershipOrAdmin(analysis, user);
    return { analysis };
  },

  async remove(id) {
    const user = requireCurrentUser();
    const analysis = analysisStore.findById(id);
    assertOwnershipOrAdmin(analysis, user);
    ratingStore.deleteByAnalysis(analysis._id);
    analysisStore.deleteById(analysis._id);
    return { message: 'Analysis report deleted.' };
  },
};

export const aiApi = {
  async chat({ message, reportId, provider }) {
    const user = requireCurrentUser();
    const trimmedMessage = String(message || '').trim();
    if (!trimmedMessage) {
      throw new Error('Please enter a message.');
    }

    let reportContext = null;
    if (reportId) {
      const report = analysisStore.findOneByUser(reportId, user._id);
      if (!report) {
        throw new Error('Referenced report not found.');
      }
      reportContext = report;
    }

    const existingChat = chatStore.findByUser(user._id);
    const history = existingChat?.messages || [];

    const { reply, provider: usedProvider } = await generateChatReply({
      message: trimmedMessage,
      history,
      reportContext,
      preferredProvider: provider || 'auto',
    });

    const nextMessages = [
      ...history,
      {
        role: 'user',
        content: trimmedMessage,
        reportId: reportContext?._id || null,
        createdAt: new Date().toISOString(),
      },
      {
        role: 'assistant',
        content: reply,
        reportId: reportContext?._id || null,
        provider: usedProvider,
        createdAt: new Date().toISOString(),
      },
    ].slice(-100);

    const savedMessages = chatStore.saveMessages(user._id, nextMessages);
    return {
      reply,
      provider: usedProvider,
      messages: savedMessages,
    };
  },

  async getHistory() {
    const user = requireCurrentUser();
    const chatDoc = chatStore.findByUser(user._id);
    return { messages: chatDoc?.messages || [] };
  },

  async clearHistory() {
    const user = requireCurrentUser();
    chatStore.clearByUser(user._id);
    return { message: 'Chat history cleared.', messages: [] };
  },
};

export const reportApi = {
  async downloadPdf(id) {
    const user = requireCurrentUser();
    const analysis = analysisStore.findById(id);
    assertOwnershipOrAdmin(analysis, user);
    const reportOwner = userStore.findById(analysis.userId) || user;
    return generateAnalysisPdfBlob({ analysis, user: reportOwner });
  },
};

export const adminApi = {
  async getDashboard() {
    const user = requireCurrentUser();
    if (user.role !== 'admin') {
      throw new Error('Admin access required.');
    }
    const users = userStore.listAll();
    const analyses = analysisStore.all();
    const totalChats = chatStore.count();

    const userMap = new Map(users.map((u) => [String(u._id), u]));
    const scored = analyses.filter((a) => typeof a.hairHealthScore === 'number');
    const averageScore = scored.length
      ? Math.round(scored.reduce((sum, a) => sum + a.hairHealthScore, 0) / scored.length)
      : null;

    return {
      stats: {
        totalUsers: users.length,
        totalAnalyses: analyses.length,
        totalChats,
        averageScore,
      },
      recentAnalyses: analyses.slice(0, 8).map((a) => ({
        ...a,
        userId: userMap.get(String(a.userId)) || a.userId,
      })),
    };
  },

  async getUsers() {
    const user = requireCurrentUser();
    if (user.role !== 'admin') {
      throw new Error('Admin access required.');
    }
    const users = userStore.listAll();
    const analyses = analysisStore.all();
    const countMap = new Map();
    analyses.forEach((a) => {
      const key = String(a.userId);
      countMap.set(key, (countMap.get(key) || 0) + 1);
    });

    return {
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        profileImage: u.profileImage || '',
        createdAt: u.createdAt,
        analysisCount: countMap.get(String(u._id)) || 0,
      })),
    };
  },

  async getAnalytics() {
    const user = requireCurrentUser();
    if (user.role !== 'admin') {
      throw new Error('Admin access required.');
    }
    const analyses = analysisStore.all();
    const confCounts = {};
    const dayMap = new Map();
    const bands = { '0–39': 0, '40–59': 0, '60–79': 0, '80–100': 0 };

    analyses.forEach((a) => {
      const conf = a.confidence || 'Medium';
      confCounts[conf] = (confCounts[conf] || 0) + 1;

      const day = new Date(a.analysisDate).toISOString().split('T')[0];
      const current = dayMap.get(day) || { analyses: 0, scores: [] };
      current.analyses += 1;
      if (typeof a.hairHealthScore === 'number') {
        current.scores.push(a.hairHealthScore);
      }
      dayMap.set(day, current);

      if (typeof a.hairHealthScore === 'number') {
        if (a.hairHealthScore < 40) bands['0–39'] += 1;
        else if (a.hairHealthScore < 60) bands['40–59'] += 1;
        else if (a.hairHealthScore < 80) bands['60–79'] += 1;
        else bands['80–100'] += 1;
      }
    });

    const dailyVolume = [...dayMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-30)
      .map(([date, info]) => ({
        date,
        analyses: info.analyses,
        avgScore: info.scores.length
          ? Math.round(info.scores.reduce((s, n) => s + n, 0) / info.scores.length)
          : null,
      }));

    return {
      confidenceBreakdown: Object.entries(confCounts).map(([confidence, count]) => ({
        confidence,
        count,
      })),
      dailyVolume,
      scoreDistribution: Object.entries(bands).map(([range, count]) => ({
        range,
        count,
      })),
    };
  },
};

export const ratingsApi = {
  async getLive() {
    return buildLiveMetrics();
  },

  async getForReport(analysisId) {
    const user = requireCurrentUser();
    const existing = ratingStore.findByUserAndAnalysis(user._id, analysisId);
    return { rating: existing || null };
  },

  async submit({ analysisId, rating, comment }) {
    const user = requireCurrentUser();
    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new Error('Please choose a rating between 1 and 5 stars.');
    }

    const analysis = analysisStore.findOneByUser(analysisId, user._id);
    if (!analysis) {
      throw new Error('Analysis report not found or not owned by your account.');
    }

    const saved = ratingStore.upsert({
      userId: user._id,
      analysisId: analysis._id,
      rating: numericRating,
      comment: typeof comment === 'string' ? comment.trim() : '',
    });

    return {
      message: 'Your rating has been saved locally.',
      rating: saved,
      liveMetrics: buildLiveMetrics(),
    };
  },
};
