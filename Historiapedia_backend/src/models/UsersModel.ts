import { MongoClient, Collection, Db, MongoError, WithId } from "mongodb";
import { DatabaseError } from "./DatabaseError.js";
import { InvalidInputError } from "./InvalidInputError.js";
import { logger } from "../logger.js";
import * as tagModel from "./TagModel.js"
import { createCredentials, deleteCredentials } from "./UserCredentialsModel.js";

let client: MongoClient | undefined;
let userCollection: Collection<User> | undefined;

//temporarily cheeks
export interface User {
    name: string
    email: string
    bio: string
    role: string
}

const validRoles = ["base", "editor", "admin"];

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
        const collectionCursor = db.listCollections({ name: "Users" });
        const collectionArray = await collectionCursor.toArray();
        if (resetFlag && collectionArray.length > 0) {
            await db.collection("Users").drop();
        }
        if (resetFlag || collectionArray.length == 0) {
            // collation specifying case-insensitive collection
            const collation = { locale: "en", strength: 1 };
            // No match was found, so create new collection
            await db.createCollection("Users", { collation: collation });
        }
        userCollection = db.collection("Users");
        logger.info(`DB collection "tags" connected to successfully`);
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
 * creates a user and adds it to the database
 * @param name the username of the user being created
 * @param email the email of the user being created
 * @param bio the biography of the user being created
 * @param password the password to be used for the user to sign in
 * @returns a created user object
 * @throw Database error when the database isn't initialized or is empty
 * @throw Invalid Input Error when the parameters entered do not provide a result when queried or conflict with an existing element
*/
export async function createUser(name: string, email: string, bio: string, password: string): Promise<User> {
    try {
        if (!userCollection) throw new DatabaseError("Database Collection object not initialized");

        if (!name || !email) {
            throw new InvalidInputError("Invalid Input error. One or more fields were missing !")
        }

        if (await userCollection.findOne<User>({ name: name })) //lets work on this
            throw new InvalidInputError(`Cannot create a user named ${name}, one already exists`);

        if (await userCollection.findOne<User>({ email: email })) {
            throw new InvalidInputError(`Cannot create a user with the email, ${email}, one already exists`)
        }
        await createCredentials(name, password);
        const newUser: User = { name: name, email: email, bio: bio, role: "base" };
        await userCollection.insertOne(newUser)
        logger.info("Successfully added a user to the database")
        return newUser
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            throw err
        }
        else if (err instanceof DatabaseError) {
            throw err
        }
        throw new Error("Something went wrong")
    }

}

/**
 * finds a user by a specific name in the database
 * @param name the name it tries to find
 * @returns the user found
 * @throw Database error when the database isn't initialized or is empty
 * @throw Invalid Input Error when the parameters entered do not provide a result when queried or conflict with an existing element
 */
export async function findUser(name: string): Promise<User | null> {
    try {
        if (!userCollection) throw new DatabaseError("Database Collection object not initialized");

        if (!name) {
            throw new InvalidInputError("Invalid Input error. name field was missing !")
        }

        const user: User | null = await userCollection.findOne<User>({ name: name })
        return user

    }
    catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            throw err
        }
        else if (err instanceof DatabaseError) {
            throw err
        }
        throw new Error("Something went wrong while finding user")
    }
}

/**
 * finds all users in the collection
 * @returns an array containing all users found 
 * @throw Database error when the database isn't initialized or is empty
 */
export async function findAllUsers(): Promise<Array<User>> {
    try {
        if (!userCollection)
            throw new DatabaseError("Database Collection object not initialized")

        const cursor = await userCollection.find<User>({})
        const userArray = await cursor.toArray()
        return userArray

    } catch (err: unknown) {
        if (err instanceof DatabaseError) {
            throw err
        }
        throw new Error("Something went wrong while finding users")
    }
}
/**
 * updates a user in the database using the name, to new values for its other properties
 * @param name the name to find
 * @param newEmail the email to update the old one to
 * @param newBio the bio to update the old one to
 * @throw Database error when the database isn't initialized or is empty
 * @throw Invalid Input Error when the parameters entered do not provide a result when queried or conflict with an existing element
 */
export async function updateUser(name: string, newEmail: string, newBio: string): Promise<User> {
    try {
        if (!userCollection)
            throw new DatabaseError("Database Collection object not initialized")
        if (!name || !newEmail || !newBio) {
            throw new InvalidInputError("Invalid Input error. One or more fields were missing !")
        }
        const user = await userCollection.findOne<User>({ name: name })
        if (!user) {
            throw new InvalidInputError("no user by that name found before updating " + name)
        }
        else {
            const filter = { name: name }
            const update = {
                $set: { email: newEmail, bio: newBio }
            };

            await userCollection.updateOne(filter, update)
            logger.info("updated user successfully")
            return user
        }




    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            throw err
        }
        else if (err instanceof DatabaseError) {
            throw err
        }
        throw new Error("Something went wrong with updating this user")
    }
}

/**
 * Updates the role of a user in the database.
 * @param name the name of the user whose role is to be updated.
 * @param newRole the new role to be given to the user. This role must be either "base," "editor," or "admin."
 * @returns an instance of the old user prior to the update.
 * @throws InvalidInputError when input is invalid, DatabaseError when there's an issue with the database.
 */
export async function updateUserRole(name: string, newRole: string): Promise<User> {
    if (!userCollection) throw new DatabaseError("Database Collection object not initialized");
    if (!name || !newRole) throw new InvalidInputError("Invalid input: must provide username and new role values to update a user's role");
    // Check to see whether the user exists and hold on to it for use further down
    const user = await userCollection.findOne<User>({ name: name });
    if (!user) throw new InvalidInputError(`Cannot update role of user ${user}, no such user exists`);
    newRole = newRole.toLowerCase();
    if (!validRoles.includes(newRole)) throw new InvalidInputError(`Cannot update role of user ${user} to ${newRole}, not a valid role`);

    try {
        const filter = { name: name }
        const update = {
            $set: { role: newRole }
        };
        await userCollection.updateOne(filter, update);
        logger.info("updated user role successfully");
        return user;
    } catch (err: unknown) {
        throw new DatabaseError(`Issue with database when trying to update the role of ${user} to ${newRole}`);
    }
}

/**
 * deletes a user from the collection using the name to find which one to delete
 * @param name the name of the user to delete
 * @returns a copy of the user deleted
 * @throw Database error when the database isn't initialized or is empty
 * @throw Invalid Input Error when the parameters entered do not provide a result when queried or conflict with an existing element
 */
export async function deleteUser(name: string): Promise<User> {
    try {
        if (!userCollection)
            throw new DatabaseError("Database Collection object not initialized")

        const user = await userCollection.findOneAndDelete({ name: name })
        if (!user) {
            throw new InvalidInputError()
        }
        await deleteCredentials(name);
        logger.info("deleted user successfully")

        return user
    } catch (err: unknown) {
        if (err instanceof InvalidInputError) {
            throw err
        }
        else if (err instanceof DatabaseError) {
            throw err
        }
        throw new Error("Something Wrong")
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
 * a helper method that returns the collection of users.
 * @returns the collection of users
 */
export function getCollection(): Collection<User> {
    if (!userCollection) {
        throw new DatabaseError("Collection is not defined. Db should have been initialized properly before use.");
    }
    return userCollection;
}
