import "vitest-puppeteer";
import "expect-puppeteer";
import { beforeEach } from "node:test";
import { beforeAll, expect, test } from "vitest";
// import { Dialog } from "puppeteer";
const homePage = "http://localhost:5173/";
const aricleCreationPage ="http://localhost:5173/page/new"
const readAllPage ="http://localhost:5173/page/allPages"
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

beforeEach(async() => {
    await page.goto(homePage, {waitUntil: "domcontentloaded"});
});

// test ("Add Article UI test success", async() => {
//     await page.goto(aricleCreationPage, {waitUntil: "domcontentloaded"});

//     let message = "";
//     page.on('dialog', async (dialog: Dialog) => {
//         message = dialog.message();
//         await dialog.dismiss();
//     });

//     // Fill the form
//     await page.type('#articleName', "The Emu War");
//     await page.type('#articleParagraph', "Funni Birb War");
//     // await page.evaluate(() => {
//     //     const button = document.querySelector("form .create") as HTMLButtonElement;
//     //     button.click();
//     // });
//     await page.click("form .create");
//     await new Promise(resolve => setTimeout(resolve, 1000));

//     expect(message).toContain("success");
// },10000);

test("Add Article UI test success", async () => {
    await page.goto(aricleCreationPage, { waitUntil: "domcontentloaded" });

    // Fill out the title
    await page.type("#articleName", "Test Article");

    // Fill out the paragraph
    await page.type("#articleParagraph", "This is a test article created by an E2E test.");

    // Enter tags
    await page.type("#articleTags", "Testing, E2E");

    // // Submit the form
    // await page.click("form .create");

    await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        await page.evaluate(() => {
            const button = document.querySelector("form .create") as HTMLButtonElement;
            button.click();
        })
    ]);
    await page.waitForSelector("h1");
    const heading = await page.$eval("h1", (el) => el.textContent);

    expect(heading).toContain("Test Article");
},35000);

test ("Read All Articles UI test success", async() => {
    await page.goto(readAllPage, {waitUntil: "domcontentloaded"});


    await page.waitForSelector(".allArticles .articleEntries", { timeout: 10000 });
    const articleEntries = await page.$$eval(".articleEntries", (nodes) =>
        nodes.map((n) => n.textContent)
    );

    // console.log(articleEntries.length);
    // console.log(articleEntries);
    expect(articleEntries.length).toBeGreaterThan(0);
});

test ("Read All Articles UI navigate to details page test success", async() => {
    await page.goto(readAllPage, {waitUntil: "domcontentloaded"});

    await page.waitForSelector(".articleEntries a");
    
    //await page.click(".articleEntries a");
    //await page.waitForNavigation({waitUntil: "domcontentloaded"});

    await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        await page.evaluate(() => {
            const link = document.querySelector(".articleEntries a") as HTMLButtonElement;
            link.click();
        })
    ]);

    const url = page.url();

    await page.waitForSelector("h1");
    const heading = await page.$eval("h1", (el) =>el.textContent);

    


    expect(url).toBe("http://localhost:5173/page/Battle%20of%20Cannae");
    expect(heading).toBe("Battle of Cannae");
});