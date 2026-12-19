/* Ukážkové údaje pre náhľad aplikácie. Vytvoria sa podľa dnešného dátumu
 * a použijú sa len vtedy, keď v prehliadači ešte nie sú žiadne údaje. */
(function () {
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  let seed = 7;
  const rnd = n => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };

  const emps = [
    { id: 'e1', name: 'Ján Novák', hoursPerDay: 8, vacationDays: 25 },
    { id: 'e2', name: 'Mária Kováčová', hoursPerDay: 8, vacationDays: 25 },
    { id: 'e3', name: 'Peter Horváth', hoursPerDay: 6, vacationDays: 25 },
    { id: 'e4', name: 'Lucia Szabóová', hoursPerDay: 8, vacationDays: 30 },
    { id: 'e5', name: 'Martin Baláž', hoursPerDay: 8, vacationDays: 25 },
  ];
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekday = d => d.getDay() > 0 && d.getDay() < 6;
  const fixedHol = ['01-01', '01-06', '05-01', '05-08', '07-05', '08-29', '09-15', '11-01', '12-24', '12-25', '12-26'];
  const isHol = d => fixedHol.includes(`${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);

  // Pracovné dni od začiatku minulého mesiaca do včera
  const days = [];
  for (let d = new Date(today.getFullYear(), today.getMonth() - 1, 1); d < today; d.setDate(d.getDate() + 1)) {
    if (weekday(d) && !isHol(d)) days.push(new Date(d));
  }
  const recent = days.slice(-12);
  const absences = {};
  const setAbs = (e, d, t) => { absences[`${e}|${key(d)}`] = t; };
  // Mária: 3 dni dovolenky, Martin: 2 dni PN, Lucia: pol dňa dovolenky
  recent.slice(2, 5).forEach(d => setAbs('e2', d, 'dov'));
  recent.slice(6, 8).forEach(d => setAbs('e5', d, 'pn'));
  if (recent[9]) setAbs('e4', recent[9], 'dov2');
  // Ján: naplánovaná dovolenka o pár dní
  for (let i = 1, n = 0; n < 3 && i < 20; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    if (weekday(d) && !isHol(d)) { setAbs('e1', d, 'dov'); n++; }
  }

  const records = [];
  let id = 1;
  const at = (d, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime();
  for (const e of emps) {
    for (const d of days) {
      const t = absences[`${e.id}|${key(d)}`];
      if (t === 'dov' || t === 'pn') continue;
      const len = t === 'dov2' ? 4 : e.hoursPerDay;
      const sh = 6 + rnd(2), sm = rnd(50);
      const inMs = at(d, sh, sm);
      let outMs = inMs + (len * 60 + 25 + rnd(40) - 15) * 60000;
      const rec = { id: 'd' + id++, empId: e.id, in: inMs, out: outMs };
      if (e.id === 'e3' && d === recent[recent.length - 3]) rec.out = null;           // zabudnutý odchod
      if (e.id === 'e1' && d === recent[recent.length - 5]) { rec.edited = true; rec.editedAt = outMs; }
      records.push(rec);
    }
  }
  // Dnes ráno (ak je pracovný deň): Ján a Mária sú v práci
  if (weekday(today) && !isHol(today) && now.getHours() >= 8) {
    records.push({ id: 'd' + id++, empId: 'e1', in: at(today, 6, 52), out: null });
    records.push({ id: 'd' + id++, empId: 'e2', in: at(today, 7, 4), out: null });
  }

  window.DOCHADZKA_SEED = {
    version: 1,
    employees: emps,
    records,
    absences,
    settings: { pin: '', holidays: fixedHol.map(s => s.slice(3) + '.' + s.slice(0, 2)) },
  };
})();

// Náhľad má vlastné úložisko, aby sa nepomiešal so skutočnými údajmi.
window.DOCHADZKA_STORE_KEY = 'dochadzka.demo';
document.addEventListener('DOMContentLoaded', () => {
  const b = document.querySelector('.brand');
  if (b) b.textContent = 'Dochádzka · ukážka';
});
