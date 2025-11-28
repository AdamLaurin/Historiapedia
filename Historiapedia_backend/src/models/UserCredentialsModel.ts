import { MongoClient, Collection, Db, MongoError, WithId } from "mongodb";
import { DatabaseError } from "./DatabaseError.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { logger } from "../logger.js";
import { hash } from "bcrypt-ts";
import * as validator from "validator";

export const saltRounds = 10;

let client: MongoClient | undefined;
let credentialsCollection: Collection<Credentials> | undefined;

export interface Credentials {
    username: string,
    password: string
}

/**
 *  * Connect to the online database using an injected dbName.
 * @param url The url for connecting the client to a mongodb database.
 * @param dbName The name of the database to initialize.
 * @param resetFlag If True: reset the contents of the database; if False: connect to the database without resetting it.
 */
export async function initialize(dbName: string, resetFlag: boolean, url: string): Promise<void> {
    try {
        client = new MongoClient(url); // store connected client for use while the app is running
        await client.connect();
        logger.info("Connected to MongoDb");
        const db: Db = client.db(dbName);
        // Check to see if the collection exists
        const collectionCursor = db.listCollections({ name: "Credentials" });
        const collectionArray = await collectionCursor.toArray();
        if (resetFlag && collectionArray.length > 0) {
            await db.collection("Credentials").drop();
        }
        if (resetFlag || collectionArray.length == 0) {
            // collation specifying case-insensitive collection
            const collation = { locale: "en", strength: 1 };
            // No match was found, so create new collection
            await db.createCollection("Credentials", { collation: collation });
        }
        credentialsCollection = db.collection("Credentials");
        logger.info(`DB collection "Credentials" connected to successfully`);
    } catch (err: unknown) {
        if (err instanceof MongoError) {
            logger.error("MongoDB connection failed: ", err.message);
        } else if (err instanceof Error) {
            logger.error("Unexpected error: ", err.message);
        } else {
            logger.error("Unknown error: ", err);
        }
    }
}

/**
 * Create a user's credentials and store them into the database. Note, the password will be stored using a hashed value.
 * @param username The username of the user created. This must be unique.
 * @param password The user's password. Must contain at least 8 characters, including one upper case and lowercase letter, one number and one symbol.
 */
export async function createCredentials(username: string, password: string) {
    if (!credentialsCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!username) throw new InvalidInputError("Invalid input: must enter a username to create an account");
    if (await credentialsCollection.findOne<Credentials>({ username: username }))
        throw new InvalidInputError(`Cannot create a user called ${username}, one already exists`);
    if (!password) throw new InvalidInputError("Invalid input: must enter a password to create an account");

    try {
        const hashed = await hash(password, saltRounds)
        await credentialsCollection.insertOne({ username: username, password: hashed });
        logger.info(`Successfully created credentials for user ${username}`);
    } catch (err: unknown) {
        if (err instanceof Error) {
            throw new DatabaseError(`Unable to insert credentials into database for user ${username}: ` + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}

/**
 * Retrieve the credentials for a specified user.
 * @param username the username of the user whose credentials are to be retrieved.
 * @returns an object containing the username and hashed password.
 */
export async function getCredentials(username: string) {
    if (!credentialsCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!username) throw new InvalidInputError("Invalid input: must enter a username to retrieve");

    try {
        const userCredentials = await credentialsCollection.findOne<Credentials>({ username: username });
        if (!userCredentials) throw new InvalidInputError(`Could not retrieve credentials for user ${username}: no such user exists`);
        logger.info(`Successfully retrieved credentials for user ${username}`);
        return userCredentials;
    } catch (err: unknown) {
        if (err instanceof InvalidInputError)
            throw err;
        if (err instanceof Error) {
            throw new DatabaseError(`Unable to insert credentials into database for user ${username}: ` + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}

/**
 * Delete the credentials of a specified user.
 * @param username the username of the user whose credentials are to be deleted.
 * @returns an object containing the username and hashed password of the deleted user.
 */
export async function deleteCredentials(username: string) {
    if (!credentialsCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!username) throw new InvalidInputError("Invalid input: must enter a username to delete");

    try {
        const userCredentials = await credentialsCollection.findOneAndDelete({ username: username });
        if (!userCredentials) throw new InvalidInputError(`Could not delete credentials of user ${username}: no such user exists`);
        logger.info(`Successfully deleted credentials of user ${username}`);
        return userCredentials;
    } catch (err: unknown) {
        if (err instanceof InvalidInputError)
            throw err;
        if (err instanceof Error) {
            throw new DatabaseError(`Unable to delete credentials from database for user ${username}: ` + err.message);
        } else {
            throw new Error("Unknown error: " + err);
        }
    }
}




/**
 * close the db client
 */
export async function close() {
    if (!client) throw new DatabaseError("Client isn't connected to the database, no connection to close.");
    try {
        await client.close();
        logger.info("MongoDb connection closed");
    } catch (err: unknown) {
        if (err instanceof Error) logger.error(err.message);
        else logger.error("Unknown error while attempting to close client");
    }
}

/**
 * a helper method that returns the collection of user credentials.
 * @returns the collection of user credentials
 */
export function getCollection(): Collection<Credentials> {
    if (!credentialsCollection) {
        throw new DatabaseError("Collection is not defined. Db should have been initialized properly before use.");
    }
    return credentialsCollection;
}