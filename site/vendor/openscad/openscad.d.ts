export interface InitOptions {
  noInitialRun?: boolean;
  print?: (text: string) => void;
  printErr?: (text: string) => void;
  instantiateWasm?: (
    imports: WebAssembly.Imports,
    done: (instance: WebAssembly.Instance) => void,
  ) => Record<string, never>;
}
export interface FileSystem {
  readFile(path: string): Uint8Array;
  writeFile(path: string, data: string | ArrayBufferView): void;
}
export interface OpenSCAD {
  callMain(args: string[]): number;
  FS: FileSystem;
}

export default function createOpenSCAD(options?: InitOptions): Promise<OpenSCAD>;
