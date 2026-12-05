import {
  BadRequestException,
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { argon2id, argon2Verify } from 'hash-wasm';
import jwt from 'jsonwebtoken';
import { db } from '../../prisma/db.js';
import { ConfigService } from '@nestjs/config';
import { hashOptions } from '../../hashOptions';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly configService: ConfigService) {}

  private cachedDefaultHash: string | null = null;

  public async getDefaultHash() {
    if (this.cachedDefaultHash) {
      return this.cachedDefaultHash;
    }

    this.cachedDefaultHash = await argon2id(
      hashOptions('@rgon2IsB3TTerTh4nBcrypT'),
    );
    return this.cachedDefaultHash;
  }

  async createUser(email: string, password: string) {
    const RESERVED_DOMAIN = '@internal.ledger';
    if (email.toLowerCase().endsWith(RESERVED_DOMAIN)) {
      throw new BadRequestException(
        'This email is not available for registration',
      );
    }

    const passwordHash = await argon2id(hashOptions(password));

    try {
      await db.orm.public.User.create({
        email,
        passwordHash,
      });
      return { message: 'User created successfully' };
    } catch (error: any) {
      if (error.sqlState === '23505') {
        throw new ConflictException('Email or user already exists');
      }

      this.logger.error(error.message, error.stack);
      throw new InternalServerErrorException(
        'An error occurred while creating the user',
      );
    }
  }

  async validateUser(email: string, password: string) {
    const user = await db.orm.public.User.whereUnique({ email }).first();

    const isMatch = await argon2Verify({
      hash: user?.passwordHash || (await this.getDefaultHash()),
      password,
    });

    if (!user || user.role === 'SYSTEM' || !isMatch) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = jwt.sign(
      { sub: user.id },
      this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
      { expiresIn: '15min', algorithm: 'HS256' },
    );

    return { accessToken };
  }

  async me(userId: string) {
    const user = await db.orm.public.User.whereUnique({ id: userId }).first();
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    return { id: user.id, email: user.email };
  }
}
