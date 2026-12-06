Tourflight Hotel Heritage Pages
================================

Install over the current Tourflight update
-----------------------------------------
1. Extract this ZIP into a separate folder. Copy hotel-guides.js,
   hotel-heritage/, and public/ into your existing Tourflight repository.
   Merge the folders and replace the matching files when prompted.
2. Merge the included images into public/hotel-guide-images/. Keep your
   existing photos and public/logo.png. The shared header now uses that
   existing logo file. This package builds on the original 41 city guides.
3. Commit these changes in GitHub Desktop, press Push origin, then check
   Render deploy status. Open https://tourflight.fly/seo/hotels/history/ for the new histories.

ZIP Extract করে hotel-guides.js, hotel-heritage/ এবং public/ আগের
Tourflight ফোল্ডারে কপি করুন। একই নামের ফাইল Replace করুন। ছবিগুলো আগের ছবির ফোল্ডারেই যোগ হবে। GitHub Desktop-এ Commit করে Push origin চাপুন।

Edit a city guide
-----------------
Guide files are grouped by region and country. Examples:

  hotel-heritage/middle-east/ae/dubai.json
  hotel-heritage/asia/bd/dhaka.json
  hotel-heritage/europe/gb/london.json
  hotel-heritage/features/dagestan.json
  hotel-heritage/europe/ru/makhachkala.json

Edit summary, focus, historyTitle, history, chapters, walk and stay for
the city text.
Edit a hotel’s story and nearby fields for its background and local visits.
Hotels are matched using their exact listing name. Keep the city and
listing fields as they appear in the directory, and use optional heading
and name fields for visitor-facing spellings. Add sources for new claims.
When editing a guide, update its revised date in YYYY-MM-DD format.

Images are in public/hotel-guide-images/. The photo block in each guide
holds its filename, actual width and height, alt text, caption, creator,
license and original Wikimedia Commons file page. Keep the credit and
license linked when reusing a photo. The existing copies were resized
and converted to progressive JPEG. Use the same filename or update the
photo block if an image changes. Commit and redeploy after making edits.

Translated guides and search
----------------------------
Existing English article URLs are the source-page URLs. Other languages
use /seo/hotels/lang/<language>/<article-name>/, for example:
  https://tourflight.fly/seo/hotels/lang/bn/dagestan/
  https://tourflight.fly/seo/hotels/lang/bn/feni/
  https://tourflight.fly/seo/hotels/lang/ru/dagestan/

The language index lets visitors search in that language. Reviewed
translations have their own URLs, canonical tags, linked language
alternates, metadata, server-rendered text and sitemap entries.

To add a translation, copy a JSON file under
hotel-heritage/localized/<language>/. Set original to the exact existing
English article URL path. Translate the title, summary, history, sections,
hotel profiles, local photo captions and travel notice when present.
Keep the exact listing field for each hotel. Use actual local place
names and search spellings in aliases. Do not put partial translations
or blank articles in this folder. Add translated interface labels to
guide-languages.json before adding a supported language folder.

Attractions in each existing English city guide use the explore field.
The stops field in a hotel lists places to plan from that hotel. Mention
separate transfers in nearby when a place is outside the immediate area.

Links in article paragraphs
---------------------------
The editorialLinks field is available in city, regional and translated
articles. Use section: chapter-0 for the first history chapter, walk for
the sightseeing section, or stay for the accommodation section. Give
each entry a descriptive label and an existing Tourflight guide path
or HTTPS source URL. The article puts the link alongside the relevant
paragraph. Internal links choose the matching translation when present
and otherwise label the English destination.

These links are for contextual reading and sources. They are separate
from paid ads and booking controls. If you enable Auto ads, use the
AdSense preview to inspect placements beside article links and exclude
areas where a placement interferes with navigation.

Dedicated history articles
--------------------------
Edit hotel-heritage/features/history-topics.json to update the detailed
articles. Each topic records its original city or regional guide, its
sources and its localized editions. English topic URLs start with
/seo/hotels/history/. The Bengali editions are listed in the Bengali
guide hub and have matching language alternates.

Each article has an HTML table of contents populated from its headings.
The Continue reading panel uses the same editorial links as the article,
with the reader's language preferred where an edition is available.
Keep source links and contextual reading separate from booking actions
and review AdSense Auto ads placement with the AdSense preview.

Google AdSense Auto ads
----------------------
The template accepts one shared publisher ID without editing each article.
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
57 English city guides and one separate Dagestan guide. There are also
five detailed histories each in English and Bengali, as well as 15
localized editions in Bengali, Arabic, Russian, French, Japanese and
Spanish. There are 59
matched hotel profiles. The city and regional guides use 63 photographs,
including the 22 photos in this ZIP. Dagestan includes archive imagery,
location photos, solo and group planning and dated travel advisory links.
Feni groups ten documented places by six separate upazilas.
The guide uses headings and jump links for Gimry, Akhulgo, Gunib,
Derbent and practical planning.
The full directory is expandable at the end of a guide. Other destinations
remain available as directory pages. Only the editorial city URLs are eligible for indexing
and the optional ad snippet. Directory-only city pages and pagination
use noindex,follow. Existing city and country URLs continue to redirect
to their regional counterparts.
