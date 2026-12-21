-- Sample restaurant for testing. Safe to run more than once.
-- Before launch: delete this restaurant, or give table 7 a new secret qr_token.
insert into public.restaurants (name, slug) values ('Ash Rasoi', 'ash-rasoi') on conflict (slug) do nothing;
insert into public.branches (restaurant_id, name, address, phone)
  select id, 'Gulberg', 'Main Boulevard, Gulberg, Lahore', '042 555 0100' from public.restaurants where slug = 'ash-rasoi'
  on conflict do nothing;

insert into public.dining_tables (restaurant_id, branch_id, number, area, seats)
  select b.restaurant_id, b.id, n, case when n <= 12 then 'Main hall' when n <= 16 then 'Family area' else 'Terrace' end,
    (array[2,4,4,6,4,4,4,2,6,4,8,4,4,6,2,4,4,8,4,4])[n]
  from public.branches b join public.restaurants r on r.id = b.restaurant_id and r.slug = 'ash-rasoi', generate_series(1, 20) n
  where b.name = 'Gulberg' on conflict do nothing;
update public.dining_tables t set qr_token = 'test-table-7' from public.restaurants r
  where r.id = t.restaurant_id and r.slug = 'ash-rasoi' and t.number = 7
    and not exists (select 1 from public.dining_tables where qr_token = 'test-table-7');

insert into public.menu_categories (restaurant_id, name, image_url, sort)
  select r.id, v.name, v.image, v.sort from public.restaurants r, (values
    ('Karahi', '/dishes/karahi.jpg', 1),
    ('Grill', '/dishes/kebab.jpg', 2),
    ('Rice', '/dishes/biryani.jpg', 3),
    ('Fast food', '/dishes/burger.jpg', 4),
    ('Bread', '/dishes/naan.jpg', 5),
    ('Drinks', '/dishes/lassi.jpg', 6),
    ('Sweets', '/dishes/jamun.jpg', 7)
  ) v(name, image, sort) where r.slug = 'ash-rasoi' on conflict do nothing;

