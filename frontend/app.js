const API_BASE = '/api';

const state = {
  user: null,
  token: localStorage.getItem('rt_token'),
  theme: localStorage.getItem('rt_theme') || 'dark',
  sound: localStorage.getItem('rt_sound') === 'true',
  showCursor: localStorage.getItem('rt_cursor') !== 'false',
  blindMode: localStorage.getItem('rt_blind') === 'true',
  fontSize: localStorage.getItem('rt_fontsize') || 'medium',

  mode: 'words',
  timeMode: 30,
  isRunning: false,
  isFinished: false,
  timer: 30,
  wpm: 0,
  accuracy: 100,
  rawWpm: 0,
  correctChars: 0,
  incorrectChars: 0,
  totalTyped: 0,
  consistency: 100,
  currentIndex: 0,
  words: [],
  typedHistory: [],
  wpmHistory: [],
  startTime: null,
  timerInterval: null,

  resultsChart: null,
  wpmChart: null,
  accuracyChart: null,
  distributionChart: null,
  activityChart: null,
};

function $(sel) { return document.querySelector(sel); }
function $$(sel) { return document.querySelectorAll(sel); }

function api(endpoint, options = {}) {
  const config = {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  };
  if (state.token) {
    config.headers['Authorization'] = `Bearer ${state.token}`;
  }
  return fetch(`${API_BASE}${endpoint}`, config)
    .then(async (res) => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Request failed');
      return data;
    });
}

