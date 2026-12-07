'use strict';

const TEACHER_PIN = '2468'; // Ganti PIN guru di sini.
const STORAGE_KEY = 'latihansoal.v1';
const IMAGE_MAX_SIDE = 1000;
const IMAGE_MAX_DATA_URL = 380000;
const IMAGE_SRC_PATTERN = /^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=]+$/i;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const TYPE_LABELS = {
  mc: 'Pilihan ganda',
  tf: 'Benar atau salah',
  short: 'Isian singkat',
  essay: 'Esai'
};
const PROGRESS_KEY = 'latihansoal.progress.v1';
const GAME = {
  correctXp: 10,
  completeXp: 50,
  perfectXp: 30,
  dailyGoal: 50,
  dailyGoalChoices: [30, 50, 100],
  levels: [
    { at: 0, name: 'Space Cadet' },
    { at: 100, name: 'Junior Explorer' },
    { at: 250, name: 'Star Navigator' },
    { at: 500, name: 'Galaxy Adventurer' },
    { at: 1000, name: 'Cosmic Master' }
  ],
  achievements: {
    'first-mission': { name: 'First Mission', desc: 'Selesaikan satu paket misi.', reward: 20 },
    'perfect-score': { name: 'Perfect Score', desc: 'Dapatkan nilai 100% pada satu misi.', reward: 30 },
    explorer: { name: 'Explorer', desc: 'Selesaikan tiga paket misi berbeda.', reward: 40 },
    'consistent-learner': { name: 'Consistent Learner', desc: 'Belajar tiga hari berturut-turut.', reward: 40 },
    'knowledge-collector': { name: 'Knowledge Collector', desc: 'Kumpulkan 100 jawaban benar.', reward: 60 },
    'no-mistakes': { name: 'No Mistakes', desc: 'Benar semua pada misi dengan 5 soal atau lebih.', reward: 50 }
  }
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

let data = null;
let progress = null;
let storageAvailable = true;
let quizBusy = false;

const state = {
  view: 'landing',
  studentName: '',
  teacherUnlocked: false,
  quiz: null,
  result: null,
  editorPkgId: null,
  form: null
};

function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[char]));
}

function normalize(value) {
  return String(value == null ? '' : value).trim().toLowerCase().replace(/\s+/g, ' ');
}

function prefersReduced() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function seedData() {
  return {
    version: 1,
    packages: [
      {
        id: uid(),
        title: 'Contoh: Latihan Harian',
        questions: [
          {
            id: uid(),
            type: 'mc',
            text: 'Apakah kamu suka tertarik dengan platfrom kecil ini?',
            options: ['ya', 'iyaa dong', 'Super iyaa', 'Super iyaaa donggg'],
            answer: 2,
            explanation: '7 + 5 = 12.'
          },
          {
            id: uid(),
            type: 'tf',
            text: 'Apakah website ini bergina.',
            answer: true,
            explanation: 'Ya sangat membantu,terima kasih pada devlopernya ig:@_hafizhryd'
          },
          {
            id: uid(),
            type: 'short',
            text: 'Lelaki Paling Tampan adalah',
            answer: 'Hafizh',
            explanation: 'Yap benar sekali'
          },
          {
            id: uid(),
            type: 'essay',
            text: 'Ceritakan satu hal yang kamu pelajari hari ini.',
            explanation: ''
          }
        ]
      }
    ]
  };
}

function normalizeImage(raw, where) {
  if (raw === undefined || raw === null) return { ok: true, image: null };
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: where + ' punya data gambar yang tidak valid.' };
  }
  const src = typeof raw.src === 'string' ? raw.src.trim() : '';
  if (!src) {
    return { ok: false, error: where + ' gambarnya tidak punya sumber.' };
  }
  if (!IMAGE_SRC_PATTERN.test(src) || src.length > IMAGE_MAX_DATA_URL) {
    return { ok: false, error: where + ' memakai gambar yang tidak didukung. Unggah ulang gambarnya dari menu guru.' };
  }
  const alt = typeof raw.alt === 'string' ? raw.alt.trim() : '';
  if (!alt) {
    return { ok: false, error: where + ' gambarnya belum punya deskripsi.' };
  }
  const width = Number.isInteger(raw.width) && raw.width > 0 && raw.width <= 20000 ? raw.width : 0;
  const height = Number.isInteger(raw.height) && raw.height > 0 && raw.height <= 20000 ? raw.height : 0;
  if (!width || !height) {
    return { ok: false, error: where + ' gambarnya belum punya ukuran.' };
  }
  return { ok: true, image: { src, alt, width, height } };
}

function validateAndNormalize(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Isi file harus berupa objek JSON.' };
  }
  if (!Array.isArray(raw.packages)) {
    return { ok: false, error: 'File harus memiliki daftar packages.' };
  }

  const usedIds = new Set();
  const uniqueId = (value) => {
    const id = typeof value === 'string' ? value.trim() : '';
    if (id && !usedIds.has(id)) {
      usedIds.add(id);
      return id;
    }
    const fresh = uid();
    usedIds.add(fresh);
    return fresh;
  };

  const packages = [];
  for (let i = 0; i < raw.packages.length; i += 1) {
    const source = raw.packages[i];
    if (!source || typeof source !== 'object' || Array.isArray(source)) {
      return { ok: false, error: 'Paket ke-' + (i + 1) + ' tidak valid.' };
    }
    const title = typeof source.title === 'string' ? source.title.trim() : '';
    if (!title) {
      return { ok: false, error: 'Paket ke-' + (i + 1) + ' tidak punya judul.' };
    }
    if (!Array.isArray(source.questions)) {
      return { ok: false, error: 'Paket "' + title + '" tidak punya daftar soal.' };
    }

    const questions = [];
    for (let j = 0; j < source.questions.length; j += 1) {
      const sourceQ = source.questions[j];
      const where = 'Paket "' + title + '", soal ke-' + (j + 1);
      if (!sourceQ || typeof sourceQ !== 'object' || Array.isArray(sourceQ)) {
        return { ok: false, error: where + ' tidak valid.' };
      }
      const text = typeof sourceQ.text === 'string' ? sourceQ.text.trim() : '';
      if (!text) {
        return { ok: false, error: where + ' tidak punya teks soal.' };
      }
      if (!['mc', 'tf', 'short', 'essay'].includes(sourceQ.type)) {
        return { ok: false, error: where + ' memakai jenis soal yang tidak dikenal.' };
      }

      const imageResult = normalizeImage(sourceQ.image, where);
      if (!imageResult.ok) {
        return { ok: false, error: imageResult.error };
      }

      const question = {
        id: uniqueId(sourceQ.id),
        type: sourceQ.type,
        text,
        explanation: typeof sourceQ.explanation === 'string' ? sourceQ.explanation.trim() : ''
      };
      if (imageResult.image) question.image = imageResult.image;

      if (sourceQ.type === 'mc') {
        if (!Array.isArray(sourceQ.options) || sourceQ.options.length < 2 || sourceQ.options.length > 6) {
          return { ok: false, error: where + ' harus punya 2 sampai 6 pilihan.' };
        }
        if (!sourceQ.options.every((option) => typeof option === 'string' && option.trim())) {
          return { ok: false, error: where + ' punya pilihan kosong.' };
        }
        if (!Number.isInteger(sourceQ.answer) || sourceQ.answer < 0 || sourceQ.answer >= sourceQ.options.length) {
          return { ok: false, error: where + ' belum menandai jawaban benar.' };
        }
        question.options = sourceQ.options.map((option) => option.trim());
        question.answer = sourceQ.answer;
      } else if (sourceQ.type === 'tf') {
        if (typeof sourceQ.answer !== 'boolean') {
          return { ok: false, error: where + ' harus punya jawaban benar atau salah.' };
        }
        question.answer = sourceQ.answer;
      } else if (sourceQ.type === 'short') {
        if (typeof sourceQ.answer !== 'string' || !sourceQ.answer.trim()) {
          return { ok: false, error: where + ' belum punya kunci jawaban.' };
        }
        question.answer = sourceQ.answer.trim();
      }

      questions.push(question);
    }

    packages.push({
      id: uniqueId(source.id),
      title,
      questions
    });
  }

  return { ok: true, data: { version: 1, packages } };
}

function loadData() {
  try {
    const probe = '__latihansoal_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
  } catch (error) {
    storageAvailable = false;
    return seedData();
  }

  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const seeded = seedData();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
    } catch (error) {
      storageAvailable = false;
    }
    return seeded;
  }

  try {
    const parsed = JSON.parse(raw);
    const result = validateAndNormalize(parsed);
    if (!result.ok) throw new Error(result.error);
    return result.data;
  } catch (error) {
    showStorageBanner('Data tersimpan tidak bisa dibaca. Data contoh dimuat. Simpan perubahan untuk menimpa data lama.');
    return seedData();
  }
}

function saveData() {
  if (!storageAvailable) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    storageAvailable = false;
    showStorageBanner('Penyimpanan browser gagal. Perubahan hanya bertahan selama halaman ini terbuka.');
    return false;
  }
}

function showStorageBanner(message) {
  const banner = $('#storageBanner');
  banner.textContent = message;
  banner.hidden = false;
}

function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return year + '-' + month + '-' + day;
}

function yesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return todayKey(date);
}

function levelFor(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let index = 0;
  GAME.levels.forEach((level, levelIndex) => {
    if (safeXp >= level.at) index = levelIndex;
  });
  const current = GAME.levels[index];
  const next = GAME.levels[index + 1] || null;
  return {
    number: index + 1,
    name: current.name,
    at: current.at,
    nextAt: next ? next.at : null,
    nextName: next ? next.name : '',
    toNext: next ? next.at - safeXp : 0,
    pct: next ? Math.min(100, Math.round(((safeXp - current.at) / (next.at - current.at)) * 100)) : 100
  };
}

