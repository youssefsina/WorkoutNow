import base from "./base";
import train from "./train";
import cardio from "./cardio";
import app from "./app";
import report from "./report";
const dict = { ...base, ...train, ...cardio, ...app, ...report };
export default dict;
