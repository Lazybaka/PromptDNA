export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  readonly requestId?: string;
  readonly route?: string;
  readonly method?: string;
  readonly status?: number;
  readonly durationMs?: number;
  readonly ip?: string;
  readonly userAgent?: string;
  readonly metadata?: Record<string, unknown>;
  readonly error?: unknown;
}

export class Logger {
  public debug(message: string, context: LogContext = {}): void {
    this.write("debug", message, context);
  }

  public info(message: string, context: LogContext = {}): void {
    this.write("info", message, context);
  }

  public warn(message: string, context: LogContext = {}): void {
    this.write("warn", message, context);
  }

  public error(message: string, context: LogContext = {}): void {
    this.write("error", message, context);
  }

  private write(level: LogLevel, message: string, context: LogContext): void {
    const payload = {
      level,
      message,
      timestamp: new Date().toISOString(),
      ...context,
      error: context.error ? serializeError(context.error) : undefined,
    };

    const line = JSON.stringify(removeUndefined(payload));

    if (level === "error") {
      console.error(line);
      return;
    }

    if (level === "warn") {
      console.warn(line);
      return;
    }

    console.log(line);
  }
}

export const logger = new Logger();

function serializeError(error: unknown): unknown {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
    };
  }

  return error;
}

function removeUndefined(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).filter(([, entryValue]) => entryValue !== undefined));
}
