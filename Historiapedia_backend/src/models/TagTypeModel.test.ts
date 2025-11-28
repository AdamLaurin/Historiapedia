import * as model from "./TagTypeModel.js";
import * as tagModel from "./TagModel.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import { logger } from "../logger.js";

let mongod: MongoMemoryServer;
const dbName = "tagType_db_tests";

const testName1 = "test_name";
const testName2 = "test_name_2";
const testName3 = "test_name_3";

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
        await tagModel.initialize(url, dbName, true);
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
    await model.close();
});


// ----------------------------
//#region Add Tag Type tests

test("Add Tag Type to database", async () => {
    // Create a Tag Type in the database
    const createdTagType = await model.createTagType(testName1);

    // Ensure that the returned Tag Type has the right name
    expect(createdTagType.name).toBe(testName1);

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
    await model.createTagType(testName1);
    await model.createTagType(testName2);

    // Ensure that there are two Tag Types in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    // Ensure the entries in the database have the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[1].name).toBe(testName2);
});

test("Fail to add Tag Type to db: empty name", async () => {
    // Ensure an error is thrown when the name inputted is empty
    await expect(async () => {
        await model.createTagType("");
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to add Tag Type to db: name already exists", async () => {
    // Create a Tag Type in the database
    await model.createTagType(testName1);

    // Ensure an error is thrown when trying to create a new tag with the same name
    await expect(async () => {
        await model.createTagType(testName1);
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the database only has one entry
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
});
//#endregion


// ----------------------------
//#region Get Tag Type tests

test("Get Tag Type by name", async () => {
    // Create Tag Types in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Get Tag Types by name
    const result = await model.getTagType(testName1);
    const result2 = await model.getTagType(testName2);

    // Ensure that the data retrieved is correct
    expect(result).toBeTruthy();
    expect(result?.name).toBe(testName1);
    expect(result2).toBeTruthy();
    expect(result2?.name).toBe(testName2);
});

test("Get Tag Type: non-existent returns null", async () => {
    // Try and get a value from an empty database
    const result = await model.getTagType(testName1);

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Get a non-existent Tag Type from the non-empty database
    const result2 = await model.getTagType(testName2);

    // Ensure that both requests returned null
    expect(result).toBeNull();
    expect(result2).toBeNull();
});

test("Get All Tag Types", async () => {
    // Create Tag Types in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Get all tag types
    const allTagTypes = await model.getAllTagTypes();

    // Ensure all the data correctly retrieved
    expect(allTagTypes.length).toBe(2);
    expect(allTagTypes[0].name).toBe(testName1);
    expect(allTagTypes[1].name).toBe(testName2);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allTagTypes[0].name);
    expect(results[1].name).toBe(allTagTypes[1].name);
});

test("Get All Tag Types: database empty", async () => {
    // Get all tag types
    const allTagTypes = await model.getAllTagTypes();

    //Ensure received an empty array
    expect(allTagTypes.length).toBe(0);
})
//#endregion


// ----------------------------
//#region Update Tag Type tests

test("Update a Tag Type", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Update Tag Type
    const oldTagType = await model.updateTagType(testName1, testName3);

    // Ensure all the data is correct
    expect(oldTagType.name).toBe(testName1);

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
    await model.updateTagType(testName1, testName3);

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

test("Fail to update Tag Type: doesn't exist", async () => {
    // Fail to update tag when database empty
    await expect(async () => {
        await model.updateTagType(testName1, testName2);
    }).rejects.toThrow();

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Fail to update non-existent tag type
    await expect(async () => {
        await model.updateTagType(testName2, testName3);
    }).rejects.toThrow();
});

test("Fail to update Tag Type: new Tag Type name already exists", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });
    // Add Tag to the database
    await tagModel.getCollection().insertOne({ name: testName1, type: testName1 });

    // Fail to update tag type to one that already exists
    await expect(async () => {
        await model.updateTagType(testName1, testName2);
    }).rejects.toThrow();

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
//#endregion


// ----------------------------
//#region Delete Tag tests

test("Delete a Tag Type", async () => {
    // Create Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });
    await model.getCollection().insertOne({ name: testName2 });

    // Delete one tag type
    let deletedTag = await model.deleteTagType(testName1);

    // Ensure all the data is correct
    expect(deletedTag.name).toBe(testName1);

    let cursor = model.getCollection().find();
    let results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);

    // Delete the second tag type
    deletedTag = await model.deleteTagType(testName2);

    // Ensure all the data is correct
    expect(deletedTag.name).toBe(testName2);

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
    await expect(async () => {
        await model.deleteTagType(testName1);
    }).rejects.toThrow();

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

test("Fail to delete Tag Type: Tag Type doesn't exist", async () => {
    // Try to delete a Tag Type from empty database
    await expect(async () => {
        await model.deleteTagType(testName1);
    }).rejects.toThrow();

    // Create a Tag Type in the database
    await model.getCollection().insertOne({ name: testName1 });

    // Try to delete a non-existent Tag from the database
    await expect(async () => {
        await model.deleteTagType(testName2);
    }).rejects.toThrow();

    // Ensure data is as expected
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);
    expect(results[0].name).toBe(testName1);
});
//#endregion