// Coriandoli e frasi di incoraggiamento (neutre: vanno bene per bambini e bambine).

export const PRAISE = ['Evviva!', 'Esatto!', 'Perfetto!', 'Ottimo lavoro!', 'Che forza!', 'Giusto!', 'Fantastico!'];

export const pick = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];

const COLORS = ['#E04B4B', '#2E6BE6', '#FFB648', '#5CC97B', '#B57CF2'];

export function confetti(n = 70) {
  const layer = document.createElement('div');
  layer.className = 'confetti';
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + '%';
    p.style.background = pick(COLORS);
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
    p.style.setProperty('--x', Math.random() * 240 - 120 + 'px');
    p.style.setProperty('--r', Math.random() * 1080 - 540 + 'deg');
    layer.append(p);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3800);
}
