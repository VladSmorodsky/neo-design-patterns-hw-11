import { DataRecord } from "../../models/DataRecord";
import * as fs from "fs/promises";

export class RejectedWriter {
  private lines: string[] = [];

  write(record: DataRecord, error: string) {
    const errorRecord = { record: { type: record.type }, error: error };
    this.lines.push(JSON.stringify(errorRecord));
  }

  async finalize() {
    await fs.writeFile("src/output/rejected.jsonl", this.lines.join("\n"));
  }
}
