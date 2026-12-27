# Code to Video

[Open the interactive studio](https://codewithimanshu.github.io/code-to-video/) · [Explore the Build Room](https://codewithimanshu.github.io/codewithimanshu/)

![The second cashier, a queue simulator](preview.png)

How much waiting time does a second cashier save? Turn twelve arrivals into a twelve-second, captioned video. The default example cuts average waiting time from 16.5 to 2.5 minutes.

## Make your first video

1. Open `index.html` or the hosted studio. There is no build step.
2. Set arrival and service times. Both simulations use the same shoppers. Numbered circles wait in line, the small meter tracks checkout progress, and a check marks each completed order.
3. Scrub to the start. Press **Play** to watch both lines. **Narrate preview** reads the captions using the browser’s speech service when available.
4. Click **Export 1080p video**. Keep the tab visible for twelve seconds. The browser records the canvas with burned-in captions. Speech is for preview only and the downloaded file is silent.
5. If automatic download is blocked, use **Download video again**. The recorder prefers WebM and falls back to MP4 on compatible browsers. Use a current Chromium browser if canvas recording is unavailable.

## Change the story

In [studio.js](studio.js), `queue` assigns each arrival to the next free cashier. Waiting time ends when service begins. The two labels show the average for all twelve shoppers, including people who never wait. The simulation compresses the entire run into ten seconds and holds the result for two more.

Set arrivals to five minutes and service to five minutes. Both queues have zero wait. Now increase service to eight minutes. The single cashier falls behind by three minutes per shopper, while two cashiers can still keep up. Edit `model.captions` to change the script and `draw` to restyle each frame.

## Test locally

With Node.js 22 or newer, run `npm install`, `npx playwright install chromium`, then `npm test`. Tests check three viewport sizes, known queue outcomes, playback controls and the dimensions of the downloaded recording. Set `PREVIEW=1` to regenerate the README screenshot.

Himanshu Kumar · [GitHub](https://github.com/codewithimanshu) · [LinkedIn](https://www.linkedin.com/in/codewithimanshu) · [Instagram](https://instagram.com/codewithimanshu)
