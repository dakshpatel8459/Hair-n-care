const STORAGE_KEYS = {
  users: 'hairvision_users',
  session: 'hairvision_session',
  analyses: 'hairvision_analyses',
  chats: 'hairvision_chats',
  ratings: 'hairvision_ratings',
};

const MAX_IMAGE_DIMENSION = 1024;
const JPEG_QUALITY = 0.84;

export function newId() {
  const bytes = new Uint8Array(12);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function readCollection(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeCollection(key, records) {
  try {
    window.localStorage.setItem(key, JSON.stringify(records));
  } catch (err) {
    if (err?.name === 'QuotaExceededError') {
      throw new Error(
        'Browser storage is full. Please delete older analysis reports to free up space.'
      );
    }
    throw err;
  }
}

function stripPassword(user, includePasswordHash = false) {
  if (!user) return null;
  if (includePasswordHash) return user;
  const { passwordHash: _ignored, ...rest } = user;
  return rest;
}

export async function hashPassword(password) {
  const input = String(password);
  try {
    if (globalThis.crypto?.subtle) {
      const encoded = new TextEncoder().encode(`hairvision:${input}`);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
    }
  } catch {
    // Fall back to deterministic hash if SubtleCrypto is restricted
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fallback:${(h >>> 0).toString(16)}`;
}

export async function verifyPassword(password, storedHash) {
  const computed = await hashPassword(password);
  return computed === storedHash;
}

export function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage || '',
    createdAt: user.createdAt,
  };
}

export const sessionStore = {
  getUserId() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.session);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.userId || null;
    } catch {
      return null;
    }
  },
  setUserId(userId) {
    window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify({ userId }));
  },
  clear() {
    window.localStorage.removeItem(STORAGE_KEYS.session);
  },
};

export const userStore = {
  findByEmail(email, { includePasswordHash = false } = {}) {
    const users = readCollection(STORAGE_KEYS.users);
    const found = users.find((u) => u.email === email) || null;
    return stripPassword(found, includePasswordHash);
  },

  findById(id, { includePasswordHash = false } = {}) {
    const users = readCollection(STORAGE_KEYS.users);
    const found = users.find((u) => String(u._id) === String(id)) || null;
    return stripPassword(found, includePasswordHash);
  },

  create({ name, email, passwordHash, role = 'user', profileImage = '' }) {
    const users = readCollection(STORAGE_KEYS.users);
    if (users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists.');
    }
    const doc = {
      _id: newId(),
      name,
      email,
      passwordHash,
      role,
      profileImage,
      createdAt: new Date().toISOString(),
    };
    users.push(doc);
    writeCollection(STORAGE_KEYS.users, users);
    return stripPassword(doc, false);
  },

  updateById(id, updates) {
    const users = readCollection(STORAGE_KEYS.users);
    const idx = users.findIndex((u) => String(u._id) === String(id));
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...updates };
    writeCollection(STORAGE_KEYS.users, users);
    return stripPassword(users[idx], false);
  },

  deleteById(id) {
    const users = readCollection(STORAGE_KEYS.users);
    writeCollection(
      STORAGE_KEYS.users,
      users.filter((u) => String(u._id) !== String(id))
    );
  },

  listAll() {
    const users = readCollection(STORAGE_KEYS.users);
    return users
      .map((u) => stripPassword(u, false))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  count() {
    return readCollection(STORAGE_KEYS.users).length;
  },
};

export const analysisStore = {
  create(payload) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    const now = new Date().toISOString();
    const doc = {
      _id: newId(),
      ...payload,
      userId: String(payload.userId),
      analysisDate: payload.analysisDate ? new Date(payload.analysisDate).toISOString() : now,
      createdAt: now,
      updatedAt: now,
    };
    analyses.push(doc);
    writeCollection(STORAGE_KEYS.analyses, analyses);
    return doc;
  },

  findByUser(userId) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    return analyses
      .filter((a) => String(a.userId) === String(userId))
      .sort((a, b) => new Date(b.analysisDate) - new Date(a.analysisDate));
  },

  findById(id) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    return analyses.find((a) => String(a._id) === String(id)) || null;
  },

  findOneByUser(id, userId) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    return (
      analyses.find(
        (a) => String(a._id) === String(id) && String(a.userId) === String(userId)
      ) || null
    );
  },

  deleteById(id) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    writeCollection(
      STORAGE_KEYS.analyses,
      analyses.filter((a) => String(a._id) !== String(id))
    );
  },

  deleteByUser(userId) {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    writeCollection(
      STORAGE_KEYS.analyses,
      analyses.filter((a) => String(a.userId) !== String(userId))
    );
  },

  all() {
    const analyses = readCollection(STORAGE_KEYS.analyses);
    return analyses.sort((a, b) => new Date(b.analysisDate) - new Date(a.analysisDate));
  },
};

export const chatStore = {
  findByUser(userId) {
    const chats = readCollection(STORAGE_KEYS.chats);
    return chats.find((c) => String(c.userId) === String(userId)) || null;
  },

  saveMessages(userId, messages) {
    const chats = readCollection(STORAGE_KEYS.chats);
    const idx = chats.findIndex((c) => String(c.userId) === String(userId));
    const normalized = messages.map((m) => ({
      _id: m._id || newId(),
      role: m.role,
      content: m.content,
      reportId: m.reportId || null,
      provider: m.provider || '',
      createdAt: m.createdAt || new Date().toISOString(),
    }));

    if (idx === -1) {
      chats.push({
        _id: newId(),
        userId: String(userId),
        messages: normalized,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } else {
      chats[idx] = {
        ...chats[idx],
        messages: normalized,
        updatedAt: new Date().toISOString(),
      };
    }
    writeCollection(STORAGE_KEYS.chats, chats);
    return normalized;
  },

  clearByUser(userId) {
    return this.saveMessages(userId, []);
  },

  deleteByUser(userId) {
    const chats = readCollection(STORAGE_KEYS.chats);
    writeCollection(
      STORAGE_KEYS.chats,
      chats.filter((c) => String(c.userId) !== String(userId))
    );
  },

  count() {
    return readCollection(STORAGE_KEYS.chats).length;
  },
};

export const ratingStore = {
  findByUserAndAnalysis(userId, analysisId) {
    const ratings = readCollection(STORAGE_KEYS.ratings);
    return (
      ratings.find(
        (r) =>
          String(r.userId) === String(userId) &&
          String(r.analysisId) === String(analysisId)
      ) || null
    );
  },

  upsert({ userId, analysisId, rating, comment = '' }) {
    const ratings = readCollection(STORAGE_KEYS.ratings);
    const now = new Date().toISOString();
    const idx = ratings.findIndex(
      (r) =>
        String(r.userId) === String(userId) &&
        String(r.analysisId) === String(analysisId)
    );

    if (idx === -1) {
      const doc = {
        _id: newId(),
        userId: String(userId),
        analysisId: String(analysisId),
        rating: Number(rating),
        comment,
        createdAt: now,
        updatedAt: now,
      };
      ratings.push(doc);
      writeCollection(STORAGE_KEYS.ratings, ratings);
      return doc;
    }

    ratings[idx] = {
      ...ratings[idx],
      rating: Number(rating),
      comment,
      updatedAt: now,
    };
    writeCollection(STORAGE_KEYS.ratings, ratings);
    return ratings[idx];
  },

  deleteByAnalysis(analysisId) {
    const ratings = readCollection(STORAGE_KEYS.ratings);
    writeCollection(
      STORAGE_KEYS.ratings,
      ratings.filter((r) => String(r.analysisId) !== String(analysisId))
    );
  },

  deleteByUser(userId) {
    const ratings = readCollection(STORAGE_KEYS.ratings);
    writeCollection(
      STORAGE_KEYS.ratings,
      ratings.filter((r) => String(r.userId) !== String(userId))
    );
  },

  all() {
    const ratings = readCollection(STORAGE_KEYS.ratings);
    return ratings.sort(
      (a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)
    );
  },
};

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Converts an uploaded File into a bounded Data URL suitable for browser localStorage.
 */
export async function fileToCompressedDataUrl(file) {
  const allowed = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowed.has(file?.type)) {
    throw new Error('Please choose a JPG, PNG, or WEBP photograph.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be 5 MB or less.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);

  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ dataUrl: rawDataUrl, mimeType: file.type });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputMime = 'image/jpeg';
      const compressed = canvas.toDataURL(outputMime, JPEG_QUALITY);
      resolve({
        dataUrl: compressed.length < rawDataUrl.length ? compressed : rawDataUrl,
        mimeType: compressed.length < rawDataUrl.length ? outputMime : file.type,
      });
    };
    img.onerror = () => resolve({ dataUrl: rawDataUrl, mimeType: file.type });
    img.src = rawDataUrl;
  });
}

export function parseDataUrl(dataUrl) {
  const match = /^data:([^;]+);base64,(.+)$/.exec(String(dataUrl || ''));
  if (!match) {
    throw new Error('Invalid stored image format.');
  }
  return {
    mimeType: match[1],
    base64: match[2],
  };
}
