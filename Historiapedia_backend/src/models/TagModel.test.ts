import * as model from "./TagModel.js";
import * as tagTypeModel from "./TagTypeModel.js";
import * as contentPageModel from "./ContentPageModel.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import { logger } from "../logger.js";

let mongod: MongoMemoryServer;
const dbName = "tag_db_tests";

const testName1 = "test_name";
const testName2 = "test_name_2";
const testName3 = "test_name_3";
const typeName1 = "type_1";
const typeName2 = "type_2";

beforeAll(async () => {
    // This will create a new instance of "MongoMemoryServer" and automatically start it
    mongod = await MongoMemoryServer.create();
    logger.info("Mock Database started");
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
});


// ----------------------------
//#region Add Tag tests

test("Add Tag to database", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Add a Tag to the database
    const createdTag = await model.createTag(testName1, typeName1);

    // Ensure that the returned Tag has the right values
    expect(createdTag.name).toBe(testName1);
    expect(createdTag.type).toBe(typeName1);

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
    await model.createTag(testName1, typeName1);
    await model.createTag(testName2, typeName1);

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

test("Fail to add Tag to db: empty name", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure an error is thrown when the name inputted is empty
    await expect(async () => {
        await model.createTag("", typeName1);
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag to db: empty type", async () => {
    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure an error is thrown when the type inputted is empty
    await expect(async () => {
        await model.createTag(testName1, "");
    }).rejects.toThrow(InvalidInputError);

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
    await model.createTag(testName1, typeName1);

    // Ensure an error is thrown when trying to create a new tag with the same name (try both tag types)
    await expect(async () => {
        await model.createTag(testName1, typeName1);
    }).rejects.toThrow(InvalidInputError);
    await expect(async () => {
        await model.createTag(testName1, typeName2);
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the database only has one entry
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
});

test("Fail to add Tag to db: invalid type", async () => {
    // Ensure an error is thrown when there are no Tag Types in the database
    await expect(async () => {
        await model.createTag(testName1, typeName1);
    }).rejects.toThrow(InvalidInputError);

    // Create Tag Type in the database
    await tagTypeModel.createTagType(typeName1);

    // Ensure an error is thrown when the type inputted is invalid
    await expect(async () => {
        await model.createTag(testName1, typeName2);
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the tag database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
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
    const result = await model.getTag(testName1);
    const result2 = await model.getTag(testName2);

    // Ensure that the data retrieved is correct
    expect(result).toBeTruthy();
    expect(result?.name).toBe(testName1);
    expect(result?.type).toBe(typeName1);
    expect(result2).toBeTruthy();
    expect(result2?.name).toBe(testName2);
    expect(result2?.type).toBe(typeName1);
});

test("Get Tag: non-existent returns null", async () => {
    // Try and get a value from an empty database
    const result = await model.getTag(testName1);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });

    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Get a non-existent Tag from the non-empty database
    const result2 = await model.getTag(testName2);

    // Ensure that both requests returned null
    expect(result).toBeNull();
    expect(result2).toBeNull();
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
    const allTags = await model.getAllTags();

    // Ensure all the data correctly retrieved
    expect(allTags.length).toBe(3);
    expect(allTags[0].name).toBe(testName1);
    expect(allTags[0].type).toBe(typeName1);
    expect(allTags[1].name).toBe(testName2);
    expect(allTags[1].type).toBe(typeName1);
    expect(allTags[2].name).toBe(testName3);
    expect(allTags[2].type).toBe(typeName2);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allTags[0].name);
    expect(results[0].type).toBe(allTags[0].type);
    expect(results[1].name).toBe(allTags[1].name);
    expect(results[1].type).toBe(allTags[1].type);
    expect(results[2].name).toBe(allTags[2].name);
    expect(results[2].type).toBe(allTags[2].type);
});

test("Get All Tags: database empty", async () => {
    // Get all tags
    const allTags = await model.getAllTags();

    //Ensure received an empty array
    expect(allTags.length).toBe(0);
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
    const allTags = await model.getTagsByType(typeName1);

    // Ensure all the data correctly retrieved
    expect(allTags.length).toBe(2);
    expect(allTags[0].name).toBe(testName1);
    expect(allTags[0].type).toBe(typeName1);
    expect(allTags[1].name).toBe(testName2);
    expect(allTags[1].type).toBe(typeName1);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allTags[0].name);
    expect(results[0].type).toBe(allTags[0].type);
    expect(results[1].name).toBe(allTags[1].name);
    expect(results[1].type).toBe(allTags[1].type);
});

test("Get Tags by Type: no tags of that type", async () => {
    // Get tags by type from empty database
    const tags = await model.getTagsByType(typeName1);

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Get tags by type from non-empty database
    const tags2 = await model.getTagsByType(typeName2);

    //Ensure both arrays are empty
    expect(tags.length).toBe(0);
    expect(tags2.length).toBe(0);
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
    const oldTag = await model.updateTagName(testName1, testName3);

    // Ensure all the data is correct
    expect(oldTag.name).toBe(testName1);
    expect(oldTag.type).toBe(typeName1);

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

    // Update Tag
    await model.updateTagName(testName1, testName2);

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
    const oldTag = await model.updateTagType(testName1, typeName2);

    // Ensure all the data is correct
    expect(oldTag.name).toBe(testName1);
    expect(oldTag.type).toBe(typeName1);

    const cursor = await model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    expect(results[0].name).toBe(testName1);
    expect(results[0].type).toBe(typeName2);
    expect(results[1].name).toBe(testName2);
    expect(results[1].type).toBe(typeName1);
});

test("Fail to update Tag name: can't find Tag", async () => {
    // Fail to update tag when database empty
    await expect(async () => {
        await model.updateTagName(testName1, testName2);
    }).rejects.toThrow();

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update non-existent tag
    await expect(async () => {
        await model.updateTagName(testName2, testName3);
    }).rejects.toThrow();
});

test("Fail to update Tag name: new tag name already exists", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });
    await model.getCollection().insertOne({ name: testName2, type: typeName1 });

    // Fail to update tag name to one that already exists
    await expect(async () => {
        await model.updateTagName(testName1, testName2);
    }).rejects.toThrow();
});

