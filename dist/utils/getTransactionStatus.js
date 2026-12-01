"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTransactionStatus = getTransactionStatus;
const ton_1 = require("@ton/ton");
const core_1 = require("@ton/core");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function getHashFromBoc(Boc) {
    return ton_1.Cell.fromBoc(Buffer.from(Boc, "base64"))[0].hash().toString("hex");
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/**
 * Poll tonapi until the transaction for the given message hash is indexed.
 * TON transactions are not immediately queryable after sending — they must be
 * included in a masterchain block and indexed, which can take from a few
 * seconds up to a minute. A single fetch right after sending will almost
 * always miss it, which is why the old code returned false on first try.
 */
function fetchTransaction(hash_1) {
    return __awaiter(this, arguments, void 0, function* (hash, { retries = 12, delayMs = 3000 } = {}) {
        var _a;
        for (let attempt = 1; attempt <= retries; attempt++) {
            const response = yield fetch(`https://tonapi.io/v2/blockchain/messages/${hash}/transaction`);
            if (response.ok) {
                const transaction = yield response.json();
                // Only accept it once the outgoing message we validate against exists.
                if ((_a = transaction === null || transaction === void 0 ? void 0 : transaction.out_msgs) === null || _a === void 0 ? void 0 : _a.length) {
                    console.log(`Transaction indexed on attempt ${attempt}`);
                    return transaction;
                }
            }
            else if (response.status !== 404) {
                // 404 == not indexed yet (expected while we poll). Anything else is a
                // real error worth surfacing rather than silently retrying forever.
                console.warn(`tonapi returned ${response.status} on attempt ${attempt}`);
            }
            console.log(`Transaction not ready yet (attempt ${attempt}/${retries})`);
            yield sleep(delayMs);
        }
        return null;
    });
}
function getTransactionStatus(Boc, amount) {
    return __awaiter(this, void 0, void 0, function* () {
        if (!process.env.DESTINATION) {
            console.error("DESTINATION env var is not set");
            return false;
        }
        console.log("Hashing boc...");
        const hash = getHashFromBoc(Boc);
        console.log("Fetching data from ton blockchain...");
        const transaction = yield fetchTransaction(hash);
        if (!transaction) {
            console.error("Transaction was never indexed within the retry window");
            return false;
        }
        console.log("Validating transaction");
        const transactionOutMsg = transaction.out_msgs[0];
        const destinationAddress = core_1.Address.parse(transactionOutMsg.destination.address).toString({ bounceable: false });
        const fractionAmountBought = amount / 100;
        return (transaction.success === true &&
            destinationAddress === process.env.DESTINATION &&
            fractionAmountBought == (0, ton_1.fromNano)(transactionOutMsg.value));
    });
}
