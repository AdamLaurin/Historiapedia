import "vitest-puppeteer";
import "expect-puppeteer";
import { Dialog } from "puppeteer";
import { beforeAll, beforeEach, expect, test } from "vitest";

// These are Adam's tests for the tag page

const home = "http://localhost:5173/page/home";
const loginPage = "http://localhost:5173/login";

beforeAll(async () => {
    await page.goto(loginPage, { waitUntil: "domcontentloaded" });

    await page.type('#loginUsername', "admin");
    await page.type('#loginPassword', "Admin123@");

    await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        await page.evaluate(() => {
            const button = document.querySelector("#loginSubmit") as HTMLButtonElement;
            button.click();
        })
    ]);
});

beforeEach(async () => {
    await page.goto(home, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#newTagNavBtn", { visible: true });
    await page.evaluate(() => {
        const button = document.querySelector("#newTagNavBtn") as HTMLButtonElement;
        button.click();
    });
});


test("Create a tag: success!", async () => {
    // Setup dialogue listener for the alert popup
    let message = "womp womp";
    page.on('dialog', (dialog: Dialog) => {
        message = dialog.message();
    })

    // Fill the form
    await page.type('#createTag-Name', "The Great Emu War");
    await page.type('#createTag-Type', "Wars");
    await page.evaluate(() => {
        const button = document.querySelector("#createTag-Submit") as HTMLButtonElement;
        button.click();
    });
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check the alert message
    expect(message).toContain("success");

}, 10000);

test("Create a tag: failure, tag type invalid", async () => {
    // Setup dialogue listener for the alert popup
    let message = "womp womp";
    page.on('dialog', (dialog: Dialog) => {
        message = dialog.message();
    })

    // Fill the form
    await page.type('#createTag-Name', "SomeOtherThing");
    await page.type('#createTag-Type', "SomethingThatDoesn'tExist");
    await page.evaluate(() => {
        const button = document.querySelector("#createTag-Submit") as HTMLButtonElement;
        button.click();
    });
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Check the alert message
    expect(message).toContain("invalid");
}, 10000);

test("Get tag: Success", async () => {
    await page.goto("http://localhost:5173/page/tag/Trebuchet", { waitUntil: "domcontentloaded" });

    // Extract all the text content on the page
    const text = await page.evaluate(() => document.body.textContent);
    if (!text) throw Error("couldn't get text from page");
    const textLower = text.toLowerCase();


    // Check the alert message
    expect(textLower).toContain("trebuchet");
}, 10000);