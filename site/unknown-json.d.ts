export {};

declare global {
  interface JSON {
    parse(text: string): unknown;
  }
  interface Body {
    json(): Promise<unknown>;
  }
}
