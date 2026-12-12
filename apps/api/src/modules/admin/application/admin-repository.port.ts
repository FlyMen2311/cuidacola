export abstract class AdminRepository {
  abstract isAdmin(userId: string): Promise<boolean>;
}
