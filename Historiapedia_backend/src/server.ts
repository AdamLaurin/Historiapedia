import * as tagModel from "./models/TagModel.js";
import * as tagTypeModel from "./models/TagTypeModel.js";
import * as contentPageModel from "./models/ContentPageModel.js"
import * as usersModel from "./models/UsersModel.js";
import * as credentialsModel from "./models/UserCredentialsModel.js";
import app from "./app.js";
import * as dotenv from "dotenv";
import { logger } from "./logger.js";
import { seedDb } from "./seeding.js";
dotenv.config()



const port: number = 1339;
const url = `${process.env.URL_PRE}${process.env.MONGO_PWD}${process.env.URL_POST}`;
const dbName = "historypedia_db";
const resetFlag = true;


// ############### We will need to initialize our various models here once they are made ##################

tagModel.initialize(url, dbName, resetFlag)
    .then(() => tagTypeModel.initialize(url, dbName, resetFlag))
    .then(() => contentPageModel.initialize(dbName, resetFlag, url))
    .then(() => usersModel.initialize(dbName, resetFlag, url))
    .then(() => credentialsModel.initialize(dbName, resetFlag, url))
    .then(() => {
        if (resetFlag)
            seedDb();
    })
    .then(() => {
        app.listen(port, () => {
            logger.info(`Server running at http://localhost:${port}/`);
        });
    })
    .catch((error: Error) => {
        logger.error("Error initializing the database:", error);
    });