function showToast(message, type = 'info') {
  const container = $('#toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

function debounce(fn, ms) {
  let timer;
  return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
}

const WORDS_LIST = [
  'the','be','to','of','and','a','in','that','have','it',
  'for','not','on','with','he','as','you','do','at','this',
  'but','his','by','from','they','we','say','her','she','or',
  'an','will','my','one','all','would','there','their','what',
  'so','up','out','if','about','who','get','which','go','me',
  'when','make','can','like','time','no','just','him','know',
  'take','people','into','year','your','good','some','could',
  'them','see','other','than','then','now','look','only','come',
  'its','over','think','also','back','after','use','two','how',
  'our','work','first','well','way','even','new','want','because',
  'any','these','give','day','most','us','great','between','need',
  'large','often','hand','high','place','small','under','long',
  'right','still','house','world','last','school','never','city',
  'tree','cross','farm','hard','start','might','story','saw',
  'far','sea','draw','left','late','run','while','press','close',
  'night','real','life','few','north','open','seem','together',
  'next','white','children','begin','got','walk','example','ease',
  'paper','group','always','music','those','both','mark','book',
  'letter','until','mile','river','car','feet','care','second',
  'enough','plain','girl','usual','young','ready','above','ever',
  'red','list','though','feel','talk','bird','soon','body',
  'dog','family','direct','pose','leave','song','measure','door',
  'product','black','short','number','class','wind','question',
  'happen','complete','ship','area','half','rock','order','fire',
  'south','problem','piece','told','knew','pass','since','top',
  'whole','king','space','heard','best','hour','better','true',
  'during','hundred','am','remember','step','early','hold','west',
  'ground','interest','reach','fast','verb','sing','listen','six',
  'table','travel','less','morning','ten','simple','several',
  'vowel','toward','war','lay','against','pattern','slow',
  'center','love','person','money','serve','appear','road','map',
  'rain','rule','govern','pull','cold','notice','voice','unit',
  'power','town','fine','certain','fly','fall','lead','cry',
  'dark','machine','note','wait','plan','figure','star','box',
  'noun','field','rest','correct','able','pound','done','beauty',
  'drive','stood','contain','front','teach','week','final','gave',
  'green','oh','quick','develop','ocean','warm','free','minute',
  'strong','special','mind','behind','clear','tail','produce',
  'fact','street','inch','multiply','nothing','course','stay',
  'wheel','full','force','blue','object','decide','surface','deep',
  'moon','island','foot','system','busy','test','record','boat',
  'common','gold','possible','plane','stead','dry','wonder',
  'laugh','thousand','ago','ran','check','game','shape','equate',
  'hot','miss','brought','heat','snow','tire','bring','yes',
  'distant','fill','east','paint','language','among','grand',
  'ball','yet','wave','drop','heart','am','present','heavy',
  'dance','engine','position','arm','wide','sail','material',
  'size','vary','settle','speak','weight','general','ice','matter',
  'circle','pair','include','divide','syllable','felt','perhaps',
  'pick','sudden','count','square','reason','length','represent',
  'art','subject','region','energy','hunt','probable','bed',
  'brother','egg','ride','cell','believe','fraction','forest',
  'sit','race','window','store','summer','train','sleep','prove',
  'lone','leg','exercise','wall','catch','mount','wish','sky',
  'board','joy','winter','sat','written','wild','instrument',
  'kept','glass','grass','cow','job','edge','sign','visit',
  'past','soft','fun','bright','gas','weather','month','million',
  'bear','finish','happy','hope','flower','clothe','strange',
  'gone','jump','baby','eight','village','meet','root','buy',
  'raise','solve','metal','whether','push','seven','paragraph',
  'third','shall','held','hair','describe','cook','floor','either',
  'result','burn','hill','safe','cat','century','consider','type',
  'law','bit','coast','copy','phrase','silent','tall','sand',
  'soil','roll','temperature','finger','industry','value','fight',
  'lie','beat','excite','natural','view','sense','ear','else',
  'quite','broke','case','middle','kill','son','lake','moment',
  'scale','loud','spring','observe','child','straight','consonant',
  'nation','dictionary','milk','speed','method','organ','pay',
  'age','section','dress','cloud','surprise','quiet','stone',
  'tiny','climb','cool','design','poor','lot','experiment','bottom',
  'key','iron','single','stick','flat','twenty','skin','smile',
  'crease','hole','trade','melody','trip','office','receive',
  'row','mouth','exact','symbol','die','least','trouble','shout',
  'except','wrote','seed','tone','join','suggest','clean','break',
  'lady','yard','rise','bad','blow','oil','blood','touch','grew',
  'cent','mix','team','wire','cost','lost','brown','wear','garden',
  'equal','sent','choose','fell','fit','flow','fair','bank',
  'collect','save','control','decimal','gentle','woman','captain',
  'practice','separate','difficult','doctor','please','protect',
  'noon','whose','locate','ring','character','insect','caught',
  'period','indicate','radio','spoke','atom','human','history',
  'effect','electric','expect','crop','modern','element','hit',
  'student','corner','party','supply','bone','rail','imagine',
  'provide','agree','thus','capital','chair','danger',
  'fruit','rich','thick','soldier','process','operate','guess',
  'necessary','sharp','wing','create','neighbor','wash','bat',
  'rather','crowd','corn','compare','poem','string','bell',
  'depend','meat','rub','tube','famous','dollar','stream','fear',
  'sight','thin','triangle','planet','hurry','chief','colony',
  'clock','mine','tie','enter','major','fresh','search','send',
  'yellow','gun','allow','print','dead','spot','desert','suit',
  'current','lift','rose','continue','block','chart','hat','sell',
  'success','company','subtract','event','particular','deal',
  'swim','term','opposite','wife','shoe','shoulder','spread',
  'arrange','camp','invent','cotton','born','determine','quart',
  'nine','truck','noise','level','chance','gather','shop',
  'stretch','throw','shine','property','column','molecule','select',
  'wrong','gray','repeat','require','broad','prepare','salt',
  'nose','plural','anger','claim','continent','oxygen','sugar',
  'death','pretty','skill','women','season','solution','magnet',
  'silver','thank','branch','match','suffix','especially','fig',
  'afraid','huge','sister','steel','discuss','forward','similar',
  'guide','experience','score','apple','bought','led','pitch',
  'coat','mass','card','band','rope','slip','win','dream',
  'evening','condition','feed','tool','total','basic','smell',
  'valley','nor','double','seat','arrive','master','track',
  'parent','shore','division','sheet','substance','favor','connect',
  'post','spend','chord','fat','glad','original','share','station',
  'dad','bread','charge','proper','bar','offer','segment','slave',
  'duck','instant','market','degree','populate','chick','dear',
  'enemy','reply','drink','occur','support','speech','nature',
  'range','steam','motion','path','liquid','log','meant','quotient',
  'teeth','shell','neck'
];

const QUOTES_LIST = [
  { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
  { text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
  { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
  { text: 'The future belongs to those who believe in the beauty of their dreams.', author: 'Eleanor Roosevelt' },
  { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
  { text: 'Believe you can and you are halfway there.', author: 'Theodore Roosevelt' },
  { text: 'The only impossible journey is the one you never begin.', author: 'Tony Robbins' },
  { text: 'Everything you have ever wanted is on the other side of fear.', author: 'George Addair' },
  { text: 'The mind is everything. What you think you become.', author: 'Buddha' },
  { text: 'Your time is limited, so do not waste it living someone elses life.', author: 'Steve Jobs' },
  { text: 'The best time to plant a tree was twenty years ago. The second best time is now.', author: 'Chinese Proverb' },
  { text: 'An unexamined life is not worth living.', author: 'Socrates' },
  { text: 'Eighty percent of success is showing up.', author: 'Woody Allen' },
  { text: 'The only thing we have to fear is fear itself.', author: 'Franklin D. Roosevelt' },
  { text: 'The purpose of our lives is to be happy.', author: 'Dalai Lama' },
  { text: 'Life is what happens when you are busy making other plans.', author: 'John Lennon' },
  { text: 'Get busy living or get busy dying.', author: 'Stephen King' },
  { text: 'Whether you think you can or you think you cannot, you are right.', author: 'Henry Ford' },
  { text: 'The best revenge is massive success.', author: 'Frank Sinatra' },
  { text: 'A person who never made a mistake never tried anything new.', author: 'Albert Einstein' },
  { text: 'The secret of getting ahead is getting started.', author: 'Mark Twain' },
  { text: 'Imagination is more important than knowledge.', author: 'Albert Einstein' },
  { text: 'Do not watch the clock. Do what it does. Keep going.', author: 'Sam Levenson' },
  { text: 'The way to get started is to quit talking and begin doing.', author: 'Walt Disney' },
  { text: 'Life is either a daring adventure or nothing at all.', author: 'Helen Keller' },
  { text: 'The greatest glory in living lies not in never falling, but in rising every time we fall.', author: 'Nelson Mandela' },
  { text: 'In the end, it is not the years in your life that count. It is the life in your years.', author: 'Abraham Lincoln' },
  { text: 'Never let the fear of striking out keep you from playing the game.', author: 'Babe Ruth' },
  { text: 'The journey of a thousand miles begins with one step.', author: 'Lao Tzu' },
  { text: 'That which does not kill us makes us stronger.', author: 'Friedrich Nietzsche' },
  { text: 'Life is really simple, but we insist on making it complicated.', author: 'Confucius' },
  { text: 'The only person you are destined to become is the person you decide to be.', author: 'Ralph Waldo Emerson' },
  { text: 'Go confidently in the direction of your dreams. Live the life you have imagined.', author: 'Henry David Thoreau' },
  { text: 'You must be the change you wish to see in the world.', author: 'Mahatma Gandhi' },
  { text: 'It is never too late to be what you might have been.', author: 'George Eliot' },
  { text: 'What lies behind us and what lies before us are tiny matters compared to what lies within us.', author: 'Ralph Waldo Emerson' },
  { text: 'Creativity is intelligence having fun.', author: 'Albert Einstein' },
  { text: 'The only limit to our realization of tomorrow will be our doubts of today.', author: 'Franklin D. Roosevelt' },
  { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
  { text: 'Happiness is not something ready made. It comes from your own actions.', author: 'Dalai Lama' },
  { text: 'The best way to predict the future is to create it.', author: 'Peter Drucker' },
  { text: 'Live as if you were to die tomorrow. Learn as if you were to live forever.', author: 'Mahatma Gandhi' },
  { text: 'You cannot cross the sea merely by standing and staring at the water.', author: 'Rabindranath Tagore' },
  { text: 'The only thing standing between you and your goal is the story you keep telling yourself.', author: 'Jordan Belfort' },
  { text: 'Try not to become a man of success, but rather try to become a man of value.', author: 'Albert Einstein' },
  { text: 'It is not the strongest of the species that survive, nor the most intelligent, but the one most responsive to change.', author: 'Charles Darwin' },
  { text: 'A Room without books is like a body without a soul.', author: 'Marcus Tullius Cicero' },
  { text: 'Be yourself. Everyone else is already taken.', author: 'Oscar Wilde' },
  { text: 'Two roads diverged in a wood, and I took the one less traveled by, and that has made all the difference.', author: 'Robert Frost' },
  { text: 'You only live once, but if you do it right, once is enough.', author: 'Mae West' },
  { text: 'Be the change that you wish to see in the world.', author: 'Mahatma Gandhi' },
  { text: 'If you tell the truth, you do not have to remember anything.', author: 'Mark Twain' },
  { text: 'To be yourself in a world that is constantly trying to make you something else is the greatest accomplishment.', author: 'Ralph Waldo Emerson' },
  { text: 'Imperfection is beauty, madness is genius and it is better to be absolutely ridiculous than absolutely boring.', author: 'Marilyn Monroe' }
];

const SOUNDS = (() => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return {
      key: () => {
        try {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.frequency.value = 800;
          osc.type = 'sine';
          gain.gain.setValueAtTime(0.03, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.05);
        } catch (e) {}
      },
      error: () => {
        try {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.frequency.value = 200;
          osc.type = 'sawtooth';
          gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
          osc.start();
          osc.stop(audioCtx.currentTime + 0.1);
        } catch (e) {}
      },
      complete: () => {
        try {
          [523, 659, 784].forEach((freq, i) => {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.frequency.value = freq;
            osc.type = 'sine';
            const t = audioCtx.currentTime + i * 0.1;
            gain.gain.setValueAtTime(0.04, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
            osc.start(t);
            osc.stop(t + 0.15);
          });
        } catch (e) {}
      }
    };
  } catch (e) {
    return { key: () => {}, error: () => {}, complete: () => {} };
  }
})();

function playSound(type) {
  if (!state.sound) return;
  if (SOUNDS[type]) SOUNDS[type]();
}

let particlesInitialized = false;
function initParticles() {
  const canvas = $('#particles-canvas');
  if (!canvas || particlesInitialized) return;
  particlesInitialized = true;
  const ctx = canvas.getContext('2d');
  let particles = [];
  let w, h;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  for (let i = 0; i < 60; i++) {
    particles.push({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.5 + 0.1,
    });
  }

  function animate() {
    ctx.clearRect(0, 0, w, h);
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = w;
      if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h;
      if (p.y > h) p.y = 0;

      const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
      ctx.fillStyle = isDark ? `rgba(0, 240, 255, ${p.opacity})` : `rgba(100, 100, 180, ${p.opacity * 0.5})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });

    particles.forEach((a, i) => {
      for (let j = i + 1; j < particles.length; j++) {
        const b = particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 120) {
          const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
          ctx.strokeStyle = isDark
            ? `rgba(139, 92, 246, ${0.08 * (1 - dist / 120)})`
            : `rgba(100, 100, 180, ${0.04 * (1 - dist / 120)})`;
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    });
    requestAnimationFrame(animate);
  }
  animate();
}

let cursorGlowInitialized = false;
function initCursorGlow() {
  if (cursorGlowInitialized) return;
  cursorGlowInitialized = true;
  const glow = $('.cursor-glow');
  let timeout;
  document.addEventListener('mousemove', (e) => {
    glow.style.transform = `translate(${e.clientX - 150}px, ${e.clientY - 150}px)`;
    glow.style.opacity = '1';
    clearTimeout(timeout);
    timeout = setTimeout(() => { glow.style.opacity = '0.3'; }, 2000);
  });
}

function generateWords(count) {
  const words = [];
  for (let i = 0; i < count; i++) {
    words.push(WORDS_LIST[Math.floor(Math.random() * WORDS_LIST.length)]);
  }
  return words.join(' ');
}

function getRandomQuote() {
  return QUOTES_LIST[Math.floor(Math.random() * QUOTES_LIST.length)];
}

function renderText(text) {
  const container = $('#typingText');
  container.innerHTML = text.split('').map((char, i) => {
    return `<span class="char${i === 0 ? ' current' : ''}" data-index="${i}">${char === ' ' ? '&nbsp;' : escapeHtml(char)}</span>`;
  }).join('');
  state.currentIndex = 0;
  updateCursor();
}

function escapeHtml(char) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return map[char] || char;
}

function updateCursor() {
  const cursor = $('#typingCursor');
  const currentChar = $(`.char[data-index="${state.currentIndex}"]`);
  if (currentChar) {
    const area = $('#typingArea');
    const areaRect = area.getBoundingClientRect();
    const charRect = currentChar.getBoundingClientRect();
    cursor.style.left = `${charRect.left - areaRect.left + area.scrollLeft}px`;
    cursor.style.top = `${charRect.top - areaRect.top + area.scrollTop}px`;
    cursor.style.display = state.showCursor ? 'block' : 'none';

    if (charRect.bottom > areaRect.bottom - 10) {
      area.scrollTop += charRect.height + 4;
    }
  }
  applyBlindMode();
}

function applyBlindMode() {
  if (!state.blindMode) {
    $$('.char').forEach(el => el.style.opacity = '1');
    return;
  }
  $$('.char').forEach((el, i) => {
    const idx = parseInt(el.dataset.index);
    if (idx > state.currentIndex + 5) {
      el.style.opacity = '0';
    } else {
      el.style.opacity = '1';
    }
  });
}

function updateStats() {
  $('#wpmDisplay').textContent = state.wpm;
  $('#accuracyDisplay').textContent = `${state.accuracy}%`;
  $('#timerDisplay').textContent = state.timer;
  $('#charsDisplay').textContent = state.totalTyped;

  const progress = state.words.length > 0
    ? Math.min((state.currentIndex / state.words.length) * 100, 100)
    : 0;
  $('#progressFill').style.width = `${progress}%`;
}

function updateResults() {
  const totalSec = state.timeMode - state.timer;
  const minutes = totalSec / 60;
  state.wpm = minutes > 0 ? Math.round((state.correctChars / 5) / minutes) : 0;
  state.rawWpm = minutes > 0 ? Math.round(((state.correctChars + state.incorrectChars) / 5) / minutes) : 0;
  state.accuracy = state.totalTyped > 0
    ? Math.round((state.correctChars / state.totalTyped) * 100)
    : 100;

  if (state.wpmHistory.length > 0) {
    const mean = state.wpmHistory.reduce((a, b) => a + b, 0) / state.wpmHistory.length;
    const variance = state.wpmHistory.reduce((a, b) => a + (b - mean) ** 2, 0) / state.wpmHistory.length;
    state.consistency = Math.max(0, Math.round(100 - Math.sqrt(variance)));
  }

  updateStats();
}

function getGrade(wpm) {
  if (wpm >= 120) return 'S';
  if (wpm >= 100) return 'A+';
  if (wpm >= 80) return 'A';
  if (wpm >= 60) return 'B+';
  if (wpm >= 50) return 'B';
  if (wpm >= 40) return 'C+';
  if (wpm >= 30) return 'C';
  if (wpm >= 20) return 'D';
  return 'F';
}

function showResults() {
  state.isFinished = true;
  updateResults();
  playSound('complete');

  const grade = getGrade(state.wpm);
  $('#resultGrade').textContent = grade;
  $('#resultWpm').textContent = state.wpm;
  $('#resultAccuracy').textContent = `${state.accuracy}%`;
  $('#resultRaw').textContent = state.rawWpm;
  $('#resultConsistency').textContent = `${state.consistency}%`;
  $('#resultChars').textContent = state.totalTyped;
  $('#resultTime').textContent = `${state.timeMode}s`;

  const overlay = $('#resultsOverlay');
  overlay.classList.add('show');

  drawResultsChart();

  if (state.user) {
    $('#resultSaveBtn').style.display = 'block';
  } else {
    $('#resultSaveBtn').style.display = 'none';
  }

  saveResult();
}

function drawResultsChart() {
  const canvas = $('#resultsChart');
  const parent = canvas.parentElement;
  canvas.width = parent.clientWidth;
  canvas.height = parent.clientHeight || 100;

  if (state.resultsChart) { state.resultsChart.destroy(); }

  const labels = state.wpmHistory.map((_, i) => `${i}s`);
  const data = state.wpmHistory.length > 0 ? state.wpmHistory : [0];

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

  state.resultsChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'WPM',
        data,
        borderColor: '#00f0ff',
        backgroundColor: 'rgba(0, 240, 255, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 0,
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 500 },
      plugins: { legend: { display: false } },
      scales: {
        x: {
          display: false,
          grid: { display: false },
        },
        y: {
          display: false,
          grid: { display: false },
          beginAtZero: true,
        }
      }
    }
  });
}

function startTest() {
  state.isRunning = true;
  state.isFinished = false;
  state.startTime = new Date();
  state.timer = state.timeMode;

  state.timerInterval = setInterval(() => {
    state.timer--;
    updateStats();

    if (state.wpmHistory.length > 0) {
      state.wpmHistory[state.wpmHistory.length - 1] = state.wpm;
    }

    const elapsed = (state.timeMode - state.timer);
    if (elapsed > 0 && state.totalTyped > 0) {
      state.wpmHistory.push(state.wpm);
    }

    if (state.timer <= 0) {
      clearInterval(state.timerInterval);
      showResults();
    }
  }, 1000);
}

function resetTest() {
  clearInterval(state.timerInterval);
  state.isRunning = false;
  state.isFinished = false;
  state.timer = state.timeMode;
  state.wpm = 0;
  state.accuracy = 100;
  state.rawWpm = 0;
  state.correctChars = 0;
  state.incorrectChars = 0;
  state.totalTyped = 0;
  state.consistency = 100;
  state.currentIndex = 0;
  state.typedHistory = [];
  state.wpmHistory = [];
  state.startTime = null;

  $('#resultsOverlay').classList.remove('show');

  loadTestContent();
  updateStats();
}

function loadTestContent() {
  if (state.mode === 'words') {
    state.words = generateWords(50);
    renderText(state.words);
  } else if (state.mode === 'quotes') {
    const quote = getRandomQuote();
    state.words = quote.text;
    renderText(state.words);
  } else if (state.mode === 'custom') {
    const textarea = $('#customTextInput textarea');
    const text = textarea.value.trim() || 'Type your custom text here...';
    state.words = text;
    renderText(state.words);
  }
  updateStats();
}

function saveResult() {
  const payload = {
    wpm: state.wpm,
    accuracy: state.accuracy,
    rawWpm: state.rawWpm,
    correctChars: state.correctChars,
    incorrectChars: state.incorrectChars,
    totalChars: state.totalTyped,
    timeMode: state.timeMode,
    mode: state.mode,
    consistency: state.consistency,
  };

  api('/results/save', {
    method: 'POST',
    body: JSON.stringify(payload),
  }).then((data) => {
    if (data.xpGained) {
      $('#xpGained').textContent = data.xpGained;
    }
    if (data.newAchievements && data.newAchievements.length > 0) {
      const container = $('#resultsAchievements');
      container.innerHTML = '';
      data.newAchievements.forEach((ach) => {
        const div = document.createElement('div');
        div.className = 'results-achievement';
        div.innerHTML = `<span>${ach.icon}</span><span>${ach.name}</span>`;
        container.appendChild(div);
      });
    }
    if (state.user) {
      state.user.xp = (state.user.xp || 0) + (data.xpGained || 0);
      state.user.totalTests = (state.user.totalTests || 0) + 1;
    }
  }).catch((err) => {
    console.error('Save error:', err);
  });
}

function navigateTo(page) {
  $$('.page').forEach(p => p.classList.remove('active'));
  $$('.nav-btn').forEach(b => b.classList.remove('active'));

  const pageEl = $(`#page-${page}`);
  if (pageEl) pageEl.classList.add('active');

  const navBtn = $(`.nav-btn[data-page="${page}"]`);
  if (navBtn) navBtn.classList.add('active');

  if (page === 'stats' && state.user) loadStats();
  if (page === 'leaderboard') loadLeaderboard();
  if (page === 'profile' && state.user) loadProfile();
}

async function loadLeaderboard(period = 'all') {
  const container = $('#leaderboardList');
  container.innerHTML = '<div class="lb-loading">Loading leaderboard...</div>';

  try {
    const data = await api(`/leaderboard?period=${period}&limit=50`);
    const users = data.leaderboard || [];

    container.innerHTML = '';

    const podium = users.slice(0, 3);
    const list = users.slice(3);

    const podiumEls = $$('.podium-item');
    if (podiumEls.length === 3) {
      const medals = ['gold', 'silver', 'bronze'];
      podiumEls.forEach((el, i) => {
        const user = podium[i];
        if (user) {
          el.querySelector('.podium-avatar').textContent = user.username ? user.username[0].toUpperCase() : '?';
          el.querySelector('.podium-name').textContent = user.username || '—';
          el.querySelector('.podium-wpm').textContent = user.bestWpm || 0;
          el.className = `podium-item ${medals[i]}`;
        }
      });
    }

    list.forEach((user, i) => {
      const rank = i + 4;
      const div = document.createElement('div');
      div.className = 'lb-item';
      div.innerHTML = `
        <span class="lb-rank">${rank}</span>
        <div class="lb-avatar">${user.username ? user.username[0].toUpperCase() : '?'}</div>
        <div class="lb-info">
          <div class="lb-username">${user.username || 'Unknown'}</div>
          <div class="lb-meta">Level ${user.level || 1} &middot; ${user.totalTests || 0} tests</div>
        </div>
        <div class="lb-stats">
          <div class="lb-stat">
            <div class="lb-stat-value">${Math.round(user.bestWpm || 0)}</div>
            <div class="lb-stat-label">WPM</div>
          </div>
          <div class="lb-stat">
            <div class="lb-stat-value">${user.avgAccuracy || 0}%</div>
            <div class="lb-stat-label">Acc</div>
          </div>
        </div>
      `;
      container.appendChild(div);
    });

    if (users.length === 0) {
      container.innerHTML = '<div class="lb-loading">No results yet. Be the first!</div>';
    }
  } catch (err) {
    container.innerHTML = '<div class="lb-loading">Failed to load leaderboard. Make sure the server is running.</div>';
  }
}

async function loadProfile() {
  if (!state.user) return;
  try {
    const data = await api(`/auth/me`);
    const user = data.user;

    $('#profileUsername').textContent = user.username;
    $('#profileAvatar').textContent = user.username[0].toUpperCase();

    const newLevel = Math.floor(Math.sqrt((user.xp || 0) / 100)) + 1;
    state.user.level = newLevel;
    $('#profileLevel').textContent = newLevel;

    const xpForCurrent = ((newLevel - 1) ** 2) * 100;
    const xpForNext = (newLevel ** 2) * 100;
    const xpProgress = xpForNext > xpForCurrent
      ? Math.min(((user.xp - xpForCurrent) / (xpForNext - xpForCurrent)) * 100, 100)
      : 100;
    $('#xpFill').style.width = `${xpProgress}%`;

    const statsRes = await api(`/stats/${user._id}?period=all`);
    const stats = statsRes.stats;

    $('#profileTests').textContent = stats.totalTests || 0;
    $('#profileAvgWpm').textContent = Math.round(stats.avgWpm || 0);
    $('#profileBestWpm').textContent = Math.round(stats.maxWpm || 0);
    $('#profileAvgAcc').textContent = `${Math.round(stats.avgAccuracy || 0)}%`;

    if (user.achievements && user.achievements.length > 0) {
      const grid = $('#achievementsGrid');
      grid.innerHTML = '';
      user.achievements.forEach((ach) => {
        const div = document.createElement('div');
        div.className = 'achievement-badge';
        div.innerHTML = `<span class="achievement-icon">${ach.icon || '🏅'}</span><span>${ach.name}</span>`;
        grid.appendChild(div);
      });
    }
  } catch (err) {
    console.error('Profile load error:', err);
  }
}

async function loadStats(period = 'all') {
  if (!state.user) return;
  try {
    const data = await api(`/stats/${state.user.id || state.user._id}?period=${period}`);
    const stats = data.stats;
    const history = data.history || [];

    $('#statTotalTests').textContent = stats.totalTests || 0;
    $('#statAvgWpm').textContent = Math.round(stats.avgWpm || 0);
    $('#statMaxWpm').textContent = Math.round(stats.maxWpm || 0);
    $('#statAvgAcc').textContent = `${Math.round(stats.avgAccuracy || 0)}%`;
    $('#statTotalTime').textContent = Math.round((stats.totalTime || 0) / 60);
    $('#statTotalChars').textContent = stats.totalChars || 0;

    drawWpmChart(history);
    drawAccuracyChart(history);

    try {
      const distData = await api(`/stats/distribution/${state.user.id || state.user._id}`);
      drawDistributionChart(distData.wpmDistribution || []);
      drawActivityChart(distData.dailyActivity || []);
    } catch (e) {}
  } catch (err) {
    console.error('Stats load error:', err);
  }
}

function drawWpmChart(history) {
  const canvas = $('#wpmChart');
  if (!canvas) return;
  if (state.wpmChart) state.wpmChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const labels = history.map((h) => new Date(h.createdAt).toLocaleDateString()).reverse();
  const data = history.map((h) => h.wpm).reverse();

  state.wpmChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: labels.length > 0 ? labels : ['No data'],
      datasets: [{
        label: 'WPM',
        data: data.length > 0 ? data : [0],
        borderColor: '#00f0ff',
        backgroundColor: 'rgba(0, 240, 255, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#00f0ff',
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: isDark ? '#8888a0' : '#555570' } }
      },
      scales: {
        x: { ticks: { color: isDark ? '#555570' : '#9999aa', maxTicksLimit: 10 } },
        y: { ticks: { color: isDark ? '#555570' : '#9999aa' }, beginAtZero: true }
      }
    }
  });
}

function drawAccuracyChart(history) {
  const canvas = $('#accuracyChart');
  if (!canvas) return;
  if (state.accuracyChart) state.accuracyChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const labels = history.map((h) => new Date(h.createdAt).toLocaleDateString()).reverse();
  const data = history.map((h) => h.accuracy).reverse();

  state.accuracyChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: labels.length > 0 ? labels : ['No data'],
      datasets: [{
        label: 'Accuracy %',
        data: data.length > 0 ? data : [100],
        borderColor: '#00ff88',
        backgroundColor: 'rgba(0, 255, 136, 0.1)',
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#00ff88',
        borderWidth: 2,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: isDark ? '#8888a0' : '#555570' } }
      },
      scales: {
        x: { ticks: { color: isDark ? '#555570' : '#9999aa', maxTicksLimit: 10 } },
        y: { ticks: { color: isDark ? '#555570' : '#9999aa' }, min: 70, max: 100 }
      }
    }
  });
}

