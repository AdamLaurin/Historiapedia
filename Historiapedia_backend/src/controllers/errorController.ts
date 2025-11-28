import express, { Request, Response } from 'express';
const router = express.Router();
const routeRoot = "/";

router.all("*", handleError);
function handleError(request: Request, response: Response) {
    response.sendStatus(404);
}

export {router, routeRoot};
