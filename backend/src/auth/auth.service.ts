import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { toPublicUser } from '../users/user.serializer';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

// Levensduur van de refresh-token (de access-token-TTL staat in auth.module.ts).
const REFRESH_TOKEN_TTL_DAYS = 7;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  user: ReturnType<typeof toPublicUser>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async register(dto: RegisterDto): Promise<TokenPair> {
    const existing = await this.users.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const role = dto.role ?? Role.USER;
    // Teamledennamen zijn alleen relevant voor trainers; voor gewone
    // gebruikers negeren we het veld ook als het onverhoopt wordt meegestuurd.
    const teamMembers =
      role === Role.TRAINER
        ? (dto.teamMembers ?? [])
            .map((name) => name.trim())
            .filter((name) => name.length > 0)
        : [];
    const user = await this.users.create({
      email: dto.email,
      passwordHash,
      name: dto.name,
      role,
      teamMembers,
    });

    return this.issueTokenPair(user);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.users.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokenPair(user);
  }

  async me(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return toPublicUser(user);
  }

  /**
   * Wissel een geldige refresh-token in voor een nieuw token-paar (rotatie).
   * - Onbekende token  -> geweigerd.
   * - Verlopen token   -> geweigerd.
   * - Al-ingetrokken token (hergebruik!) -> diefstal-detectie: de hele familie
   *   wordt ingetrokken, zodat zowel aanvaller als gebruiker eruit vliegen.
   */
  async refresh(rawToken: string | undefined): Promise<TokenPair> {
    if (!rawToken) {
      throw new UnauthorizedException('No refresh token');
    }

    const tokenHash = this.hashToken(rawToken);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (!record) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    // Hergebruik van een reeds geroteerde/ingetrokken token => diefstal.
    if (record.revokedAt) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('Refresh token reuse detected');
    }

    if (record.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expired');
    }

    const user = await this.users.findById(record.userId);
    if (!user) {
      await this.revokeFamily(record.familyId);
      throw new UnauthorizedException('User no longer exists');
    }

    // Roteer: trek de gebruikte token in en geef een nieuwe in dezelfde familie.
    await this.prisma.refreshToken.update({
      where: { id: record.id },
      data: { revokedAt: new Date() },
    });

    return this.issueTokenPair(user, record.familyId);
  }

  /** Logout: trek de hele familie van deze refresh-token in. */
  async logout(rawToken: string | undefined): Promise<void> {
    if (!rawToken) return;
    const tokenHash = this.hashToken(rawToken);
    const record = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
    if (record) {
      await this.revokeFamily(record.familyId);
    }
  }

  // --- interne helpers ---

  private async issueTokenPair(
    user: User,
    familyId?: string,
  ): Promise<TokenPair> {
    const accessToken = this.jwt.sign({ sub: user.id, role: user.role });

    // Hoge-entropie random token; we slaan alleen de hash op (nooit de
    // platte waarde), zodat een DB-lek geen bruikbare tokens oplevert.
    const rawToken = randomBytes(32).toString('hex');
    const expiresAt = new Date(
      Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    );
    await this.prisma.refreshToken.create({
      data: {
        tokenHash: this.hashToken(rawToken),
        userId: user.id,
        familyId: familyId ?? randomUUID(),
        expiresAt,
      },
    });

    return { accessToken, refreshToken: rawToken, user: toPublicUser(user) };
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }
}
