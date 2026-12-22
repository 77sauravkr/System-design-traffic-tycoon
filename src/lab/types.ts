// The player's code is plain JavaScript, so the values the tests touch have no static type.
export type Api = Record<string, any>;

export interface Challenge {
  id: string;
  title: string;
  /** Title of the note that explains the idea. */
  topic: string;
  brief: string;
  /** Names the player's code must define. */
  exports: string[];
  starter: string;
  solution: string;
  tests: [name: string, run: (api: Api) => void | Promise<void>][];
}

export interface TestResult {
  name: string;
  ok: boolean;
  message?: string;
}