insert into public.menu_items (restaurant_id, category_id, name, short_description, description, price, image_url, prep_minutes, is_available, is_popular, rating_avg, rating_count, sort)
  select c.restaurant_id, c.id, v.name, v.short, v.long, v.price, v.image, v.mins, v.available, v.popular, v.rating, v.ratings, v.sort
  from (values
    ('Karahi', 'Chicken karahi', 'Tomato, ginger, green chilli', 'Cooked fresh in an iron karahi with tomato, ginger and green chilli. Served with lemon.', 1450, '/dishes/karahi.jpg', 25, true, true, 4.8, 212, 1),
    ('Grill', 'Seekh kebab', 'Four beef skewers', 'Minced beef with coriander and green chilli, grilled over charcoal.', 780, '/dishes/kebab.jpg', 15, true, true, 4.6, 141, 2),
    ('Grill', 'Peri peri wings', 'Eight pieces, spicy', 'Crisp wings tossed in peri peri sauce. Good for sharing.', 590, '/dishes/wings.jpg', 18, true, false, 4.4, 97, 3),
    ('Grill', 'Pepper steak', 'With pepper sauce', 'Beef steak with roast potatoes and a black pepper sauce.', 1890, '/dishes/steak.jpg', 30, false, false, 4.6, 64, 4),
    ('Rice', 'Chicken biryani', 'With raita, serves 1', 'Long grain basmati layered with spiced chicken, potato and fried onion. Comes with raita.', 480, '/dishes/biryani.jpg', 10, true, true, 4.7, 188, 5),
    ('Fast food', 'Zinger burger', 'Crispy thigh, spicy mayo', 'Crispy chicken thigh, lettuce and spicy mayo in a toasted bun.', 690, '/dishes/burger.jpg', 15, true, false, 4.5, 133, 6),
    ('Fast food', 'Chicken shawarma', 'Garlic sauce, pickles', 'Grilled chicken, garlic sauce and pickles rolled in flatbread.', 450, '/dishes/wrap.jpg', 10, true, false, 4.4, 76, 7),
    ('Fast food', 'Masala fries', 'Tossed in house masala', 'Thick cut fries tossed in our house masala.', 320, '/dishes/fries.jpg', 10, true, false, 4.1, 120, 8),
    ('Fast food', 'Fajita pizza', 'Large, 12 inch', 'Chicken fajita, peppers, onion and mozzarella.', 1650, '/dishes/pizza.jpg', 20, true, false, 4.3, 88, 9),
    ('Bread', 'Roghni naan', 'Sesame, from the tandoor', 'Soft tandoor naan brushed with butter and sesame.', 90, '/dishes/naan.jpg', 8, true, false, 4.6, 154, 10),
    ('Bread', 'Kachumber salad', 'Cucumber, tomato, onion', 'Fresh cucumber, tomato and onion with lemon.', 120, '/dishes/salad.jpg', 5, true, false, 4.2, 39, 11),
    ('Drinks', 'Sweet lassi', 'Chilled, made fresh', 'Thick yoghurt lassi, lightly sweet.', 280, '/dishes/lassi.jpg', 5, true, false, 4.5, 92, 12),
    ('Drinks', 'Mint margarita', 'Lemon, mint, crushed ice', 'Lemon and mint blended with crushed ice.', 350, '/dishes/marg.jpg', 5, true, false, 4.4, 81, 13),
    ('Drinks', 'Karak chai', 'Strong, with cardamom', 'Strong milk tea with cardamom.', 150, '/dishes/chai.jpg', 6, true, false, 4.7, 173, 14),
    ('Sweets', 'Gulab jamun', 'Two pieces, warm', 'Two warm dumplings in rose and cardamom syrup.', 260, '/dishes/jamun.jpg', 5, true, false, 4.6, 58, 15)
  ) v(category, name, short, long, price, image, mins, available, popular, rating, ratings, sort)
  join public.restaurants r on r.slug = 'ash-rasoi'
  join public.menu_categories c on c.restaurant_id = r.id and c.name = v.category on conflict do nothing;

insert into public.item_option_groups (menu_item_id, name, sort)
  select m.id, v.grp, v.sort from (values ('Chicken karahi', 'Portion', 1), ('Chicken karahi', 'Spice level', 2), ('Chicken biryani', 'Size', 1), ('Fajita pizza', 'Size', 1)) v(item, grp, sort)
  join public.menu_items m on m.name = v.item join public.restaurants r on r.id = m.restaurant_id and r.slug = 'ash-rasoi' on conflict do nothing;
insert into public.item_options (group_id, name, detail, price_change, sort)
  select g.id, v.opt, v.detail, v.change, v.sort from (values
    ('Chicken karahi', 'Portion', 'Half, serves 2', '', 0, 1), ('Chicken karahi', 'Portion', 'Full, serves 4', '', 1200, 2),
    ('Chicken karahi', 'Spice level', 'Mild', '', 0, 1), ('Chicken karahi', 'Spice level', 'Medium', '', 0, 2), ('Chicken karahi', 'Spice level', 'Hot', '', 0, 3),
    ('Chicken biryani', 'Size', 'Regular', '', 0, 1), ('Chicken biryani', 'Size', 'Large', '', 340, 2),
    ('Fajita pizza', 'Size', 'Large, 12 inch', '', 0, 1), ('Fajita pizza', 'Size', 'Family, 16 inch', '', 700, 2)
  ) v(item, grp, opt, detail, change, sort)
  join public.menu_items m on m.name = v.item join public.restaurants r on r.id = m.restaurant_id and r.slug = 'ash-rasoi'
  join public.item_option_groups g on g.menu_item_id = m.id and g.name = v.grp on conflict do nothing;

