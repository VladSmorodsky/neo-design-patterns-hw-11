# Система обробки даних з патернами Chain of Responsibility та Mediator

Проєкт демонструє використання двох поведінкових патернів проєктування для обробки різнотипних записів з подальшим збереженням у відповідні файли.

## Реалізовані патерни

### 1. Chain of Responsibility (Ланцюг обов'язків)

Патерн використовується для послідовної обробки та валідації записів різних типів.

**Реалізація:**
- Базовий клас [AbstractHandler.ts](src/chain/AbstractHandler.ts) визначає інтерфейс для обробників
- Кожен handler успадковується від `AbstractHandler` та реалізує метод `process()`
- Обробники можуть бути з'єднані в ланцюг за допомогою методу `setNext()`

**Приклад ланцюга для транзакцій** ([TransactionChain.ts](src/chain/chains/TransactionChain.ts)):
```typescript
AmountParser → TimestampParser → CurrencyNormalizer
```

**Типи ланцюгів:**
- `TransactionChain` - обробка фінансових транзакцій (парсинг суми, часу, нормалізація валюти)
- `AccessLogChain` - обробка логів доступу (валідація userId, IP-адрес, парсинг часу)
- `SystemErrorChain` - обробка системних помилок (валідація рівня, обрізка повідомлень, парсинг часу)

**Handlers:**
- [AmountParser.ts](src/chain/handlers/AmountParser.ts) - конвертація суми в число
- [CurrencyNormalizer.ts](src/chain/handlers/CurrencyNormalizer.ts) - нормалізація коду валюти
- [IpValidator.ts](src/chain/handlers/IpValidator.ts) - валідація IP-адрес
- [LevelValidator.ts](src/chain/handlers/LevelValidator.ts) - валідація рівня помилки
- [MessageTrimmer.ts](src/chain/handlers/MessageTrimmer.ts) - обрізка зайвих пробілів
- [TimestampParser.ts](src/chain/handlers/TimestampParser.ts) - валідація формату часу
- [UserIdValidator.ts](src/chain/handlers/UserIdValidator.ts) - валідація ID користувача

### 2. Mediator (Посередник)

Патерн координує запис оброблених даних у відповідні файли, зменшуючи зв'язність між компонентами.

**Реалізація:**
- [ProcessingMediator.ts](src/mediator/ProcessingMediator.ts) - центральний координатор
- Mediator містить мапу writer'ів для різних типів записів
- Методи `onSuccess()` та `onRejected()` направляють дані до відповідних writer'ів

**Writers:**
- [TransactionWriter.ts](src/mediator/writers/TransactionWriter.ts) - зберігає транзакції у CSV
- [AccessLogWriter.ts](src/mediator/writers/AccessLogWriter.ts) - зберігає логи доступу у JSON
- [ErrorLogWriter.ts](src/mediator/writers/ErrorLogWriter.ts) - зберігає помилки у JSON
- [RejectedWriter.ts](src/mediator/writers/RejectedWriter.ts) - зберігає відхилені записи з причинами

**Вихідні файли:**
- `src/output/transactions.csv` - успішно оброблені транзакції
- `src/output/access_logs.json` - логи доступу
- `src/output/errors.json` - системні помилки
- `src/output/rejected.json` - відхилені записи з описом помилок

## Як запускати проєкт

### Встановлення залежностей

```bash
npm install
```

### Запуск проєкту

```bash
npm start
```

Команда запустить обробку записів з файлу [src/data/records.json](src/data/records.json) та збереже результати в папку [src/output/](src/output/).

### Компіляція TypeScript

```bash
npm run build
```

Скомпільовані файли будуть збережені у папці `dist/`.

## Як додати новий тип запису

Для додавання нового типу запису потрібно виконати наступні кроки:

### Крок 1: Оновити модель даних

Відредагувати [src/models/DataRecord.ts](src/models/DataRecord.ts):

