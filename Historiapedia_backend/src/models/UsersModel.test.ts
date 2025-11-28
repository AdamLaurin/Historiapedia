import * as model from "./UsersModel.js";
import * as credentialsModel from "./UserCredentialsModel.js";
import { User } from "./UsersModel.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { MongoMemoryServer } from "mongodb-memory-server";
import { logger } from "../logger.js";

let mongod: MongoMemoryServer;
const dbName = "user_db_tests";

const testName1 = "test_name";
const testName2 = "test_name_2";
const testName3 = "test_name_3";

const testEmail = "test_email"
const testEmail2 = "test_email_2"
const testEmail3 = "test_email_3"

const testBio = "test_Bio"

const testPwd = "Test123@"

beforeAll(async () => {
    //This will create a new instance of "MongoMemoryServer" and automatically start it
    mongod = await MongoMemoryServer.create();
    logger.info("Mock Database started");
});

afterAll(async () => {
    await mongod.stop(); //Stop the MongoMemoryServer
    logger.info("Mock Database stopped");
});

beforeEach(async () => {
    const url: string = mongod.getUri();
    try {
        await model.initialize(dbName, true, url);
        await credentialsModel.initialize(dbName, true, url);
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
    await credentialsModel.close();
});

test("Add User to database", async () => {
    //Create a user in the database
    const createdUser = await model.createUser(testName1, testEmail, testBio, testPwd);

    //Ensure that the returned User has the right values
    expect(createdUser.name).toBe(testName1);
    expect(createdUser.email).toBe(testEmail);
    expect(createdUser.bio).toBe(testBio)

    //Ensure that there is only one User in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    //Ensure the entry in the database has the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[0].email).toBe(testEmail);
    expect(results[0].bio).toBe(testBio);
    expect(results[0].role).toBe("base");
});

test("Add two Users to database", async () => {
    //Create a user in the database
    await model.createUser(testName1, testEmail, testBio, testPwd);
    await model.createUser(testName2, testEmail2, testBio, testPwd);

    //Ensure that there is only one User in the Database
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    //Ensure the entry in the database has the proper data
    expect(results[0].name).toBe(testName1);
    expect(results[0].email).toBe(testEmail);
    expect(results[0].bio).toBe(testBio);
    expect(results[0].role).toBe("base");
    expect(results[1].name).toBe(testName2);
    expect(results[1].email).toBe(testEmail2);
    expect(results[1].bio).toBe(testBio);
    expect(results[1].role).toBe("base");
});

test("Fail to create a user; empty name", async () => {

    await expect(async () => {
        await model.createUser("", testEmail, testBio, testPwd)
    }).rejects.toThrow(InvalidInputError);

    // Ensure that the database is empty
    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to create a user; name taken", async () => {

    await model.createUser(testName1, testEmail, testBio, testPwd)

    await expect(async () => {
        await model.createUser(testName1, testEmail2, testBio, testPwd)
    }).rejects.toThrow(InvalidInputError)

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

});

test("Get User by name", async () => {
    // Add Tags to the database
    await model.getCollection().insertOne({ name: testName1, email: testEmail, bio: testBio, role: "base" });
    await model.getCollection().insertOne({ name: testName2, email: testEmail2, bio: testBio, role: "base" });

    // Get Tags by name
    const result = await model.findUser(testName1);
    const result2 = await model.findUser(testName2);

    // Ensure that the data retrieved is correct
    expect(result).toBeTruthy();
    expect(result?.name).toBe(testName1);
    expect(result?.email).toBe(testEmail);
    expect(result2).toBeTruthy();
    expect(result2?.name).toBe(testName2);
    expect(result2?.email).toBe(testEmail2);
})

test("Get User: non-existent returns null", async () => {
    // Try and get a value from an empty database
    const result = await model.findUser(testName1);

    // Add USer to the database
    await model.getCollection().insertOne({ name: testName2, email: testEmail2, bio: testBio, role: "base" });

    // Get a non-existent Tag from the non-empty database
    const result2 = await model.findUser(testName1);

    // Ensure that both requests returned null
    expect(result).toBeNull();
    expect(result2).toBeNull();
});
test("Get All Users", async () => {
    // Create Users in the database
    await model.getCollection().insertOne({ name: testName1, email: testEmail, bio: testBio, role: "base" });
    await model.getCollection().insertOne({ name: testName2, email: testEmail2, bio: testBio, role: "base" });

    // Get all Users
    const allUsers = await model.findAllUsers();

    // Ensure all the data correctly retrieved
    expect(allUsers.length).toBe(2);
    expect(allUsers[0].name).toBe(testName1);
    expect(allUsers[1].name).toBe(testName2);

    const cursor = model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results[0].name).toBe(allUsers[0].name);
    expect(results[1].name).toBe(allUsers[1].name);
});
test("Get All Users: database empty", async () => {
    // Get all Users
    const allUsers = await model.findAllUsers();

    //Ensure received an empty array
    expect(allUsers.length).toBe(0);
});

