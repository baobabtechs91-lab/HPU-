import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { DatabaseService } from '../database/database.service';
import { LoginDto, RegisterDto } from './dto';

interface UserRow {
  id: string;
  email: string;
  password_hash?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await argon2.hash(dto.password);
    try {
      const { rows } = await this.db.pool.query<UserRow>(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [dto.email.toLowerCase(), passwordHash],
      );
      return this.issueTokens(rows[0]);
    } catch (e) {
      if ((e as { code?: string }).code === '23505') {
        throw new ConflictException('Email already used');
      }
      throw e;
    }
  }

  async login(dto: LoginDto) {
    const { rows } = await this.db.pool.query<UserRow>('SELECT * FROM users WHERE email = $1', [
      dto.email.toLowerCase(),
    ]);
    const user = rows[0];
    if (!user?.password_hash || !(await argon2.verify(user.password_hash, dto.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; type: string }>(refreshToken, {
        secret: this.refreshSecret,
      });
      if (payload.type !== 'refresh') throw new Error('wrong token type');
      const { rows } = await this.db.pool.query<UserRow>('SELECT id, email FROM users WHERE id = $1', [
        payload.sub,
      ]);
      if (!rows[0]) throw new Error('user not found');
      return this.issueTokens(rows[0]);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  get refreshSecret() {
    return process.env.JWT_REFRESH_SECRET ?? process.env.JWT_SECRET ?? 'dev-insecure-refresh-secret';
  }

  private async issueTokens(user: UserRow) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, type: 'access' },
      { expiresIn: '15m' },
    );
    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, type: 'refresh' },
      { secret: this.refreshSecret, expiresIn: '7d' },
    );
    return { accessToken, refreshToken, user: { id: user.id, email: user.email } };
  }
}
