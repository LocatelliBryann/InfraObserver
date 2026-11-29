import { prisma } from "../database/prisma";

export interface UserRecord {
  id: number;
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  clientId: number | null;
  lastLoginAt: Date | null;
}

export interface CreateUserData {
  email: string;
  name: string;
  passwordHash: string;
  role: string;
  clientId?: number | null;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
  findByClientId(clientId: number): Promise<UserRecord[]>;
  create(data: CreateUserData): Promise<UserRecord>;
  delete(id: number): Promise<void>;
  updateCredentials(
    id: number,
    data: { name: string; passwordHash: string },
  ): Promise<UserRecord>;
  updateLastLogin(id: number, date: Date): Promise<UserRecord>;
}

export class PrismaUserRepository implements UserRepository {
  findByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  }

  findById(id: number) {
    return prisma.user.findUnique({ where: { id } });
  }

  findByClientId(clientId: number) {
    return prisma.user.findMany({
      where: { clientId },
      orderBy: { name: "asc" },
    });
  }

  create(data: CreateUserData) {
    return prisma.user.create({ data });
  }

  async delete(id: number) {
    await prisma.user.delete({ where: { id } });
  }

  updateCredentials(
    id: number,
    data: { name: string; passwordHash: string },
  ) {
    return prisma.user.update({ where: { id }, data });
  }

  updateLastLogin(id: number, date: Date) {
    return prisma.user.update({
      where: { id },
      data: { lastLoginAt: date },
    });
  }
}