function drawDistributionChart(distribution) {
  const canvas = $('#distributionChart');
  if (!canvas) return;
  if (state.distributionChart) state.distributionChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const labels = ['0-20', '20-40', '40-60', '60-80', '80-100', '100-120', '120-140', '140-160', '160+'];
  const data = labels.map((_, i) => {
    const bucket = distribution.find((d) => d._id === i * 20 || ((i === 8) && d._id === '200+'));
    return bucket ? bucket.count : 0;
  });

  state.distributionChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Tests',
        data,
        backgroundColor: 'rgba(0, 240, 255, 0.5)',
        borderColor: '#00f0ff',
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: isDark ? '#8888a0' : '#555570' } }
      },
      scales: {
        x: { ticks: { color: isDark ? '#555570' : '#9999aa' } },
        y: { ticks: { color: isDark ? '#555570' : '#9999aa' }, beginAtZero: true }
      }
    }
  });
}

function drawActivityChart(activity) {
  const canvas = $('#activityChart');
  if (!canvas) return;
  if (state.activityChart) state.activityChart.destroy();

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const labels = activity.map((a) => a._id);
  const data = activity.map((a) => a.count || 0);

  state.activityChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: labels.length > 0 ? labels : ['No data'],
      datasets: [{
        label: 'Tests',
        data: data.length > 0 ? data : [0],
        backgroundColor: 'rgba(139, 92, 246, 0.5)',
        borderColor: '#8b5cf6',
        borderWidth: 1,
        borderRadius: 4,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { labels: { color: isDark ? '#8888a0' : '#555570' } }
      },
      scales: {
        x: { ticks: { color: isDark ? '#555570' : '#9999aa', maxTicksLimit: 15 } },
        y: { ticks: { color: isDark ? '#555570' : '#9999aa' }, beginAtZero: true }
      }
    }
  });
}

