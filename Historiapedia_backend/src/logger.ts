import pino from "pino";
const streams = [
    {
        stream: process.stdout,
        level: "info",
    },
    {
        stream: pino.destination("logs/server-log"),
        level: "info",
    },
];
export const logger = pino({ level: "info" }, pino.multistream(streams));






