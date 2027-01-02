// /chat-facts.json: what the “Ask us” chat knows (src/data/chatFacts.ts), read by its service
// (functions/lib/chat.js). Nothing in it isn't on the pages already; search engines are told to skip it (firebase.json).
import type { APIRoute } from 'astro';
import { chatFacts } from '../data/chatFacts';
import { todayInIndia } from '../scripts/classFinder';

export const GET: APIRoute = () => new Response(JSON.stringify(chatFacts(todayInIndia())), { headers: { 'Content-Type': 'application/json' } });