function emptyProfile(name) {
  return {
    name,
    createdAt: Date.now(),
    xp: 0,
    totalCorrect: 0,
    totalAnswered: 0,
    perfectCount: 0,
    streak: 0,
    lastActive: '',
    dailyDate: '',
    dailyXp: 0,
    dailyGoal: GAME.dailyGoal,
    packages: {},
    achievements: {},
    history: []
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { version: 1, profiles: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.profiles || typeof parsed.profiles !== 'object') {
      return { version: 1, profiles: {} };
    }
    return { version: 1, profiles: parsed.profiles };
  } catch (error) {
    return { version: 1, profiles: {} };
  }
}

function saveProgress() {
  if (!storageAvailable || !progress) return false;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    return true;
  } catch (error) {
    storageAvailable = false;
    showStorageBanner('Penyimpanan browser gagal. Progres belajar hanya bertahan selama halaman ini terbuka.');
    return false;
  }
}

function ensureProfile(name) {
  const key = normalize(name);
  if (!key) return null;
  const stored = progress.profiles[key];
  const profile = Object.assign(emptyProfile(name), stored && typeof stored === 'object' ? stored : {});
  profile.name = name;
  profile.packages = stored && stored.packages && typeof stored.packages === 'object' ? stored.packages : {};
  profile.achievements = stored && stored.achievements && typeof stored.achievements === 'object' ? stored.achievements : {};
  profile.history = stored && Array.isArray(stored.history) ? stored.history.slice(-60) : [];
  profile.dailyGoal = GAME.dailyGoalChoices.includes(profile.dailyGoal) ? profile.dailyGoal : GAME.dailyGoal;
  progress.profiles[key] = profile;
  return profile;
}

function currentProfile() {
  if (!state.studentName) return null;
  return ensureProfile(state.studentName);
}

function completedPackageCount(profile) {
  return Object.keys(profile.packages).filter((id) => profile.packages[id] && profile.packages[id].completed).length;
}

// XP hanya dari perbaikan skor, bukan dari mengulang soal yang sama.
function applyAttempt(profile, pkg, score, today, yesterday) {
  const previous = profile.packages[pkg.id] || {};
  const firstComplete = !previous.completed;
  const firstPerfect = score.total > 0 && score.pct === 100 && !previous.perfect;
  const improvedCorrect = Math.max(0, score.correct - (Number(previous.bestCorrect) || 0));

  let gained = improvedCorrect * GAME.correctXp;
  const answerXp = gained;
  const completeXp = firstComplete ? GAME.completeXp : 0;
  const perfectXp = firstPerfect ? GAME.perfectXp : 0;
  gained += completeXp + perfectXp;
  let achievementXp = 0;

  if (profile.lastActive !== today) {
    profile.streak = profile.lastActive === yesterday ? (Number(profile.streak) || 0) + 1 : 1;
    profile.lastActive = today;
  } else if (!profile.streak) {
    profile.streak = 1;
  }
  if (profile.dailyDate !== today) {
    profile.dailyDate = today;
    profile.dailyXp = 0;
  }

  profile.totalCorrect += score.correct;
  profile.totalAnswered += score.total;
  if (firstPerfect) profile.perfectCount += 1;
  profile.packages[pkg.id] = {
    attempts: (Number(previous.attempts) || 0) + 1,
    bestCorrect: Math.max(Number(previous.bestCorrect) || 0, score.correct),
    bestTotal: score.total,
    bestPct: score.pct == null ? (previous.bestPct == null ? null : previous.bestPct) : Math.max(Number(previous.bestPct) || 0, score.pct),
    completed: true,
    perfect: Boolean(previous.perfect) || firstPerfect,
    lastAt: Date.now()
  };

  const newAchievements = [];
  const earn = (id) => {
    if (profile.achievements[id] || !GAME.achievements[id]) return;
    const definition = GAME.achievements[id];
    profile.achievements[id] = Date.now();
    achievementXp += definition.reward;
    gained += definition.reward;
    newAchievements.push(Object.assign({ id }, definition));
  };
  const completed = completedPackageCount(profile);
  if (completed >= 1) earn('first-mission');
  if (profile.perfectCount >= 1) earn('perfect-score');
  if (completed >= 3) earn('explorer');
  if (profile.streak >= 3) earn('consistent-learner');
  if (profile.totalCorrect >= 100) earn('knowledge-collector');
  if (firstPerfect && score.total >= 5) earn('no-mistakes');

  const levelBefore = levelFor(profile.xp);
  profile.xp += gained;
  profile.dailyXp += gained;
  const levelAfter = levelFor(profile.xp);

  profile.history.push({
    at: Date.now(),
    pkgId: pkg.id,
    pkgTitle: pkg.title,
    correct: score.correct,
    total: score.total,
    pct: score.pct,
    xp: gained
  });
  if (profile.history.length > 60) profile.history = profile.history.slice(-60);

  return {
    gained,
    answerXp,
    completeXp,
    perfectXp,
    achievementXp,
    levelBefore,
    levelAfter,
    newAchievements,
    dailyXp: profile.dailyXp,
    dailyGoal: profile.dailyGoal,
    streak: profile.streak,
    totalXp: profile.xp
  };
}

function recordAttempt(pkg, score) {
  const profile = currentProfile();
  if (!profile) return null;
  const reward = applyAttempt(profile, pkg, score, todayKey(), yesterdayKey());
  saveProgress();
  return reward;
}

