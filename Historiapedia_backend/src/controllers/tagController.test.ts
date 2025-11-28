import * as model from "../models/TagModel.js";
import * as tagTypeModel from "../models/TagTypeModel.js";
import * as contentPageModel from "../models/ContentPageModel.js";
import * as userModel from "../models/UsersModel.js";
import * as credentialsModel from "../models/UserCredentialsModel.js";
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
const typeName1 = "type_1";
const typeName2 = "type_2";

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
        await tagTypeModel.initialize(url, dbName, true);
        await contentPageModel.initialize(dbName, true, url);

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
    await tagTypeModel.close();
    await contentPageModel.close();
    await testRequest.get("/session/logout");
});

// ----------------------------
//#region Add Tag tests

test("Add Tag to database", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Add a Tag to the database
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });
    expect(response.status).toBe(200);

    // Ensure that the returned Tag has the right values
    expect(response.body.name).toBe(testName1);
    expect(response.body.type).toBe(typeName1);

    // Ensure that there is only one Tag in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    // Ensure the entry in the database has the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(typeName1);
});

test("Add two Tags to database", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Add Tags to the database
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });
    const response2 = await testRequest.post("/tags").send({
        name: testName2,
        type: typeName1
    });
    expect(response.status).toBe(200);
    expect(response2.status).toBe(200);

    // Ensure that there are two Tags in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    // Ensure the entries in the database have the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(typeName1);
    expect(results[1].name).toBe(testName2);
    expect(results[1].type).toBe(typeName1);
});

test("Fail to add Tag to db: unauthorized user", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // sign out user
    await testRequest.get("/session/logout");

    // Ensure a 400 response is returned when the name inputted is empty
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });
    expect(response.status).toBe(401);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag to db: empty name", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure a 400 response is returned when the name inputted is empty
    const response = await testRequest.post("/tags").send({
        name: "",
        type: typeName1
    });
    expect(response.status).toBe(400);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag to db: empty type", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure a 400 response is returned when the type inputted is empty
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: ""
    });
    expect(response.status).toBe(400);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag to db: name already exists", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);
    await tagTypeModel.createTagType(typeName2);

    // Add a Tag to the database
    await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });

    // Ensure a 400 status is returned when trying to create a new tag with the same name (try both tag types)
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });
    const response2 = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName2
    });
    expect(response.status).toBe(400);
    expect(response2.status).toBe(400);

    // Ensure that the database only has one entry
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
});

test("Fail to add Tag to db: invalid type", async () => {
    // Ensure a 400 status returned when there are no Tag Types in the database
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName1
    });
    expect(response.status).toBe(400);

    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure an error is thrown when the type inputted is invalid
    const response2 = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName2
    });
    expect(response2.status).toBe(400);

    // Ensure that the tag database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag: Database connection failure", async () => {
    // Close database connection before trying to add a tag
    await model.close();
    const response = await testRequest.post("/tags").send({
        name: testName1,
        type: typeName2
    });
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Get Tag tests

test("Get Tag by name", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Add Tags to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Get Tags by name
    const result = await testRequest.get(`/tags/byName/${testName1}`);
    const result2 = await testRequest.get(`/tags/byName/${testName2}`);
    expect(result.status).toBe(200);
    expect(result2.status).toBe(200);

    // Ensure that the data retrieved is correct
    expect(result.body.name).toBe(testName1);
    expect(result.body.type).toBe(typeName1);
    expect(result2.body.name).toBe(testName2);
    expect(result2.body.type).toBe(typeName1);
});

test("Get Tag by name, not signed it", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Add Tags to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Get Tags by name
    const result = await testRequest.get(`/tags/byName/${testName1}`);
    const result2 = await testRequest.get(`/tags/byName/${testName2}`);
    expect(result.status).toBe(200);
    expect(result2.status).toBe(200);

    // Ensure that the data retrieved is correct
    expect(result.body.name).toBe(testName1);
    expect(result.body.type).toBe(typeName1);
    expect(result2.body.name).toBe(testName2);
    expect(result2.body.type).toBe(typeName1);
});

test("Get Tag: non-existent returns 400", async () => {
    // Try and get a value from an empty database
    const result = await testRequest.get(`/tags/byName/${testName1}`);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });

    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Get a non-existent Tag from the non-empty database
    const result2 = await testRequest.get(`/tags/byName/${testName2}`);

    // Ensure that both requests returned null
    expect(result.status).toBe(400);
    expect(result2.status).toBe(400);
});

test("Fail to get Tag: Database connection failure", async () => {
    // Close database connection before trying to get a tag
    await model.close();
    const response = await testRequest.get(`/tags/byName/${testName1}`);
    expect(response.status).toBe(500);
});

