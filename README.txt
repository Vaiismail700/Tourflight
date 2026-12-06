Tourflight Hotel Heritage Pages
================================

Install
-------
1. Extract the ZIP. Copy hotel-guides.js, hotel-heritage/, and public/
   to the root of the Tourflight repository. Merge the folders into
   the matching folders on your computer or in GitHub.
2. Keep the existing server.js and hotel-data/ in the repository.
   This update uses the /seo/hotels/ route from the SEO Publisher
   Update. Commit to GitHub, then redeploy the Node server on Render.
3. Check https://tourflight.fly/seo/hotels/ and the hotel guide sitemap
   at https://tourflight.fly/seo/hotels/sitemap-guides.xml.
   Keep https://tourflight.fly/sitemap.xml as the main sitemap.

ZIP Extract করার পর hotel-guides.js, hotel-heritage/ এবং public/
Tourflight repository-তে কপি করুন। public ফোল্ডার Merge করুন। একই নামের
ফাইল প্রতিস্থাপন করে GitHub-এ Commit বা Push করুন। Render deploy
শেষ হলে একটি শহরের পেজে গিয়ে লেখাটি ও ছবিটি দেখুন।

Edit a city guide
-----------------
Guide files are grouped by region and country. Examples:

  hotel-heritage/middle-east/ae/dubai.json
  hotel-heritage/asia/bd/dhaka.json
  hotel-heritage/europe/gb/london.json

Edit summary, focus, historyTitle, history, and places for the city text.
Hotels are matched using their exact listing name. Keep the city and
listing fields as they appear in the directory, and use optional heading
and name fields for visitor-facing spellings. Add sources for new claims.
When editing a guide, update its revised date in YYYY-MM-DD format.

Images are in public/hotel-guide-images/. The photo block in each guide
holds its filename, actual width and height, alt text, caption, creator,
license and original Wikimedia Commons file page. Keep the credit and
license linked when reusing a photo. The delivered copies were resized
and converted to progressive JPEG. Use the same filename or update the
photo block if an image changes. Commit and redeploy after making edits.

Google AdSense Auto ads
----------------------
The template accepts one shared publisher ID without editing 41 pages.
To turn on the snippet for article pages, put your real ca-pub- publisher
ID in the Render service's environment variable
TOURFLIGHT_ADSENSE_PUBLISHER_ID and redeploy. The shared template adds the
official async script in the HTML head on the main page of each city
guide. It does not insert empty ad containers or change existing ads on
other Tourflight pages. The setting is off if the variable is absent.
Use the publisher ID from your own Google AdSense account.

In your AdSense account, verify the site and use Ads > By site to enable
and preview Auto ads for Tourflight. If you want placements only on
guide pages, check other templates for any site-wide AdSense snippets
and manage those pages in Auto ads Page exclusions. The article template
does not override account-level page exclusions. If the preview puts
an ad close to the hotel search button, exclude that placement in the
Auto ads preview. There is no fixed ad position in this guide package.

If AdSense requests ads.txt, merge the record from your account into
public/ads.txt. Its public address should be https://tourflight.fly/ads.txt.
The included privacy policy adds disclosure for Google ads when enabled.
If you have edited your live policy since the SEO Publisher Update, merge
the Google advertising subsection into your newer copy. Set up a
Google-certified consent platform where applicable, including the
Google requirement for personalized ads in the EEA, UK and Switzerland.
Use AdSense Privacy & messaging or another certified platform. The
first-party Tourflight cookie settings alone do not supply that platform.
Google controls site review, ad eligibility, and placement.

Official Google references
--------------------------
People-first content
https://developers.google.com/search/docs/fundamentals/creating-helpful-content
Article structured data
https://developers.google.com/search/docs/appearance/structured-data/article
Publisher Policies
https://support.google.com/publisherpolicies/answer/10502938
Auto ads setup
https://support.google.com/adsense/answer/9261307
Consent platform requirements
https://support.google.com/adsense/answer/13554116
Privacy disclosures
https://support.google.com/publisherpolicies/answer/10437794

Coverage
--------
41 researched English city guides with 41 credited photographs and 29
sourced hotel profiles. Other destinations are available in Tourflight’s
hotel directory. Only the editorial city URLs are eligible for indexing
and the optional ad snippet. Directory-only city pages and pagination
use noindex,follow. Existing city and country URLs continue to redirect
to their regional counterparts.