function formatDate(timestamp) {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

function dailyXp(profile) {
  return profile.dailyDate === todayKey() ? profile.dailyXp : 0;
}

function isAnswered(question, value) {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  return true;
}

function gradeQuestion(question, value) {
  if (question.type === 'essay') return null;
  if (!isAnswered(question, value)) return false;
  if (question.type === 'mc') return Number(value) === question.answer;
  if (question.type === 'tf') return (value === 'true') === question.answer;
  if (question.type === 'short') {
    const accepted = String(question.answer).split('|').map(normalize).filter(Boolean);
    return accepted.includes(normalize(value));
  }
  return false;
}

function computeScore(pkg, answers) {
  const autoQuestions = pkg.questions.filter((question) => question.type !== 'essay');
  let correct = 0;
  autoQuestions.forEach((question) => {
    if (gradeQuestion(question, answers[question.id]) === true) correct += 1;
  });
  const total = autoQuestions.length;
  const pct = total ? Math.round((correct / total) * 100) : null;

  let tier = 'done';
  if (total > 0) {
    if (correct === total) tier = 'perfect';
    else if (pct >= 70) tier = 'good';
    else tier = 'retry';
  }

  return { correct, total, pct, tier };
}

function formatAnswer(question, value) {
  if (!isAnswered(question, value)) return '';
  if (question.type === 'mc') {
    const index = Number(value);
    return question.options[index] || '';
  }
  if (question.type === 'tf') return value === 'true' ? 'Benar' : 'Salah';
  return String(value);
}

function formatKey(question) {
  if (question.type === 'short') {
    return String(question.answer).split('|').map((item) => item.trim()).filter(Boolean).join(' atau ');
  }
  return formatAnswer(question, question.type === 'tf' ? String(question.answer) : question.answer);
}

function getPackage(id) {
  return data.packages.find((pkg) => pkg.id === id) || null;
}

function getQuestion(pkgId, questionId) {
  const pkg = getPackage(pkgId);
  if (!pkg) return null;
  return pkg.questions.find((question) => question.id === questionId) || null;
}

const VIEW_IDS = ['landing', 'name', 'dashboard', 'packages', 'achievements', 'progress', 'profile', 'quiz', 'result', 'teacher', 'editor'];
const STUDENT_VIEWS = ['dashboard', 'packages', 'achievements', 'progress', 'profile'];

function showView(name, focusHeading = true) {
  state.view = name;
  VIEW_IDS.forEach((viewName) => {
    $('#view-' + viewName).hidden = viewName !== name;
  });
  updateTopbar();
  updateStudentNav();
  window.scrollTo(0, 0);
  const view = $('#view-' + name);
  const heading = view.querySelector('h1');
  if (heading) {
    heading.setAttribute('tabindex', '-1');
    if (focusHeading) requestAnimationFrame(() => heading.focus({ preventScroll: true }));
  }
}

function updateStudentNav() {
  const nav = $('#studentNav');
  const visible = Boolean(state.studentName) && STUDENT_VIEWS.includes(state.view);
  nav.hidden = !visible;
  document.body.classList.toggle('has-student-nav', visible);
  if (!visible) return;
  $$('.student-nav__item', nav).forEach((button) => {
    const active = button.dataset.nav === state.view;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
}

function openStudentView(name) {
  if (!currentProfile()) {
    openName();
    return;
  }
  if (name === 'dashboard') renderDashboard();
  else if (name === 'packages') renderPackages();
  else if (name === 'achievements') renderAchievements();
  else if (name === 'progress') renderProgress();
  else if (name === 'profile') renderProfile();
  showView(name);
}

const TOP_ACTIONS = {
  name: { label: 'Kembali', run: () => showView('landing') },
  dashboard: { label: 'Beranda', run: () => showView('landing') },
  packages: { label: 'Dashboard', run: () => openStudentView('dashboard') },
  achievements: { label: 'Dashboard', run: () => openStudentView('dashboard') },
  progress: { label: 'Dashboard', run: () => openStudentView('dashboard') },
  profile: { label: 'Dashboard', run: () => openStudentView('dashboard') },
  quiz: { label: 'Keluar', run: () => exitQuiz() },
  result: { label: 'Dashboard', run: () => (state.studentName ? openStudentView('dashboard') : showView('landing')) },
  teacher: { label: 'Kunci menu', run: () => lockTeacher() },
  editor: { label: 'Menu guru', run: () => openTeacher() }
};

function updateTopbar() {
  const button = $('#topAction');
  const action = TOP_ACTIONS[state.view];
  if (!action) {
    button.hidden = true;
    button.onclick = null;
    return;
  }
  button.hidden = false;
  button.textContent = action.label;
  button.onclick = action.run;
}

function openTeacher() {
  if (!state.teacherUnlocked) {
    showView('landing');
    return;
  }
  $('#teacherStatus').hidden = true;
  renderTeacher();
  showView('teacher');
}

function lockTeacher() {
  state.teacherUnlocked = false;
  state.editorPkgId = null;
  state.form = null;
  showView('landing');
}

function exitQuiz() {
  if (state.quiz && !confirm('Keluar dari misi? Jawaban yang sudah diisi akan hilang.')) return;
  state.quiz = null;
  renderPackages();
  showView('packages');
}

function renderDashboard() {
  const profile = currentProfile();
  if (!profile) return;
  const level = levelFor(profile.xp);
  const daily = dailyXp(profile);
  const goal = profile.dailyGoal || GAME.dailyGoal;
  const goalPct = Math.min(100, Math.round((daily / goal) * 100));
  const completed = completedPackageCount(profile);
  const earned = Object.keys(profile.achievements).length;
  const badgeTotal = Object.keys(GAME.achievements).length;
  const recent = profile.history.slice(-3).reverse();
  const suggested = data.packages.find((pkg) => pkg.questions.length && !(profile.packages[pkg.id] && profile.packages[pkg.id].perfect))
    || data.packages.find((pkg) => pkg.questions.length)
    || null;

  $('#dashboardGreeting').textContent = 'Halo, ' + profile.name + '. ' + (profile.history.length ? 'Lanjutkan perjalananmu.' : 'Mulai misi pertamamu.');

  const recentHtml = recent.length
    ? '<ul class="activity">' + recent.map((entry) => `
      <li class="activity__row">
        <div>
          <div class="activity__title">${esc(entry.pkgTitle)}</div>
          <div class="activity__meta">${formatDate(entry.at)} · ${entry.correct} dari ${entry.total} benar</div>
        </div>
        <span class="chip">${entry.xp} XP</span>
      </li>`).join('') + '</ul>'
    : '<p class="muted">Belum ada aktivitas. Selesaikan satu misi untuk mengisi riwayat.</p>';

  $('#dashboardContent').innerHTML = `
    <section class="level-card" aria-labelledby="levelName">
      <div class="level-card__top">
        <p class="eyebrow">Level ${level.number}</p>
        <span class="level-card__xp">${profile.xp} XP</span>
      </div>
      <h2 id="levelName">${esc(level.name)}</h2>
      <div class="meter meter--level" role="progressbar" aria-label="Progres ke level berikutnya" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${level.pct}">
        <span style="width:${level.pct}%"></span>
      </div>
      <p class="level-card__note">${level.nextAt == null
        ? 'Level tertinggi sudah tercapai.'
        : level.toNext + ' XP lagi menuju ' + esc(level.nextName) + '.'}</p>
    </section>

    <div class="stat-grid">
      <article class="stat">
        <span class="stat__label">Hari beruntun</span>
        <strong class="stat__value">${profile.streak}</strong>
        <span class="stat__note">${profile.streak ? 'Aktif hari ini atau sebelumnya.' : 'Selesaikan misi untuk memulai.'}</span>
      </article>
      <article class="stat">
        <span class="stat__label">Target hari ini</span>
        <div class="goal-orb" role="progressbar" aria-label="Target XP harian" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(daily, goal)}" style="--goal-progress:${goalPct}%">
          <div class="goal-orb__center"><strong>${goalPct}%</strong><span>${daily}/${goal} XP</span></div>
        </div>
        <span class="stat__note">${goalPct >= 100 ? 'Target tercapai. Kerja bagus!' : 'Sedikit demi sedikit, terus maju.'}</span>
      </article>
      <article class="stat">
        <span class="stat__label">Lencana</span>
        <strong class="stat__value">${earned}<span class="stat__unit">/${badgeTotal}</span></strong>
        <span class="stat__note">Terbuka dari pencapaian nyata.</span>
      </article>
      <article class="stat">
        <span class="stat__label">Misi selesai</span>
        <strong class="stat__value">${completed}<span class="stat__unit">/${data.packages.length}</span></strong>
        <span class="stat__note">${profile.totalCorrect} jawaban benar tercatat.</span>
      </article>
    </div>

    <div class="dash-grid">
      <section class="panel">
        <div class="section-head">
          <h2>Misi berikutnya</h2>
          <button type="button" class="btn btn--ghost btn--small" data-nav-packages>Lihat peta</button>
        </div>
        ${suggested
          ? `<p class="mission-title">${esc(suggested.title)}</p>
             <p class="muted">${suggested.questions.length} soal. ${profile.packages[suggested.id] ? 'Ulangi untuk memperbaiki skor.' : 'Belum pernah dikerjakan.'}</p>
             <button type="button" class="btn btn--primary" data-start="${esc(suggested.id)}" style="margin-top:14px">Mulai misi</button>`
          : '<p class="muted">Guru belum menambahkan misi yang bisa dikerjakan.</p>'}
      </section>
      <section class="panel">
        <h2>Aktivitas terakhir</h2>
        ${recentHtml}
      </section>
    </div>`;
}

function renderPackages() {
  const list = $('#packageList');
  const empty = $('#packagesEmpty');
  const profile = currentProfile();
  $('#packagesStudent').textContent = state.studentName
    ? state.studentName + ', pilih misi yang mau dikerjakan.'
    : 'Pilih misi yang mau dikerjakan.';

  const completed = profile ? completedPackageCount(profile) : 0;
  const journeyPct = data.packages.length ? Math.round((completed / data.packages.length) * 100) : 0;
  $('#journeyProgress').innerHTML = `
    <p class="journey-head__label">${completed} dari ${data.packages.length} misi selesai</p>
    <div class="meter meter--small" role="progressbar" aria-label="Misi yang sudah selesai" aria-valuemin="0" aria-valuemax="${data.packages.length}" aria-valuenow="${completed}">
      <span style="width:${journeyPct}%"></span>
    </div>`;

  if (!data.packages.length) {
    list.innerHTML = '';
    empty.hidden = false;
    return;
  }

  empty.hidden = true;
  const planets = ['planet-ungu.svg', 'planet-biru.svg', 'planet-merah.svg', 'planet-cincin.svg'];
  list.innerHTML = '<ol class="journey-map" aria-label="Daftar misi berdasarkan urutan">' + data.packages.map((pkg, index) => {
    const record = profile ? profile.packages[pkg.id] : null;
    const perfect = record && record.perfect;
    const completed = Boolean(record && record.completed);
    const statusText = perfect ? 'Sempurna' : completed ? 'Selesai' : pkg.questions.length ? 'Siap dijelajahi' : 'Belum siap';
    const planet = planets[index % planets.length];
    const meta = record && record.bestPct != null
      ? 'Nilai terbaik ' + record.bestPct + '%, ' + pkg.questions.length + ' soal'
      : pkg.questions.length + ' soal, belum dikerjakan';
    return `
    <li class="journey-map__stop${completed ? ' journey-map__stop--complete' : ''}${perfect ? ' journey-map__stop--perfect' : ''}">
      <button type="button" class="journey-node" data-start="${esc(pkg.id)}"${pkg.questions.length ? '' : ' disabled'} aria-label="${esc(pkg.title)}, ${statusText}, ${pkg.questions.length} soal">
        <span class="journey-node__planet"><img src="assets/${planet}" alt="" loading="lazy" width="88" height="88"></span>
        <span class="journey-node__copy">
          <span class="journey-node__eyebrow">Misi ${String(index + 1).padStart(2, '0')} · ${completed ? 'Selesai' : pkg.questions.length ? 'Tersedia' : 'Belum siap'}</span>
          <span class="journey-node__title">${esc(pkg.title)}</span>
          <span class="journey-node__meta">${esc(meta)}</span>
          <span class="journey-node__action">${pkg.questions.length ? (completed ? 'Ulangi misi' : 'Mulai misi') : 'Belum ada soal'}</span>
        </span>
        <span class="journey-node__status${perfect ? ' journey-node__status--perfect' : ''}" aria-hidden="true">${perfect ? '★' : completed ? '✓' : '·'}</span>
      </button>
    </li>`;
  }).join('') + '</ol>';
}

function achievementProgress(profile, id) {
  const completed = completedPackageCount(profile);
  if (id === 'first-mission') return Math.min(completed, 1) + '/1 misi';
  if (id === 'perfect-score') return Math.min(profile.perfectCount, 1) + '/1 misi sempurna';
  if (id === 'explorer') return Math.min(completed, 3) + '/3 misi';
  if (id === 'consistent-learner') return Math.min(profile.streak, 3) + '/3 hari';
  if (id === 'knowledge-collector') return Math.min(profile.totalCorrect, 100) + '/100 jawaban benar';
  return profile.achievements[id] ? 'Sudah terbuka' : 'Belum terbuka';
}

function renderAchievements() {
  const profile = currentProfile();
  if (!profile) return;
  const ids = Object.keys(GAME.achievements);
  const earned = ids.filter((id) => profile.achievements[id]).length;
  $('#achievementsSummary').textContent = earned + ' dari ' + ids.length + ' lencana terbuka. Setiap lencana memberi XP satu kali.';
  $('#achievementsList').innerHTML = '<ul class="badge-grid">' + ids.map((id) => {
    const definition = GAME.achievements[id];
    const unlocked = Boolean(profile.achievements[id]);
    return `
      <li class="badge-card${unlocked ? ' badge-card--earned' : ''}">
        <div class="badge-card__head">
          <h2>${esc(definition.name)}</h2>
          <span class="chip${unlocked ? ' chip--perfect' : ''}">${unlocked ? 'Terbuka' : 'Terkunci'}</span>
        </div>
        <p>${esc(definition.desc)}</p>
        <p class="badge-card__meta">${unlocked ? 'Dibuka ' + formatDate(profile.achievements[id]) : achievementProgress(profile, id)} · +${definition.reward} XP</p>
      </li>`;
  }).join('') + '</ul>';
}

function renderProgress() {
  const profile = currentProfile();
  if (!profile) return;
  const level = levelFor(profile.xp);
  const accuracy = profile.totalAnswered ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100) : null;
  $('#progressSummary').textContent = profile.name + ', semua angka di sini berasal dari misi yang sudah kamu selesaikan.';

  const performance = data.packages.filter((pkg) => pkg.questions.length);
  const performanceHtml = performance.length
    ? '<ul class="perf-list">' + performance.map((pkg) => {
      const record = profile.packages[pkg.id];
      const pct = record && record.bestPct != null ? record.bestPct : 0;
      return `
        <li class="perf">
          <div class="perf__head">
            <span>${esc(pkg.title)}</span>
            <span>${record && record.bestPct != null ? record.bestPct + '%' : 'Belum'}</span>
          </div>
          <div class="meter meter--small" role="progressbar" aria-label="Nilai terbaik ${esc(pkg.title)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">
            <span style="width:${pct}%"></span>
          </div>
          <p class="perf__meta">${record ? record.attempts + ' percobaan, terakhir ' + formatDate(record.lastAt) : pkg.questions.length + ' soal, belum dikerjakan'}</p>
        </li>`;
    }).join('') + '</ul>'
    : '<p class="muted">Guru belum menambahkan paket soal.</p>';

  const history = profile.history.slice().reverse().slice(0, 8);
  const historyHtml = history.length
    ? '<ul class="activity">' + history.map((entry) => `
      <li class="activity__row">
        <div>
          <div class="activity__title">${esc(entry.pkgTitle)}</div>
          <div class="activity__meta">${formatDate(entry.at)} · ${entry.correct} dari ${entry.total} benar</div>
        </div>
        <span class="chip">${entry.pct == null ? 'Selesai' : entry.pct + '%'}</span>
      </li>`).join('') + '</ul>'
    : '<p class="muted">Belum ada riwayat. Selesaikan satu misi dulu.</p>';

  $('#progressContent').innerHTML = `
    <div class="stat-grid stat-grid--compact">
      <article class="stat"><span class="stat__label">Total XP</span><strong class="stat__value">${profile.xp}</strong><span class="stat__note">Level ${level.number}, ${esc(level.name)}</span></article>
      <article class="stat"><span class="stat__label">Akurasi</span><strong class="stat__value">${accuracy == null ? '-' : accuracy + '%'}</strong><span class="stat__note">${profile.totalCorrect} benar dari ${profile.totalAnswered} soal otomatis.</span></article>
      <article class="stat"><span class="stat__label">Misi selesai</span><strong class="stat__value">${completedPackageCount(profile)}<span class="stat__unit">/${data.packages.length}</span></strong><span class="stat__note">Satu paket dihitung sekali.</span></article>
    </div>
    <section class="panel"><h2>Performa per misi</h2>${performanceHtml}</section>
    <section class="panel"><h2>Riwayat terakhir</h2>${historyHtml}</section>`;
}

function renderProfile() {
  const profile = currentProfile();
  if (!profile) return;
  const level = levelFor(profile.xp);
  const goalOptions = GAME.dailyGoalChoices.map((value) => (
    `<option value="${value}"${value === profile.dailyGoal ? ' selected' : ''}>${value} XP</option>`
  )).join('');

  $('#profileContent').innerHTML = `
    <div class="profile-grid">
      <section class="panel profile-card">
        <p class="eyebrow">Astronot</p>
        <h2>${esc(profile.name)}</h2>
        <p class="muted">Level ${level.number}, ${esc(level.name)}</p>
        <dl class="profile-facts">
          <div><dt>Total XP</dt><dd>${profile.xp}</dd></div>
          <div><dt>Jawaban benar</dt><dd>${profile.totalCorrect}</dd></div>
          <div><dt>Lencana</dt><dd>${Object.keys(profile.achievements).length}</dd></div>
          <div><dt>Mulai belajar</dt><dd>${formatDate(profile.createdAt)}</dd></div>
        </dl>
      </section>
      <section class="panel">
        <h2>Target harian</h2>
        <p class="muted">Pilih target XP yang masuk akal untuk satu hari.</p>
        <form id="goalForm" class="goal-form" novalidate>
          <div class="field">
            <label for="dailyGoal">Target XP</label>
            <select id="dailyGoal">${goalOptions}</select>
          </div>
          <button class="btn btn--primary" type="submit">Simpan target</button>
        </form>
        <p class="hint">Target saat ini ${profile.dailyGoal} XP per hari. Target tidak menambah XP.</p>
      </section>
    </div>
    <div class="actions profile-actions">
      <button type="button" class="btn btn--secondary" id="btnProfileName">Ganti nama</button>
      <button type="button" class="btn btn--ghost" id="btnProfileHome">Kembali ke beranda</button>
      <button type="button" class="btn btn--danger" id="btnResetProgress">Hapus progres murid ini</button>
    </div>`;
}

function resetProgress() {
  const profile = currentProfile();
  if (!profile) return;
  if (!confirm('Hapus seluruh progres ' + profile.name + '? Paket soal tidak ikut terhapus.')) return;
  delete progress.profiles[normalize(state.studentName)];
  saveProgress();
  state.studentName = '';
  openName();
}

function renderResultRewards(reward) {
  const box = $('#resultRewards');
  if (!reward) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const goalPct = Math.min(100, Math.round((reward.dailyXp / reward.dailyGoal) * 100));
  const breakdown = [];
  if (reward.answerXp) breakdown.push(reward.answerXp + ' XP dari jawaban yang baru benar');
  if (reward.completeXp) breakdown.push(reward.completeXp + ' XP karena menyelesaikan misi');
  if (reward.perfectXp) breakdown.push(reward.perfectXp + ' XP bonus misi sempurna');
  if (reward.achievementXp) breakdown.push(reward.achievementXp + ' XP dari lencana baru');
  const breakdownHtml = breakdown.length
    ? '<ul class="reward-list">' + breakdown.map((line) => '<li>' + line + '</li>').join('') + '</ul>'
    : '<p class="muted">Tidak ada XP baru dari percobaan ini. Skor terbaikmu sudah tercatat.</p>';
  const levelHtml = reward.levelAfter.number > reward.levelBefore.number
    ? `<p class="reward-up">Naik ke level ${reward.levelAfter.number}, ${esc(reward.levelAfter.name)}.</p>`
    : '';
  const achievementsHtml = reward.newAchievements.length
    ? '<ul class="reward-badges">' + reward.newAchievements.map((item) => (
      `<li><strong>${esc(item.name)}</strong> +${item.reward} XP</li>`
    )).join('') + '</ul>'
    : '';

  box.hidden = false;
  box.innerHTML = `
    <section class="reward-card" aria-labelledby="rewardTitle">
      <div class="reward-card__top">
        <div>
          <p class="eyebrow">Hadiah misi</p>
          <h2 id="rewardTitle">+${reward.gained} XP</h2>
        </div>
        <span class="chip">${reward.streak} hari beruntun</span>
      </div>
      ${breakdownHtml}
      ${levelHtml}
      ${achievementsHtml}
      <div class="reward-goal">
        <div class="section-head"><span>Target harian</span><span>${reward.dailyXp}/${reward.dailyGoal} XP</span></div>
        <div class="meter meter--small" role="progressbar" aria-label="Target XP harian" aria-valuemin="0" aria-valuemax="${reward.dailyGoal}" aria-valuenow="${Math.min(reward.dailyXp, reward.dailyGoal)}">
          <span style="width:${goalPct}%"></span>
        </div>
      </div>
    </section>`;
}

function startQuiz(pkgId) {
  const pkg = getPackage(pkgId);
  if (!pkg || !pkg.questions.length) return;
  state.quiz = { pkgId, index: 0, answers: {} };
  renderQuiz();
  showView('quiz');
}

function renderQuiz() {
  if (!state.quiz) return;
  const pkg = getPackage(state.quiz.pkgId);
  if (!pkg) {
    renderPackages();
    showView('packages');
    return;
  }
  $('#quizTitle').textContent = pkg.title;
  $('#quizStudent').textContent = state.studentName || '';
  renderQuestion(false);
}

function renderQuestion(focusQuestion) {
  if (!state.quiz) return;
  const pkg = getPackage(state.quiz.pkgId);
  if (!pkg || !pkg.questions.length) return;
  const question = pkg.questions[state.quiz.index];
  if (!question) return;

  const total = pkg.questions.length;
  const number = state.quiz.index + 1;
  const answer = state.quiz.answers[question.id];

  $('#quizProgressText').textContent = 'Soal ' + number + ' dari ' + total;
  $('#quizProgressBar').style.transform = 'scaleX(' + (number / total) + ')';
  const progress = $('#quizProgress');
  progress.setAttribute('aria-valuemax', String(total));
  progress.setAttribute('aria-valuenow', String(number));

  const imageHtml = question.image
    ? `<figure class="q-figure"><img src="${esc(question.image.src)}" alt="${esc(question.image.alt)}" width="${question.image.width}" height="${question.image.height}" decoding="async"></figure>`
    : '';

  let body = '';
  if (question.type === 'mc' || question.type === 'tf') {
    const options = question.type === 'mc'
      ? question.options.map((option, index) => ({ value: String(index), label: option }))
      : [{ value: 'true', label: 'Benar' }, { value: 'false', label: 'Salah' }];
    const legend = question.type === 'mc' ? 'Pilih satu jawaban.' : 'Pilih benar atau salah.';
    body = '<fieldset class="options"><legend class="legend">' + legend + '</legend>' +
      options.map((option) => {
        const checked = answer !== undefined && answer === option.value;
        return `<label class="option${checked ? ' selected' : ''}">
          <input type="radio" name="answer" value="${option.value}"${checked ? ' checked' : ''}>
          <span>${esc(option.label)}</span>
        </label>`;
      }).join('') +
      '</fieldset>';
  } else if (question.type === 'short') {
    body = `<label class="legend" for="shortAnswer">Jawabanmu</label>
      <input id="shortAnswer" name="answer" class="answer-input" value="${esc(answer || '')}" autocomplete="off" placeholder="Tulis jawaban singkat">`;
  } else {
    body = `<label class="legend" for="essayAnswer">Jawabanmu</label>
      <textarea id="essayAnswer" name="answer" rows="4" class="answer-input" placeholder="Tulis jawabanmu">${esc(answer || '')}</textarea>`;
  }

  const card = $('#questionCard');
  card.className = 'card question';
  card.innerHTML = `
    <div class="q-top">
      <span class="q-num" aria-hidden="true">${number}</span>
      <span class="badge">${TYPE_LABELS[question.type]}</span>
    </div>
    <h2 class="q-text" tabindex="-1">${esc(question.text)}</h2>
    ${imageHtml}
    <form id="answerForm" class="answer-form" autocomplete="off">${body}</form>
    <div class="q-nav">
      <button type="button" class="btn btn--ghost" id="btnPrev"${state.quiz.index === 0 ? ' disabled' : ''}>Kembali</button>
      <button type="button" class="btn btn--primary" id="btnNext">${number === total ? 'Selesai' : 'Lanjut'}</button>
    </div>`;

  if (focusQuestion) {
    requestAnimationFrame(() => {
      const heading = $('#questionCard .q-text');
      if (heading) heading.focus({ preventScroll: true });
    });
  }
}

function moveQuestion(delta) {
  if (!state.quiz || quizBusy) return;
  const pkg = getPackage(state.quiz.pkgId);
  if (!pkg) return;
  const target = state.quiz.index + delta;
  if (target < 0) return;
  if (target >= pkg.questions.length) {
    finishQuiz();
    return;
  }

  if (prefersReduced()) {
    state.quiz.index = target;
    renderQuestion(true);
    return;
  }

  const card = $('#questionCard');
  quizBusy = true;
  card.classList.add(delta > 0 ? 'question--out-left' : 'question--out-right');

  setTimeout(() => {
    if (!state.quiz) {
      quizBusy = false;
      return;
    }
    state.quiz.index = target;
    renderQuestion(true);
    card.classList.add(delta > 0 ? 'question--in-right' : 'question--in-left');
    setTimeout(() => {
      card.classList.remove('question--in-right', 'question--in-left');
      quizBusy = false;
    }, 180);
  }, 120);
}

function finishQuiz() {
  if (!state.quiz) return;
  const pkg = getPackage(state.quiz.pkgId);
  if (!pkg) return;
  const unanswered = pkg.questions.filter((question) => !isAnswered(question, state.quiz.answers[question.id])).length;
  if (unanswered > 0 && !confirm('Masih ada ' + unanswered + ' soal yang belum dijawab. Tetap selesaikan?')) {
    return;
  }

  const score = computeScore(pkg, state.quiz.answers);
  state.result = {
    pkgId: pkg.id,
    pkgTitle: pkg.title,
    answers: Object.assign({}, state.quiz.answers),
    correct: score.correct,
    total: score.total,
    pct: score.pct,
    tier: score.tier,
    rewards: recordAttempt(pkg, score)
  };
  renderResult();
  showView('result');
}

function renderResult() {
  if (!state.result) {
    showView('landing');
    return;
  }
  const result = state.result;
  const pkg = getPackage(result.pkgId);
  if (!pkg) {
    showView('landing');
    return;
  }

  $('#resultStudent').textContent = state.studentName
    ? state.studentName + ', ini laporan misimu.'
    : 'Ini laporan misimu.';
  $('#resultPkg').textContent = 'Misi: ' + pkg.title;

  const labels = { perfect: 'MISI SEMPURNA', good: 'MISI BAGUS', retry: 'COBA LAGI', done: 'SELESAI' };
  const oldStamp = $('#stamp');
  const stamp = document.createElement('div');
  stamp.id = 'stamp';
  stamp.className = 'stamp stamp--' + result.tier;
  stamp.textContent = labels[result.tier] || 'SELESAI';
  oldStamp.replaceWith(stamp);

  const scoreEl = $('#resultScore');
  const pctEl = $('#resultPct');
  const msgEl = $('#resultMsg');
  const perfect = result.tier === 'perfect';
  const hasEssay = pkg.questions.some((question) => question.type === 'essay');
  const essayNote = hasEssay ? ' Jawaban esai menunggu koreksi guru.' : '';

  scoreEl.classList.remove('sweep');
  if (result.total === 0) {
    scoreEl.textContent = 'Misi selesai';
    pctEl.textContent = 'Tidak ada soal yang dinilai otomatis.';
    msgEl.textContent = 'Jawaban esai menunggu koreksi guru.';
  } else {
    scoreEl.textContent = result.correct + ' dari ' + result.total + ' benar';
    pctEl.textContent = result.pct + '%';
    if (perfect) msgEl.textContent = 'Semua soal otomatis benar. Misi berhasil.' + essayNote;
    else if (result.tier === 'good') msgEl.textContent = 'Sebagian besar sudah benar. Periksa pembahasan di bawah.' + essayNote;
    else msgEl.textContent = 'Masih ada yang perlu dilatih. Pembahasan di bawah membantu.' + essayNote;

    if (perfect) {
      void scoreEl.offsetWidth;
      scoreEl.classList.add('sweep');
    }
  }

  renderResultRewards(result.rewards);

  const list = $('#reviewList');
  const stagger = result.tier === 'retry';
  list.className = 'review' + (stagger ? ' review--stagger' : '');
  list.innerHTML = pkg.questions.map((question, index) => {
    const answer = result.answers[question.id];
    const answered = isAnswered(question, answer);
    let statusClass;
    let statusText;
    if (question.type === 'essay') {
      statusClass = 'pending';
      statusText = 'Perlu dikoreksi guru';
    } else if (!answered) {
      statusClass = 'wrong';
      statusText = 'Belum dijawab';
    } else if (gradeQuestion(question, answer) === true) {
      statusClass = 'correct';
      statusText = 'Benar';
    } else {
      statusClass = 'wrong';
      statusText = 'Salah';
    }

    const answerText = formatAnswer(question, answer);
    const keyText = question.type === 'essay' ? '' : formatKey(question);
    const icon = statusClass === 'correct' ? '&#10003;' : statusClass === 'wrong' ? '&#10007;' : '';
    const rowClass = 'review__row' + (statusClass === 'wrong' ? ' review__row--wrong' : '');
    const imageHtml = question.image
      ? `<figure class="q-figure q-figure--review"><img src="${esc(question.image.src)}" alt="${esc(question.image.alt)}" width="${question.image.width}" height="${question.image.height}" decoding="async"></figure>`
      : '';

    return `<li class="${rowClass}" style="--i:${index}">
      <div class="review__head">
        <span class="review__num">Soal ${index + 1}</span>
        <span class="badge">${TYPE_LABELS[question.type]}</span>
        <span class="review__mark review__mark--${statusClass}">${icon ? '<span aria-hidden="true">' + icon + '</span> ' : ''}${statusText}</span>
      </div>
      <p class="review__q">${esc(question.text)}</p>
      ${imageHtml}
      <p class="review__line"><strong>Jawabanmu:</strong> ${answerText ? esc(answerText) : '<em>Belum dijawab</em>'}</p>
      ${question.type !== 'essay' ? `<p class="review__line"><strong>Kunci:</strong> <mark>${esc(keyText)}</mark></p>` : ''}
      ${question.explanation ? `<p class="review__line"><strong>Penjelasan:</strong> ${esc(question.explanation)}</p>` : ''}
    </li>`;
  }).join('');
}

function showTeacherStatus(message, isError) {
  const box = $('#teacherStatus');
  box.textContent = message;
  box.className = 'status' + (isError ? ' status--error' : '');
  box.hidden = false;
}

function showEditorStatus(message, isError) {
  const box = $('#editorStatus');
  box.textContent = message;
  box.className = 'status' + (isError ? ' status--error' : '');
  box.hidden = false;
}

function renderTeacher() {
  const list = $('#teacherPackages');
  const questionCount = data.packages.reduce((total, pkg) => total + pkg.questions.length, 0);
  const activeCount = data.packages.filter((pkg) => pkg.questions.length > 0).length;
  const emptyCount = data.packages.length - activeCount;
  $('#teacherOverview').innerHTML = `
    <article class="stat"><span class="stat__label">Paket aktif</span><strong class="stat__value">${activeCount}</strong><span class="stat__note">Paket berisi soal.</span></article>
    <article class="stat"><span class="stat__label">Total soal</span><strong class="stat__value">${questionCount}</strong><span class="stat__note">Soal di semua paket.</span></article>
    <article class="stat"><span class="stat__label">Paket kosong</span><strong class="stat__value">${emptyCount}</strong><span class="stat__note">Siap diisi dengan soal.</span></article>`;
  if (!data.packages.length) {
    list.innerHTML = '';
    $('#teacherEmpty').hidden = false;
    return;
  }
  $('#teacherEmpty').hidden = true;
  list.innerHTML = '<ul class="package-list">' + data.packages.map((pkg) => `
    <li class="package-row">
      <div>
        <div class="package-row__title">${esc(pkg.title)}</div>
        <div class="package-row__meta">${pkg.questions.length} soal</div>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn--secondary btn--small" data-edit="${esc(pkg.id)}">Kelola</button>
        <button type="button" class="btn btn--danger btn--small" data-del="${esc(pkg.id)}">Hapus</button>
      </div>
    </li>`).join('') + '</ul>';
}

function deletePackage(id) {
  const pkg = getPackage(id);
  if (!pkg) return;
  if (!confirm('Hapus paket "' + pkg.title + '" beserta ' + pkg.questions.length + ' soal?')) return;
  data.packages = data.packages.filter((item) => item.id !== id);
  saveData();
  renderTeacher();
  showTeacherStatus('Paket dihapus.');
}

function openEditor(id) {
  const pkg = getPackage(id);
  if (!pkg) return;
  state.editorPkgId = id;
  state.form = null;
  $('#questionForm').hidden = true;
  $('#editorStatus').hidden = true;
  renderEditor();
  showView('editor');
}

function renderEditor() {
  const pkg = getPackage(state.editorPkgId);
  if (!pkg) {
    openTeacher();
    return;
  }
  $('#editorTitle').textContent = pkg.title;
  $('#packageTitle').value = pkg.title;
  renderQuestionList();
}

function renderQuestionList() {
  const pkg = getPackage(state.editorPkgId);
  if (!pkg) return;
  const list = $('#questionList');
  if (!pkg.questions.length) {
    list.innerHTML = '';
    $('#questionEmpty').hidden = false;
    return;
  }
  $('#questionEmpty').hidden = true;
  list.innerHTML = '<ul class="package-list">' + pkg.questions.map((question, index) => `
    <li class="package-row">
      <div class="package-row__main">
        <div class="package-row__meta"><span class="badge">${TYPE_LABELS[question.type]}</span> Soal ${index + 1}</div>
        <div class="package-row__title">${esc(question.text)}</div>
        <details class="question-preview">
          <summary>Pratinjau soal dan kunci</summary>
          <div class="question-preview__body">
            <p class="question-preview__question">${esc(question.text)}</p>
            ${question.image ? `<figure class="q-figure q-figure--review"><img src="${esc(question.image.src)}" alt="${esc(question.image.alt)}" width="${question.image.width}" height="${question.image.height}" loading="lazy" decoding="async"></figure>` : ''}
            ${question.type === 'mc' ? `<ol class="question-preview__options">${question.options.map((option, optionIndex) => `<li${optionIndex === question.answer ? ' class="is-correct"' : ''}>${esc(option)}${optionIndex === question.answer ? '<span> · Kunci</span>' : ''}</li>`).join('')}</ol>` : ''}
            ${question.type === 'tf' ? `<p class="question-preview__answer"><strong>Kunci:</strong> ${formatKey(question)}</p>` : ''}
            ${question.type === 'short' ? `<p class="question-preview__answer"><strong>Kunci:</strong> ${esc(formatKey(question))}</p>` : ''}
            ${question.type === 'essay' ? '<p class="question-preview__answer">Jawaban esai dikoreksi oleh guru.</p>' : ''}
            ${question.explanation ? `<p class="question-preview__explanation"><strong>Pembahasan:</strong> ${esc(question.explanation)}</p>` : ''}
          </div>
        </details>
      </div>
      <div class="row-actions">
        <button type="button" class="btn btn--secondary btn--small" data-edit-q="${esc(question.id)}">Ubah</button>
        <button type="button" class="btn btn--danger btn--small" data-del-q="${esc(question.id)}">Hapus</button>
      </div>
    </li>`).join('') + '</ul>';
}

function deleteQuestion(id) {
  const pkg = getPackage(state.editorPkgId);
  if (!pkg) return;
  const question = pkg.questions.find((item) => item.id === id);
  if (!question) return;
  if (!confirm('Hapus soal ini?')) return;
  pkg.questions = pkg.questions.filter((item) => item.id !== id);
  hideQuestionForm();
  saveData();
  renderQuestionList();
  showEditorStatus('Soal dihapus.');
}

function openQuestionForm(question) {
  if (question) {
    state.form = {
      id: question.id,
      type: question.type,
      text: question.text,
      explanation: question.explanation || '',
      image: question.image ? Object.assign({}, question.image) : null,
      options: question.type === 'mc' ? question.options.slice() : ['', ''],
      correct: question.type === 'mc' ? question.answer : 0,
      tf: question.type === 'tf' ? question.answer : null,
      short: question.type === 'short' ? question.answer : ''
    };
  } else {
    state.form = {
      id: null,
      type: 'mc',
      text: '',
      explanation: '',
      image: null,
      options: ['', ''],
      correct: 0,
      tf: null,
      short: ''
    };
  }

  $('#questionFormTitle').textContent = question ? 'Ubah soal' : 'Tambah soal';
  $('#qType').value = state.form.type;
  $('#qText').value = state.form.text;
  $('#qExplanation').value = state.form.explanation;
  $('#qImage').value = '';
  $('#questionError').hidden = true;
  $('#questionError').textContent = '';
  applyFormType();
  renderImageEditor();
  $('#questionForm').hidden = false;
  $('#qText').focus();
  $('#questionForm').scrollIntoView({ behavior: prefersReduced() ? 'auto' : 'smooth', block: 'start' });
}

function renderMcOptions() {
  if (!state.form) return;
  const options = state.form.options;
  $('#mcOptions').innerHTML = options.map((option, index) => `
    <div class="option-edit">
      <div class="option-edit__row">
        <label class="check">
          <input type="radio" name="mcCorrect" value="${index}" aria-label="Jadikan opsi ${index + 1} jawaban benar"${state.form.correct === index ? ' checked' : ''}>
          Benar
        </label>
        <label class="option-edit__label" for="mcOption${index}">Opsi ${index + 1}</label>
        <button type="button" class="btn btn--ghost btn--small" data-remove-option="${index}"${options.length <= 2 ? ' disabled' : ''}>Hapus</button>
      </div>
      <input type="text" id="mcOption${index}" class="mc-option" data-i="${index}" value="${esc(option)}" placeholder="Tulis pilihan">
    </div>`).join('');
  $('#btnAddOption').disabled = options.length >= 6;
}

function applyFormType() {
  if (!state.form) return;
  const type = state.form.type;
  $('#mcFields').hidden = type !== 'mc';
  $('#tfFields').hidden = type !== 'tf';
  $('#shortFields').hidden = type !== 'short';
  $('#essayFields').hidden = type !== 'essay';

  if (type === 'mc') renderMcOptions();
  if (type === 'tf') {
    $$('input[name="tfAnswer"]').forEach((radio) => {
      radio.checked = state.form.tf !== null && (radio.value === 'true') === state.form.tf;
    });
  }
  if (type === 'short') $('#qShort').value = state.form.short;
}

function hideQuestionForm() {
  state.form = null;
  $('#questionForm').hidden = true;
  $('#questionError').hidden = true;
}

function showQuestionError(message) {
  const box = $('#questionError');
  box.textContent = message;
  box.hidden = false;
}

function renderImageEditor() {
  if (!state.form) return;
  const image = state.form.image;
  const preview = $('#qImagePreview');
  const altField = $('#qImageAltField');
  preview.hidden = !image;
  altField.hidden = !image;
  if (image) {
    $('#qImageThumb').src = image.src;
    $('#qImageAlt').value = image.alt || '';
  } else {
    $('#qImageThumb').removeAttribute('src');
    $('#qImageAlt').value = '';
  }
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('File gambar tidak bisa dibaca.'));
    };
    image.src = url;
  });
}

