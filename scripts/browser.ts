import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const app = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const errors: string[] = [];
try {
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
    });
    page.on("pageerror", (err) => errors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.setDefaultTimeout(4000);
    await page.goto(app.resolvedUrls!.local[0]);
    const click = async (name: string) =>
      page.getByText(name, { exact: true }).first().click();
    const title = async (name: string) =>
      page.getByTitle(name, { exact: true }).first().click();
    const close = () => page.keyboard.press("Escape");
    const nav = async (name: string) => {
      if (width < 1000) await title("Menu");
      await click(name);
    };
    const h = page.locator("h1");
    assert.equal(await h.textContent(), "The First Temple");
    await click("Explore event");
    await page.locator(".tier1").first().waitFor();
    await click("Video Explainers & Analysis");
    assert.equal(await page.locator(".tier1").count(), 0);
    await page.locator(".tier4 a").first().waitFor();
    await close();
    await title("Bookmark event");
    await title("Saved events");
    await page.locator(".result").first().click();
    await click("Modern");
    const year = page.getByRole("slider");
    await year.focus();
    await year.press("ArrowRight");
    assert.equal(await year.inputValue(), "1882");
    await year.press("Space");
    await page.getByTitle("Pause", { exact: true }).waitFor();
    await year.press("Space");
    await title("Search atlas");
    await page.locator("dialog input").fill("October 7, 2023");
    await page.locator(".result").first().click();
    assert.equal(await h.textContent(), "October 7, 2023");
    await click("Explore event");
    assert.ok((await page.locator(".tier1 a").count()) >= 9);
    await close();
    for (let i = 0; i < 3; i++) {
      await nav("Guided Journeys");
      await page.locator(".story-tile").nth(i).click();
      const prev = await h.textContent();
      await title("Next event");
      assert.notEqual(prev, await h.textContent());
      if (i === 1)
        await page.locator(".route").first().waitFor({ state: "attached" });
      await title("Exit journey");
    }
    await nav("What Israel Is Up Against");
    await click("Compare all frameworks");
    await page.locator(".matrix button").last().click();
    await click("Claim vs. Primary Record");
    await page.locator(".comparison").waitFor();
    await click("Trends");
    for (let i = 0; i < 5; i++) {
      if (width >= 1000) await page.locator(".selector button").nth(i).click();
      else await page.locator(".choose").selectOption(String(i));
      await page.locator(".chart button").first().click();
      assert.ok((await page.locator(".chart button").count()) >= 1);
    }
    await click("Data table");
    await page.locator("table.data-table th").first().waitFor();
    await close();
    // Verify 1967 Six-Day War population benchmark & unique Sinai label
    await title("Search atlas");
    await page.locator("dialog input").fill("Six-Day War");
    await page.locator(".result").first().click();
    assert.equal(await h.textContent(), "The Six-Day War");
    if (width >= 760) {
      const popText = await page.locator(".population").textContent();
      assert.ok(popText?.includes("1967"), `Expected 1967 in ${popText}`);
    }
    const sinaiLabels = await page.locator(".label", { hasText: /^Sinai$/i }).count();
    assert.ok(sinaiLabels <= 1, `Duplicate Sinai labels: ${sinaiLabels}`);
    await page.locator(".brand").click();
    assert.equal(await page.locator(".track i").count(), 43);
    assert.ok((await page.locator(".eventlist").textContent())?.includes("of 90"));
    if (width < 1000) await page.locator(".layer-title").click();
    await page.getByRole("switch", { name: "Battles" }).click();
    assert.equal(await page.locator(".track i").count(), 28);
    assert.ok(
      (await page.locator(".eventlist").textContent())?.includes("of 72 filtered"),
    );
    await page.getByRole("switch", { name: "Religions" }).click();
    assert.notEqual(await h.textContent(), "The First Temple");
    for (const name of ["Empires", "Edicts", "Migrations"]) {
      await page.getByRole("switch", { name }).click();
    }
    assert.equal(await page.locator(".track i").count(), 0);
    assert.equal(
      await page.locator('.transport button[title="Next event"]').isDisabled(),
      true,
    );
    await page.locator(".layer-title").click();
    await title("Zoom in");
    await title("Recenter map");
    await page.locator(".brand").click();
    assert.equal(await page.locator(".track i").count(), 43);
    const timing = await page.evaluate(async () => {
      const input = document.querySelector("input")!;
      const set = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!;
      const samples: number[] = [];
      let previous = performance.now();
      for (let i = 0; i < 60; i++) {
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        samples.push(now - previous);
        previous = now;
        set.call(input, -1199 + i * 51);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return Math.round(1000 / samples.sort((a, b) => a - b)[30]);
    });
    console.log(
      width +
        "×" +
        height +
        " passed, median frame rate while scrubbing: " +
        timing +
        " fps",
    );
    await page.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  app.httpServer.close();
}
