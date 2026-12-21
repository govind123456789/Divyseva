-- Placeholder package prices: replace with the family's final prices before launch.
insert into public.packages (tier, name_hi, name_en, inclusions_hi, inclusions_en, price, sort) values
('basic', 'बेसिक', 'Basic',
  array['अंतिम संस्कार सामग्री', 'पंडित जी', 'श्मशान समन्वय'],
  array['Last-rite samagri', 'Pandit ji', 'Cremation ground coordination'], 5100, 1),
('standard', 'स्टैंडर्ड', 'Standard',
  array['बेसिक की सभी सेवाएँ', 'शव वाहन', 'फूल व अर्थी सजावट', 'अस्थि कलश'],
  array['Everything in Basic', 'Hearse transport', 'Flowers and bier decoration', 'Asthi kalash'], 11000, 2),
('complete', 'संपूर्ण', 'Complete',
  array['स्टैंडर्ड की सभी सेवाएँ', 'फ्रीज़र बॉक्स', 'तेरहवीं तक पूजा समन्वय', 'फोटोग्राफर', 'डिजिटल स्मृति पृष्ठ'],
  array['Everything in Standard', 'Freezer box', 'Rituals coordinated up to the 13th day', 'Photographer', 'Digital memorial page'], 21000, 3);
