import { Cell, fromNano } from "@ton/ton";
import { Address } from "@ton/core";
import dotenv from "dotenv";

dotenv.config();

function getHashFromBoc(Boc: string): string {
  return Cell.fromBoc(Buffer.from(Boc, "base64"))[0].hash().toString("hex");
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Poll tonapi until the transaction for the given message hash is indexed.
 * TON transactions are not immediately queryable after sending — they must be
 * included in a masterchain block and indexed, which can take from a few
 * seconds up to a minute. A single fetch right after sending will almost
 * always miss it, which is why the old code returned false on first try.
 */
async function fetchTransaction(
  hash: string,
  { retries = 12, delayMs = 3000 }: { retries?: number; delayMs?: number } = {}
) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const response = await fetch(
      `https://tonapi.io/v2/blockchain/messages/${hash}/transaction`
    );

    if (response.ok) {
      const transaction = await response.json();
      // Only accept it once the outgoing message we validate against exists.
      if (transaction?.out_msgs?.length) {
        console.log(`Transaction indexed on attempt ${attempt}`);
        return transaction;
      }
    } else if (response.status !== 404) {
      // 404 == not indexed yet (expected while we poll). Anything else is a
      // real error worth surfacing rather than silently retrying forever.
      console.warn(
        `tonapi returned ${response.status} on attempt ${attempt}`
      );
    }

    console.log(`Transaction not ready yet (attempt ${attempt}/${retries})`);
    await sleep(delayMs);
  }

  return null;
}

export async function getTransactionStatus(Boc: string, amount: number) {
  if (!process.env.DESTINATION) {
    console.error("DESTINATION env var is not set");
    return false;
  }

  console.log("Hashing boc...");
  const hash = getHashFromBoc(Boc);

  console.log("Fetching data from ton blockchain...");
  const transaction = await fetchTransaction(hash);

  if (!transaction) {
    console.error("Transaction was never indexed within the retry window");
    return false;
  }

  console.log("Validating transaction");
  const transactionOutMsg = transaction.out_msgs[0];

  const destinationAddress = Address.parse(
    transactionOutMsg.destination.address
  ).toString({ bounceable: false });

  const fractionAmountBought = amount / 100;

  return (
    transaction.success === true &&
    destinationAddress === process.env.DESTINATION &&
    fractionAmountBought == fromNano(transactionOutMsg.value)
  );
}