test("Get All Tags", async () => {
    // Create Tag Types in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    await tagTypeModel.getCollection().insertOne({ name: typeName2 });

    // Add Tags to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });
    await model.getCollection().insertOne({ name: testName3, type: typeName2 });

    // Get all tags
    const allTags = await testRequest.get("/tags/all");
    expect(allTags.status).toBe(200);

    // Ensure all the data correctly retrieved
    expect(allTags.body.tags.length).toBe(3);
    expect(allTags.body.tags[0].name).toBe(testName1);
    expect(allTags.body.tags[0].type).toBe(typeName1);
    expect(allTags.body.tags[1].name).toBe(testName2);
    expect(allTags.body.tags[1].type).toBe(typeName1);
    expect(allTags.body.tags[2].name).toBe(testName3);
    expect(allTags.body.tags[2].type).toBe(typeName2);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allTags.body.tags[0].name);
    expect(results[0].type).toBe(allTags.body.tags[0].type);
    expect(results[1].name).toBe(allTags.body.tags[1].name);
    expect(results[1].type).toBe(allTags.body.tags[1].type);
    expect(results[2].name).toBe(allTags.body.tags[2].name);
    expect(results[2].type).toBe(allTags.body.tags[2].type);
});

test("Get All Tags: database empty", async () => {
    // Get all tags
    const allTags = await testRequest.get("/tags/all");
    expect(allTags.status).toBe(200);

    //Ensure received an empty array
    expect(allTags.body.tags.length).toBe(0);
});

test("Fail to get all Tags: Database connection failure", async () => {
    // Close database connection before trying to get all tags
    await model.close();
    const response = await testRequest.get(`/tags/all`);
    expect(response.status).toBe(500);
});

test("Get Tags by Type", async () => {
    // Create Tag Types in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    await tagTypeModel.getCollection().insertOne({ name: typeName2 });

    // Add Tags to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });
    await model.getCollection().insertOne({ name: testName3, type: typeName2 });

    // Get tags by type
    const allTags = await testRequest.get(`/tags/byType/${typeName1}`);
    expect(allTags.status).toBe(200);

    // Ensure all the data correctly retrieved
    expect(allTags.body.tags.length).toBe(2);
    expect(allTags.body.tags[0].name).toBe(testName1);
    expect(allTags.body.tags[0].type).toBe(typeName1);
    expect(allTags.body.tags[1].name).toBe(testName2);
    expect(allTags.body.tags[1].type).toBe(typeName1);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allTags.body.tags[0].name);
    expect(results[0].type).toBe(allTags.body.tags[0].type);
    expect(results[1].name).toBe(allTags.body.tags[1].name);
    expect(results[1].type).toBe(allTags.body.tags[1].type);
});

test("Get Tags by Type: no tags of that type", async () => {
    // Get tags by type from empty database
    const tags = await testRequest.get(`/tags/byType/${typeName1}`);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Get tags by type from non-empty database
    const tags2 = await testRequest.get(`/tags/byType/${typeName2}`);

    //Ensure both arrays are empty
    expect(tags.body.tags.length).toBe(0);
    expect(tags2.body.tags.length).toBe(0);
});

