import { TopBar } from '@/dashboard/waiter-and-cashier/components/TopBar';
import { staffContext } from '@/dashboard/waiter-and-cashier/lib/data';
import { AboutGuest, ChatList, ChatView, ExportButton, Tabs, WhatBellDid } from '@/dashboard/ai/components/Conversations';
import { FILTERS } from '@/dashboard/ai/lib/options';
import { NoAccess, SampleNote } from '@/dashboard/ai/components/Gate';
import { canSee, getChat, getChats } from '@/dashboard/ai/lib/data';

export const metadata = { title: 'Conversations' };

export default async function Conversations({ searchParams }) {
  const sp = await searchParams;
  const ctx = await staffContext('/dashboard/ai/conversations');
  if (!canSee(ctx.branch.role)) return <NoAccess who={ctx.who} />;
  const filter = FILTERS.some(([id]) => id === sp.filter) ? sp.filter : 'all';
  const q = String(sp.q ?? '').slice(0, 40);
  const list = await getChats(ctx.branch.branchId, filter, q);
  const pick = String(sp.chat ?? '') || list.chats[0]?.id;
  let chat = null;
  if (pick) { try { chat = await getChat(pick); } catch { chat = null; } }
  return (
    <>
      <TopBar title="Conversations" sub={`${list.today} ${list.today === 1 ? 'chat' : 'chats'} today, Bell is handling ${list.handling} now`} search="Search guest or message" who={ctx.who} newOrder={false}>
        <ExportButton chats={list.chats} />
      </TopBar>
      <div className="space-y-5 px-5 py-5 lg:px-6">
        {list.sample ? <SampleNote /> : null}
        <Tabs filter={filter} counts={list.counts} q={q} />
        <div className="grid items-start gap-5 xl:grid-cols-[310px_minmax(0,1fr)_300px]">
          <ChatList chats={list.chats} selected={chat?.chat.id} filter={filter} q={q} />
          <ChatView key={chat?.chat.id ?? 'none'} data={chat} />
          <div className="space-y-5">
            <WhatBellDid runs={chat?.runs} n8nUrl={process.env.N8N_EDITOR_URL} />
            <AboutGuest guest={chat?.guest} />
          </div>
        </div>
      </div>
    </>
  );
}