```typescript
// 1. Додати новий тип у RecordType
export type RecordType = "access_log" | "transaction" | "system_error" | "new_type";

// 2. Створити інтерфейс для нового типу
export interface NewTypeRecord extends BaseRecord {
  type: "new_type";
  // додати специфічні поля
  field1: string;
  field2: number;
}

// 3. Додати новий тип у union DataRecord
export type DataRecord =
  | AccessLogRecord
  | TransactionRecord
  | SystemErrorRecord
  | NewTypeRecord;
```

### Крок 2: Створити handlers

Створити необхідні обробники у папці [src/chain/handlers/](src/chain/handlers/):

```typescript
// src/chain/handlers/NewTypeValidator.ts
import { AbstractHandler } from "../AbstractHandler";
import { NewTypeRecord } from "../../models/DataRecord";

export class NewTypeValidator extends AbstractHandler {
  protected process(record: NewTypeRecord): NewTypeRecord {
    // логіка валідації/трансформації
    if (!record.field1) {
      throw new Error("field1 is required");
    }
    return record;
  }
}
```

### Крок 3: Створити chain

Створити файл [src/chain/chains/NewTypeChain.ts](src/chain/chains/):

```typescript
import { AbstractHandler } from "../AbstractHandler";
import { NewTypeValidator } from "../handlers/NewTypeValidator";
import { TimestampParser } from "../handlers/TimestampParser";
// імпортувати інші потрібні handlers

export function buildNewTypeChain(): AbstractHandler {
  const validator = new NewTypeValidator();
  const timestampParser = new TimestampParser();
  
  // побудувати ланцюг
  validator.setNext(timestampParser);
  
  return validator;
}
```

### Крок 4: Створити writer

Створити файл [src/mediator/writers/NewTypeWriter.ts](src/mediator/writers/):

```typescript
import { NewTypeRecord } from "../../models/DataRecord";
import * as fs from "fs/promises";

export class NewTypeWriter {
  private data: NewTypeRecord[] = [];

  write(record: NewTypeRecord) {
    this.data.push(record);
  }

  async finalize() {
    await fs.writeFile(
      "src/output/new_type.json",
      JSON.stringify(this.data, null, 2)
    );
  }
}
```

### Крок 5: Зареєструвати в main.ts

Оновити [src/main.ts](src/main.ts):

```typescript
import { buildNewTypeChain } from "./chain/chains/NewTypeChain";
import { NewTypeWriter } from "./mediator/writers/NewTypeWriter";

// 1. Додати в handlerMap
const handlerMap = {
  access_log: buildAccessLogChain,
  transaction: buildTransactionChain,
  system_error: buildSystemErrorChain,
  new_type: buildNewTypeChain, // новий ланцюг
};

async function main() {
  // 2. Створити writer
  const newTypeWriter = new NewTypeWriter();
  
  // 3. Передати writer в mediator
  const mediator = new ProcessingMediator(
    accessLogWriter,
    transactionWriter,
    errorLogWriter,
    rejectedWriter,
    newTypeWriter // додати новий writer
  );
  
  // решта коду залишається без змін
}
```

### Крок 6: Оновити ProcessingMediator

Оновити [src/mediator/ProcessingMediator.ts](src/mediator/ProcessingMediator.ts):

```typescript
constructor(
  accessLogWriter: AccessLogWriter,
  transactionWriter: TransactionWriter,
  errorLogWriter: ErrorLogWriter,
  rejectedWriter: RejectedWriter,
  newTypeWriter: NewTypeWriter, // додати параметр
) {
  this.writerMap = {
    access_log: accessLogWriter,
    transaction: transactionWriter,
    system_error: errorLogWriter,
    new_type: newTypeWriter, // додати в мапу
  };
  this.rejectedWriter = rejectedWriter;
}
```

### Крок 7: Додати тестові дані

Додати записи нового типу у [src/data/records.json](src/data/records.json):

```json
{
  "type": "new_type",
  "timestamp": "2024-01-15T10:30:00Z",
  "field1": "value1",
  "field2": 123
}
```

Після виконання цих кроків запустіть `npm start` і перевірте, що нові записи обробляються коректно.