-- =====================================================================
-- Website sample data (matches src/lib/data/static.ts and catalog.ts).
-- Safe to run more than once. It updates the ordering app's dishes to the website menu, keeping their ids.

-- ---------- branches
update public.branches b set slug = 'gulberg', address = 'Main Boulevard, Gulberg III', phone = '042 555 0164', hours = 'Every day, 1:00 PM to 1:00 AM',
  image_url = '/images/places/gulberg.jpg', is_open = true, sort = 1
  from public.restaurants r where r.id = b.restaurant_id and r.slug = 'ash-rasoi' and b.name = 'Gulberg';
insert into public.branches (restaurant_id, name, slug, address, phone, hours, image_url, is_open, sort)
  select r.id, v.name, v.slug, v.address, v.phone, 'Every day, 1:00 PM to 1:00 AM', v.image, v.open, v.sort
  from public.restaurants r, (values
    ('DHA Phase 5', 'dha-phase-5', 'Sector C, DHA Phase 5', '042 555 0165', '/images/places/dha-phase-5.jpg', true, 2),
    ('Johar Town', 'johar-town', 'Block G, Johar Town', '042 555 0166', '/images/places/johar-town.jpg', false, 3)
  ) v(name, slug, address, phone, image, open, sort)
  where r.slug = 'ash-rasoi' on conflict do nothing;

-- ---------- floors: three in Gulberg, one in DHA Phase 5
insert into public.floors (restaurant_id, branch_id, level, name, description, layout_key)
  select b.restaurant_id, b.id, v.level, v.name, v.description, v.layout
  from public.branches b join public.restaurants r on r.id = b.restaurant_id and r.slug = 'ash-rasoi', (values
    (0, 'Ground floor', 'Main hall and terrace', 'ground'),
    (1, 'First floor', 'Family hall and private room', 'first'),
    (2, 'Second floor', 'Roof terrace', 'second')
  ) v(level, name, description, layout)
  where b.slug = 'gulberg' or (b.slug = 'dha-phase-5' and v.level = 0) on conflict do nothing;

-- ---------- tables. Ground floor seats follow the 3D map.
update public.dining_tables t set floor_id = f.id,
  area = case when t.number <= 12 then 'Main hall' when t.number <= 16 then 'Family booth' else 'Terrace' end,
  is_booth = t.number between 13 and 16,
  seats = (array[2,4,4,6,4,4,4,2,6,4,8,4,4,6,6,4,4,8,4,4])[t.number]
  from public.floors f join public.branches b on b.id = f.branch_id
  where f.level = 0 and b.slug = 'gulberg' and t.branch_id = b.id and t.number <= 20;

insert into public.dining_tables (restaurant_id, branch_id, floor_id, number, area, seats, is_booth)
  select f.restaurant_id, f.branch_id, f.id, v.n, v.area, v.seats, v.booth
  from public.floors f join public.branches b on b.id = f.branch_id and b.slug = 'gulberg', (values
    (1, 21, 'Private room', 8, false), (1, 22, 'Private room', 8, false),
    (1, 23, 'Family booth', 6, true), (1, 24, 'Family booth', 6, true), (1, 25, 'Family booth', 6, true), (1, 26, 'Family booth', 6, true),
    (1, 27, 'Family hall', 4, false), (1, 28, 'Family hall', 6, false), (1, 29, 'Family hall', 8, false), (1, 30, 'Family hall', 4, false),
    (1, 31, 'Family hall', 4, false), (1, 32, 'Family hall', 6, false), (1, 33, 'Family hall', 4, false), (1, 34, 'Family hall', 4, false),
    (1, 35, 'Window lounge', 4, false), (1, 36, 'Window lounge', 4, false),
    (2, 37, 'Sofa lounge', 4, true), (2, 38, 'Sofa lounge', 4, true), (2, 39, 'Open deck', 4, false), (2, 40, 'Open deck', 2, false),
    (2, 41, 'Open deck', 4, false), (2, 42, 'Open deck', 2, false), (2, 43, 'Open deck', 6, false), (2, 44, 'Open deck', 4, false),
    (2, 45, 'Open deck', 4, false), (2, 46, 'Open deck', 4, false), (2, 47, 'Open deck', 4, false), (2, 48, 'Open deck', 2, false),
    (2, 49, 'Open deck', 6, false), (2, 50, 'Open deck', 4, false)
  ) v(level, n, area, seats, booth)
  where f.level = v.level on conflict do nothing;