test("Fail to get Tags by Type: Database connection failure", async () => {
    // Close database connection before trying to get tags
    await model.close();
    const response = await testRequest.get(`/tags/byType/${typeName1}`);
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Update Tag tests

test("Update a Tag's name", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Update Tag name
    const response = await testRequest.put(`/tags/${testName1}?newName=${testName3}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    expect(response.body.name).toBe(testName1);
    expect(response.body.type).toBe(typeName1);

    const cursor = await model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    expect(results[0].name).toBe(testName3);
    expect(results[0].type).toBe(typeName1);
    expect(results[1].name).toBe(testName2);
    expect(results[1].type).toBe(typeName1);
});

test("Update a Tag's name: Article's types updated", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    // Add an article with the tag
    await contentPageModel.addArticle(testName3, "", [], [testName1]);

    // Update Tag Name
    const response = await testRequest.put(`/tags/${testName1}?newName=${testName2}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    const updatedArticle = await contentPageModel.getArticle(testName3);
    expect(updatedArticle.tags.length).toBe(1);
    expect(updatedArticle.tags[0]).toBe(testName2);
});

test("Update a Tag's type", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    await tagTypeModel.getCollection().insertOne({ name: typeName2 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Update Tag Type
    const response = await testRequest.put(`/tags/${testName1}?newType=${typeName2}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    expect(response.body.name).toBe(testName1);
    expect(response.body.type).toBe(typeName1);

    const cursor = await model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(typeName2);
    expect(results[1].name).toBe(testName2);
    expect(results[1].type).toBe(typeName1);
});

test("Update a Tag's name and type", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    await tagTypeModel.getCollection().insertOne({ name: typeName2 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Update Tag Name and Type
    const response = await testRequest.put(`/tags/${testName1}?newType=${typeName2}&newName=${testName2}`);
    expect(response.status).toBe(200);

    // Ensure all the data is correct
    expect(response.body.name).toBe(testName1);
    expect(response.body.type).toBe(typeName1);

    const cursor = await model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);
    expect(results[0].type).toBe(typeName2);
});

test("Fail to update Tag: unauthorized user", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Fail to update non-existent tag
    const response2 = await testRequest.put(`/tags/${testName1}?newName=${testName3}`);
    expect(response2.status).toBe(401);
});

test("Fail to update Tag name: can't find Tag", async () => {
    // Fail to update tag when database empty
    const response = await testRequest.put(`/tags/${testName1}?newName=${testName3}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update non-existent tag
    const response2 = await testRequest.put(`/tags/${testName2}?newName=${testName3}`);
    expect(response2.status).toBe(400);
});

test("Fail to update Tag name: new tag name already exists", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Fail to update tag name to one that already exists
    const response = await testRequest.put(`/tags/${testName1}?newName=${testName2}`);
    expect(response.status).toBe(400);
});

test("Fail to update Tag Type: can't find Tag", async () => {
    // Fail to update tag when database empty
    const response = await testRequest.put(`/tags/${testName1}?newType=${typeName2}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update non-existent tag
    const response2 = await testRequest.put(`/tags/${testName2}?newType=${typeName1}`);
    expect(response2.status).toBe(400);
});

test("Fail to update Tag Type: new tag type is invalid", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update tag type to one that doesn't exists
    const response = await testRequest.put(`/tags/${testName1}?newType=${typeName2}`);
    expect(response.status).toBe(400);
});

test("Fail to update Tag: no update values provided", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update tag type, no update values provided
    const response2 = await testRequest.put(`/tags/${testName1}`);
    expect(response2.status).toBe(400);
});

test("Fail to update Tag: Database connection failure", async () => {
    // Close database connection before trying to update tag
    await model.close();
    const response = await testRequest.put(`/tags/${testName1}?newName=${typeName2}`);
    expect(response.status).toBe(500);
});
//#endregion


// ----------------------------
//#region Delete Tag tests

test("Delete a Tag", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Delete one tag
    const deletedTag = await testRequest.delete(`/tags/${testName1}`);
    expect(deletedTag.status).toBe(200);

    // Ensure all the data is correct
    expect(deletedTag.body.name).toBe(testName1);
    expect(deletedTag.body.type).toBe(typeName1);

    let cursor = model.getCollection().find();
    let results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);
    expect(results[0].type).toBe(typeName1);

    // Delete the second tag
    const deletedTag2 = await testRequest.delete(`/tags/${testName2}`);
    expect(deletedTag2.status).toBe(200);

    // Ensure all the data is correct
    expect(deletedTag2.body.name).toBe(testName2);
    expect(deletedTag2.body.type).toBe(typeName1);

    cursor = model.getCollection().find();
    results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Delete a Tag: Tag is removed from Articles", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    // Add an article with the tag
    await contentPageModel.addArticle(testName3, "", [], [testName1]);

    // Delete one tag
    const deletedTag = await testRequest.delete(`/tags/${testName1}`);
    expect(deletedTag.status).toBe(200);

    // Ensure all the data is correct
    const updatedArticle = await contentPageModel.getArticle(testName3);
    expect(updatedArticle.tags.length).toBe(0);
})

test("Fail to delete Tag: unauthorized user", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Sign out user
    await testRequest.get("/session/logout");

    // Try to delete a non-existent Tag from the database
    const response2 = await testRequest.delete(`/tags/${testName1}`);
    expect(response2.status).toBe(401);
});

test("Fail to delete Tag: Tag doesn't exist", async () => {
    // Try to delete a Tag from empty database
    const response = await testRequest.delete(`/tags/${testName1}`);
    expect(response.status).toBe(400);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Try to delete a non-existent Tag from the database
    const response2 = await testRequest.delete(`/tags/${testName2}`);
    expect(response2.status).toBe(400);
});

test("Fail to delete Tag: Database connection failure", async () => {
    // Close database connection before trying to delete tag
    await model.close();
    const response = await testRequest.delete(`/tags/${testName1}`);
    expect(response.status).toBe(500);
});
//#endregion