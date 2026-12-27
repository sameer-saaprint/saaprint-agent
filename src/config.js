'use strict';
/* इस पूरे app में सिर्फ़ यही एक पता है (secret नहीं; आपके customer पेज में भी यही है). कोई key/password यहाँ नहीं. */
module.exports = {
  APPS_URL: 'https://script.google.com/macros/s/AKfycbxlwHTL2l40wL-ON-cRArvgfHC9gal8XHdimdfl8kXW69fvHF5uk_LN37BIOzDnJITRkQ/exec',
  OWNER_PAGE: '?page=owner',
  MIN_DELAY_S: 2,        // इससे तेज़ कभी नहीं
  MAX_DELAY_S: 30,       // सर्वर कुछ भी कहे, इससे धीमा नहीं
  MAX_BACKOFF_S: 60,     // इंटरनेट बंद हो तो इतना ही धीमा होगा
  FILE_TRIES: 8,         // फाइल न मिल पाए (इंटरनेट) तो इतनी कोशिशें, फिर FAILED
  DONE_KEEP_MS: 24 * 3600 * 1000
};