insert into public.dining_tables (restaurant_id, branch_id, floor_id, number, area, seats, is_booth)
  select f.restaurant_id, f.branch_id, f.id, n, case when n <= 12 then 'Main hall' when n <= 16 then 'Family booth' else 'Terrace' end,
    (array[2,4,4,6,4,4,4,2,6,4,8,4,4,6,6,4,4,8,4,4])[n], n between 13 and 16
  from public.floors f join public.branches b on b.id = f.branch_id and b.slug = 'dha-phase-5', generate_series(1, 20) n
  where f.level = 0 on conflict do nothing;

-- ---------- one menu for the website and the QR ordering app
-- if the old ordering seed ran again, drop its re-added rows first (only when nothing was ordered from them)
delete from public.menu_items i using public.restaurants r
where i.restaurant_id = r.id and r.slug = 'ash-rasoi' and i.slug is null
  and i.name in ('Chicken karahi', 'Chicken biryani', 'Pepper steak', 'Seekh kebab', 'Zinger burger', 'Peri peri wings', 'Kachumber salad', 'Roghni naan', 'Sweet lassi', 'Chicken shawarma', 'Masala fries', 'Fajita pizza', 'Mint margarita', 'Karak chai', 'Gulab jamun')
  and exists (select 1 from public.menu_items x where x.restaurant_id = r.id and x.slug is not null)
  and not exists (select 1 from public.order_items o where o.menu_item_id = i.id);
delete from public.menu_categories c using public.restaurants r
where c.restaurant_id = r.id and r.slug = 'ash-rasoi' and c.name in ('Grill', 'Fast food')
  and exists (select 1 from public.menu_categories x where x.restaurant_id = r.id and x.name in ('Charcoal', 'Burgers'))
  and not exists (select 1 from public.menu_items m where m.category_id = c.id);
update public.menu_categories c set name = v.new, sort = v.sort from public.restaurants r, (values
  ('Grill', 'Charcoal', 1), ('Charcoal', 'Charcoal', 1), ('Karahi', 'Karahi', 2), ('Rice', 'Rice', 3),
  ('Fast food', 'Burgers', 4), ('Burgers', 'Burgers', 4), ('Bread', 'Bread', 5), ('Drinks', 'Drinks', 7), ('Sweets', 'Sweets', 8)
) v(old, new, sort) where c.restaurant_id = r.id and r.slug = 'ash-rasoi' and c.name = v.old;
insert into public.menu_categories (restaurant_id, name, sort) select id, 'Sides', 6 from public.restaurants where slug = 'ash-rasoi' on conflict do nothing;

