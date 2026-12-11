import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { DEMO_USER_EMAILS, type DemoRoleKey } from './auth.constants.js';
import type { AuthenticatedUser } from './decorators/current-user.decorator.js';
import type { LoginDto, RegisterDto } from './dto/index.js';

export interface AuthResponse {
  access_token: string;
  user: AuthenticatedUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<AuthenticatedUser | null> {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      store_name: user.store_name,
    };
  }

  login(user: AuthenticatedUser): AuthResponse {
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        store_name: user.store_name,
      },
    };
  }

  async loginWithCredentials(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.validateUser(dto.email, dto.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.login(user);
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const normalizedEmail = dto.email.trim().toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    if (dto.role === Role.SELLER && !dto.store_name?.trim()) {
      throw new BadRequestException(
        'store_name is required when registering a SELLER account',
      );
    }

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const createdUser = await this.prisma.user.create({
      data: {
        email: normalizedEmail,
        password: hashedPassword,
        name: dto.name.trim(),
        phone: dto.phone.trim(),
        role: dto.role,
        store_name:
          dto.role === Role.SELLER ? (dto.store_name?.trim() ?? null) : null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        store_name: true,
      },
    });

    return this.login(createdUser);
  }

  async quickLogin(role: DemoRoleKey): Promise<AuthResponse> {
    const email = DEMO_USER_EMAILS[role];
    if (!email) {
      throw new BadRequestException(
        `Invalid demo role "${String(role)}". Expected SELLER, RUNNER_1, or RUNNER_2.`,
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        store_name: true,
      },
    });

    if (!user) {
      throw new NotFoundException(
        `Seeded demo account (${email}) was not found. Run prisma db seed first.`,
      );
    }

    return this.login(user);
  }
}
