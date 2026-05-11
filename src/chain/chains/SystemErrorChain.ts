import { TimestampParser } from "../handlers/TimestampParser";
import { LevelValidator } from "../handlers/LevelValidator";
import { MessageTrimmer } from "../handlers/MessageTrimmer";
import { AbstractHandler } from "../AbstractHandler";

export function buildSystemErrorChain(): AbstractHandler {
  const levelValidator = new LevelValidator();
  const timestampParser = new TimestampParser();
  const messageTrimmer = new MessageTrimmer();
  levelValidator.setNext(timestampParser).setNext(messageTrimmer);

  return levelValidator;
}