with m(old, slug, name, short, descr, price, cat, popular, sig, spicy, veg, avail, back_at, mins, large, tall, sort) as (values
  ('Chicken karahi', 'charcoal-karahi', 'Charcoal karahi', 'Half chicken, tomato, green chilli', 'Chicken on the bone, tomato, ginger and green chilli. Cooked hard over charcoal until the oil lifts, then sent out in the pan.', 1450, 'Karahi', true, true, true, false, true, null, 25, '/images/menu/karahi-large.jpg', '/images/dishes/karahi-tall.jpg', 1),
  ('Chicken biryani', 'sindhi-biryani', 'Sindhi biryani', 'Potato, saffron, slow steam, raita', 'Saffron rice, potato and tender chicken, sealed in a heavy pot and steamed slowly. Served with mint raita.', 690, 'Rice', true, true, true, false, true, null, 15, null, '/images/dishes/biryani-tall.jpg', 2),
  ('Pepper steak', 'grilled-beef-steak', 'Grilled beef steak', 'Herb butter and charred potato', 'Local beef, rested after the grill and finished with herb butter. Charred potato and greens on the side.', 2490, 'Charcoal', true, false, false, false, true, null, 25, null, null, 3),
  ('Seekh kebab', 'seekh-kebab', 'Seekh kebab', 'Four beef skewers, mint raita', 'Hand minced beef on iron skewers, turned over red coals and served within two minutes.', 980, 'Charcoal', true, true, false, false, true, null, 15, null, '/images/dishes/kebab-tall.jpg', 4),
  ('Zinger burger', 'ash-chicken-burger', 'Ash chicken burger', 'Smoked mayo, house pickles', '', 690, 'Burgers', true, false, false, false, false, 'Back at 7 PM', 15, null, null, 5),
  ('Peri peri wings', 'fire-wings', 'Fire wings', 'Eight pieces, garlic dip', '', 790, 'Charcoal', true, false, true, false, true, null, 15, null, null, 6),
  ('Kachumber salad', 'garden-salad', 'Garden salad', 'Cucumber, carrot, sesame', '', 450, 'Sides', true, false, false, true, true, null, 8, null, null, 7),
  ('Roghni naan', 'roghni-naan', 'Roghni naan', 'Sesame and butter, from the tandoor', '', 120, 'Bread', true, false, false, true, true, null, 6, null, null, 8),
  ('Sweet lassi', 'sweet-lassi', 'Sweet lassi', 'Thick yogurt, cardamom', '', 280, 'Drinks', true, false, false, true, true, null, 4, null, null, 9),
  ('Chicken shawarma', 'chicken-wrap', 'Tikka wrap', 'Chicken tikka, onion, mint sauce', '', 590, 'Burgers', false, false, false, false, true, null, 12, null, null, 10),
  ('Masala fries', 'masala-fries', 'Masala fries', 'Chaat masala, lemon', '', 290, 'Sides', false, false, false, true, true, null, 8, null, null, 11),
  ('Fajita pizza', 'tandoori-pizza', 'Tandoori pizza', 'Tikka, onion, green chilli', '', 1290, 'Bread', false, false, true, false, true, null, 18, null, null, 12),
  ('Mint margarita', 'mint-margarita', 'Mint margarita', 'Lemon, mint, crushed ice', '', 320, 'Drinks', false, false, false, true, true, null, 4, null, null, 13),
  ('Karak chai', 'doodh-patti', 'Doodh patti chai', 'Strong tea, slow boiled in milk', '', 180, 'Drinks', false, false, false, true, true, null, 6, null, null, 14),
  ('Gulab jamun', 'gulab-jamun', 'Gulab jamun', 'Two pieces, warm, rose syrup', '', 320, 'Sweets', false, false, false, true, true, null, 5, null, null, 15)
)
update public.menu_items i set slug = m.slug, name = m.name, short_description = m.short, description = m.descr, price = m.price,
  category_id = c.id, is_popular = m.popular, is_signature = m.sig, is_spicy = m.spicy, is_vegetarian = m.veg, is_available = m.avail,
  back_at = m.back_at, prep_minutes = m.mins, large_image_url = m.large, tall_image_url = m.tall, sort = m.sort
from m, public.restaurants r, public.menu_categories c
where i.restaurant_id = r.id and r.slug = 'ash-rasoi' and (i.name = m.old or i.slug = m.slug) and c.restaurant_id = r.id and c.name = m.cat;

-- earlier test rows that the website seed once added on their own: remove them if they were never ordered
delete from public.menu_items i using public.restaurants r
where i.restaurant_id = r.id and r.slug = 'ash-rasoi' and i.slug is null and i.name in ('Chicken tikka', 'Ash platter for four', 'Daal tadka', 'Charcoal karahi', 'Sindhi biryani', 'Grilled beef steak')
  and not exists (select 1 from public.order_items o where o.menu_item_id = i.id);