async function compressImage(file) {
  const image = await loadImageFile(file);
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser ini tidak bisa mengolah gambar.');
  const mime = canvas.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(image, 0, 0, width, height);

  let dataUrl = canvas.toDataURL(mime, 0.78);
  if (dataUrl.length > IMAGE_MAX_DATA_URL) dataUrl = canvas.toDataURL(mime, 0.55);
  if (dataUrl.length > IMAGE_MAX_DATA_URL) {
    throw new Error('Gambar masih terlalu besar setelah dikecilkan. Pakai gambar yang lebih sederhana atau lebih kecil.');
  }
  return { src: dataUrl, alt: '', width, height };
}

function openName() {
  const input = $('#studentName');
  input.value = state.studentName;
  $('#nameError').hidden = true;
  showView('name');
  requestAnimationFrame(() => input.focus());
}

function openPin() {
  if (state.teacherUnlocked) {
    openTeacher();
    return;
  }
  const dialog = $('#pinDialog');
  $('#pinForm').reset();
  $('#pinError').hidden = true;
  dialog.showModal();
  requestAnimationFrame(() => $('#pinInput').focus());
}

function wireEvents() {
  $('#btnStudent').addEventListener('click', openName);
  $('#btnTeacher').addEventListener('click', openPin);

  $('#nameForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('#studentName');
    const name = input.value.trim().replace(/\s+/g, ' ');
    if (!name) {
      $('#nameError').textContent = 'Isi nama dulu ya.';
      $('#nameError').hidden = false;
      input.focus();
      return;
    }
    state.studentName = name;
    ensureProfile(name);
    saveProgress();
    renderDashboard();
    showView('dashboard');
  });

  $('#studentNav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-nav]');
    if (button) openStudentView(button.dataset.nav);
  });

  $('#btnDashJourney').addEventListener('click', () => openStudentView('packages'));

  $('#dashboardContent').addEventListener('click', (event) => {
    const start = event.target.closest('[data-start]');
    if (start) startQuiz(start.dataset.start);
    if (event.target.closest('[data-nav-packages]')) openStudentView('packages');
  });

  $('#profileContent').addEventListener('submit', (event) => {
    if (event.target.id !== 'goalForm') return;
    event.preventDefault();
    const profile = currentProfile();
    if (!profile) return;
    const value = Number($('#dailyGoal').value);
    if (!GAME.dailyGoalChoices.includes(value)) return;
    profile.dailyGoal = value;
    saveProgress();
    renderProfile();
  });
  $('#profileContent').addEventListener('click', (event) => {
    if (event.target.closest('#btnProfileName')) openName();
    if (event.target.closest('#btnProfileHome')) showView('landing');
    if (event.target.closest('#btnResetProgress')) resetProgress();
  });

  $('#packageList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-start]');
    if (button) startQuiz(button.dataset.start);
  });

  $('#questionCard').addEventListener('change', (event) => {
    if (event.target.name !== 'answer' || !state.quiz) return;
    const question = currentQuestion();
    if (!question) return;
    state.quiz.answers[question.id] = event.target.value;
    if (event.target.type === 'radio') {
      $$('.option', $('#questionCard')).forEach((label) => {
        label.classList.toggle('selected', label.contains(event.target));
      });
    }
  });

  $('#questionCard').addEventListener('input', (event) => {
    if (event.target.name !== 'answer' || !state.quiz) return;
    const question = currentQuestion();
    if (!question) return;
    state.quiz.answers[question.id] = event.target.value;
  });

  $('#questionCard').addEventListener('submit', (event) => {
    event.preventDefault();
    const question = currentQuestion();
    if (question && question.type === 'short') moveQuestion(1);
  });

  $('#questionCard').addEventListener('click', (event) => {
    if (event.target.closest('#btnPrev')) moveQuestion(-1);
    if (event.target.closest('#btnNext')) moveQuestion(1);
  });

  $('#btnRetry').addEventListener('click', () => {
    if (!state.result) return;
    const pkg = getPackage(state.result.pkgId);
    if (!pkg || !pkg.questions.length) {
      openStudentView('packages');
      return;
    }
    state.quiz = { pkgId: state.result.pkgId, index: 0, answers: {} };
    renderQuiz();
    showView('quiz');
  });
  $('#btnOther').addEventListener('click', () => openStudentView('packages'));
  $('#btnHome').addEventListener('click', () => openStudentView('dashboard'));

  $('#pinForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if ($('#pinInput').value === TEACHER_PIN) {
      state.teacherUnlocked = true;
      $('#pinDialog').close();
      renderTeacher();
      showView('teacher');
    } else {
      $('#pinError').hidden = false;
      $('#pinInput').select();
    }
  });
  $('#btnPinCancel').addEventListener('click', () => $('#pinDialog').close());
  /* Fokus kembali ke tombol pembuka bila dialog dibatalkan, bukan jatuh ke body. */
  $('#pinDialog').addEventListener('close', () => {
    if (!state.teacherUnlocked && !$('#view-landing').hidden) {
      $('#btnTeacher').focus();
    }
  });

  $('#newPackageForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = $('#newPackageTitle');
    const title = input.value.trim();
    if (!title) {
      showTeacherStatus('Judul paket wajib diisi.', true);
      input.focus();
      return;
    }
    if (data.packages.some((pkg) => pkg.title.toLowerCase() === title.toLowerCase())) {
      showTeacherStatus('Judul paket sudah dipakai.', true);
      input.focus();
      return;
    }
    data.packages.push({ id: uid(), title, questions: [] });
    saveData();
    input.value = '';
    renderTeacher();
    showTeacherStatus('Paket "' + title + '" dibuat.');
  });

  $('#btnExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'latihansoal-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showTeacherStatus('Data diekspor.');
  });

  $('#btnImport').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', async (event) => {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    showTeacherStatus('Membaca file...');
    try {
      const raw = JSON.parse(await file.text());
      const result = validateAndNormalize(raw);
      if (!result.ok) {
        showTeacherStatus('Impor gagal: ' + result.error, true);
        return;
      }
      const questionCount = result.data.packages.reduce((total, pkg) => total + pkg.questions.length, 0);
      if (!confirm('Impor ' + result.data.packages.length + ' paket dan ' + questionCount + ' soal? Data yang ada sekarang akan diganti.')) {
        showTeacherStatus('Impor dibatalkan.');
        return;
      }
      data = result.data;
      saveData();
      renderTeacher();
      showTeacherStatus('Data berhasil diimpor.');
    } catch (error) {
      showTeacherStatus('Impor gagal: file bukan JSON yang valid.', true);
    }
  });

  $('#teacherPackages').addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit]');
    const remove = event.target.closest('[data-del]');
    if (edit) openEditor(edit.dataset.edit);
    else if (remove) deletePackage(remove.dataset.del);
  });

  $('#btnBackTeacher').addEventListener('click', openTeacher);

  $('#titleForm').addEventListener('submit', (event) => {
    event.preventDefault();
    const pkg = getPackage(state.editorPkgId);
    if (!pkg) return;
    const title = $('#packageTitle').value.trim();
    if (!title) {
      showEditorStatus('Judul paket wajib diisi.', true);
      $('#packageTitle').focus();
      return;
    }
    if (data.packages.some((item) => item.id !== pkg.id && item.title.toLowerCase() === title.toLowerCase())) {
      showEditorStatus('Judul paket sudah dipakai.', true);
      return;
    }
    pkg.title = title;
    saveData();
    renderEditor();
    showEditorStatus('Judul paket disimpan.');
  });

  $('#btnAddQuestion').addEventListener('click', () => openQuestionForm(null));

  $('#questionList').addEventListener('click', (event) => {
    const edit = event.target.closest('[data-edit-q]');
    const remove = event.target.closest('[data-del-q]');
    if (edit) {
      const question = getQuestion(state.editorPkgId, edit.dataset.editQ);
      if (question) openQuestionForm(question);
    } else if (remove) {
      deleteQuestion(remove.dataset.delQ);
    }
  });

  $('#questionForm').addEventListener('submit', (event) => {
    event.preventDefault();
    if (!state.form) return;
    const form = state.form;
    const fail = showQuestionError;
    const text = form.text.trim();
    if (!text) {
      fail('Teks soal wajib diisi.');
      $('#qText').focus();
      return;
    }
    if (form.image) {
      const alt = form.image.alt.trim();
      if (!alt) {
        fail('Isi deskripsi gambar supaya bisa dibaca pembaca layar.');
        $('#qImageAlt').focus();
        return;
      }
      form.image.alt = alt;
    }

    let question;
    if (form.type === 'mc') {
      const options = form.options.map((option) => option.trim());
      if (options.length < 2) {
        fail('Tambahkan minimal dua pilihan.');
        return;
      }
      if (options.some((option) => !option)) {
        fail('Semua pilihan harus diisi.');
        return;
      }
      if (new Set(options.map((option) => option.toLowerCase())).size !== options.length) {
        fail('Pilihan tidak boleh sama.');
        return;
      }
      if (form.correct < 0 || form.correct >= options.length) {
        fail('Tandai satu jawaban benar.');
        return;
      }
      question = { type: 'mc', text, options, answer: form.correct, explanation: form.explanation.trim() };
    } else if (form.type === 'tf') {
      if (typeof form.tf !== 'boolean') {
        fail('Pilih Benar atau Salah sebagai kunci.');
        return;
      }
      question = { type: 'tf', text, answer: form.tf, explanation: form.explanation.trim() };
    } else if (form.type === 'short') {
      const answer = form.short.trim();
      if (!answer) {
        fail('Isi kunci jawaban.');
        $('#qShort').focus();
        return;
      }
      question = { type: 'short', text, answer, explanation: form.explanation.trim() };
    } else {
      question = { type: 'essay', text, explanation: form.explanation.trim() };
    }
    if (form.image) question.image = form.image;

    const pkg = getPackage(state.editorPkgId);
    if (!pkg) return;
    const wasEditing = Boolean(form.id);
    if (form.id) {
      const index = pkg.questions.findIndex((item) => item.id === form.id);
      if (index >= 0) pkg.questions[index] = Object.assign({ id: form.id }, question);
      else pkg.questions.push(Object.assign({ id: uid() }, question));
    } else {
      pkg.questions.push(Object.assign({ id: uid() }, question));
    }
    const saved = saveData();
    hideQuestionForm();
    renderQuestionList();
    showEditorStatus(
      saved
        ? (wasEditing ? 'Soal diperbarui.' : 'Soal ditambahkan.')
        : 'Soal tampil, tetapi gagal disimpan. Ekspor data sekarang sebelum menutup halaman.',
      !saved
    );
  });

  $('#btnCancelQuestion').addEventListener('click', hideQuestionForm);

  $('#qImage').addEventListener('change', async (event) => {
    const input = event.target;
    const file = input.files && input.files[0];
    input.value = '';
    if (!file || !state.form) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      showQuestionError('Pilih file PNG, JPEG, atau WebP.');
      return;
    }
    const form = state.form;
    const previousAlt = form.image ? form.image.alt : '';
    input.disabled = true;
    $('#questionError').hidden = true;
    try {
      const image = await compressImage(file);
      if (state.form !== form) return;
      form.image = Object.assign(image, { alt: previousAlt });
      renderImageEditor();
      if (!form.image.alt) $('#qImageAlt').focus();
    } catch (error) {
      if (state.form === form) showQuestionError(error.message || 'Gambar tidak bisa diproses.');
    } finally {
      input.disabled = false;
    }
  });

  $('#qImageAlt').addEventListener('input', (event) => {
    if (state.form && state.form.image) state.form.image.alt = event.target.value;
  });

  $('#btnRemoveImage').addEventListener('click', () => {
    if (!state.form) return;
    state.form.image = null;
    $('#qImage').value = '';
    renderImageEditor();
    $('#qImage').focus();
  });

  $('#mcOptions').addEventListener('input', (event) => {
    if (state.form && event.target.classList.contains('mc-option')) {
      state.form.options[Number(event.target.dataset.i)] = event.target.value;
    }
  });
  $('#mcOptions').addEventListener('change', (event) => {
    if (state.form && event.target.name === 'mcCorrect') {
      state.form.correct = Number(event.target.value);
    }
  });
  $('#mcOptions').addEventListener('click', (event) => {
    const button = event.target.closest('[data-remove-option]');
    if (!button || !state.form) return;
    const index = Number(button.dataset.removeOption);
    if (state.form.options.length <= 2) return;
    state.form.options.splice(index, 1);
    if (state.form.correct === index) state.form.correct = 0;
    else if (state.form.correct > index) state.form.correct -= 1;
    renderMcOptions();
  });

  $('#btnAddOption').addEventListener('click', () => {
    if (!state.form || state.form.options.length >= 6) return;
    state.form.options.push('');
    renderMcOptions();
    const inputs = $$('.mc-option', $('#mcOptions'));
    if (inputs.length) inputs[inputs.length - 1].focus();
  });

  $('#qType').addEventListener('change', (event) => {
    if (!state.form) return;
    state.form.type = event.target.value;
    applyFormType();
  });
  $('#qText').addEventListener('input', (event) => {
    if (state.form) state.form.text = event.target.value;
  });
  $('#qExplanation').addEventListener('input', (event) => {
    if (state.form) state.form.explanation = event.target.value;
  });
  $('#qShort').addEventListener('input', (event) => {
    if (state.form) state.form.short = event.target.value;
  });
  $('#tfFields').addEventListener('change', (event) => {
    if (state.form && event.target.name === 'tfAnswer') {
      state.form.tf = event.target.value === 'true';
    }
  });
}

