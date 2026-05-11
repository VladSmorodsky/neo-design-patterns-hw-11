import * as fs from "fs/promises";
import { buildAccessLogChain } from "./chain/chains/AccessLogChain";
import { buildTransactionChain } from "./chain/chains/TransactionChain";
import { buildSystemErrorChain } from "./chain/chains/SystemErrorChain";
import { ProcessingMediator } from "./mediator/ProcessingMediator";
import { AccessLogWriter } from "./mediator/writers/AccessLogWriter";
import { TransactionWriter } from "./mediator/writers/TransactionWriter";
import { ErrorLogWriter } from "./mediator/writers/ErrorLogWriter";
import { RejectedWriter } from "./mediator/writers/RejectedWriter";
import { DataRecord } from "./models/DataRecord";

const handlerMap = {
  access_log: buildAccessLogChain,
  transaction: buildTransactionChain,
  system_error: buildSystemErrorChain,
};

async function main() {
  // зчитування даних
  const data = JSON.parse(await fs.readFile("src/data/records.json", "utf-8"));
  // створення mediator
  const accessLogWriter = new AccessLogWriter();
  const errorLogWriter = new ErrorLogWriter();
  const transactionWriter = new TransactionWriter();
  const rejectedWriter = new RejectedWriter();

  const mediator = new ProcessingMediator(
    accessLogWriter,
    transactionWriter,
    errorLogWriter,
    rejectedWriter,
  );

  // цикл по records:
  for (let record of data as DataRecord[]) {
    //   - try/catch: handle + mediator.onSuccess/onRejected
    try {
      record = handlerMap[record.type]().handle(record);
      mediator.onSuccess(record);
    } catch (error) {
      mediator.onRejected(record, (error as Error).message);
    }
  }

  // finalize
  mediator.finalize();
}

main();
