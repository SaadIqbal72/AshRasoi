-- New values the website needs. Kept in their own migration, because Postgres cannot use a new enum value in the same transaction.
alter type public.order_status add value if not exists 'on_the_way' after 'ready';
alter type public.order_status add value if not exists 'delivered' after 'on_the_way';
alter type public.booking_channel add value if not exists 'qr_table';
create type public.service_mode as enum ('dine_in', 'pickup', 'delivery');
create type public.web_payment as enum ('cod', 'card', 'wallet', 'pay_at_table');
create type public.message_kind as enum ('order', 'booking', 'event', 'feedback', 'waitlist');
