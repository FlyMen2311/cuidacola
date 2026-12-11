export abstract class DatabaseProbe {
  abstract isUp(): Promise<boolean>;
}
