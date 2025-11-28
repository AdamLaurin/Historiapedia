import * as model from "../models/TagTypeModel.js";
import * as tagModel from "../models/TagModel.js";
import * as userModel from "../models/UsersModel.js";
import * as credentialsModel from "../models/UserCredentialsModel.js";
import { InvalidInputError } from "../models/InvalidInputError.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import app from "../app.js";
import supertest from "supertest";
import { logger } from "../logger.js";

const testRequest = supertest.agent(app);
let mongod: MongoMemoryServer;
const dbName = "tag_db_tests";

const testName1 = "test_name";
const testName2 = "test_name_2";
const testName3 = "test_name_3";

beforeAll(async () => {
    // Create a new instance of "MongoMemoryServer"
    mongod = await MongoMemoryServer.create();
    logger.info("Mock Database started");

    const url: string = mongod.getUri();
    await userModel.initialize(dbName, true, url);
    await credentialsModel.initialize(dbName, true, url);
    await userModel.createUser("admin", "a", "a", "admin123");
    await userModel.updateUserRole("admin", "admin");
});

afterAll(async () => {
    await mongod.stop(); // Stop the MongoMemoryServer
    logger.info("Mock Database stopped");
});

beforeEach(async () => {
    const url: string = mongod.getUri();
    try {
        await model.initialize(url, dbName, true);
        await tagModel.initialize(url, dbName, true);

        await testRequest.post("/session/login").send({
            username: "admin",
            password: "admin123"
        });
    } catch (err: unknown) {
        if (err instanceof Error) {
            logger.error(err.message);
        } else {
            logger.error("An unknown error occurred.");
        }
    }
});

vi.setConfig({ testTimeout: 5_000 })

afterEach(async () => {
    await model.close();
    await tagModel.close();
    await testRequest.get("/session/logout");
});


// ----------------------------
//#region Add Tag Type tests

test("Add Tag Type to database", async () => {
    // Create a Tag Type in the database
    const createdTagType = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(createdTagType.status).toBe(200);

    // Ensure that the returned Tag Type has the right name
    expect(createdTagType.body.name).toBe(testName1);

    // Ensure that there is only one Tag Type in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    // Ensure the entry in the database has the proper data
    expect(results[0].name).toBe(testName1);
});

test("Add two Tag Types to database", async () => {
    // Create Tag Types in the database
    const createdTagType = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(createdTagType.status).toBe(200);
    const createdTagType2 = await testRequest.post("/tagTypes").send({
        name: testName2
    });
    expect(createdTagType2.status).toBe(200);

    // Ensure that there are two Tag Types in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    // Ensure the entries in the database have the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[1].name).toBe(testName2);
});

test("Fail to add Tag Type to db: unauthorized user", async () => {
    // Sign out user
    await testRequest.get("/session/logout");

    const response = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(response.status).toBe(401);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag Type to db: empty name", async () => {
    // Ensure 400 returned when the name inputted is empty
    const response = await testRequest.post("/tagTypes").send({
        name: ""
    });
    expect(response.status).toBe(400);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag Type to db: name already exists", async () => {
    // Create a Tag Type in the database
    const response = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(response.status).toBe(200);

    // Ensure an error is thrown when trying to create a new tag with the same name
    const response2 = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(response2.status).toBe(400);

    // Ensure that the database only has one entry
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
});

test("Fail to add Tag Type: Database connection failure", async () => {
    // Close database connection before trying to create tag type
    await model.close();
    const response = await testRequest.post("/tagTypes").send({
        name: testName1
    });
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Get Tag Type tests

test("Get Tag Type by name", async () => {
    // Create Tag Types in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Get Tag Types by name
    const response = await testRequest.get(`/tagTypes/byName/${testName1}`);
    const response2 = await testRequest.get(`/tagTypes/byName/${testName2}`);
    expect(response.status).toBe(200);
    expect(response2.status).toBe(200);

    // Ensure that the data retrieved is correct
    expect(response.body.name).toBe(testName1);
    expect(response2.body.name).toBe(testName2);
});

test("Get Tag Type by name: not signed in", async () => {
    // Create Tag Types in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Get Tag Types by name
    const response = await testRequest.get(`/tagTypes/byName/${testName1}`);
    const response2 = await testRequest.get(`/tagTypes/byName/${testName2}`);
    expect(response.status).toBe(200);
    expect(response2.status).toBe(200);

    // Ensure that the data retrieved is correct
    expect(response.body.name).toBe(testName1);
    expect(response2.body.name).toBe(testName2);
});

test("Get Tag Type: non-existent returns null", async () => {
    // Try and get a value from an empty database
    const response = await testRequest.get(`/tagTypes/byName/${testName1}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Get a non-existent Tag Type from the non-empty database
    const response2 = await testRequest.get(`/tagTypes/byName/${testName2}`);
    expect(response2.status).toBe(400);
});

test("Get All Tag Types", async () => {
    // Create Tag Types in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Get all tag types
    const response = await testRequest.get(`/tagTypes/all`);
    expect(response.status).toBe(200);

    // Ensure all the data correctly retrieved
    expect(response.body.tagTypes.length).toBe(2);
    expect(response.body.tagTypes[0].name).toBe(testName1);
    expect(response.body.tagTypes[1].name).toBe(testName2);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(response.body.tagTypes[0].name);
    expect(results[1].name).toBe(response.body.tagTypes[1].name);
});

test("Get All Tag Types: database empty", async () => {
    // Get all tag types
    const response = await testRequest.get(`/tagTypes/all`);
    expect(response.status).toBe(200);

    //Ensure received an empty array
    expect(response.body.tagTypes.length).toBe(0);
});

test("Fail to get Tag Type: Database connection failure", async () => {
    // Close database connection before trying to get tag type
    await model.close();
    const response = await testRequest.get(`/tagTypes/byName/${testName1}`);
    expect(response.status).toBe(500);
});

test("Fail to get All Tag Types: Database connection failure", async () => {
    // Close database connection before trying to get all tag types
    await model.close();
    const response = await testRequest.get(`/tagTypes/all`);
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Update Tag Type tests

test("Update a Tag Type", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Update Tag Type
    const response = await testRequest.put(`/tagTypes/${testName1}/${testName3}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    expect(response.body.name).toBe(testName1);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    expect(results[0].name).toBe(testName3);
    expect(results[1].name).toBe(testName2);
});

test("Update a Tag Type: Tags updated", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });
    // Add Tag to the database
    await tagModel.getCollection().insertOne({ name: testName1, type: testName1 });
    await tagModel.getCollection().insertOne({ name: testName2, type: testName1 });
    await tagModel.getCollection().insertOne({ name: testName3, type: testName2 });

    // Update Tag Type
    const response = await testRequest.put(`/tagTypes/${testName1}/${testName3}`);
    expect(response.status).toBe(200);

    // Ensure all the Tags updated correctly (and those which weren't meant to update didn't)
    const cursor = tagModel.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(3);

    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(testName3);
    expect(results[1].name).toBe(testName2);
    expect(results[1].type).toBe(testName3);
    expect(results[2].name).toBe(testName3);
    expect(results[2].type).toBe(testName2);
});