function applyFontSize() {
  const sizes = { small: '14px', medium: '18px', large: '22px' };
  $('#typingText').style.fontSize = sizes[state.fontSize] || sizes.medium;
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem('rt_theme', state.theme);
}

function updateAuthUI() {
  const isLoggedIn = !!state.user;
  $('.nav-actions').style.display = isLoggedIn ? 'none' : 'flex';
  $('.nav-actions-auth').style.display = isLoggedIn ? 'flex' : 'none';

  if (isLoggedIn && state.user) {
    $('#userName').textContent = state.user.username || 'User';
    $('#userAvatarSmall').textContent = state.user.username ? state.user.username[0].toUpperCase() : 'U';
    $('#levelBadge').textContent = state.user.level || 1;
    $('#accountStatus').textContent = `Logged in as ${state.user.username}`;
    $('#settingsLoginBtn').textContent = 'Profile';
  } else {
    $('#accountStatus').textContent = 'Not logged in';
    $('#settingsLoginBtn').textContent = 'Login';
  }
}

function init() {
  initParticles();
  initCursorGlow();
  applyTheme();
  applyFontSize();

  if (state.token) {
    api('/auth/me').then((data) => {
      state.user = data.user;
      updateAuthUI();
    }).catch(() => {
      state.token = null;
      localStorage.removeItem('rt_token');
      state.user = null;
      updateAuthUI();
    });
  }

  loadTestContent();
  updateStats();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!state.isFinished) resetTest();
      return;
    }

    if (state.isFinished) return;

    if (e.key === ' ' || (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey)) {
      if (!state.isRunning && !state.isFinished && state.timer === state.timeMode) {
        startTest();
      }

      e.preventDefault();

      const expected = state.words[state.currentIndex];
      const typed = e.key;

      if (state.mode === 'words') {
        if (typed === ' ') {
          handleWordComplete();
          return;
        }
      } else {
        if (typed === expected) {
          markChar(true);
        } else {
          markChar(false);
        }
        state.currentIndex++;
        if (state.currentIndex >= state.words.length) {
          showResults();
          return;
        }
        updateCursor();
        updateStats();
        return;
      }

      state.totalTyped++;
      if (typed === expected) {
        state.correctChars++;
        markChar(true);
        playSound('key');
      } else {
        state.incorrectChars++;
        markChar(false);
        playSound('error');
      }
      state.currentIndex++;
      updateCursor();
      updateStats();
    }
  });

  document.addEventListener('keyup', (e) => {
    if (e.key === 'Tab') e.preventDefault();
  });

  $$('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      $('#modeDisplay').textContent = state.mode;

      $('#customTextInput').style.display = state.mode === 'custom' ? 'flex' : 'none';
      $('#timeGroup').style.display = state.mode === 'quotes' ? 'none' : 'flex';

      if (!state.isRunning) resetTest();
    });
  });

  $$('.time-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.time-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.timeMode = parseInt(btn.dataset.time);
      $('#timeDisplay').textContent = `${state.timeMode}s`;
      if (!state.isRunning) resetTest();
    });
  });

  $('#restartBtn').addEventListener('click', resetTest);
  $('#resultRestartBtn').addEventListener('click', resetTest);

  $('#customTextInput .custom-btn').addEventListener('click', () => {
    if (!state.isRunning) resetTest();
  });

  $$('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.page));
  });

  $('.nav-brand').addEventListener('click', (e) => {
    e.preventDefault();
    navigateTo('home');
  });

  $('#themeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme();
  });

  $('#authBtn').addEventListener('click', () => {
    $('#authModal').classList.add('show');
    $('#loginForm').style.display = 'block';
    $('#registerForm').style.display = 'none';
  });

  $('#registerBtn').addEventListener('click', () => {
    $('#authModal').classList.add('show');
    $('#loginForm').style.display = 'none';
    $('#registerForm').style.display = 'block';
  });

  $('#authModalClose').addEventListener('click', () => {
    $('#authModal').classList.remove('show');
  });

  $('#authModal').addEventListener('click', (e) => {
    if (e.target === $('#authModal')) {
      $('#authModal').classList.remove('show');
    }
  });

  $('#switchToRegister').addEventListener('click', (e) => {
    e.preventDefault();
    $('#loginForm').style.display = 'none';
    $('#registerForm').style.display = 'block';
  });

  $('#switchToLogin').addEventListener('click', (e) => {
    e.preventDefault();
    $('#loginForm').style.display = 'block';
    $('#registerForm').style.display = 'none';
  });

  $('#loginSubmit').addEventListener('click', async () => {
    const email = $('#loginEmail').value.trim();
    const password = $('#loginPassword').value;
    const errorEl = $('#loginError');

    if (!email || !password) {
      errorEl.textContent = 'Please fill in all fields';
      return;
    }

    try {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('rt_token', data.token);

      $('#authModal').classList.remove('show');
      $('#loginEmail').value = '';
      $('#loginPassword').value = '';
      errorEl.textContent = '';
      updateAuthUI();
      showToast('Welcome back, ' + data.user.username + '!', 'success');
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  $('#regSubmit').addEventListener('click', async () => {
    const username = $('#regUsername').value.trim();
    const email = $('#regEmail').value.trim();
    const password = $('#regPassword').value;
    const errorEl = $('#regError');

    if (!username || !email || !password) {
      errorEl.textContent = 'Please fill in all fields';
      return;
    }

    if (password.length < 6) {
      errorEl.textContent = 'Password must be at least 6 characters';
      return;
    }

    try {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password }),
      });

      state.token = data.token;
      state.user = data.user;
      localStorage.setItem('rt_token', data.token);

      $('#authModal').classList.remove('show');
      $('#regUsername').value = '';
      $('#regEmail').value = '';
      $('#regPassword').value = '';
      errorEl.textContent = '';
      updateAuthUI();
      showToast('Account created! Welcome to RapidType!', 'success');
    } catch (err) {
      errorEl.textContent = err.message;
    }
  });

  $('#logoutBtn').addEventListener('click', () => {
    state.token = null;
    state.user = null;
    localStorage.removeItem('rt_token');
    updateAuthUI();
    showToast('Logged out successfully', 'info');
    navigateTo('home');
  });

  $('#settingsLoginBtn').addEventListener('click', () => {
    if (state.user) {
      navigateTo('profile');
    } else {
      $('#authModal').classList.add('show');
      $('#loginForm').style.display = 'block';
      $('#registerForm').style.display = 'none';
    }
  });

  $('#resultSaveBtn').addEventListener('click', () => {
    showToast('Result saved!', 'success');
  });

  $('#soundToggle').addEventListener('change', (e) => {
    state.sound = e.target.checked;
    localStorage.setItem('rt_sound', state.sound);
  });
  $('#soundToggle').checked = state.sound;

  $('#settingSound').addEventListener('change', (e) => {
    state.sound = e.target.checked;
    localStorage.setItem('rt_sound', state.sound);
    $('#soundToggle').checked = state.sound;
  });
  $('#settingSound').checked = state.sound;

  $('#settingCursor').addEventListener('change', (e) => {
    state.showCursor = e.target.checked;
    localStorage.setItem('rt_cursor', state.showCursor);
    if (!state.showCursor) {
      $('#typingCursor').style.display = 'none';
    } else {
      $('#typingCursor').style.display = 'block';
    }
  });
  $('#settingCursor').checked = state.showCursor;

  $('#settingBlind').addEventListener('change', (e) => {
    state.blindMode = e.target.checked;
    localStorage.setItem('rt_blind', state.blindMode);
    applyBlindMode();
  });
  $('#settingBlind').checked = state.blindMode;

  $('#settingFontSize').addEventListener('change', (e) => {
    state.fontSize = e.target.value;
    localStorage.setItem('rt_fontsize', state.fontSize);
    applyFontSize();
  });
  $('#settingFontSize').value = state.fontSize;

  $$('.lb-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.lb-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadLeaderboard(btn.dataset.period);
    });
  });

  $$('.period-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      $$('.period-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      loadStats(btn.dataset.period);
    });
  });

  setTimeout(() => {
    $('#loading-screen').classList.add('hidden');
  }, 800);

  window.addEventListener('resize', () => {
    if (!state.isFinished && state.isRunning) {
      updateCursor();
    }
  });
}

