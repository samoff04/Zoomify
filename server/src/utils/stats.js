const idOf = (v) => (v ? String(v._id || v) : '');
const DAY = 86400000;

const startOfDay = (d) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.getTime();
};

export const participantFor = (meeting, userId) =>
  (meeting.participants || []).find((p) => idOf(p.user) === userId);

export const minutesFor = (meeting, userId) => {
  const p = participantFor(meeting, userId);
  if (p && p.seconds > 0) return p.seconds / 60;
  if (p && meeting.status === 'ended') return meeting.duration || 0;
  return 0;
};

export const computeStats = (meetings, user, now = Date.now()) => {
  const userId = idOf(user._id || user.id);
  const mine = meetings.filter((m) => participantFor(m, userId));

  const people = new Map();
  let liveNow = 0;
  let minutes = 0;
  let spokenSec = 0;
  let spokenTotal = 0;
  let spokenMeetings = 0;
  const week = [];
  const today = startOfDay(now);
  for (let i = 6; i >= 0; i -= 1) week.push({ date: today - i * DAY, minutes: 0, meetings: 0 });

  mine.forEach((m) => {
    if (m.status === 'active') liveNow += 1;
    const mins = minutesFor(m, userId);
    minutes += mins;

    const when = m.startedAt || m.createdAt;
    if (when) {
      const slot = week.find((d) => startOfDay(when) === d.date);
      if (slot) {
        slot.minutes += mins;
        slot.meetings += 1;
      }
    }

    (m.participants || []).forEach((p) => {
      const uid = idOf(p.user);
      if (uid === userId) return;
      const key = uid || `guest:${p.name}`;
      const cur = people.get(key) || { name: p.name || 'Guest', avatar: '', userId: uid || null, meetings: 0 };
      cur.meetings += 1;
      if (p.user?.avatar) cur.avatar = p.user.avatar;
      if (p.user?.name) cur.name = p.user.name;
      people.set(key, cur);
    });

    const air = m.airtime || [];
    const total = air.reduce((a, x) => a + (x.seconds || 0), 0);
    if (total > 0) {
      const own = air.find((x) => x.name === user.name);
      spokenSec += own ? own.seconds : 0;
      spokenTotal += total;
      spokenMeetings += 1;
    }
  });

  const top = Array.from(people.values()).sort((a, b) => b.meetings - a.meetings).slice(0, 5);
  const ended = mine.filter((m) => m.status === 'ended');

  return {
    totalMeetings: mine.length,
    totalMinutes: Math.round(minutes),
    peopleMet: people.size,
    liveNow,
    avgMinutes: ended.length ? Math.round(minutes / ended.length) : 0,
    talkShare: spokenTotal > 0 ? Math.round((spokenSec / spokenTotal) * 100) : null,
    talkShareMeetings: spokenMeetings,
    week: week.map((d) => ({ date: new Date(d.date).toISOString(), minutes: Math.round(d.minutes), meetings: d.meetings })),
    topPeople: top,
  };
};
