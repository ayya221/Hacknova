-- Example seed data. Replace <SHOP_UUID> with an existing shops.id.
insert into public.products (shop_id, name, sku, category, price, cost, stock, reorder_level, expiry_date, unit)
select '<SHOP_UUID>'::uuid, name, sku, category, price, cost, stock, reorder_level, expiry_date, unit
from (values
  ('Fresh Milk 1L','DAI-001','Dairy',68,52,8,20,'2026-12-21','packs'),
  ('Farm Eggs','DAI-002','Dairy',84,68,26,18,'2027-01-08','trays'),
  ('Whole Wheat Bread','BAK-001','Bakery',45,31,12,16,'2026-12-20','packs'),
  ('Fresh Tomatoes','VEG-001','Vegetables',38,24,31,12,'2026-12-24','kg'),
  ('Banana Robusta','FRU-001','Fruits',62,43,18,15,'2026-12-22','dozen'),
  ('Digestive Biscuits','SNA-001','Snacks',30,19,54,24,'2027-03-10','packs'),
  ('Basmati Rice 5kg','GRO-001','Grocery',520,420,9,10,'2027-08-14','bags'),
  ('Coca Cola 750ml','BEV-001','Beverages',42,31,3,20,'2027-02-18','bottles')
) as seed(name,sku,category,price,cost,stock,reorder_level,expiry_date,unit);
