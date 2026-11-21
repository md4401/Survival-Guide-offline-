// Saved assistant conversations (on this device only).
import { db, type ChatRow, type ChatTurn } from '../db/dexie';

export const newChat = (): ChatRow => ({ title: '', at: Date.now(), turns: [] });
export const listChats = async (): Promise<ChatRow[]> => { try { return (await db.chats.orderBy('at').reverse().toArray()).slice(0, 100); } catch { return []; } };
export async function saveChat(c: ChatRow): Promise<ChatRow> {
  const row = { ...c, at: Date.now(), turns: c.turns.slice(-60) };
  if (c.id != null) { await db.chats.put(row); return row; }
  const id = await db.chats.add(row); return { ...row, id };
}
export const deleteChat = (id: number) => db.chats.delete(id);
export const renameChat = (id: number, title: string) => db.chats.update(id, { title: title.trim().slice(0, 60) });
/** Short title from the first question. */
export const autoTitle = (q: string): string => { const s = q.replace(/\s+/g, ' ').trim(); return s.length <= 48 ? s : s.slice(0, 47).replace(/\s\S*$/, '') + '…'; };
/** Last turns as chat messages, for follow-up questions. Old and long turns are cut so the prompt stays small. */
export function historyMessages(turns: ChatTurn[], maxTurns = 4, maxChars = 360): Array<{ role: 'user' | 'assistant'; content: string }> {
  return turns.filter((x) => x.text.trim()).slice(-maxTurns).map((x) => ({ role: x.role === 'user' ? 'user' as const : 'assistant' as const, content: x.text.slice(0, maxChars) }));
}
export function chatToText(c: Pick<ChatRow, 'title' | 'turns'>, who: { user: string; ai: string }): string {
  return [c.title, '', ...c.turns.map((x) => `${x.role === 'user' ? who.user : who.ai}: ${x.text}${x.ids?.length ? `  [${x.ids.join(', ')}]` : ''}`)].join('\n');
}
