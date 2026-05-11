import { TimestampParser } from "../handlers/TimestampParser";
import { AmountParser } from "../handlers/AmountParser";
import { CurrencyNormalizer } from "../handlers/CurrencyNormalizer";
import { AbstractHandler } from "../AbstractHandler";

export function buildTransactionChain(): AbstractHandler {
  const amountParser = new AmountParser();
  const timestampParser = new TimestampParser();
  const currencyNormalizer = new CurrencyNormalizer();
  amountParser.setNext(timestampParser).setNext(currencyNormalizer);

  return amountParser;
}
