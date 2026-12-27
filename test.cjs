const { chromium } = require('playwright'),
  assert = require('node:assert/strict'),
  fs = require('fs');
(async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  try {
    for (const width of [1280, 390, 320]) {
      const page = await browser.newPage({
        viewport: { width, height: 850 },
        offline: true,
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(
        require('url').pathToFileURL(require('path').resolve('index.html'))
          .href,
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.match(await page.innerText('#result'), /16.5 to 2.5/);
      if (width === 1280 && process.env.PREVIEW)
        await page.screenshot({ path: 'preview.png' });
      await page.click('#play');
      await page.waitForFunction(
        () => +document.getElementById('scrub').value > 4.2,
      );
      await page.click('#play');
      await page.locator('#arrival').press('End');
      assert.match(await page.innerText('#result'), /Neither/);
      await page.locator('#service').press('End');
      assert.match(await page.innerText('#result'), /16.5 to 0.0/);
      if (width === 1280) {
        const [dl] = await Promise.all([
          page.waitForEvent('download', { timeout: 60000 }),
          page.click('#export'),
        ]);
        const path = await dl.path();
        assert(fs.statSync(path).size > 5000);
        const dimensions = await page.evaluate(async () => {
          const video = document.createElement('video');
          video.src = document.querySelector('#save').href;
          await video.play();
          return [video.videoWidth, video.videoHeight];
        });
        assert.deepEqual(dimensions, [1920, 1080]);
        console.log(
          'PASS download and playback',
          dimensions,
          fs.statSync(path).size,
        );
      }
      assert.deepEqual(errors, []);
      console.log('PASS layout and simulation', width);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