test("Fail to update Tag Type: can't find Tag", async () => {
    // Fail to update tag when database empty
    await expect(async () => {
        await model.updateTagType(testName1, typeName1);
    }).rejects.toThrow();

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update non-existent tag
    await expect(async () => {
        await model.updateTagType(testName2, typeName1);
    }).rejects.toThrow();
});

test("Fail to update Tag Type: new tag type is invalid", async () => {
    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Fail to update tag type to one that doesn't exists
    await expect(async () => {
        await model.updateTagType(testName1, typeName2);
    }).rejects.toThrow();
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
    let deletedTag = await model.deleteTag(testName1);

    // Ensure all the data is correct
    expect(deletedTag.name).toBe(testName1);
    expect(deletedTag.type).toBe(typeName1);

    let cursor = model.getCollection().find();
    let results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);
    expect(results[0].type).toBe(typeName1);

    // Delete the second tag
    deletedTag = await model.deleteTag(testName2);

    // Ensure all the data is correct
    expect(deletedTag.name).toBe(testName2);
    expect(deletedTag.type).toBe(typeName1);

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
    await model.deleteTag(testName1);

    // Ensure all the data is correct
    const updatedArticle = await contentPageModel.getArticle(testName3);
    expect(updatedArticle.tags.length).toBe(0);
})

test("Fail to delete Tag: Tag doesn't exist", async () => {
    // Try to delete a Tag from empty database
    await expect(async () => {
        await model.deleteTag(testName1);
    }).rejects.toThrow();

    // Create a Tag Type in the database
    await tagTypeModel.getCollection().insertOne({ name: typeName1 });
    // Add Tag to the database
    await model.getCollection().insertOne({ name: testName1, type: typeName1 });

    // Try to delete a non-existent Tag from the database
    await expect(async () => {
        await model.deleteTag(testName2);
    }).rejects.toThrow();
});
//#endregion