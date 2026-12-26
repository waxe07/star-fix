export type Person = { name: string; avatar: string; color: string };
export type Message = { who: string; mine: boolean; time: string; minute: number; day: string; text?: string; photo?: string; album?: string[] };
/** One line: who (w - waxe, other letters - people), time, then text. @name - photo, @a+b+c - album, the words after it are the caption. */
export const talk = (days: [string, string][]): Message[] => days.flatMap(([day, lines]) => lines.trim().split('\n').map((line) => message(day, line)));
export function message(day: string, line: string): Message {
  const [, who, time, rest] = /^(\S) (\d\d:\d\d) (.+)$/.exec(line.trim())!, [h, m] = time.split(':').map(Number);
  const base = { who, mine: who === 'w', time, minute: h * 60 + m, day }, media = /^@([\w+]+) ?(.*)$/.exec(rest);
  if (!media) return { ...base, text: rest };
  const ids = media[1].split('+');
  return { ...base, ...(ids.length > 1 ? { album: ids } : { photo: ids[0] }), text: media[2] || undefined };
}

export const CHAT: { name: string; avatar: string; status: string; people?: Record<string, Person>; messages: Message[] } = {
  name: 'Julia Berg', avatar: 'julia', status: 'online', messages: talk([
    ['Today', `
      j 11:12 Morning! Is the brochure ready to look at? The client asked about it twice
      w 11:20 Yes, the new layout is in the folder
      j 11:34 Saw it. The second page is much better now
      w 11:36 I moved the prices up, like you asked
      j 11:52 Good. The client wants to go through it with us
      j 11:52 Which day is fine for you?
      w 11:58 Let's meet on Tuseday at 10, I will bring the printed pages`]]),
};
export const REPLY = 'j 11:59 Tuesday at 10 works, see you there';