test("Fail to update Tag Type: unauthorized user", async () => {
    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Fail to update tag type
    const response2 = await testRequest.put(`/tagTypes/${testName1}/${testName3}`);
    expect(response2.status).toBe(401);
});

test("Fail to update Tag Type: doesn't exist", async () => {
    // Fail to update tag when database empty
    const response = await testRequest.put(`/tagTypes/${testName1}/${testName3}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Fail to update non-existent tag type
    const response2 = await testRequest.put(`/tagTypes/${testName2}/${testName3}`);
    expect(response2.status).toBe(400);
});

test("Fail to update Tag Type: new Tag Type name already exists", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });
    // Add Tag to the database
    await tagModel.getCollection().insertOne({ name: testName1, type: testName1 });

    // Fail to update tag type to one that already exists
    const response = await testRequest.put(`/tagTypes/${testName1}/${testName2}`);
    expect(response.status).toBe(400);

    // Tags and Tag Types do not update
    const cursor = tagModel.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(testName1);

    const cursor2 = model.getCollection().find();
    const results2 = await cursor2.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results2.length).toBe(2);
    expect(results2[0].name).toBe(testName1);
    expect(results2[1].name).toBe(testName2);
});

test("Fail to update Tag Type: Database connection failure", async () => {
    // Close database connection before trying to update tag type
    await model.close();
    const response = await testRequest.put(`/tagTypes/${testName1}/${testName2}`);
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Delete Tag tests

test("Delete a Tag Type", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Delete one tag type
    const response = await testRequest.delete(`/tagTypes/${testName1}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    expect(response.body.name).toBe(testName1);

    let cursor = model.getCollection().find();
    let results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);

    // Delete the second tag type
    const response2 = await testRequest.delete(`/tagTypes/${testName2}`);
    expect(response2.status).toBe(200);

    // Ensure all the data is correct
    expect(response2.body.name).toBe(testName2);

    cursor = model.getCollection().find();
    results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to delete Tag Type: existing Tags rely on the Tag Type", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    // Add Tag to the database
    await tagModel.getCollection().insertOne({ name: testName2, type: testName1 });

    // Attempt to delete the Tag Type
    const response = await testRequest.delete(`/tagTypes/${testName1}`);
    expect(response.status).toBe(400);

    // Ensure Tag and Tag Type not deleted
    const cursor = tagModel.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe(testName2);
    expect(results[0].type).toBe(testName1);

    const cursor2 = model.getCollection().find();
    const results2 = await cursor2.toArray();
    expect(Array.isArray(results2)).toBe(true);
    expect(results2.length).toBe(1);
    expect(results2[0].name).toBe(testName1);
})

test("Fail to delete Tag Type: unauthorized user", async () => {
    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Try to delete a Tag Type from the database
    const response2 = await testRequest.delete(`/tagTypes/${testName1}`);
    expect(response2.status).toBe(401);

    // Ensure data is as expected
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe(testName1);
});

test("Fail to delete Tag Type: Tag Type doesn't exist", async () => {
    // Try to delete a Tag Type from empty database
    const response = await testRequest.delete(`/tagTypes/${testName1}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Try to delete a non-existent Tag from the database
    const response2 = await testRequest.delete(`/tagTypes/${testName2}`);
    expect(response2.status).toBe(400);

    // Ensure data is as expected
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe(testName1);
});

test("Fail to delete Tag Type: Database connection failure", async () => {
    // Close database connection before trying to delete tag type
    await model.close();
    const response = await testRequest.delete(`/tagTypes/${testName1}`);
    expect(response.status).toBe(500);
});
//#endregion