function markChar(correct) {
  const charEl = $(`.char[data-index="${state.currentIndex}"]`);
  if (!charEl) return;
  charEl.classList.add(correct ? 'correct' : 'incorrect');
  charEl.classList.remove('current');

  const nextChar = $(`.char[data-index="${state.currentIndex + 1}"]`);
  if (nextChar) nextChar.classList.add('current');
}

function handleWordComplete() {
  const wordChars = [];
  let start = state.currentIndex;

  while (start > 0 && state.words[start - 1] !== ' ') {
    start--;
  }

  for (let i = start; i <= state.currentIndex; i++) {
    const charEl = $(`.char[data-index="${i}"]`);
    if (charEl) wordChars.push(charEl);
  }

  const correct = wordChars.every(el => el.classList.contains('correct') || el.classList.contains('current'));

  if (correct) {
    playSound('key');
  } else {
    playSound('error');
  }

  const spaceEl = $(`.char[data-index="${state.currentIndex}"]`);
  if (spaceEl) {
    spaceEl.classList.add('correct');
    spaceEl.classList.remove('current');
  }

  state.currentIndex++;

  if (state.currentIndex >= state.words.length) {
    showResults();
    return;
  }

  const nextChar = $(`.char[data-index="${state.currentIndex}"]`);
  if (nextChar) nextChar.classList.add('current');

  updateCursor();
  updateStats();
}

document.addEventListener('DOMContentLoaded', init);
