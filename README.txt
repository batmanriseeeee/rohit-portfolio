HOW TO EDIT
1. index.html: replace "Your Name", email, texts, and the Behance/YouTube links.
2. PORTRAIT: your cut-out is assets/portrait.png. To change it, replace that file (transparent PNG).
3. VIDEOS: change each data-video="..." to your YouTube/Vimeo embed link.
   Thumbnails: add style="--img:url(assets/p1.jpg)" to the .thumb div.
4. Colour: change --accent, --bg and --ivory at the top of style.css.
5. Host free: drag this folder onto Netlify Drop, or use GitHub Pages / Cloudflare Pages.

MOLTEN BACKGROUND
Settings are at the bottom of script.js (MoltenMetal(...)). colors / coreColor change the metal colour,
backgroundColor is the base colour, speed changes how fast it flows, brightness and glow change how bright it is.

HEADLINE ANIMATION (headline, name, job title, section titles)
Settings are at the bottom part of script.js (const SPLIT): effect (rise, fade, blur, flip, pop, skew), delay, duration, hover.

SERVICES CAROUSEL
Edit the six <figure class="svc"> cards in index.html (title and text). To use your own photo on a card, add
data-img="assets/services/photo1.jpg" to that figure and put the photo in assets/services/.
Settings are in script.js (const PARALLAX): speed, card size, loop, parallaxIntensity, autoplaySpeed (0 = no drifting).

SOFTWARE ICONS
The icons are in assets/icons/. Replace a file (keep the name, transparent PNG) to change an icon.

WORK VIDEOS
Put video files in assets/videos/ and point a work card at one with data-video="assets/videos/yourfile.mp4".
YouTube / Vimeo embed links still work in the same place. See assets/videos/README.txt.