-- sizes and extras
delete from public.item_option_groups g using public.menu_items i
where g.menu_item_id = i.id and i.slug in ('charcoal-karahi', 'sindhi-biryani', 'tandoori-pizza', 'grilled-beef-steak', 'seekh-kebab', 'ash-chicken-burger', 'fire-wings')
  and g.name in ('Spice level', 'Portion', 'Size', 'Add something', 'Doneness');
insert into public.item_option_groups (menu_item_id, name, is_required, sort)
  select i.id, v.g, v.req, v.sort from public.menu_items i, (values
    ('charcoal-karahi', 'Size', true, 1), ('charcoal-karahi', 'Add something', false, 2),
    ('sindhi-biryani', 'Size', true, 1), ('sindhi-biryani', 'Add something', false, 2),
    ('grilled-beef-steak', 'Doneness', true, 1), ('grilled-beef-steak', 'Add something', false, 2),
    ('seekh-kebab', 'Add something', false, 1), ('ash-chicken-burger', 'Add something', false, 1), ('fire-wings', 'Add something', false, 1)
  ) v(slug, g, req, sort) where i.slug = v.slug on conflict do nothing;
insert into public.item_options (group_id, name, price_change, sort)
  select g.id, v.o, v.p, v.sort from public.item_option_groups g join public.menu_items i on i.id = g.menu_item_id, (values
    ('charcoal-karahi', 'Size', 'Half, for two', 0, 1), ('charcoal-karahi', 'Size', 'Full, for four', 1300, 2),
    ('charcoal-karahi', 'Add something', 'Extra green chilli', 0, 1), ('charcoal-karahi', 'Add something', 'Mint raita', 90, 2), ('charcoal-karahi', 'Add something', 'Roghni naan', 120, 3),
    ('sindhi-biryani', 'Size', 'Single plate', 0, 1), ('sindhi-biryani', 'Size', 'Family pot, for four', 1760, 2),
    ('sindhi-biryani', 'Add something', 'Mint raita', 90, 1), ('sindhi-biryani', 'Add something', 'Kachumber salad', 150, 2),
    ('grilled-beef-steak', 'Doneness', 'Medium', 0, 1), ('grilled-beef-steak', 'Doneness', 'Well done', 0, 2),
    ('grilled-beef-steak', 'Add something', 'Black pepper sauce', 180, 1), ('grilled-beef-steak', 'Add something', 'Masala fries', 290, 2),
    ('seekh-kebab', 'Add something', 'Extra green chilli', 0, 1), ('seekh-kebab', 'Add something', 'Roghni naan', 120, 2),
    ('ash-chicken-burger', 'Add something', 'Cheese slice', 90, 1), ('ash-chicken-burger', 'Add something', 'Masala fries', 290, 2),
    ('fire-wings', 'Add something', 'Extra garlic dip', 60, 1)
  ) v(slug, g, o, p, sort) where i.slug = v.slug and g.name = v.g on conflict do nothing;

insert into public.discount_codes (restaurant_id, code, percent) select id, 'ASH10', 10 from public.restaurants where slug = 'ash-rasoi' on conflict do nothing;

-- ---------- live demo: guests at the busy tables, a bill asked at the "free soon" tables, and three bookings
insert into public.table_sessions (restaurant_id, branch_id, table_id, status)
  select t.restaurant_id, t.branch_id, t.id, case when t.number in (7, 16, 25, 32, 44) then 'bill_requested'::public.session_status else 'open' end
  from public.dining_tables t join public.branches b on b.id = t.branch_id and b.slug = 'gulberg'
  where t.number not in (2, 6, 15, 18, 20, 11, 23, 27, 30, 35, 29, 38, 40, 42, 46, 48, 41)
    and not exists (select 1 from public.table_sessions s where s.table_id = t.id and s.status <> 'closed');
