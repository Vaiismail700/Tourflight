Tourflight — Two New History Articles (16 December 2026)

মূল আপডেট: hotel-heritage/features/history-topics.json
পুরোনো 228টি history topic অক্ষত রেখে নতুন 2টি যোগ করা হয়েছে (মোট 230)।
বর্তমান server.js, hotel-guides.js, homepage বা flight fare-এ কোনো পরিবর্তন নেই।

GitHub-এ:
1. ZIP extract করুন।
2. hotel-heritage/features/history-topics.json ফাইলটি একই GitHub path-এ upload করে commit করুন।
   এই সংস্করণটি পরীক্ষা করা 228-topic snapshot-এর ওপর তৈরি। যদি এরপর ওই JSON-এ
   নতুন topic যোগ করে থাকেন, পুরো ফাইল replace করবেন না; two-new-articles.json থেকে
   শুধু দুটি নতুন key merge করুন।
3. public/hotel-guide-images/ এর চারটি ছবি পরীক্ষিত repo-তে আগে থেকেই আছে।
   কোনো ছবি অনুপস্থিত থাকলে একই নামে ZIP থেকে upload করুন। এগুলো মূল repo-র
   অপরিবর্তিত Creative Commons ছবির কপি; ছবির উৎস/ক্রেডিট/লাইসেন্স article-এ রয়েছে।
4. Render deploy শেষ হলে নিচে দুইটি URL খুলে দেখুন:
   https://tourflight.fly/hotels/history/bagerhat-mosque-city/
   https://tourflight.fly/hotels/history/mahasthangarh-ancient-city/
5. History Articles index এবং নতুন URL-গুলো existing guides sitemap-তে স্বয়ংক্রিয়ভাবে আসবে:
   https://tourflight.fly/hotels/history/
   https://tourflight.fly/hotels/sitemap-guides.xml
   Search Console URL Inspection দিয়ে দুইটি URL পরীক্ষা করে Request Indexing করুন।

English article body: 1,237 এবং 1,224 words (headings, captions, sources বাদে)।
Local test: নতুন দুই URL, পুরোনো Chandgazi Mosque URL, history hub, images এবং
sitemap HTTP 200। Canonical এবং Article schema-ও পরীক্ষা করা হয়েছে।
এটি live deploy নয়। AdSense approval বা Google ranking নিশ্চিত নয়।
