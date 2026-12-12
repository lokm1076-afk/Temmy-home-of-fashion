-- Seed: shipping zones (37), categories, settings, sections, sample products
insert into shipping_settings (id, free_delivery_threshold, min_order_amount, pickup_enabled, pickup_address)
values (1, 150000, 5000, true, 'Store pickup point, Lekki Phase 1, Lagos') on conflict do nothing;

insert into shipping_zones (state, fee, est_days_min, est_days_max, is_local) values
('Lagos',3000,1,2,true),('FCT Abuja',4500,2,3,false),('Ogun',3500,2,3,false),('Oyo',4000,2,4,false),
('Osun',4000,2,4,false),('Ondo',4000,2,4,false),('Ekiti',4200,2,4,false),('Edo',4500,2,4,false),
('Delta',4500,3,5,false),('Rivers',5000,3,5,false),('Bayelsa',5500,3,5,false),('Akwa Ibom',5500,3,5,false),
('Cross River',5500,3,5,false),('Anambra',4500,2,4,false),('Enugu',4800,3,5,false),('Imo',4800,3,5,false),
('Abia',5000,3,5,false),('Ebonyi',5200,3,5,false),('Kwara',4800,3,5,false),('Kogi',5000,3,5,false),
('Niger',5200,3,5,false),('Nasarawa',5200,3,5,false),('Benue',5500,3,6,false),('Plateau',5800,4,6,false),
('Kaduna',5800,3,6,false),('Kano',6000,4,6,false),('Katsina',6500,4,7,false),('Jigawa',6500,4,7,false),
('Bauchi',6500,4,7,false),('Gombe',6800,4,7,false),('Adamawa',7000,5,7,false),('Taraba',7000,5,7,false),
('Borno',7500,5,8,false),('Yobe',7500,5,8,false),('Sokoto',7000,5,8,false),('Kebbi',7000,5,8,false),
('Zamfara',7000,5,8,false)
on conflict do nothing;

insert into categories (name, slug, sort_order) values
('Dresses','dresses',1),('Tops & Blouses','tops-blouses',2),('Jeans & Trousers','jeans-trousers',3),
('Skirts','skirts',4),('Two-Piece Sets','two-piece-sets',5),('Jumpsuits','jumpsuits',6),
('Abayas & Modest Wear','abayas-modest-wear',7),('Lingerie & Sleepwear','lingerie-sleepwear',8),
('Shoes','shoes',9),('Bags','bags',10),('Accessories','accessories',11),
('New Arrivals','new-arrivals',12),('Sale','sale',13) on conflict do nothing;

insert into social_links (platform, url, is_enabled, show_header, show_footer, show_contact) values
('instagram','https://instagram.com/',true,true,true,true),('facebook','https://facebook.com/',true,false,true,true),
('tiktok','https://tiktok.com/@',true,true,true,true),('whatsapp','https://wa.me/2348000000000',true,false,true,true),
('pinterest','https://pinterest.com/',false,false,true,true),('x','https://x.com/',false,false,true,true) on conflict do nothing;

insert into website_settings (key, value) values
('store','{"name":"Maison Adaeze","tagline":"Elegance, made for you","email":"hello@example.com","phone":"+2348000000000","whatsapp":"2348000000000","address":"Lekki Phase 1, Lagos","currency":"NGN","tax_percent":0,"announcement":"Free delivery on orders above ₦150,000 · Nationwide shipping","logo_url":null,"favicon_url":null}'),
('theme','{"primary":"#111111","accent":"#D98BA5","background":"#FBF7F2","surface":"#FFFFFF"}'),
('payments','{"paystack":true,"flutterwave":true,"bank_transfer":true,"cod":false,"bank":{"name":"Your Bank","account_name":"Maison Adaeze","account_number":"0000000000"}}'),
('pixels','{"meta_pixel_id":"","tiktok_pixel_id":""}'),
('seo','{"title":"Maison Adaeze | Women''s Fashion Nigeria","description":"Dresses, sets, abayas, shoes and bags delivered across Nigeria."}'),
('legal','{"privacy":"Edit your privacy policy in Admin > Settings.","terms":"Edit your terms in Admin > Settings."}'),
('menu','[{"label":"Shop","href":"/shop"},{"label":"New Arrivals","href":"/shop?category=new-arrivals"},{"label":"Sale","href":"/shop?category=sale"},{"label":"Track Order","href":"/track"},{"label":"Contact","href":"/contact"}]')
on conflict do nothing;