insert into public.table_sessions (restaurant_id, branch_id, table_id, status)
  select t.restaurant_id, t.branch_id, t.id, 'open'
  from public.dining_tables t join public.branches b on b.id = t.branch_id and b.slug = 'dha-phase-5'
  where t.number not in (4, 15, 18) and not exists (select 1 from public.table_sessions s where s.table_id = t.id and s.status <> 'closed');

insert into public.reservations (restaurant_id, branch_id, table_id, guest_name, guest_phone, party_size, starts_at, ends_at, channel, customer_id)
  select t.restaurant_id, t.branch_id, t.id, 'Sample guest', '0300 555 0100', 6, now() + v.mins * interval '1 minute', now() + (v.mins + 120) * interval '1 minute', v.channel::public.booking_channel, null
  from public.dining_tables t join public.branches b on b.id = t.branch_id and b.slug = 'gulberg',
    (values (11, 45, 'website'), (29, 75, 'chat_bell'), (41, 60, 'phone')) v(n, mins, channel)
  where t.number = v.n and not exists (select 1 from public.reservations r where r.table_id = t.id and r.status in ('pending', 'confirmed'));

-- ---------- website content
insert into public.hero_slides (restaurant_id, tab, eyebrow, title, title_italic, body, primary_label, primary_href, secondary_label, secondary_href, secondary_live, image_url, image_mobile_url, sort)
  select r.id, v.* from public.restaurants r, (values
    ('Charcoal karahi', 'Pakistani charcoal kitchen, Lahore', 'Fire, spice', 'and good company', 'Karahi from the flame, bread from the tandoor and a table that is ready when you are.', 'Reserve a table', '/live-tables', 'See who is here', '#live-tables', true, '/images/hero/karahi.jpg', '/images/hero/karahi-mobile.jpg', 1),
    ('Sindhi biryani', 'Sindhi biryani, Rs 690', 'Slow rice,', 'big appetite', 'Saffron, potato and tender chicken, sealed in a heavy pot and steamed slowly.', 'Order the biryani', '/menu/sindhi-biryani', 'See the full menu', '/menu', false, '/images/hero/biryani.jpg', '/images/hero/biryani-mobile.jpg', 2),
    ('Seekh kebab', 'Seekh kebab, Rs 980', 'Straight off', 'the charcoal', 'Hand minced beef on iron skewers, turned over red coals and served within two minutes.', 'Order the kebab', '/menu/seekh-kebab', 'See the full menu', '/menu', false, '/images/hero/kebab.jpg', '/images/hero/kebab-mobile.jpg', 3),
    ('Live tables', 'Tables free right now', 'Your table,', 'live on the map', 'See who is in, find a quiet corner and book it before you leave home.', 'Open live tables', '/live-tables', 'Call the restaurant', 'tel:0425550164', false, '/images/hero/live-tables.jpg', '/images/hero/live-tables-mobile.jpg', 4)
  ) v where r.slug = 'ash-rasoi' and not exists (select 1 from public.hero_slides);
insert into public.event_packages (restaurant_id, title, body, image_url, sort)
  select r.id, v.* from public.restaurants r, (values
    ('Weddings and big families', 'The whole hall, up to 180 guests', '/images/places/long-hall.jpg', 1),
    ('Birthdays and office dinners', 'Private side, 12 to 40 guests', '/images/places/private-dinner.jpg', 2)
  ) v where r.slug = 'ash-rasoi' and not exists (select 1 from public.event_packages);
insert into public.reviews (restaurant_id, quote, author, is_featured, is_published)
  select r.id, 'We picked table 15 on the map, walked in and the sofa was waiting for us.', 'Hira Qureshi, family dinner', true, true
  from public.restaurants r where r.slug = 'ash-rasoi' and not exists (select 1 from public.reviews);