test("Update a user's email", async () => {
    // Add User to the database
    await model.getCollection().insertOne({ name: testName1, email: testEmail, bio: testBio, role: "base" });
    await model.getCollection().insertOne({ name: testName2, email: testEmail2, bio: testBio, role: "base" });

    // Update User
    await model.updateUser(testName1, testEmail3, testBio);

    const cursor = await model.getCollection().find();
    const results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(2);

    expect(results[0].name).toBe(testName1);
    expect(results[0].email).toBe(testEmail3);
    expect(results[1].name).toBe(testName2);
    expect(results[1].email).toBe(testEmail2);
});

test("Delete a User", async () => {
    // Create users in database
    await model.createUser(testName1, testEmail, testBio, testPwd);
    await model.createUser(testName2, testEmail2, testBio, testPwd);

    // Delete one User
    let deletedUser = await model.deleteUser(testName1);

    // Ensure all the data is correct
    expect(deletedUser.name).toBe(testName1);
    expect(deletedUser.email).toBe(testEmail);

    let cursor = model.getCollection().find();
    let results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(1);

    expect(results[0].name).toBe(testName2);
    expect(results[0].email).toBe(testEmail2);

    // Delete the second User
    deletedUser = await model.deleteUser(testName2);

    // Ensure all the data is correct
    expect(deletedUser.name).toBe(testName2);
    expect(deletedUser.email).toBe(testEmail2);

    cursor = model.getCollection().find();
    results = await cursor.toArray();
    expect(Array.isArray(results)).toBe(true);
    expect(results.length).toBe(0);
});

test("Fail to delete User: User doesn't exist", async () => {
    // Try to delete a User from empty database
    await expect(async () => {
        await model.deleteUser(testName1);
    }).rejects.toThrow();
    // Add User to the database
    await model.getCollection().insertOne({ name: testName1, email: testEmail, bio: testBio, role: "base" });

    // Try to delete a non-existent User from the database
    await expect(async () => {
        await model.deleteUser(testName2);
    }).rejects.toThrow();
});

// ----------------------
// Update User Role tests

test("Update user role: Success", async () => {
    // Create users in database
    await model.createUser(testName1, testEmail, testBio, testPwd);

    // Update role
    const oldUser = await model.updateUserRole(testName1, "admin");

    // Ensure data is correct
    expect(oldUser.name).toBe(testName1);
    expect(oldUser.email).toBe(testEmail);
    expect(oldUser.bio).toBe(testBio);
    expect(oldUser.role).toBe("base");
    const newUser = await model.getCollection().findOne({ name: testName1 });
    expect(newUser).toBeTruthy();
    expect(newUser?.name).toBe(testName1);
    expect(newUser?.email).toBe(testEmail);
    expect(newUser?.bio).toBe(testBio);
    expect(newUser?.role).toBe("admin");
});

test("Update user role: Failure, invalid role", async () => {
    // Create users in database
    await model.createUser(testName1, testEmail, testBio, testPwd);

    // Attempt to update role
    await expect(async () => { await model.updateUserRole(testName1, "invalid") }).rejects.toThrow();

    // Ensure data is unchanged
    const user = await model.getCollection().findOne({ name: testName1 });
    expect(user).toBeTruthy();
    expect(user?.name).toBe(testName1);
    expect(user?.email).toBe(testEmail);
    expect(user?.bio).toBe(testBio);
    expect(user?.role).toBe("base");
});

test("Update user role: Failure, invalid name", async () => {
    // Create users in database
    await model.createUser(testName1, testEmail, testBio, testPwd);

    // Attempt to update role
    await expect(async () => { await model.updateUserRole(testName2, "admin") }).rejects.toThrow();

    // Ensure data is unchanged
    const user = await model.getCollection().findOne({ name: testName1 });
    expect(user).toBeTruthy();
    expect(user?.name).toBe(testName1);
    expect(user?.email).toBe(testEmail);
    expect(user?.bio).toBe(testBio);
    expect(user?.role).toBe("base");
});