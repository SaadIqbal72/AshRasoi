# AI insights (Bell)

Screens for Bell, the AI agent that answers guests on WhatsApp, the website chat and the QR menu.

| Page | Path | What it shows |
| --- | --- | --- |
| Overview | `/dashboard/ai` | Today's numbers, skills you can switch off, where guests write, latest work |
| Conversations | `/dashboard/ai/conversations` | Every chat, with filters and search. Staff can take over and reply |
| Workflow | `/dashboard/ai/workflow` | The n8n flow, Bell's instructions, languages and opening line, last runs, a test message |
| Meal ratings | `/dashboard/ai/ratings` | Ratings per dish, and which dishes Bell suggests |

**Who sees it:** owners, managers and cashiers. Only owners and managers can change settings.

## Data

- Migration `supabase/migrations/20261223200000_bell_ai.sql` adds:
  - the tables `bell_settings`, `bell_chats`, `bell_messages` and `bell_runs`;
  - the column `menu_items.bell_suggests`;
  - the `dash_bell_*` and `dash_meal_ratings` functions.
- `/api/bell` (the website chat) calls `bell_log_turn` after each reply. It answers with a resting message while Bell is paused.
- WhatsApp chats come from n8n, which should call `bell_log_turn` too. Use the channel `whatsapp`, and a session key such as `wa-<phone>`.
- Sample mode (`NEXT_PUBLIC_DATA_SOURCE` not `supabase`) uses `_lib/sample-bell.js`.

## Settings

| Variable | Used for |
| --- | --- |
| `N8N_EDITOR_URL` | The "Open in n8n" button |
| `N8N_BELL_WEBHOOK_URL` | "Test with a message"; also shows the flow as connected |

## To do

The robot in `_components/bits.jsx` (`BellFace`) is a drawn placeholder. Export the real one from Figma to `public/images/bell/bell.png` and swap it in.
