import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { getJwtSecret, getSessionDurationSeconds } from "../config/auth";
import type { UserRecord, UserRepository } from "../repositories/user.repository";
import type {
  CreateAdminInput,
  LoginInput,
} from "../utils/validation/auth.schema";

// Custo do bcrypt: ~250 ms por verificação, o que encarece ataques de força bruta.
const BCRYPT_ROUNDS = 12;

// Quando o e-mail não existe, a senha é comparada com o hash de uma senha
// aleatória mesmo assim, para a resposta levar o mesmo tempo e não revelar
// quais e-mails estão cadastrados. O hash é gerado uma vez, em memória.
let dummyPasswordHash: Promise<string> | undefined;

function getDummyPasswordHash(): Promise<string> {
  dummyPasswordHash ??= bcrypt.hash(
    randomBytes(32).toString("hex"),
    BCRYPT_ROUNDS,
  );

  return dummyPasswordHash;
}

export const USER_ROLES = {
  admin: "ADMIN",
  client: "CLIENT",
} as const;

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  role: string;
  // Só no papel CLIENT: o cliente cujos dados o usuário enxerga.
  clientId: number | null;
}

export interface ClientUserView {
  id: number;
  email: string;
  name: string;
  lastLoginAt: Date | null;
}

export class InvalidCredentialsError extends Error {
  constructor() {
    super("Invalid email or password");
  }
}

export class EmailInUseError extends Error {
  constructor() {
    super("Email already in use");
  }
}

export class UserNotFoundError extends Error {
  constructor() {
    super("User not found");
  }
}

function toSessionUser(user: UserRecord): SessionUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    clientId: user.role === USER_ROLES.client ? user.clientId : null,
  };
}

function toClientUserView(user: UserRecord): ClientUserView {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    lastLoginAt: user.lastLoginAt,
  };
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async login(input: LoginInput): Promise<{ token: string; user: SessionUser }> {
    const user = await this.users.findByEmail(input.email);

    const passwordMatches = await bcrypt.compare(
      input.password,
      user?.passwordHash ?? (await getDummyPasswordHash()),
    );

    if (!user || !passwordMatches) {
      throw new InvalidCredentialsError();
    }

    await this.users.updateLastLogin(user.id, this.now());

    return {
      token: this.signToken(user),
      user: toSessionUser(user),
    };
  }

  signToken(user: Pick<UserRecord, "id" | "role">): string {
    return jwt.sign({ role: user.role }, getJwtSecret(), {
      subject: String(user.id),
      expiresIn: getSessionDurationSeconds(),
      algorithm: "HS256",
    });
  }

  // Valida o token do cookie e confere se o usuário ainda existe.
  // Token inválido, adulterado ou expirado devolve null.
  async verifySession(token: string): Promise<SessionUser | null> {
    let subject: string | undefined;

    try {
      const payload = jwt.verify(token, getJwtSecret(), {
        algorithms: ["HS256"],
      });

      subject = typeof payload === "string" ? undefined : payload.sub;
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        return null;
      }

      throw error;
    }

    const userId = Number(subject);

    if (!Number.isInteger(userId) || userId <= 0) {
      return null;
    }

    const user = await this.users.findById(userId);

    // Usuário de cliente sem cliente (apagado) não entra.
    if (!user || (user.role === USER_ROLES.client && user.clientId === null)) {
      return null;
    }

    return toSessionUser(user);
  }

  // Cria o administrador ou, se o e-mail já existir, troca o nome e a senha.
  async upsertAdmin(
    input: CreateAdminInput,
  ): Promise<{ user: SessionUser; created: boolean }> {
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    const existing = await this.users.findByEmail(input.email);

    // O comando de administrador não transforma usuário de cliente em admin.
    if (existing && existing.role !== USER_ROLES.admin) {
      throw new EmailInUseError();
    }

    if (existing) {
      const updated = await this.users.updateCredentials(existing.id, {
        name: input.name,
        passwordHash,
      });

      return { user: toSessionUser(updated), created: false };
    }

    const created = await this.users.create({
      email: input.email,
      name: input.name,
      passwordHash,
      role: USER_ROLES.admin,
    });

    return { user: toSessionUser(created), created: true };
  }

  // Usuários de um cliente, criados pelo administrador na página Clientes.
  async listClientUsers(clientId: number): Promise<ClientUserView[]> {
    const users = await this.users.findByClientId(clientId);

    return users
      .filter((user) => user.role === USER_ROLES.client)
      .map(toClientUserView);
  }

  async createClientUser(
    clientId: number,
    input: CreateAdminInput,
  ): Promise<ClientUserView> {
    if (await this.users.findByEmail(input.email)) {
      throw new EmailInUseError();
    }

    const created = await this.users.create({
      email: input.email,
      name: input.name,
      passwordHash: await bcrypt.hash(input.password, BCRYPT_ROUNDS),
      role: USER_ROLES.client,
      clientId,
    });

    return toClientUserView(created);
  }

  async deleteClientUser(clientId: number, userId: number): Promise<void> {
    const user = await this.users.findById(userId);

    if (!user || user.role !== USER_ROLES.client || user.clientId !== clientId) {
      throw new UserNotFoundError();
    }

    await this.users.delete(userId);
  }
}
