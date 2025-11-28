import app from "../app.js";
import supertest from "supertest";
import { logger } from "../logger.js";
import { articleHolds } from "./articleHoldController.js";

let testRequest = supertest.agent(app);

const testArticle = "test"
const testArticle2 = "test2"
const testUser = "user1"
const testUser2 = "user2"

beforeAll(async () => {

});

afterAll(async () => {

});

beforeEach(async () => {
    // Reset the cookies by creating a new instance
    testRequest = supertest.agent(app);
});

vi.setConfig({ testTimeout: 5_000 })

afterEach(async () => {
    if (articleHolds[testArticle])
        delete articleHolds[testArticle];
    if (articleHolds[testArticle2])
        delete articleHolds[testArticle2];
});


// ------------------------
// Hold creation tets
// ------------------------

test("Hold created", async () => {
    // Create a hold
    const response = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response.status).toBe(200);
});

test("Two holds created", async () => {
    // Create holds
    const response = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response.status).toBe(200);
    const response2 = await testRequest.post("/holds").send({
        article: testArticle2,
        user: testUser2
    });
    expect(response2.status).toBe(200);
});

test("Existing hold blocks request by different user", async () => {
    // Create hold
    const response = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response.status).toBe(200);
    // Attempt a new hold on the same article
    const response2 = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser2
    });
    expect(response2.status).toBe(401);
});

test("New user can create a hold once your hold expires", async () => {
    // Create hold
    const response = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response.status).toBe(200);

    // Force hold expiration
    articleHolds[testArticle].expiresAt = new Date(Date.now() - 60000);

    // Attempt a new hold on the same article
    const response2 = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser2
    });
    expect(response2.status).toBe(200);
});

test("Returning to your own hold allows access", async () => {
    // Create hold
    const response = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response.status).toBe(200);
    // Return to the page with hold access
    const response2 = await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    expect(response2.status).toBe(200);
});


// ------------------------
// Hold ping tets
// ------------------------

test("Pinging with a valid cookie", async () => {
    // Create hold
    await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });
    const expiryBefore = articleHolds[testArticle].expiresAt;

    // Ping the page
    const response = await testRequest.get(`/holds/${testArticle}/${testUser}`);
    expect(response.status).toBe(200);

    // Ensure the hold expiry was extended
    expect(articleHolds[testArticle].expiresAt > expiryBefore).toBe(true);
});

test("Pinging with an expired/no cookie", async () => {
    // Create hold
    await testRequest.post("/holds").send({
        article: testArticle,
        user: testUser
    });

    // Remove cookies
    testRequest = supertest.agent(app);

    // Ping the page
    const response = await testRequest.get(`/holds/${testArticle}/${testUser}`);
    expect(response.status).toBe(401);

    // Ensure the hold was removed
    expect(articleHolds[testArticle]).toBeFalsy();
});