insert into homepage_sections (type, title, subtitle, sort_order, config) values
('hero','Effortless Elegance','New season pieces, delivered nationwide',1,'{"image":"https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1600","cta_label":"Shop Now","cta_href":"/shop"}'),
('categories','Shop by Category',null,2,'{}'),
('new_arrivals','New Arrivals','Fresh in this week',3,'{"limit":8}'),
('best_sellers','Best Sellers','Loved by our customers',4,'{"limit":8}'),
('offers','Special Offers','Limited-time savings',5,'{"limit":8}'),
('trending','Trending Now',null,6,'{"limit":8}'),
('reviews','What Our Customers Say',null,7,'{}'),
('gallery','Follow Us on Instagram','@maisonadaeze',8,'{}'),
('newsletter','Join the Inner Circle','Get first access to drops and offers',9,'{}')
on conflict do nothing;

-- Sample products (images are royalty-free Unsplash placeholders; replace from Admin)
with c as (select id, slug from categories)
insert into products (category_id, name, slug, description, sku, price, sale_price, images, is_featured, is_new, is_best_seller, sales_count)
select c.id, p.name, p.slug, p.descr, p.sku, p.price, p.sale, array[p.img], p.f, p.n, p.b, p.s
from (values
 ('dresses','Satin Wrap Midi Dress','satin-wrap-midi-dress','Fluid satin wrap dress with a flattering tie waist.','DR-001',38500,null,'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=800',true,true,true,42),
 ('dresses','Pleated Evening Gown','pleated-evening-gown','Floor-length pleated gown for special occasions.','DR-002',65000,52000,'https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=800',true,false,true,30),
 ('tops-blouses','Ruffle Chiffon Blouse','ruffle-chiffon-blouse','Lightweight blouse with delicate ruffles.','TB-001',18500,null,'https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=800',false,true,false,12),
 ('jeans-trousers','High-Waist Wide Leg Jeans','high-waist-wide-leg-jeans','Comfort-stretch denim with a modern wide leg.','JT-001',27000,22500,'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800',false,false,true,25),
 ('skirts','Pleated Satin Skirt','pleated-satin-skirt','Midi skirt with soft pleats and elastic waist.','SK-001',21000,null,'https://images.unsplash.com/photo-1583496661160-fb5886a13d44?w=800',false,true,false,9),
 ('two-piece-sets','Linen Co-ord Set','linen-co-ord-set','Breathable linen top and trouser set.','TP-001',42000,null,'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=800',true,true,true,37),
 ('jumpsuits','Tailored Belted Jumpsuit','tailored-belted-jumpsuit','Structured jumpsuit with removable belt.','JS-001',45500,38000,'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800',false,false,false,14),
 ('abayas-modest-wear','Crepe Open Abaya','crepe-open-abaya','Elegant open-front abaya in premium crepe.','AB-001',48000,null,'https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800',true,true,false,19),
 ('lingerie-sleepwear','Silk Feel Pajama Set','silk-feel-pajama-set','Soft two-piece sleepwear set.','LS-001',24000,null,'https://images.unsplash.com/photo-1631947430066-48c30d57b943?w=800',false,true,false,8),
 ('shoes','Block Heel Sandals','block-heel-sandals','Comfortable block heels with ankle strap.','SH-001',32000,27500,'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=800',false,false,true,21),
 ('bags','Structured Leather Tote','structured-leather-tote','Roomy everyday tote with gold hardware.','BG-001',55000,null,'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=800',true,true,true,33),
 ('accessories','Pearl Drop Earrings','pearl-drop-earrings','Hypoallergenic pearl drop earrings.','AC-001',8500,null,'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=800',false,true,false,15)
) as p(cat, name, slug, descr, sku, price, sale, img, f, n, b, s)
join c on c.slug = p.cat on conflict do nothing;

-- Variants: sizes XS-XL, two colours, stock 10 each (shoes/bags/accessories: One Size)
insert into product_variants (product_id, size, color, sku, stock)
select p.id, s.size, col.color, p.sku || '-' || s.size || '-' || upper(left(col.color,3)), 10
from products p
cross join (values ('Black'),('Beige')) as col(color)
cross join (values ('XS'),('S'),('M'),('L'),('XL')) as s(size)
where p.sku ~ '^(DR|TB|JT|SK|TP|JS|AB|LS)'
on conflict do nothing;

insert into product_variants (product_id, size, color, sku, stock)
select p.id, 'One Size', col.color, p.sku || '-OS-' || upper(left(col.color,3)), 15
from products p cross join (values ('Black'),('Beige')) as col(color)
where p.sku ~ '^(SH|BG|AC)'
on conflict do nothing;

-- Promote an admin after signing up:
-- update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