function currentQuestion() {
  if (!state.quiz) return null;
  const pkg = getPackage(state.quiz.pkgId);
  if (!pkg) return null;
  return pkg.questions[state.quiz.index] || null;
}

function runSelfTest() {
  const results = [];
  const check = (name, fn) => {
    try {
      fn();
      results.push({ name, pass: true });
    } catch (error) {
      results.push({ name, pass: false, detail: error.message });
    }
  };
  const eq = (actual, expected) => {
    if (actual !== expected) {
      throw new Error('nilai ' + JSON.stringify(actual) + ', seharusnya ' + JSON.stringify(expected));
    }
  };

  check('normalize merapikan huruf dan spasi', () => {
    eq(normalize('  Singa   Laut '), 'singa laut');
  });
  check('isian singkat menerima alternatif', () => {
    eq(gradeQuestion({ type: 'short', answer: '7|tujuh' }, ' Tujuh '), true);
  });
  check('isian singkat menolak jawaban lain', () => {
    eq(gradeQuestion({ type: 'short', answer: '7|tujuh' }, '8'), false);
  });
  check('pilihan ganda membandingkan indeks', () => {
    eq(gradeQuestion({ type: 'mc', options: ['a', 'b', 'c'], answer: 2 }, '2'), true);
  });
  check('pilihan ganda indeks nol tetap dihitung', () => {
    eq(gradeQuestion({ type: 'mc', options: ['a', 'b'], answer: 0 }, '0'), true);
  });
  check('benar salah membandingkan boolean', () => {
    eq(gradeQuestion({ type: 'tf', answer: false }, 'false'), true);
  });
  check('esai tidak dinilai otomatis', () => {
    eq(gradeQuestion({ type: 'essay' }, 'jawaban apa saja'), null);
  });
  check('jawaban kosong dianggap belum dijawab', () => {
    eq(isAnswered({ type: 'short' }, '   '), false);
  });
  check('skor hanya menghitung soal non-esai', () => {
    const pkg = {
      questions: [
        { id: '1', type: 'mc', options: ['a', 'b', 'c'], answer: 2 },
        { id: '2', type: 'tf', answer: true },
        { id: '3', type: 'essay' }
      ]
    };
    const score = computeScore(pkg, { 1: '2', 2: 'false' });
    eq(score.correct, 1);
    eq(score.total, 2);
    eq(score.pct, 50);
    eq(score.tier, 'retry');
  });
  check('validasi menolak jenis soal asing', () => {
    const result = validateAndNormalize({
      packages: [{ title: 'Uji', questions: [{ type: 'asing', text: 'Halo' }] }]
    });
    eq(result.ok, false);
  });
  check('validasi menerima data contoh', () => {
    const result = validateAndNormalize(seedData());
    eq(result.ok, true);
  });
  check('validasi mengganti id ganda', () => {
    const result = validateAndNormalize({
      packages: [
        { id: 'sama', title: 'Satu', questions: [{ id: 'q', type: 'essay', text: 'A' }, { id: 'q', type: 'essay', text: 'B' }] },
        { id: 'sama', title: 'Dua', questions: [] }
      ]
    });
    eq(result.ok, true);
    if (result.data.packages[0].id === result.data.packages[1].id) throw new Error('id paket masih ganda');
    if (result.data.packages[0].questions[0].id === result.data.packages[0].questions[1].id) throw new Error('id soal masih ganda');
  });
  check('validasi menerima gambar soal', () => {
    const result = validateAndNormalize({
      packages: [{
        title: 'Uji',
        questions: [{
          type: 'essay',
          text: 'Lihat gambar.',
          image: { src: 'data:image/png;base64,AAAA', alt: 'Contoh gambar', width: 10, height: 10 }
        }]
      }]
    });
    eq(result.ok, true);
    eq(result.data.packages[0].questions[0].image.alt, 'Contoh gambar');
  });
  check('validasi menolak gambar tanpa deskripsi', () => {
    const result = validateAndNormalize({
      packages: [{
        title: 'Uji',
        questions: [{
          type: 'essay',
          text: 'Lihat gambar.',
          image: { src: 'data:image/png;base64,AAAA', width: 10, height: 10 }
        }]
      }]
    });
    eq(result.ok, false);
  });
  check('validasi menolak sumber gambar asing', () => {
    const result = validateAndNormalize({
      packages: [{
        title: 'Uji',
        questions: [{
          type: 'essay',
          text: 'Lihat gambar.',
          image: { src: 'https://contoh.test/gambar.png', alt: 'Contoh', width: 10, height: 10 }
        }]
      }]
    });
    eq(result.ok, false);
  });
  check('format jawaban pilihan ganda', () => {
    eq(formatAnswer({ type: 'mc', options: ['a', 'b', 'c'] }, '2'), 'c');
  });
  check('kunci isian menampilkan alternatif', () => {
    eq(formatKey({ type: 'short', answer: '7|tujuh' }), '7 atau tujuh');
  });
  check('level mengikuti ambang XP', () => {
    eq(levelFor(0).name, 'Space Cadet');
    eq(levelFor(150).name, 'Junior Explorer');
    eq(levelFor(1000).number, 5);
    eq(levelFor(1000).name, 'Cosmic Master');
  });
  check('XP pertama menghitung jawaban, misi, dan lencana', () => {
    const profile = emptyProfile('Uji');
    const pkg = { id: 'p1', title: 'Uji', questions: [] };
    const reward = applyAttempt(profile, pkg, { correct: 2, total: 2, pct: 100 }, '2026-12-06', '2026-12-05');
    eq(reward.answerXp, 20);
    eq(reward.completeXp, 50);
    eq(reward.perfectXp, 30);
    eq(reward.achievementXp, 50);
    eq(reward.gained, 150);
    eq(profile.xp, 150);
    eq(reward.levelAfter.number, 2);
  });
  check('XP tidak diberikan ulang untuk skor yang sama', () => {
    const profile = emptyProfile('Uji');
    const pkg = { id: 'p1', title: 'Uji', questions: [] };
    const score = { correct: 2, total: 2, pct: 100 };
    applyAttempt(profile, pkg, score, '2026-12-06', '2026-12-05');
    const reward = applyAttempt(profile, pkg, score, '2026-12-06', '2026-12-05');
    eq(reward.gained, 0);
    eq(profile.xp, 150);
  });
  check('streak bertambah pada hari berikutnya', () => {
    const profile = emptyProfile('Uji');
    const pkg = { id: 'p1', title: 'Uji', questions: [] };
    applyAttempt(profile, pkg, { correct: 1, total: 2, pct: 50 }, '2026-12-05', '2026-12-04');
    applyAttempt(profile, pkg, { correct: 2, total: 2, pct: 100 }, '2026-12-06', '2026-12-05');
    eq(profile.streak, 2);
  });

  return results;
}

function showSelfTest(results) {
  const failed = results.filter((result) => !result.pass);
  const box = document.createElement('section');
  box.className = 'selftest' + (failed.length ? ' selftest--fail' : '');
  box.setAttribute('role', 'status');
  const items = results.map((result) => (
    '<li>' + (result.pass ? 'Lulus: ' : 'Gagal: ') + esc(result.name) +
    (result.pass ? '' : ' (' + esc(result.detail || '') + ')') + '</li>'
  )).join('');
  box.innerHTML = '<p>Self-test: ' + (results.length - failed.length) + ' lulus, ' + failed.length + ' gagal</p><ul>' + items + '</ul>';
  document.body.prepend(box);
}

function init() {
  data = loadData();
  progress = loadProgress();
  if (!storageAvailable) {
    showStorageBanner('Penyimpanan browser tidak tersedia. Perubahan hanya bertahan selama halaman ini terbuka.');
  }
  wireEvents();
  showView('landing', false);
}

init();

if (new URLSearchParams(location.search).has('selftest')) {
  showSelfTest(runSelfTest());
}
