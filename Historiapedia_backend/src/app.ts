import express from "express";
import expressListEndpoints from "express-list-endpoints";
import expressListRoutes from "express-list-routes";
import bodyParser from "body-parser";
import cors from "cors";
import { logger } from "./logger.js";
import cookieParser from "cookie-parser";

const app = express();
app.use(cookieParser());

// Add your controllers here. Remember, errorController must be last!
const controllers: string[] = ["tagController.js", "tagTypeController.js", "ContentPageController.js", "userController.js", "sessionController.js", "articleHoldController.js", "errorController.js"];


app.use(cors({
	origin: "http://localhost:5173", // Explicitly set the allowed origin
	credentials: true // Allow credentials (cookies, authorization headers)
}));
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

/**
 * Registers controllers to be used by the app. Taken from Talib's exercise code.
 */
async function registerControllers() {
	for (const controllerName of controllers) {
		try {
			const controllerRoutes = await import(`./controllers/${controllerName}`);
			if (controllerRoutes && controllerRoutes.routeRoot && controllerRoutes.router) {
				app.use(controllerRoutes.routeRoot, controllerRoutes.router);
			} else {
				throw new Error(`Invalid controller format: ${controllerName}`);
			}
		} catch (error) {
			logger.error(error);
			throw error;
		}
	}
}

await registerControllers();
logger.info(expressListEndpoints(app));
expressListRoutes(app, { prefix: "/" });

export default app;
